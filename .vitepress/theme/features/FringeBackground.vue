<!-- 牛顿环背景（支持白光 CIE 1931 色序 / 单色激光模式、曲率疏密、中心空气隙微调与尺寸调节 §4.5） -->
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
          width: patchSizeCss,
          height: patchSizeCss,
          backgroundImage: `url(${dataUrl})`,
          transform: `scale(${trScale.toFixed(3)})`,
        }"
      />
      <div
        class="ring-patch bottom-left"
        :style="{
          width: patchSizeCss,
          height: patchSizeCss,
          backgroundImage: `url(${dataUrl})`,
          transform: `scale(${blScale.toFixed(3)})`,
        }"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { cieXYZ, xyzToSRGB, wavelengthToRGB } from "@/utils/optics";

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
  return Math.min(0.68, (isDark.value ? 0.44 : 0.36) * intensity);
});

const newtonSize = computed(() => Number(store.decorParams?.newtonSize ?? 76));
const patchSizeCss = computed(() => `min(${newtonSize.value}vh, ${Math.min(92, newtonSize.value)}vw)`);

// Precompute 17 CIE 1931 spectral weights once (380-700 nm, step 20 nm)
const SPECTRAL_WEIGHTS = (() => {
  const list = [];
  let normY = 0;
  for (let lam = 380; lam <= 700; lam += 20) {
    const [x, y, z] = cieXYZ(lam);
    list.push({ lam, x, y, z });
    normY += y;
  }
  return { list, normY };
})();

let offscreenCanvas = null;
let offscreenCtx = null;
let pendingRaf = null;

/**
 * Offscreen Newton's rings:
 * OPD(r) = 2 * e0 + r^2 * maxOPD, reflection with π phase shift -> I(r, λ) = sin²(π * OPD / λ)
 */
const generateNewtonRings = () => {
  if (typeof document === "undefined") return;
  const size = 256;
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement("canvas");
    offscreenCanvas.width = size;
    offscreenCanvas.height = size;
    offscreenCtx = offscreenCanvas.getContext("2d");
  }
  const ctx = offscreenCtx;
  if (!ctx) return;

  const mode = store.decorParams?.newtonMode === "mono" ? "mono" : "white";
  const density = Number(store.decorParams?.newtonDensity ?? 3.4);
  const gapNm = Number(store.decorParams?.newtonGap ?? 0);
  const lam = Number(store.decorParams?.wavelength ?? 532);
  const dark = isDark.value;

  const maxOPD = density * 1000; // nm
  const gapOPD = gapNm * 2; // round-trip air gap OPD (2 * e0)
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;

  if (mode === "mono") {
    const [mr, mg, mb] = wavelengthToRGB(lam, dark ? 0.78 : 0.95);
    const cr = dark ? mr : Math.round(mr * 0.7);
    const cg = dark ? mg : Math.round(mg * 0.65);
    const cb = dark ? mb : Math.round(mb * 0.76);

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = (px - half) / half;
        const dy = (py - half) / half;
        const r2 = dx * dx + dy * dy;
        if (r2 >= 1) continue;

        const opd = gapOPD + r2 * maxOPD;
        const s = Math.sin((Math.PI * opd) / lam);
        const refl = s * s;

        const rDist = Math.sqrt(r2);
        const rimFade = rDist > 0.72 ? Math.max(0, 1 - (rDist - 0.72) / 0.28) : 1;
        const idx = (py * size + px) * 4;
        data[idx] = cr;
        data[idx + 1] = cg;
        data[idx + 2] = cb;
        data[idx + 3] = Math.round((dark ? refl : 1 - refl) * rimFade * 245);
      }
    }
  } else {
    const { list, normY } = SPECTRAL_WEIGHTS;
    const gain = 1.25 / normY;

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = (px - half) / half;
        const dy = (py - half) / half;
        const r2 = dx * dx + dy * dy;
        if (r2 >= 1) continue;

        const opd = gapOPD + r2 * maxOPD;
        let X = 0;
        let Y = 0;
        let Z = 0;

        for (let i = 0; i < list.length; i++) {
          const w = list[i];
          const s = Math.sin((Math.PI * opd) / w.lam);
          const refl = s * s;
          X += w.x * refl;
          Y += w.y * refl;
          Z += w.z * refl;
        }

        const [r, g, b] = xyzToSRGB(X * gain, Y * gain, Z * gain);
        const rDist = Math.sqrt(r2);
        const rimFade = rDist > 0.72 ? Math.max(0, 1 - (rDist - 0.72) / 0.28) : 1;

        const idx = (py * size + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = Math.round(rimFade * 255);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  dataUrl.value = offscreenCanvas.toDataURL("image/png");
};

const scheduleRegenerate = () => {
  if (pendingRaf !== null) return;
  pendingRaf = requestAnimationFrame(() => {
    pendingRaf = null;
    generateNewtonRings();
  });
};

const onPointerMove = (e) => {
  if (isMotionBlocked.value || e.pointerType === "touch") return;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;

  const dTR = Math.hypot(e.clientX - w * 0.9, e.clientY - h * 0.12);
  const proxTR = Math.max(0, 1 - dTR / Math.min(w, h) / 0.65);
  trScale.value = 1 + proxTR * 0.14;

  const dBL = Math.hypot(e.clientX - w * 0.1, e.clientY - h * 0.88);
  const proxBL = Math.max(0, 1 - dBL / Math.min(w, h) / 0.65);
  blScale.value = 1 + proxBL * 0.14;
};

watch(
  () => [
    store.themeValue,
    store.decorParams?.newtonMode,
    store.decorParams?.newtonDensity,
    store.decorParams?.newtonGap,
    store.decorParams?.wavelength,
  ],
  () => scheduleRegenerate(),
);

onMounted(() => {
  generateNewtonRings();
  window.addEventListener("pointermove", onPointerMove, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  if (pendingRaf !== null) cancelAnimationFrame(pendingRaf);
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
    background-repeat: no-repeat;
    background-position: center;
    background-size: contain;
    transition:
      transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
      width 0.25s ease,
      height 0.25s ease;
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
