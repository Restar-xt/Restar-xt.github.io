<!-- 惠更斯波前 2.0（共享 Canvas、真实波长色彩、1/√r 衰减、波峰相干叠加亮斑、长按持续波源、拖动多普勒蓝移/红移 §4.4） -->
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
let waves = []; // { x, y, t0, lam, vx, vy, rings, maxR }

// Press-and-hold continuous source state
let pointerDown = false;
let holdX = 0;
let holdY = 0;
let prevHoldX = 0;
let prevHoldY = 0;
let holdVx = 0;
let holdVy = 0;
let emitTimer = null;

const WAVE_SPEED = 180; // px / s
const VISUAL_LAMBDA = 22; // px between crests
const MAX_WAVES = 16;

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
    maxR: 250,
  });
  if (waves.length > MAX_WAVES) waves.shift();
  if (rafId === null && document.visibilityState !== "hidden") {
    rafId = requestAnimationFrame(loop);
  }
};

const toRgbString = (lam, dark) => {
  const [cr, cg, cb] = wavelengthToRGB(lam, dark ? 0.78 : 0.95);
  return dark
    ? `${cr}, ${cg}, ${cb}`
    : `${Math.round(cr * 0.68)}, ${Math.round(cg * 0.62)}, ${Math.round(cb * 0.74)}`;
};

const drawWaveRing = (cx, cy, r, lam, alpha, dark, vx, vy) => {
  if (r <= 1 || alpha <= 0.01) return;
  const speed = Math.hypot(vx, vy);

  // Moving source: Doppler shift across 12 angular segments
  if (speed > 25) {
    const segs = 12;
    const step = (Math.PI * 2) / segs;
    const vDir = Math.atan2(vy, vx);
    const beta = Math.min(0.45, speed / (WAVE_SPEED * 1.4));

    for (let s = 0; s < segs; s++) {
      const a0 = s * step;
      const a1 = a0 + step + 0.03;
      const mid = (a0 + a1) * 0.5;
      const cosPhi = Math.cos(mid - vDir);
      const shiftedLam = Math.min(700, Math.max(380, lam * (1 - beta * cosPhi * 0.38)));
      const rgb = toRgbString(shiftedLam, dark);

      // Soft outer wave crest halo
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.28).toFixed(3)})`;
      ctx.stroke();

      // Crisp crest core
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }
    return;
  }

  const rgb = toRgbString(lam, dark);

  // Soft outer wave crest halo (gives wave crests spatial width)
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.28).toFixed(3)})`;
  ctx.stroke();

  // Crisp crest core
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  ctx.stroke();
};

/**
 * Draw bright constructive interference antinodes wherever two wave crests intersect
 * (amplitude doubles -> 4x intensity at crest-crest crossings).
 */
const drawSuperpositionNodes = (waveRingsList, dark) => {
  const n = waveRingsList.length;
  if (n < 2) return;

  ctx.save();
  ctx.globalCompositeOperation = dark ? "lighter" : "source-over";

  for (let i = 0; i < n; i++) {
    const a = waveRingsList[i];
    for (let j = i + 1; j < n; j++) {
      const b = waveRingsList[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      // Skip nearly concentric waves from the exact same spot
      if (d < 8 || d > a.maxActiveR + b.maxActiveR) continue;

      const avgLam = (a.lam + b.lam) * 0.5;
      const rgb = toRgbString(avgLam, dark);

      for (let ri = 0; ri < a.rings.length; ri++) {
        const ra = a.rings[ri];
        for (let rj = 0; rj < b.rings.length; rj++) {
          const rb = b.rings[rj];
          if (d >= ra.r + rb.r || d <= Math.abs(ra.r - rb.r)) continue;

          // Circle-circle intersection
          const proj = (ra.r * ra.r - rb.r * rb.r + d * d) / (2 * d);
          const hSq = ra.r * ra.r - proj * proj;
          if (hSq <= 0) continue;
          const h = Math.sqrt(hSq);

          const xm = a.x + (proj * dx) / d;
          const ym = a.y + (proj * dy) / d;
          const ox = (h * dy) / d;
          const oy = (h * dx) / d;

          const nodeAlpha = Math.min(0.95, Math.sqrt(ra.alpha * rb.alpha) * 1.85);
          if (nodeAlpha < 0.08) continue;

          const pts = [
            [xm + ox, ym - oy],
            [xm - ox, ym + oy],
          ];
          const glowR = 11;

          for (let p = 0; p < 2; p++) {
            const px = pts[p][0];
            const py = pts[p][1];

            // Outer constructive interference glow
            const grad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
            if (dark) {
              grad.addColorStop(0, `rgba(255, 255, 255, ${(nodeAlpha * 0.92).toFixed(3)})`);
              grad.addColorStop(0.35, `rgba(${rgb}, ${(nodeAlpha * 0.78).toFixed(3)})`);
              grad.addColorStop(1, `rgba(${rgb}, 0)`);
            } else {
              grad.addColorStop(0, `rgba(${rgb}, ${(nodeAlpha * 0.95).toFixed(3)})`);
              grad.addColorStop(0.42, `rgba(${rgb}, ${(nodeAlpha * 0.45).toFixed(3)})`);
              grad.addColorStop(1, `rgba(${rgb}, 0)`);
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, glowR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  ctx.restore();
};

const loop = (now) => {
  rafId = null;
  if (!ctx || document.visibilityState === "hidden") return;

  ctx.clearRect(0, 0, width, height);
  const dark = isDark.value;
  const intensity = Number(store.decorIntensity ?? 0.6);
  const baseAlpha = (dark ? 0.72 : 0.6) * Math.max(0.45, intensity);
  const reducedMode = isMotionBlocked.value;

  ctx.save();
  ctx.globalCompositeOperation = dark ? "lighter" : "source-over";

  const alive = [];
  const waveRingsList = [];

  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    const dt = (now - w.t0) / 1000;
    const leadR = reducedMode ? 52 : dt * WAVE_SPEED;
    const life = reducedMode ? 1 - dt / 0.5 : 1 - leadR / (w.maxR + w.rings * VISUAL_LAMBDA);
    if (life <= 0) continue;

    alive.push(w);
    const ringCount = reducedMode ? 2 : w.rings;
    const activeRings = [];
    let maxActiveR = 0;

    for (let k = 0; k < ringCount; k++) {
      const r = leadR - k * VISUAL_LAMBDA;
      if (r <= 2 || r > w.maxR) continue;
      // Cylindrical wave amplitude decay: 1 / sqrt(r)
      const cylDecay = Math.min(1, Math.sqrt(26 / r));
      const edgeFade = Math.max(0, 1 - r / w.maxR);
      const ringAlpha = baseAlpha * cylDecay * edgeFade * (reducedMode ? life : 1);
      drawWaveRing(w.x, w.y, r, w.lam, ringAlpha, dark, w.vx, w.vy);
      activeRings.push({ r, alpha: ringAlpha });
      if (r > maxActiveR) maxActiveR = r;
    }

    if (activeRings.length > 0) {
      waveRingsList.push({
        x: w.x,
        y: w.y,
        lam: w.lam,
        maxActiveR,
        rings: activeRings,
      });
    }
  }
  ctx.restore();

  // Render constructive interference hotspots where two wave trains cross
  if (waveRingsList.length >= 2) {
    drawSuperpositionNodes(waveRingsList, dark);
  }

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
    }, 125);
  }
};

const onPointerMove = (e) => {
  if (!pointerDown) return;
  const dx = e.clientX - prevHoldX;
  const dy = e.clientY - prevHoldY;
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
