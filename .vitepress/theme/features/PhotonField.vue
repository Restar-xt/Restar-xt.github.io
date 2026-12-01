<!-- 光子/星场轻量 Canvas 背景（≤60 粒子，30fps 上限，切后台自动暂停） -->
<template>
  <Teleport to="body">
    <canvas ref="canvasRef" class="photon-field-canvas" aria-hidden="true" />
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { mainStore } from "@/store";

const store = mainStore();
const canvasRef = ref(null);

let ctx = null;
let rafId = null;
let particles = [];
let width = 0;
let height = 0;
let lastFrame = 0;
const FRAME_INTERVAL = 1000 / 30;

const initParticles = () => {
  const count = Math.min(60, Math.max(24, Math.floor((width * height) / 28000)));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.9 + Math.random() * 1.6,
    vx: (Math.random() - 0.5) * 0.22,
    vy: (Math.random() - 0.5) * 0.22,
    alpha: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  }));
};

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
  initParticles();
};

const loop = (now) => {
  rafId = requestAnimationFrame(loop);
  if (document.visibilityState === "hidden" || !ctx) return;
  if (now - lastFrame < FRAME_INTERVAL) return;
  lastFrame = now;

  ctx.clearRect(0, 0, width, height);
  const isDark = store.themeValue === "dark";
  const baseRgb = isDark ? "110, 168, 232" : "31, 95, 158";
  const accentRgb = isDark ? "240, 185, 74" : "201, 138, 18";

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < -4) p.x = width + 4;
    if (p.x > width + 4) p.x = -4;
    if (p.y < -4) p.y = height + 4;
    if (p.y > height + 4) p.y = -4;

    const twinkle = 0.7 + 0.3 * Math.sin(now * 0.0014 + p.phase);
    const alpha = p.alpha * twinkle * (isDark ? 0.65 : 0.35);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${i % 5 === 0 ? accentRgb : baseRgb}, ${alpha.toFixed(3)})`;
    ctx.fill();
  }
};

const onVisibilityChange = () => {
  if (document.visibilityState === "visible") {
    lastFrame = 0;
  }
};

onMounted(() => {
  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibilityChange);
  rafId = requestAnimationFrame(loop);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", resize);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  if (rafId !== null) cancelAnimationFrame(rafId);
  particles = [];
});
</script>

<style lang="scss" scoped>
.photon-field-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
}
</style>
