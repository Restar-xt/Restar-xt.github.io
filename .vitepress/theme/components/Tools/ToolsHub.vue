<!-- Tools 板块首页 -->
<template>
  <div class="tools-hub">
    <header class="hub-header s-card">
      <div class="hub-head-left">
        <h1 class="hub-title">{{ t("tools.hubTitle") }}</h1>
        <p class="hub-subtitle">{{ t("tools.hubSubtitle") }}</p>
      </div>
      <span class="privacy-pill">🔒 {{ t("tools.privacyBadge") }}</span>
    </header>

    <div class="tools-grid">
      <ToolCard v-for="tool in TOOLS_LIST" :key="tool.id" :tool="tool" />
    </div>
  </div>
</template>

<script setup>
import { TOOLS_LIST } from "@/data/tools.mjs";
import { useI18n } from "@/i18n";
import ToolCard from "./ToolCard.vue";

const { t } = useI18n();
</script>

<style lang="scss" scoped>
.tools-hub {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 0.5rem 0 2rem;
}

.hub-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1.5rem 1.75rem;
  cursor: default;
}

.hub-title {
  margin: 0 0 0.35rem;
  font-family: var(--font-serif);
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--main-font-color);
}

.hub-subtitle {
  margin: 0;
  font-size: 0.95rem;
  color: var(--main-font-second-color);
}

.privacy-pill {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  background-color: var(--main-success-color-gray);
  color: var(--main-success-color);
  white-space: nowrap;
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.15rem;
}
</style>
