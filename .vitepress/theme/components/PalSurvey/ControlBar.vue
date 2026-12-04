<!-- 全局筛选控制条（主行 4 维 + 悬浮更多筛选 + 无筛选自动隐藏 chips） -->
<template>
  <div ref="rootEl" class="control-bar s-card">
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
        :value="filters.threads[0] || ''"
        class="pal-select"
        @change="onSingleArrayChange('threads', $event.target.value)"
      >
        <option value="">{{ isEn ? "All threads" : "全部脉络" }} ({{ threadPool.length }})</option>
        <option v-for="thread in threadOptions" :key="thread.id" :value="thread.id">
          {{ tr(thread.label) }} ({{ thread.count }})
        </option>
      </select>

      <label class="pop-check"
        ><input
          type="checkbox"
          :checked="filters.onlyReviewed"
          @change="store.changeFilters({ onlyReviewed: $event.target.checked })"
        />{{ isEn ? "Reviewed only" : "仅已核对" }}</label
      >
      <div class="popover-wrap">
        <button
          type="button"
          class="ctrl-btn"
          :class="{ active: openMenu === 'more' || moreFilterCount > 0 }"
          @click.stop="toggleMenu('more')"
        >
          {{ isEn ? "More filters" : "更多筛选"
          }}<span v-if="moreFilterCount"> ({{ moreFilterCount }})</span> ▾
        </button>
        <div v-if="openMenu === 'more'" class="popover-panel s-card" @click.stop>
          <label class="pop-field">
            <span>{{ isEn ? "Surface" : "关键面型" }}</span>
            <select
              :value="filters.surfaces[0] || ''"
              class="pal-select"
              @change="onSingleArrayChange('surfaces', $event.target.value)"
            >
              <option value="">{{ isEn ? "All surfaces" : "全部面型" }}</option>
              <option v-for="v in vocab?.surfaces || []" :key="v.id" :value="v.id">
                {{ tr(v.label) }}
              </option>
            </select>
          </label>
          <label class="pop-field">
            <span>{{ t("pal.allSpectrum") }}</span>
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
          </label>
          <label class="pop-field">
            <span>{{ isEn ? "Application" : "应用场景" }}</span>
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
          </label>
          <label class="pop-check">
            <input
              :checked="filters.onlyOwnWork"
              type="checkbox"
              @change="store.changeFilters({ onlyOwnWork: $event.target.checked })"
            />
            <span>★ {{ t("pal.onlyOwnWork") }}</span>
          </label>
        </div>
      </div>

      <button
        v-if="store.lastFilterChange"
        type="button"
        class="ctrl-btn"
        @click="store.undoFilter()"
      >
        ↺ {{ isEn ? "Undo" : "撤销" }}
      </button>
      <button v-if="hasFilters" type="button" class="ctrl-btn danger" @click="store.resetFilters()">
        ✕ {{ t("pal.resetFilters") }}
      </button>

      <Teleport to="#pal-header-actions">
        <div class="popover-wrap">
          <button
            type="button"
            class="ctrl-btn"
            :class="{ active: openMenu === 'view' }"
            @click.stop="toggleMenu('view')"
          >
            {{ isEn ? "View" : "视图" }} ▾
          </button>
          <div v-if="openMenu === 'view'" class="popover-panel right s-card" @click.stop>
            <label class="pop-check">
              <input v-model="academicWhite" type="checkbox" />
              <span>📄 {{ t("pal.academicWhite") }}</span>
            </label>
            <label v-if="hasLowConfidence" class="pop-check">
              <input
                :checked="filters.includeLowConfidence"
                type="checkbox"
                @change="store.changeFilters({ includeLowConfidence: $event.target.checked })"
              />
              <span>◐ {{ t("pal.includeLowConf") }}</span>
            </label>
          </div>
        </div>
        <div class="popover-wrap">
          <button
            type="button"
            class="ctrl-btn"
            :class="{ active: openMenu === 'export' }"
            @click.stop="toggleMenu('export')"
          >
            {{ isEn ? "Export" : "导出" }} ▾
          </button>
          <div v-if="openMenu === 'export'" class="popover-panel right s-card" @click.stop>
            <button
              type="button"
              class="pop-item"
              @click="
                exportFilteredCsv();
                openMenu = null;
              "
            >
              ⬇ {{ t("pal.downloadCsv") }}
            </button>
            <button
              type="button"
              class="pop-item"
              @click="
                exportFilteredBib();
                openMenu = null;
              "
            >
              ⬇ {{ t("pal.downloadBib") }}
            </button>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { buildCompareTableData, papersToBibtex, toCsv } from "@/tools-core/literature/export.mjs";

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filters, academicWhite, eras, vocab, hasFilters, filteredPapers } = storeToRefs(store);

const rootEl = ref(null);
const openMenu = ref(null);

function toggleMenu(name) {
  openMenu.value = openMenu.value === name ? null : name;
}
function onDocClick() {
  openMenu.value = null;
}
onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));

const hasLowConfidence = computed(() =>
  store.papers.some((p) => Object.values(p.specsConfidence || {}).includes("low")),
);
const moreFilterCount = computed(
  () =>
    (filters.value.surfaces.length ? 1 : 0) +
    (filters.value.spectrum.length ? 1 : 0) +
    (filters.value.applications.length ? 1 : 0) +
    (filters.value.onlyOwnWork ? 1 : 0),
);

const threadPool = computed(() =>
  filterPapers(store.papers, { ...filters.value, threads: [] }, eras.value),
);
const threadOptions = computed(() =>
  (vocab.value?.threads || []).map((thread) => ({
    ...thread,
    count: threadPool.value.filter((p) => p.threads?.includes(thread.id)).length,
  })),
);

function onSingleArrayChange(field, val) {
  store.changeFilters({ [field]: val ? [val] : [] });
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportFilteredCsv() {
  const data = buildCompareTableData(filteredPapers.value, isEn.value ? "en" : "zh");
  downloadFile("\uFEFF" + toCsv(data), "pal-survey-filtered.csv", "text/csv;charset=utf-8;");
}

function exportFilteredBib() {
  downloadFile(
    papersToBibtex(filteredPapers.value),
    "pal-survey-filtered.bib",
    "text/plain;charset=utf-8;",
  );
}
</script>

<style lang="scss" scoped>
.control-bar {
  min-width: 0;
  box-sizing: border-box;
  padding: 0.7rem 0.95rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  cursor: default;
  overflow: visible;
  position: relative;
  z-index: 20;
}

.control-row.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.pal-search {
  flex: 1 1 200px;
  min-width: 170px;
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-sub, 0.8125rem);
  &:focus {
    outline: none;
    border-color: var(--main-color);
  }
}

.pal-select {
  min-width: 0;
  max-width: 100%;
  height: 34px;
  padding: 0 0.55rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-sub, 0.8125rem);
  cursor: pointer;
}

.ctrl-btn {
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-sub, 0.8125rem);
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition:
    border-color 0.16s,
    color 0.16s;
  &:hover,
  &.active {
    border-color: var(--main-color);
    color: var(--main-color);
  }
  &.danger:hover {
    border-color: #ef4444;
    color: #ef4444;
  }
}

.popover-wrap {
  position: relative;
}

.popover-panel {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  min-width: 220px;
  padding: 0.7rem 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  z-index: 90;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
  &.right {
    left: auto;
    right: 0;
  }
}

.pop-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: var(--pal-fs-xs, 0.75rem);
  color: var(--main-font-second-color);
  .pal-select {
    width: 100%;
  }
}

.pop-check {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: var(--pal-fs-sub, 0.8125rem);
  color: var(--main-font-color);
  cursor: pointer;
}

.pop-item {
  width: 100%;
  text-align: left;
  padding: 0.4rem 0.55rem;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--main-font-color);
  font-size: var(--pal-fs-sub, 0.8125rem);
  cursor: pointer;
  &:hover {
    background: var(--main-color-bg);
    color: var(--main-color);
  }
}
</style>
