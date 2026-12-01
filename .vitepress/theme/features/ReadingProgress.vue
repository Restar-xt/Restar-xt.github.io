<!-- 文章阅读进度条（导航栏下方 2px 细条） -->
<template>
  <Teleport to="body">
    <div class="reading-progress-track" aria-hidden="true">
      <div
        class="reading-progress-bar"
        :style="{ transform: `scaleX(${ratio})` }"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";

const store = mainStore();
const { scrollData } = storeToRefs(store);

const ratio = computed(() => {
  const pct = Number(scrollData.value?.percentage || 0);
  return Math.min(1, Math.max(0, pct / 100));
});
</script>

<style lang="scss" scoped>
.reading-progress-track {
  position: fixed;
  top: 60px;
  left: 0;
  width: 100%;
  height: 2px;
  z-index: 999;
  pointer-events: none;
  background: transparent;
}

.reading-progress-bar {
  width: 100%;
  height: 100%;
  transform-origin: left center;
  background: linear-gradient(
    90deg,
    #4c51bf 0%,
    var(--main-color) 35%,
    #0f9d8a 68%,
    var(--accent-color) 100%
  );
  transition: transform 0.12s linear;
}
</style>
