<!-- 论文筛选条（类型标签 + 年份下拉 + 关键词搜索） -->
<template>
  <div class="paper-filter s-card">
    <div class="type-tabs" role="tablist">
      <button
        v-for="tab in typeTabs"
        :key="tab.value"
        type="button"
        role="tab"
        :aria-selected="selectedType === tab.value"
        :class="['tab-btn', { active: selectedType === tab.value }]"
        @click="$emit('update:selectedType', tab.value)"
      >
        <span>{{ tab.label }}</span>
        <span class="tab-count">{{ tab.count }}</span>
      </button>
    </div>

    <div class="filter-controls">
      <select
        :value="selectedYear"
        class="year-select"
        :aria-label="t('pub.allYears')"
        @change="$emit('update:selectedYear', $event.target.value)"
      >
        <option value="all">{{ t("pub.allYears") }}</option>
        <option v-for="y in years" :key="y" :value="String(y)">{{ y }}</option>
      </select>

      <div class="search-wrap">
        <input
          :value="keyword"
          type="search"
          class="search-input"
          :placeholder="t('pub.searchPlaceholder')"
          @input="$emit('update:keyword', $event.target.value)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

const { t } = useI18n();

const props = defineProps({
  selectedType: {
    type: String,
    default: "all",
  },
  selectedYear: {
    type: String,
    default: "all",
  },
  keyword: {
    type: String,
    default: "",
  },
  years: {
    type: Array,
    default: () => [],
  },
  counts: {
    type: Object,
    default: () => ({}),
  },
});

defineEmits(["update:selectedType", "update:selectedYear", "update:keyword"]);

const typeTabs = computed(() => [
  { value: "all", label: t("pub.all"), count: props.counts.all || 0 },
  { value: "journal", label: t("pub.journal"), count: props.counts.journal || 0 },
  { value: "conference", label: t("pub.conference"), count: props.counts.conference || 0 },
  { value: "patent", label: t("pub.patent"), count: props.counts.patent || 0 },
  { value: "preprint", label: t("pub.preprint"), count: props.counts.preprint || 0 },
]);
</script>

<style lang="scss" scoped>
.paper-filter {
  padding: 0.9rem 1.1rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem;
  cursor: default;

  .type-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;

    .tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.36rem 0.78rem;
      border-radius: 999px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      transition:
        background-color 0.2s,
        color 0.2s,
        border-color 0.2s;

      .tab-count {
        font-size: 0.74rem;
        padding: 0.05rem 0.4rem;
        border-radius: 999px;
        background-color: var(--main-card-background);
        color: var(--main-font-second-color);
      }

      &:hover {
        border-color: var(--main-color);
        color: var(--main-color);
      }

      &.active {
        background-color: var(--main-color);
        border-color: var(--main-color);
        color: var(--badge-text);
        .tab-count {
          background-color: rgba(255, 255, 255, 0.22);
          color: var(--badge-text);
        }
      }
    }
  }

  .filter-controls {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex: 1 1 260px;
    justify-content: flex-end;

    .year-select,
    .search-input {
      height: 36px;
      border-radius: 10px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-family: var(--main-font-family);
      font-size: 0.86rem;
      padding: 0 0.75rem;
      outline: none;
      transition: border-color 0.2s;
      &:focus {
        border-color: var(--main-color);
      }
    }

    .search-wrap {
      flex: 1;
      max-width: 240px;
      .search-input {
        width: 100%;
      }
    }

    @media (max-width: 640px) {
      width: 100%;
      justify-content: flex-start;
      .search-wrap {
        max-width: none;
      }
    }
  }
}
</style>
