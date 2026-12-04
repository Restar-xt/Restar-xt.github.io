<template>
  <!-- Active filter chips (only shown when filters are active or undo is available) -->
  <div v-if="activeChips.length || store.lastFilterChange" class="active-chips">
    <span class="match-count">
      {{
        isEn
          ? `${filteredPapers.length} / ${store.papers.length} matched`
          : `命中 ${filteredPapers.length} / ${store.papers.length} 篇`
      }}
    </span>
    <span v-for="chip in activeChips" :key="chip.key" class="filter-chip">
      {{ chip.label }}
      <small v-if="sourceLabel(chip.key)" class="chip-src">
        （{{ isEn ? "from" : "来自：" }}{{ sourceLabel(chip.key) }}）
      </small>
      <button type="button" class="chip-x" @click="chip.clear()">×</button>
    </span>
    <button
      v-if="store.lastFilterChange"
      type="button"
      class="bar-btn"
      @click="store.undoFilter()"
    >
      ↺ {{ isEn ? "Undo" : "撤销" }}
    </button>
    <button
      v-if="activeChips.length"
      type="button"
      class="bar-btn danger"
      @click="store.resetFilters()"
    >
      ✕ {{ isEn ? "Reset" : "重置" }}
    </button>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { FILTER_SOURCE_LABELS, filterFields, usePalSurveyStore } from "@/store/palSurvey.mjs";

const store = usePalSurveyStore();
const { tr, isEn } = useI18n();
const { filters, eras, vocab, filteredPapers } = storeToRefs(store);

function sourceLabel(key) {
  const raw = store.filterSources[key];
  if (!raw) return "";
  const mapped = FILTER_SOURCE_LABELS[raw];
  if (mapped) return isEn.value ? mapped.en : mapped.zh;
  return "";
}

const activeChips = computed(() =>
  Object.entries(filterFields).flatMap(([key, labels]) => {
    const value = filters.value[key];
    if (!value) return [];
    if (Array.isArray(value) && !value.length) return [];

    if (key === "threadPair") {
      if (!Array.isArray(value) || value.length !== 2) return [];
      const names = value.map((id) => {
        const item = vocab.value?.threads?.find((x) => x.id === id);
        return item ? tr(item.label) : id;
      });
      return [
        {
          key,
          label: `${isEn.value ? "Threads" : "技术脉络"}：${names.join(" + ")}`,
          clear: () => store.clearFilter(key),
        },
      ];
    }

    const items = key === "eraId" ? eras.value : vocab.value?.[key];
    const display = (Array.isArray(value) ? value : [value]).map((id) => {
      const item = Array.isArray(items) && items.find((x) => x.id === id);
      return item ? tr(item.label || item.name) : id;
    });
    const detail = key === "parallelBrushIds" ? `${value.length}` : display.join(", ");
    return [
      {
        key,
        label:
          value === true
            ? labels[isEn.value ? 2 : 1]
            : `${labels[isEn.value ? 2 : 1]}: ${detail}`,
        clear: () => store.clearFilter(key),
      },
    ];
  }),
);
</script>

<style scoped lang="scss">
.active-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  position: sticky;
  top: var(--header-height, 64px);
  z-index: 5;
  background: var(--main-card-background);
  padding: 0.45rem 0.75rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
}

.match-count {
  font-size: var(--pal-fs-xs, 0.75rem);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--main-font-second-color);
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.14rem 0.55rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: var(--pal-fs-xs, 0.75rem);
  font-weight: 600;
  .chip-src {
    font-weight: 500;
    opacity: 0.82;
  }
  .chip-x {
    border: none;
    background: transparent;
    color: inherit;
    cursor: pointer;
    padding: 0;
    font-size: 0.9rem;
    line-height: 1;
  }
}

.bar-btn {
  padding: 0.14rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-xs, 0.75rem);
  font-weight: 600;
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
  &.danger:hover {
    border-color: #ef4444;
    color: #ef4444;
  }
}
</style>
