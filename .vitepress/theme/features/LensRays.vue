<!-- 光线与鼠标薄透镜（傍轴成像 + 轴向色差 + 消色差双胶合 + 暗色星场远景 §4.2） -->
<template>
  <Teleport to="body">
    <canvas ref="canvasRef" class="decor-canvas lens-rays-canvas" aria-hidden="true" />
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import {
  wavelengthToRGB,
  lensFocalLength,
  createPerfMonitor,
  isLowEndDevice,
} from "@/utils/optics";

const store = mainStore();
const reduced = usePreferredReducedMotion();
const canvasRef = ref(null);

const isDark = computed(() => store.themeValue === "dark");
const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

const RAY_WAVELENGTHS = [450, 550, 650];
const APERTURE = 180;
const FRAME_INTERVAL = 1000 / 30;
const IDLE_MS = 2200;

let ctx = null;
let rafId = null;
let width = 0;
let height = 0;
let lastFrame = 0;
let lastActivity = 0;
let rays = [];
let stars = [];
let isTouch = false;
let lensActive = false;
let lensX = 0;
let lensY = 0;
let targetLensX = 0;
let targetLensY = 0;

const perfMonitor = createPerfMonitor(() => {
  store.degradeDecorPerf();
});

const getRayColor = (lam, dark) => {
  const [r, g, b] = wavelengthToRGB(lam, dark ? 0.78 : 1.0);
  if (dark) return `${r}, ${g}, ${b}`;
  // Deepen colors in light mode so rays read cleanly on light background
  return `${Math.round(r * 0.68)}, ${Math.round(g * 0.62)}, ${Math.round(b * 0.72)}`;
};

const spawnRay = (randomX = false) => {
  const lam = RAY_WAVELENGTHS[Math.floor(Math.random() * RAY_WAVELENGTHS.length)];
  const speed = 3.2 + Math.random() * 1.4;
  return {
    x: randomX ? Math.random() * width : -20 - Math.random() * 80,
    y: Math.random() * height,
    vx: speed,
    vy: 0,
    speed,
    lam,
    len: 8 + Math.random() * 7,
    refracted: false,
  };
};

const initEntities = () => {
  const intensity = Number(store.decorIntensity ?? 0.6);
  const lowEnd = isLowEndDevice();
  const baseCount = Math.round((80 + 80 * intensity) * (lowEnd ? 0.65 : 1));
  rays = Array.from({ length: baseCount }, () => spawnRay(true));

  // Far-layer subtle starfield (20 stars, 2-3 px) for dark mode depth
  stars = Array.from({ length: 20 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.4 + Math.random() * 1.3,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.45,
  }));
};

const stepRays = () => {
  const lensType = store.decorParams?.lensType === "concave" ? "concave" : "convex";
  const focal = Number(store.decorParams?.focal ?? 160);
  const achromatic = Boolean(store.decorParams?.achromatic);
  const sign = lensType === "convex" ? 1 : -1;

  for (let i = 0; i < rays.length; i++) {
    const ray = rays[i];
    const prevX = ray.x;
    ray.x += ray.vx;
    ray.y += ray.vy;

    if (
      lensActive &&
      !ray.refracted &&
      prevX < lensX &&
      ray.x >= lensX
    ) {
      const h = ray.y - lensY;
      if (Math.abs(h) < APERTURE / 2) {
        const fLam = lensFocalLength(ray.lam, focal, achromatic);
        const theta = Math.atan2(ray.vy, ray.vx) - (h / fLam) * sign;
        ray.vx = ray.speed * Math.cos(theta);
        ray.vy = ray.speed * Math.sin(theta);
        ray.refracted = true;
      }
    }

    if (ray.x > width + 40 || ray.y < -40 || ray.y > height + 40) {
      rays[i] = spawnRay(false);
    }
  }
};

const drawScene = (now) => {
  if (!ctx) return;
  const dark = isDark.value;
  const intensity = Number(store.decorIntensity ?? 0.6);
  const lensType = store.decorParams?.lensType === "concave" ? "concave" : "convex";

  ctx.clearRect(0, 0, width, height);

  // Far-layer starfield in dark mode
  if (dark) {
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(now * 0.0012 + s.phase);
      const a = s.alpha * twinkle * intensity * 0.65;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(240, 185, 74, ${a.toFixed(3)})`
          : `rgba(170, 208, 255, ${a.toFixed(3)})`;
      ctx.fill();
    }
  }

  // Subtle thin-lens silhouette at cursor
  if (lensActive) {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    const half = APERTURE / 2;
    const bulge = lensType === "convex" ? 10 : -8;
    ctx.beginPath();
    ctx.moveTo(lensX, lensY - half);
    ctx.quadraticCurveTo(lensX + bulge, lensY, lensX, lensY + half);
    ctx.quadraticCurveTo(lensX - bulge, lensY, lensX, lensY - half);
    ctx.strokeStyle = dark
      ? `rgba(140, 195, 255, ${(0.22 * intensity).toFixed(3)})`
      : `rgba(31, 95, 158, ${(0.2 * intensity).toFixed(3)})`;
    ctx.fillStyle = dark
      ? `rgba(110, 168, 232, ${(0.05 * intensity).toFixed(3)})`
      : `rgba(31, 95, 158, ${(0.04 * intensity).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Draw rays (lighter blending in dark mode naturally creates glowing focal caustic)
  ctx.save();
  ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
  ctx.lineCap = "round";
  ctx.lineWidth = dark ? 1.5 : 1.4;
  const baseAlpha = (dark ? 0.55 : 0.38) * intensity;

  for (let i = 0; i < rays.length; i++) {
    const ray = rays[i];
    const dirX = ray.vx / ray.speed;
    const dirY = ray.vy / ray.speed;
    const tx = ray.x - dirX * ray.len;
    const ty = ray.y - dirY * ray.len;

    const rgb = getRayColor(ray.lam, dark);
    const alpha = ray.refracted ? Math.min(0.92, baseAlpha * 1.35) : baseAlpha;

    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(ray.x, ray.y);
    ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.stroke();
  }
  ctx.restore();
};

const renderStaticFrame = () => {
  lensActive = true;
  lensX = width * 0.45;
  lensY = height * 0.48;
  initEntities();
  // Advance rays so the focal caustic is fully formed in the static snapshot
  for (let step = 0; step < 140; step++) {
    stepRays();
  }
  drawScene(performance.now());
};

const wake = () => {
  lastActivity = performance.now();
  if (isMotionBlocked.value) {
    renderStaticFrame();
    return;
  }
  if (rafId === null && document.visibilityState !== "hidden") {
    rafId = requestAnimationFrame(loop);
  }
};

const loop = (now) => {
  rafId = null;
  if (document.visibilityState === "hidden" || !ctx) return;

  if (now - lastFrame < FRAME_INTERVAL) {
    rafId = requestAnimationFrame(loop);
    return;
  }
  const t0 = performance.now();
  lastFrame = now;

  if (isTouch) {
    // Slow Lissajous figure on touch devices
    lensActive = true;
    const t = now * 0.00045;
    lensX = width * (0.58 + 0.14 * Math.sin(t));
    lensY = height * (0.46 + 0.18 * Math.sin(t * 1.5 + 0.6));
  } else if (lensActive) {
    lensX += (targetLensX - lensX) * 0.28;
    lensY += (targetLensY - lensY) * 0.28;
  }

  stepRays();
  drawScene(now);
  perfMonitor.record(performance.now() - t0);

  if (isTouch || now - lastActivity < IDLE_MS) {
    rafId = requestAnimationFrame(loop);
  }
};

const resize = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx = canvas.getContext("2d");
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (!lensActive) {
    lensX = width * 0.52;
    lensY = height * 0.45;
    targetLensX = lensX;
    targetLensY = lensY;
  }

  initEntities();
  if (isMotionBlocked.value) {
    renderStaticFrame();
  } else {
    wake();
  }
};

const onPointerMove = (e) => {
  if (e.pointerType === "touch") return;
  targetLensX = e.clientX;
  targetLensY = e.clientY;
  if (!lensActive) {
    lensX = targetLensX;
    lensY = targetLensY;
    lensActive = true;
  }
  wake();
};

const onPointerLeave = () => {
  if (isTouch) return;
  lensActive = false;
  wake();
};

const onWheel = (e) => {
  if (!e.altKey) return;
  e.preventDefault();
  const cur = Number(store.decorParams?.focal ?? 160);
  const delta = e.deltaY > 0 ? -15 : 15;
  const next = Math.min(400, Math.max(80, cur + delta));
  store.setDecorParam("focal", next);
  wake();
};

const onVisibilityChange = () => {
  if (document.visibilityState === "hidden") {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  } else {
    wake();
  }
};

watch(
  () => [
    store.themeValue,
    store.decorIntensity,
    store.decorParams?.lensType,
    store.decorParams?.focal,
    store.decorParams?.achromatic,
    isMotionBlocked.value,
  ],
  () => {
    initEntities();
    wake();
  },
);

onMounted(() => {
  isTouch = window.matchMedia("(pointer: coarse)").matches;
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", resize);
  window.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  window.removeEventListener("wheel", onWheel);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  if (rafId !== null) cancelAnimationFrame(rafId);
  rays = [];
  stars = [];
});
</script>

<style lang="scss" scoped>
.lens-rays-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
}
</style>
