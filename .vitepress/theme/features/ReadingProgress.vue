<!-- 光谱阅读进度条（真实 380-700 nm 可见光谱 + 末端实时波长指示 λ = xxx nm §4.6） -->
<template>
  <Teleport to="body">
    <div class="reading-progress-track" aria-hidden="true">
      <div
        class="reading-progress-bar"
        :style="{
          transform: `scaleX(${ratio})`,
          background: spectrumBg,
        }"
      />
      <Transition name="lam-fade">
        <div
          v-if="ratio > 0.015"
          class="wavelength-pill"
          :style="{
            left: `clamp(52px, ${(ratio * 100).toFixed(2)}%, calc(100vw - 82px))`,
            borderColor: currentColor,
          }"
        >
          <span class="lam-dot" :style="{ backgroundColor: currentColor }" />
          <span v-if="isComplete" class="lam-text">✓ 700 nm</span>
          <span v-else class="lam-text">λ = {{ currentWavelength }} nm</span>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { spectrumGradient, wavelengthToCSS } from "@/utils/optics";

const store = mainStore();
const { scrollData } = storeToRefs(store);

const spectrumBg = spectrumGradient(90, 16);

const ratio = computed(() => {
  const pct = Number(scrollData.value?.percentage || 0);
  return Math.min(1, Math.max(0, pct / 100));
});

const currentWavelength = computed(() => Math.round(380 + 320 * ratio.value));
const currentColor = computed(() => wavelengthToCSS(currentWavelength.value, 1));
const isComplete = computed(() => ratio.value >= 0.99);
</script>

<style lang="scss" scoped>
.reading-progress-track {
  position: fixed;
  top: 60px;
  left: 0;
  width: 100%;
  height: 2.5px;
  z-index: 999;
  pointer-events: none;
  background: transparent;
}

.reading-progress-bar {
  width: 100%;
  height: 100%;
  transform-origin: left center;
  transition: transform 0.12s linear;
}

.wavelength-pill {
  position: fixed;
  top: 66px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--main-card-border);
  background-color: var(--main-card-background);
  box-shadow: 0 2px 8px var(--main-border-shadow);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--main-font-color);
  white-space: nowrap;
  opacity: 0.92;
  transition: left 0.14s linear, border-color 0.2s;

  .lam-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  @media (max-width: 640px) {
    display: none;
  }
}

.lam-fade-enter-active,
.lam-fade-leave-active {
  transition: opacity 0.2s ease;
}

.lam-fade-enter-from,
.lam-fade-leave-to {
  opacity: 0;
}
</style>
