<!-- 真实可见光谱色散线控制器（写入 380-700nm 渐变变量 + 快速滚动时色散角增宽效应 §4.6） -->
<template>
  <span class="spectrum-accent-sentinel" aria-hidden="true" />
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import { spectrumGradient } from "@/utils/optics";

let lastY = 0;
let lastT = 0;
let settleTimer = null;

const resetDispersion = () => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--spectrum-height", "2px");
  root.style.setProperty("--spectrum-spread", "100%");
};

const onScroll = () => {
  const now = performance.now();
  const y = window.scrollY || 0;
  if (lastT > 0) {
    const dt = Math.max(16, now - lastT);
    const speed = Math.abs(y - lastY) / dt; // px / ms
    const boost = Math.min(1, speed / 2.2);
    if (boost > 0.15) {
      const root = document.documentElement;
      root.style.setProperty("--spectrum-height", `${(2 + boost * 2.5).toFixed(1)}px`);
      root.style.setProperty("--spectrum-spread", `${Math.round(100 + boost * 55)}%`);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(resetDispersion, 220);
    }
  }
  lastY = y;
  lastT = now;
};

onMounted(() => {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--spectrum-gradient", spectrumGradient(90, 16));
  resetDispersion();
  lastY = window.scrollY || 0;
  window.addEventListener("scroll", onScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  clearTimeout(settleTimer);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.style.removeProperty("--spectrum-gradient");
    root.style.removeProperty("--spectrum-height");
    root.style.removeProperty("--spectrum-spread");
  }
});
</script>

<style scoped>
.spectrum-accent-sentinel {
  display: none;
}
</style>
