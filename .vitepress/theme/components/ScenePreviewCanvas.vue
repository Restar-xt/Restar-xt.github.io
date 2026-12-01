<!-- 场景卡片 96×56 迷你预览画布（悬停时播放 2 秒循环动态预览 §5） -->
<template>
  <canvas
    ref="canvasRef"
    class="scene-preview-canvas"
    width="96"
    height="56"
    aria-hidden="true"
  />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { wavelengthToRGB } from "@/utils/optics";

const props = defineProps({
  scene: { type: String, required: true },
  playing: { type: Boolean, default: false },
  wavelength: { type: Number, default: 532 },
  isDark: { type: Boolean, default: false },
});

const canvasRef = ref(null);
let rafId = null;
let phase = 0;

const drawLab = (ctx, w, h, t) => {
  ctx.fillStyle = props.isDark ? "#0d131d" : "#f4f7fb";
  ctx.fillRect(0, 0, w, h);

  const [r, g, b] = wavelengthToRGB(props.wavelength);
  const s1x = 24;
  const s1y = 28;
  const s2x = 64 + Math.cos(t * 2.4) * 10;
  const s2y = 28 + Math.sin(t * 2.4) * 8;

  ctx.lineWidth = 1.1;
  for (let i = 1; i <= 7; i++) {
    const rad = i * 8 + ((t * 14) % 8);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.42 - i * 0.045).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s1x, s1y, rad, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(s2x, s2y, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.beginPath();
  ctx.arc(s1x, s1y, 2.2, 0, Math.PI * 2);
  ctx.arc(s2x, s2y, 2.2, 0, Math.PI * 2);
  ctx.fill();
};

const drawNight = (ctx, w, h, t) => {
  ctx.fillStyle = "#0b101a";
  ctx.fillRect(0, 0, w, h);

  const lx = 44;
  const ly = 28 + Math.sin(t * 2.2) * 5;
  const fx = 78;

  const cols = [
    { lam: 450, fShift: -5 },
    { lam: 550, fShift: 0 },
    { lam: 650, fShift: 5 },
  ];

  ctx.lineWidth = 1.1;
  for (let i = -3; i <= 3; i++) {
    const y0 = ly + i * 5.2;
    const c = cols[Math.abs(i) % 3];
    const [r, g, b] = wavelengthToRGB(c.lam);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.72)`;
    ctx.beginPath();
    ctx.moveTo(4, y0);
    ctx.lineTo(lx, y0);
    ctx.lineTo(fx + c.fShift, ly);
    ctx.lineTo(w - 2, ly - (y0 - ly) * 0.45);
    ctx.stroke();
  }

  // Thin lens silhouette
  ctx.strokeStyle = "rgba(150, 200, 255, 0.55)";
  ctx.beginPath();
  ctx.moveTo(lx, ly - 18);
  ctx.quadraticCurveTo(lx + 4, ly, lx, ly + 18);
  ctx.quadraticCurveTo(lx - 4, ly, lx, ly - 18);
  ctx.stroke();

  // Focal glow
  const grad = ctx.createRadialGradient(fx, ly, 0, fx, ly, 9);
  grad.addColorStop(0, "rgba(255, 240, 200, 0.9)");
  grad.addColorStop(1, "rgba(255, 240, 200, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(fx, ly, 9, 0, Math.PI * 2);
  ctx.fill();
};

const drawPrism = (ctx, w, h, t) => {
  ctx.fillStyle = props.isDark ? "#131822" : "#f7f8fa";
  ctx.fillRect(0, 0, w, h);

  // Rainbow Newton's ring arc in corner
  const cx = w - 16;
  const cy = 14;
  const ringLams = [420, 470, 520, 580, 630, 460, 540, 610];
  for (let i = 0; i < ringLams.length; i++) {
    const [r, g, b] = wavelengthToRGB(ringLams[i]);
    const rad = 6 + i * 4.8 + Math.sin(t * 2.5) * 1.6;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.52)`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // True spectrum bar along bottom
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 8; i++) {
    const lam = 380 + (320 * i) / 8;
    const [r, g, b] = wavelengthToRGB(lam);
    grad.addColorStop(i / 8, `rgb(${r}, ${g}, ${b})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(6, h - 8, w - 12, 3);
};

const drawOff = (ctx, w, h) => {
  ctx.fillStyle = props.isDark ? "#161b22" : "#f0f3f6";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = props.isDark ? "#303846" : "#cfd6df";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
  ctx.moveTo(w / 2 - 7.5, h / 2 - 7.5);
  ctx.lineTo(w / 2 + 7.5, h / 2 + 7.5);
  ctx.stroke();
};

const render = (t = 0) => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  if (props.scene === "lab") drawLab(ctx, w, h, t);
  else if (props.scene === "night") drawNight(ctx, w, h, t);
  else if (props.scene === "prism") drawPrism(ctx, w, h, t);
  else drawOff(ctx, w, h);
};

const tick = () => {
  phase += 0.035;
  render(phase);
  if (props.playing && props.scene !== "off") {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
};

watch(
  () => props.playing,
  (isPlaying) => {
    if (isPlaying && props.scene !== "off") {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  },
);

watch(
  () => [props.wavelength, props.isDark, props.scene],
  () => render(phase),
);

onMounted(() => {
  render(0);
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
});
</script>

<style scoped>
.scene-preview-canvas {
  width: 100%;
  height: 44px;
  border-radius: 6px;
  display: block;
}
</style>
