<!-- 专注阅读模式退出浮标 -->
<template>
  <Teleport to="body">
    <button
      type="button"
      class="reading-exit-pill s-card"
      :title="t('toolbox.exitReading')"
      @click="store.toggleFeature('readingMode', false)"
    >
      <span>✕</span>
      <span>{{ t("toolbox.exitReading") }}</span>
      <kbd>R</kbd>
    </button>
  </Teleport>
</template>

<script setup>
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";

const store = mainStore();
const { t } = useI18n();
</script>

<style lang="scss" scoped>
.reading-exit-pill {
  position: fixed;
  top: 16px;
  right: 20px;
  z-index: 1150;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--main-font-color);
  background-color: var(--main-card-background);
  border: 1px solid var(--main-card-border);
  box-shadow: 0 8px 20px -6px var(--main-dark-shadow);
  cursor: pointer;

  kbd {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--main-card-border);
    color: var(--main-font-second-color);
  }

  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
}
</style>
