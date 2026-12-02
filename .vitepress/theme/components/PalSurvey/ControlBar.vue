<!-- 全局控制条 (G1 / G4 / G10 / E9) -->
<template>
  <div class="control-bar s-card">
    <div class="control-row top">
      <input
        :value="filters.keyword"
        type="search"
        class="pal-search"
        :placeholder="t('pal.searchPlaceholder')"
        @input="store.changeFilters({ keyword: $event.target.value })"
      />

      <select
        :value="filters.eraId || ''"
        class="pal-select"
        @change="store.changeFilters({ eraId: $event.target.value || null })"
      >
        <option value="">{{ t("pal.allEras") }}</option>
        <option v-for="e in eras" :key="e.id" :value="e.id">
          {{ tr(e.name) }} ({{ e.start }}–{{ e.end }})
        </option>
      </select>

      <select
        :value="filters.architectures[0] || ''"
        class="pal-select"
        @change="onSingleArrayChange('architectures', $event.target.value)"
      >
        <option value="">{{ t("pal.allArchs") }}</option>
        <option v-for="a in vocab?.architectures || []" :key="a.id" :value="a.id">
          {{ tr(a.label) }}
        </option>
      </select>

      <select
        :value="filters.spectrum[0] || ''"
        class="pal-select"
        @change="onSingleArrayChange('spectrum', $event.target.value)"
      >
        <option value="">{{ t("pal.allSpectrum") }}</option>
        <option v-for="s in vocab?.spectrum || []" :key="s.id" :value="s.id">
          {{ tr(s.label) }}
        </option>
      </select>

      <select :value="filters.threads[0] || ''" class="pal-select"
        @change="onSingleArrayChange('threads', $event.target.value)">
        <option value="">{{ isEn ? "All threads" : "全部脉络" }} ({{ threadPool.length }})</option>
        <option v-for="thread in threadOptions" :key="thread.id" :value="thread.id">
          {{ tr(thread.label) }} ({{ thread.count }})
        </option>
      </select>

      <details>
        <summary>{{ isEn ? "More filters" : "更多筛选" }}</summary>
        <select
          :value="filters.venueTypes[0] || ''"
          class="pal-select"
          @change="onSingleArrayChange('venueTypes', $event.target.value)"
        >
          <option value="">{{ t("pal.allTypes") }}</option>
          <option v-for="v in vocab?.venueTypes || []" :key="v.id" :value="v.id">
            {{ tr(v.label) }}
          </option>
        </select>
        <select
          :value="filters.applications[0] || ''"
          class="pal-select"
          @change="onSingleArrayChange('applications', $event.target.value)"
        >
          <option value="">{{ isEn ? "All applications" : "全部应用" }}</option>
          <option v-for="v in vocab?.applications || []" :key="v.id" :value="v.id">
            {{ tr(v.label) }}
          </option>
        </select>
        <label class="toggle-chip" :class="{ active: filters.onlyOwnWork }">
          <input
            :checked="filters.onlyOwnWork"
            type="checkbox"
            @change="store.changeFilters({ onlyOwnWork: $event.target.checked })"
          />
          <span>★ {{ t("pal.onlyOwnWork") }}</span>
        </label>
      </details>
      <Teleport to="#pal-header-actions">
        <details>
          <summary>{{ isEn ? "View" : "视图" }}</summary>
          <label class="toggle-chip" :class="{ active: academicWhite }">
            <input v-model="academicWhite" type="checkbox" />
            <span>📄 {{ t("pal.academicWhite") }}</span>
          </label>
          <label v-if="hasLowConfidence" class="toggle-chip" :class="{ active: filters.includeLowConfidence }">
            <input
              :checked="filters.includeLowConfidence"
              type="checkbox"
              @change="store.changeFilters({ includeLowConfidence: $event.target.checked })"
            />
            <span>◐ {{ t("pal.includeLowConf") }}</span>
          </label>
        </details>
        <details>
          <summary>{{ isEn ? "Export" : "导出" }}</summary>
          <button type="button" class="ctrl-btn" @click="exportFilteredCsv">
            ⬇ {{ t("pal.downloadCsv") }}
          </button>
          <button type="button" class="ctrl-btn" @click="exportFilteredBib">
            ⬇ {{ t("pal.downloadBib") }}
          </button>
        </details>
      </Teleport>
      <button v-if="hasFilters" type="button" class="ctrl-btn danger" @click="store.resetFilters()">
        ✕ {{ t("pal.resetFilters") }}
      </button>
    </div>

    <!-- Active filter chips -->
    <div class="active-chips">
      <button class="ctrl-btn" @click="$emit('show-papers')">{{ filteredPapers.length }} {{ isEn ? "papers → View list" : "篇 → 查看列表" }}</button>
      <span v-for="chip in activeChips" :key="chip.key" class="filter-chip">
        {{ chip.label }}
        <button type="button" class="chip-x" @click="chip.clear()">×</button>
      </span>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
defineEmits(["show-papers"]);
import { filterFields, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { buildCompareTableData, papersToBibtex, toCsv } from "@/tools-core/literature/export.mjs";

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filters, academicWhite, eras, vocab, hasFilters, filteredPapers } = storeToRefs(store);

const hasLowConfidence = computed(() => store.papers.some(p => Object.values(p.specsConfidence || {}).includes("low")));
const threadPool = computed(() => filterPapers(store.papers, { ...filters.value, threads: [] }, eras.value));
const threadOptions = computed(() => (vocab.value?.threads || []).map(thread => ({
  ...thread, count: threadPool.value.filter(p => p.threads?.includes(thread.id)).length,
})));

function onSingleArrayChange(field, val) {
  store.changeFilters({ [field]: val ? [val] : [] });
}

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
        label: labels[isEn.value ? 2 : 1] + (value === true ? "" : " · " + detail),
        clear: () => store.clearFilter(key),
      },
    ];
  }),
);

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportFilteredCsv() {
  const { headers, rows } = buildCompareTableData(filteredPapers.value, isEn.value ? "en" : "zh");
  const csv = toCsv({ headers, rows, bom: true });
  downloadBlob(
    csv,
    `pal-survey-filtered-${new Date().toISOString().slice(0, 10)}.csv`,
    "text/csv;charset=utf-8",
  );
}

function exportFilteredBib() {
  const bib = papersToBibtex(filteredPapers.value);
  downloadBlob(
    bib,
    `pal-survey-filtered-${new Date().toISOString().slice(0, 10)}.bib`,
    "application/x-bibtex;charset=utf-8",
  );
}
</script>

<style lang="scss" scoped>
.control-bar {
  position: sticky;
  top: var(--vp-nav-height, 64px);
  z-index: 20;
  padding: 0.9rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  cursor: default;

  .control-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.55rem;

    &.bottom {
      justify-content: space-between;
    }
  }

  .pal-search {
    flex: 1 1 240px;
    height: 36px;
    padding: 0 0.8rem;
    border-radius: 9px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.84rem;
    outline: none;
    &:focus {
      border-color: var(--main-color);
    }
  }

  .pal-select {
    height: 36px;
    padding: 0 0.65rem;
    border-radius: 9px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.8rem;
    cursor: pointer;
  }

  .toggles-group,
  .actions-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .toggle-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    padding: 0.24rem 0.62rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    user-select: none;
    input {
      display: none;
    }
    &.active {
      border-color: var(--main-color);
      background: var(--main-color-bg);
      color: var(--main-color);
    }
  }

  .ctrl-btn {
    padding: 0.26rem 0.65rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    &:hover {
      border-color: var(--main-color);
      color: var(--main-color);
    }
    &.danger {
      border-color: #ef4444;
      color: #ef4444;
    }
  }

  .active-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    padding-top: 0.3rem;
    border-top: 1px dashed var(--main-card-border);
  }

  .filter-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.14rem 0.55rem;
    border-radius: 999px;
    background: var(--main-color-bg);
    color: var(--main-color);
    font-size: 0.75rem;
    font-weight: 600;

    .chip-x {
      border: none;
      background: transparent;
      color: inherit;
      cursor: pointer;
      font-weight: 700;
      padding: 0 0.1rem;
    }
  }
}
</style>
