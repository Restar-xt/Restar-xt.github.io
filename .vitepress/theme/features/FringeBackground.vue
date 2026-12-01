<!-- 白光牛顿环背景（CIE 1931 色匹配函数积分生成真实牛顿色序，置于右上角与左下角，鼠标靠近轻压扩环 §4.5） -->
<template>
  <Teleport to="body">
    <div
      v-if="dataUrl"
      :class="['fringe-bg', { 'is-dark': isDark }]"
      :style="{ opacity: bgOpacity }"
      aria-hidden="true"
    >
      <div
        class="ring-patch top-right"
        :style="{
          backgroundImage: `url(${dataUrl})`,
          transform: `scale(${trScale.toFixed(3)})`,
        }"
      />
      <div
        class="ring-patch bottom-left"
        :style="{
          backgroundImage: `url(${dataUrl})`,
          transform: `scale(${blScale.toFixed(3)})`,
        }"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { cieXYZ, xyzToSRGB } from "@/utils/optics";

const store = mainStore();
const reduced = usePreferredReducedMotion();
const dataUrl = ref("");
const trScale = ref(1);
const blScale = ref(1);

const isDark = computed(() => store.themeValue === "dark");
const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);
const bgOpacity = computed(() => {
  const intensity = Number(store.decorIntensity ?? 0.6);
  // White-light Newton's rings at 0.35 * intensity (slightly stronger in dark mode)
  return Math.min(0.65, (isDark.value ? 0.42 : 0.35) * intensity);
});

/**
 * Offscreen white-light Newton's rings via CIE 1931 multi-Gaussian spectral integration:
 * I(r, λ) = sin²(π r² / λR) (reflection with π phase shift -> dark center spot)
 */
const generateWhiteLightNewtonRings = () => {
  if (typeof document === "undefined") return;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Precompute 17 wavelengths from 380 to 700 nm (step 20 nm)
  const wavelengths = [];
  let normY = 0;
  for (let lam = 380; lam <= 700; lam += 20) {
    const [x, y, z] = cieXYZ(lam);
    wavelengths.push({ lam, x, y, z });
    normY += y;
  }

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;
  // Optical path difference at r = 1 equals ~3400 nm (~6 orders -> natural fade to white at edge)
  const maxOPD = 3400;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = (px - half) / half;
      const dy = (py - half) / half;
      const r2 = dx * dx + dy * dy;
      if (r2 >= 1) continue;

      const opd = r2 * maxOPD;
      let X = 0;
      let Y = 0;
      let Z = 0;

      for (let i = 0; i < wavelengths.length; i++) {
        const w = wavelengths[i];
        const s = Math.sin((Math.PI * opd) / w.lam);
        const refl = s * s;
        X += w.x * refl;
        Y += w.y * refl;
        Z += w.z * refl;
      }

      // Normalize by D65-like equal-energy white luminance
      const gain = 1.25 / normY;
      const [r, g, b] = xyzToSRGB(X * gain, Y * gain, Z * gain);

      // Soft radial vignette at outer rim so the patch blends seamlessly
      const rDist = Math.sqrt(r2);
      const rimFade = rDist > 0.72 ? Math.max(0, 1 - (rDist - 0.72) / 0.28) : 1;
      // Keep dark center spot slightly translucent so it reads naturally on both themes
      const alpha = Math.round(rimFade * 255);

      const idx = (py * size + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  dataUrl.value = canvas.toDataURL("image/png");
};

const onPointerMove = (e) => {
  if (isMotionBlocked.value || e.pointerType === "touch") return;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;

  // Distance to top-right corner
  const dTR = Math.hypot(e.clientX - w * 0.9, e.clientY - h * 0.12);
  const proxTR = Math.max(0, 1 - dTR / Math.min(w, h) / 0.65);
  trScale.value = 1 + proxTR * 0.14;

  // Distance to bottom-left corner
  const dBL = Math.hypot(e.clientX - w * 0.1, e.clientY - h * 0.88);
  const proxBL = Math.max(0, 1 - dBL / Math.min(w, h) / 0.65);
  blScale.value = 1 + proxBL * 0.14;
};

onMounted(() => {
  generateWhiteLightNewtonRings();
  window.addEventListener("pointermove", onPointerMove, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
});
</script>

<style lang="scss" scoped>
.fringe-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  overflow: hidden;
  transition: opacity 0.35s ease;

  .ring-patch {
    position: absolute;
    width: min(76vh, 72vw);
    height: min(76vh, 72vw);
    background-repeat: no-repeat;
    background-position: center;
    background-size: contain;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;

    &.top-right {
      top: -18vh;
      right: -14vh;
    }

    &.bottom-left {
      bottom: -20vh;
      left: -14vh;
    }
  }

  &.is-dark .ring-patch {
    mix-blend-mode: screen;
  }
}
</style>
