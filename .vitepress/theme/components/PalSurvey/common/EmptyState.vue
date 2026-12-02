<!-- 统一空状态 / 样本不足组件 (G9) -->
<template>
  <div class="pal-empty-state">
    <span class="empty-icon" aria-hidden="true">📊</span>
    <p class="empty-msg">{{ message || t("pal.insufficientData") }}</p>
    <p v-if="hint" class="empty-hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

defineProps({
  message: { type: String, default: "" },
  hint: { type: String, default: "" },
});

const { t } = useI18n();
</script>

<style lang="scss" scoped>
.pal-empty-state {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 1.5rem;
  border-radius: 10px;
  background: var(--main-card-second-background);
  border: 1px dashed var(--main-card-border);
  text-align: center;
  color: var(--main-font-second-color);

  .empty-icon {
    font-size: 1.7rem;
    opacity: 0.7;
  }
  .empty-msg {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 600;
  }
  .empty-hint {
    margin: 0;
    font-size: 0.78rem;
    opacity: 0.85;
  }
}
</style>
