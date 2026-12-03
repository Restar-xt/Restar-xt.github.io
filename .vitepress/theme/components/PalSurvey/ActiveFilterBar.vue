<template>
    <!-- Active filter chips (only shown when filters are active) -->
    <div v-if="activeChips.length" class="active-chips">
      <span class="match-count">{{ isEn ? `${filteredPapers.length} / ${store.papers.length} matched` : `命中 ${filteredPapers.length} / ${store.papers.length} 篇` }}</span>
      <span v-for="chip in activeChips" :key="chip.key" class="filter-chip">
        {{ chip.label }} <small v-if="store.filterSources[chip.key]">({{ store.filterSources[chip.key] }})</small>
        <button type="button" class="chip-x" @click="chip.clear()">×</button>
      </span>
      <button v-if="store.lastFilterChange" type="button" class="bar-btn" @click="store.undoFilter()">
        ↺ {{ isEn ? "Undo" : "撤销" }}
      </button>
      <button type="button" class="bar-btn danger" @click="store.resetFilters()">
        ✕ {{ isEn ? "Reset" : "重置" }}
      </button>
    </div>
</template>
<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { filterFields, usePalSurveyStore } from "@/store/palSurvey.mjs";
const store = usePalSurveyStore();
const { tr, isEn } = useI18n();
const { filters, eras, vocab, filteredPapers } = storeToRefs(store);
const activeChips = computed(() =>
  Object.entries(filterFields).flatMap(([key, labels]) => {
    const value = filters.value[key];
    if (!value || (key !== "parallelBrushIds" && Array.isArray(value) && !value.length)) return [];
    const items = key === "eraId" ? eras.value : vocab.value?.[key];
    const display = (Array.isArray(value) ? value : [value]).map((id) => {
      const item = Array.isArray(items) && items.find((x) => x.id === id);
      return item ? tr(item.label || item.name) : id;
    });
    const detail = key === "parallelBrushIds" ? value.length : display.join(", ");
    return [
      {
        key,
        label: value === true ? labels[isEn.value ? 2 : 1] : `${labels[isEn.value ? 2 : 1]}: ${detail}`,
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
  padding-top: 0.15rem;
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
  gap: 0.3rem;
  padding: 0.14rem 0.55rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: var(--pal-fs-xs, 0.75rem);
  font-weight: 600;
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

.active-chips { position: sticky; top: var(--header-height, 64px); z-index: 5; background: var(--main-card-background); padding: .45rem .75rem; border-radius: 10px; border: 1px solid var(--main-card-border); }
.bar-btn {
  padding: 0.14rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-xs, 0.75rem);
  font-weight: 600;
  cursor: pointer;
  &:hover { border-color: var(--main-color); color: var(--main-color); }
  &.danger:hover { border-color: #ef4444; color: #ef4444; }
}
</style>
