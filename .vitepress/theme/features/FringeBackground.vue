<!-- 静态牛顿环 / 光学干涉条纹背景（离屏绘制一次，零运行时开销） -->
<template>
  <Teleport to="body">
    <div
      v-if="dataUrl"
      class="fringe-bg"
      :style="{ backgroundImage: `url(${dataUrl})` }"
      aria-hidden="true"
    />
  </Teleport>
</template>

<script setup>
import { onMounted, ref, watch } from "vue";
import { mainStore } from "@/store";

const store = mainStore();
const dataUrl = ref("");

const generateFringes = () => {
  if (typeof document === "undefined") return;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isDark = store.themeValue === "dark";
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const cx = size / 2;
  const cy = size / 2;
  const rColor = isDark ? 110 : 31;
  const gColor = isDark ? 168 : 95;
  const bColor = isDark ? 232 : 158;
  const maxAlpha = isDark ? 18 : 14;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / size;
      const dy = (y - cy) / size;
      const r2 = dx * dx + dy * dy;
      // Newton's rings intensity: cos^2(k * r^2)
      const intensity = Math.pow(Math.cos(42 * r2), 2);
      const fade = Math.max(0, 1 - Math.sqrt(r2) * 1.9);
      const idx = (y * size + x) * 4;
      data[idx] = rColor;
      data[idx + 1] = gColor;
      data[idx + 2] = bColor;
      data[idx + 3] = Math.round(intensity * fade * maxAlpha);
    }
  }
  ctx.putImageData(img, 0, 0);
  dataUrl.value = canvas.toDataURL("image/png");
};

watch(
  () => store.themeValue,
  () => generateFringes(),
);

onMounted(() => {
  generateFringes();
});
</script>

<style lang="scss" scoped>
.fringe-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  background-repeat: no-repeat;
  background-position: center center;
  background-size: min(92vw, 92vh) min(92vw, 92vh);
}
</style>
