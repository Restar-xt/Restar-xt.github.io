<!-- 艾里斑光标（圆孔夫琅禾费衍射，亮暗模式均可用，速度控制等效 F#，悬停链接自动对焦 §4.3） -->
<template>
  <Teleport to="body">
    <div
      v-show="visible && activeTexture"
      ref="cursorRef"
      :class="['airy-cursor', { 'is-dark': isDark }]"
      :style="{
        backgroundImage: activeTexture ? `url(${activeTexture})` : 'none',
        opacity: cursorOpacity,
      }"
      aria-hidden="true"
    />
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { airy, wavelengthToRGB } from "@/utils/optics";

const store = mainStore();
const reduced = usePreferredReducedMotion();

const cursorRef = ref(null);
const visible = ref(false);
const hoveringInteractive = ref(false);
const normalTexture = ref("");
const accentTexture = ref("");

const isDark = computed(() => store.themeValue === "dark");
const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);
const activeTexture = computed(() =>
  hoveringInteractive.value ? accentTexture.value : normalTexture.value,
);
const cursorOpacity = computed(() => {
  const intensity = Number(store.decorIntensity ?? 0.6);
  return Math.min(0.95, 0.35 + 0.55 * intensity);
});

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input, select, .s-card.hover';

const generateAiryTexture = (rgb, dark) => {
  if (typeof document === "undefined") return "";
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;
  const [r, g, b] = rgb;
  // Deepen color slightly in light mode for multiply blending
  const cr = dark ? r : Math.round(r * 0.65);
  const cg = dark ? g : Math.round(g * 0.65);
  const cb = dark ? b : Math.round(b * 0.72);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.hypot(dx, dy);
      if (dist >= 1) continue;

      // x = 13.5 covers central Airy disk + 3 bright diffraction rings
      const val = airy(dist * 13.5);
      // Display gamma=0.4 compression so secondary rings (1.75%, 0.42%) are clearly visible
      const compressed = Math.pow(val, 0.4);
      const edgeFade = Math.max(0, 1 - Math.pow(dist, 3));
      const alpha = Math.round(Math.min(1, compressed * edgeFade) * (dark ? 235 : 195));

      const idx = (y * size + x) * 4;
      data[idx] = cr;
      data[idx + 1] = cg;
      data[idx + 2] = cb;
      data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
};

const rebuildTextures = () => {
  const dark = isDark.value;
  const lam = Number(store.decorParams?.wavelength ?? 532);
  const mainRgb = wavelengthToRGB(lam);
  const accentRgb = dark ? [240, 185, 74] : [201, 138, 18];
  normalTexture.value = generateAiryTexture(mainRgb, dark);
  accentTexture.value = generateAiryTexture(accentRgb, dark);
};

let rafId = null;
let curX = -999;
let curY = -999;
let targetX = -999;
let targetY = -999;
let lastX = 0;
let lastY = 0;
let lastTime = 0;
let smoothSpeed = 0;
let curScale = 0.7;

const render = () => {
  rafId = null;
  if (document.visibilityState === "hidden" || !cursorRef.value) return;

  if (isMotionBlocked.value) {
    curX = targetX;
    curY = targetY;
    curScale = hoveringInteractive.value ? 0.55 : 0.72;
    cursorRef.value.style.transform = `translate3d(${curX}px, ${curY}px, 0) scale(${curScale.toFixed(3)})`;
    return;
  }

  // Decay speed smoothly toward 0 when stationary (tightens Airy disk as if focusing)
  smoothSpeed *= 0.86;
  const targetScale = hoveringInteractive.value
    ? 0.52
    : 0.62 + Math.min(0.85, smoothSpeed * 0.022);

  curX += (targetX - curX) * 0.35;
  curY += (targetY - curY) * 0.35;
  curScale += (targetScale - curScale) * 0.16;

  cursorRef.value.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(${curScale.toFixed(3)})`;

  const settled =
    Math.abs(targetX - curX) < 0.25 &&
    Math.abs(targetY - curY) < 0.25 &&
    Math.abs(targetScale - curScale) < 0.004 &&
    smoothSpeed < 0.2;

  if (!settled) {
    rafId = requestAnimationFrame(render);
  }
};

const onPointerMove = (e) => {
  if (e.pointerType === "touch" || document.visibilityState === "hidden") return;
  const now = performance.now();
  if (visible.value && lastTime > 0) {
    const dt = Math.max(8, now - lastTime);
    const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
    const instSpeed = (dist / dt) * 16; // px per frame
    smoothSpeed = smoothSpeed * 0.6 + instSpeed * 0.4;
  } else {
    curX = e.clientX;
    curY = e.clientY;
  }
  lastX = e.clientX;
  lastY = e.clientY;
  lastTime = now;
  targetX = e.clientX;
  targetY = e.clientY;
  visible.value = true;

  const target = e.target;
  hoveringInteractive.value =
    target instanceof Element && Boolean(target.closest(INTERACTIVE_SELECTOR));

  if (rafId === null) {
    rafId = requestAnimationFrame(render);
  }
};

const onPointerLeave = () => {
  visible.value = false;
  hoveringInteractive.value = false;
};

watch(
  () => [store.themeValue, store.decorParams?.wavelength],
  () => rebuildTextures(),
);

onMounted(() => {
  // Disable Airy cursor on coarse-pointer (touch) devices (§6)
  if (window.matchMedia("(pointer: coarse)").matches) return;
  rebuildTextures();
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  if (rafId !== null) cancelAnimationFrame(rafId);
});
</script>

<style lang="scss" scoped>
.airy-cursor {
  position: fixed;
  top: -110px;
  left: -110px;
  width: 220px;
  height: 220px;
  pointer-events: none;
  z-index: 940;
  will-change: transform;
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
  mix-blend-mode: multiply;

  &.is-dark {
    mix-blend-mode: screen;
  }
}
</style>
