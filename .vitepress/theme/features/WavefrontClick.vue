<!-- 惠更斯波前 2.0（共享 Canvas、真实波长色彩、1/√r 衰减、多波叠加、长按持续波源、拖动多普勒蓝移/红移 §4.4） -->
<template>
  <Teleport to="body">
    <canvas ref="canvasRef" class="wavefront-canvas" aria-hidden="true" />
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { wavelengthToRGB } from "@/utils/optics";

const store = mainStore();
const reduced = usePreferredReducedMotion();
const canvasRef = ref(null);

const isDark = computed(() => store.themeValue === "dark");
const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

let ctx = null;
let rafId = null;
let width = 0;
let height = 0;
let waves = []; // { x, y, t0, lam, vx, vy, rings, maxR, reflected }

// Press-and-hold continuous source state
let pointerDown = false;
let holdX = 0;
let holdY = 0;
let prevHoldX = 0;
let prevHoldY = 0;
let holdVx = 0;
let holdVy = 0;
let emitTimer = null;

const WAVE_SPEED = 210; // px / s
const VISUAL_LAMBDA = 18; // px between crests
const MAX_WAVES = 18;

const resize = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx = canvas.getContext("2d");
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
};

const emitWave = (x, y, vx = 0, vy = 0, ringCount = 5) => {
  const lam = Number(store.decorParams?.wavelength ?? 532);
  waves.push({
    x,
    y,
    t0: performance.now(),
    lam,
    vx,
    vy,
    rings: ringCount,
    maxR: 155,
  });
  if (waves.length > MAX_WAVES) waves.shift();
  if (rafId === null && document.visibilityState !== "hidden") {
    rafId = requestAnimationFrame(loop);
  }
};

const drawWaveRing = (cx, cy, r, lam, alpha, dark, vx, vy) => {
  if (r <= 1 || alpha <= 0.01) return;
  const speed = Math.hypot(vx, vy);

  // If source was moving (Doppler shift), split ring into 12 arc segments with directional wavelength shift
  if (speed > 25) {
    const segs = 12;
    const step = (Math.PI * 2) / segs;
    const vDir = Math.atan2(vy, vx);
    const beta = Math.min(0.45, speed / (WAVE_SPEED * 1.4));

    for (let s = 0; s < segs; s++) {
      const a0 = s * step;
      const a1 = a0 + step + 0.02;
      const mid = (a0 + a1) * 0.5;
      const cosPhi = Math.cos(mid - vDir);
      // Doppler shift: lambda' = lambda * (1 - v cos(phi) / c)
      const shiftedLam = Math.min(700, Math.max(380, lam * (1 - beta * cosPhi * 0.35)));
      const [cr, cg, cb] = wavelengthToRGB(shiftedLam, dark ? 0.78 : 0.95);
      const rgb = dark
        ? `${cr}, ${cg}, ${cb}`
        : `${Math.round(cr * 0.72)}, ${Math.round(cg * 0.68)}, ${Math.round(cb * 0.75)}`;

      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }
    return;
  }

  const [cr, cg, cb] = wavelengthToRGB(lam, dark ? 0.78 : 0.95);
  const rgb = dark
    ? `${cr}, ${cg}, ${cb}`
    : `${Math.round(cr * 0.72)}, ${Math.round(cg * 0.68)}, ${Math.round(cb * 0.75)}`;

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  ctx.stroke();
};

const loop = (now) => {
  rafId = null;
  if (!ctx || document.visibilityState === "hidden") return;

  ctx.clearRect(0, 0, width, height);
  const dark = isDark.value;
  const intensity = Number(store.decorIntensity ?? 0.6);
  const baseAlpha = (dark ? 0.68 : 0.52) * Math.max(0.4, intensity);
  const reducedMode = isMotionBlocked.value;

  ctx.save();
  ctx.globalCompositeOperation = dark ? "lighter" : "multiply";
  ctx.lineWidth = 1.5;

  const alive = [];
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    const dt = (now - w.t0) / 1000;
    const leadR = reducedMode ? 48 : dt * WAVE_SPEED;
    const life = reducedMode ? 1 - dt / 0.45 : 1 - leadR / (w.maxR + w.rings * VISUAL_LAMBDA);
    if (life <= 0) continue;

    alive.push(w);
    const ringCount = reducedMode ? 2 : w.rings;
    for (let k = 0; k < ringCount; k++) {
      const r = leadR - k * VISUAL_LAMBDA;
      if (r <= 2 || r > w.maxR) continue;
      // Cylindrical wave amplitude decay: 1 / sqrt(r)
      const cylDecay = Math.min(1, Math.sqrt(18 / r));
      const edgeFade = Math.max(0, 1 - r / w.maxR);
      const ringAlpha = baseAlpha * cylDecay * edgeFade * (reducedMode ? life : 1);
      drawWaveRing(w.x, w.y, r, w.lam, ringAlpha, dark, w.vx, w.vy);
    }
  }
  ctx.restore();

  waves = alive;
  if (waves.length > 0) {
    rafId = requestAnimationFrame(loop);
  }
};

const onPointerDown = (e) => {
  if (document.visibilityState === "hidden") return;
  if (e.button !== 0) return;

  pointerDown = true;
  holdX = e.clientX;
  holdY = e.clientY;
  prevHoldX = holdX;
  prevHoldY = holdY;
  holdVx = 0;
  holdVy = 0;

  emitWave(holdX, holdY, 0, 0, 5);

  if (!isMotionBlocked.value) {
    clearInterval(emitTimer);
    emitTimer = setInterval(() => {
      if (!pointerDown || document.visibilityState === "hidden") return;
      emitWave(holdX, holdY, holdVx, holdVy, 2);
      holdVx *= 0.5;
      holdVy *= 0.5;
    }, 115);
  }
};

const onPointerMove = (e) => {
  if (!pointerDown) return;
  const dx = e.clientX - prevHoldX;
  const dy = e.clientY - prevHoldY;
  // Convert per-event delta to approx px/s
  holdVx = holdVx * 0.4 + dx * 24;
  holdVy = holdVy * 0.4 + dy * 24;
  prevHoldX = e.clientX;
  prevHoldY = e.clientY;
  holdX = e.clientX;
  holdY = e.clientY;
};

const stopHold = () => {
  pointerDown = false;
  if (emitTimer) {
    clearInterval(emitTimer);
    emitTimer = null;
  }
};

onMounted(() => {
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", stopHold, { passive: true });
  window.addEventListener("pointercancel", stopHold, { passive: true });
});

onBeforeUnmount(() => {
  stopHold();
  window.removeEventListener("resize", resize);
  window.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", stopHold);
  window.removeEventListener("pointercancel", stopHold);
  if (rafId !== null) cancelAnimationFrame(rafId);
  waves = [];
});
</script>

<style lang="scss" scoped>
.wavefront-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 950;
}
</style>
