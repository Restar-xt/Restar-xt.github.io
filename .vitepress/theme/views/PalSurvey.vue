<!-- 全景环带（PAL）文献分析独立主视图 (PAL Scientific Survey) -->
<template>
  <div class="pal-survey-page">
    <!-- [1] 紧凑顶部栏头 -->
    <header class="survey-header s-card">
      <div class="header-main">
        <h1 class="page-title">{{ t("pal.pageTitle") }}</h1>
        <p class="page-subtitle">
          {{ t("pal.pageSubtitle") }}
          <span v-if="meta?.updatedAt" class="updated-tag">
            · {{ t("pal.updatedAt") }} {{ meta.updatedAt }}
          </span>
          <span v-if="meta" class="review-pill">
            {{ isEn ? "Verified" : "已核对" }} {{ store.papers.filter(isReviewed).length }} / {{ store.papers.length }}
          </span>
        </p>
        <p v-if="meta?.corpusQuery" class="corpus-note">{{ tr(meta.corpusQuery) }}</p>
      </div>
      <div id="pal-header-actions" class="header-actions" />
    </header>

    <div v-if="loading" class="loading-banner s-card">
      {{ isEn ? "Loading PAL scientific survey corpus…" : "正在加载全景环带文献数据库…" }}
    </div>
    <div v-else-if="error" class="error-banner s-card">
      {{ error }}
    </div>

    <template v-else-if="loaded">
      <!-- [1b] 紧凑 KPI 条 -->
      <KpiCards />

      <!-- [2] 全局筛选控制条 -->
      <ControlBar />

      <!-- [3] 脉络 / 阶段导读（仅选中单个阶段或脉络时显示） -->
      <GuideBanner />
      <ActiveFilterBar />

      <!-- [4] 主工作台一级导航 -->
      <nav class="workbench-tabs" role="tablist">
        <button
          v-for="tab in sections"
          :key="tab[0]"
          type="button"
          role="tab"
          class="wb-tab"
          :class="{ active: activeWorkbenchTab === tab[0] }"
          @click="setWbTab(tab[0])"
        >
          {{ tab[isEn ? 2 : 1] }}
          <span v-if="tab[0] === 'papers'" class="tab-badge">{{ filteredPapers.length }}</span>
        </button>
      </nav>

      <!-- 板块 E: 发展脉络（单行平铺子 Tab，无双层下拉与时间回放干扰） -->
      <section v-if="activeWorkbenchTab === 'evolution'" class="section-block">
        <div class="subtab-row">
          <button
            v-for="tab in evoTabs"
            :key="tab.id"
            type="button"
            class="subtab-btn"
            :class="{ active: activeEvolutionTab === tab.id }"
            @click="activeEvolutionTab = tab.id"
          >
            {{ isEn ? tab.en : tab.zh }}
          </button>
        </div>
        <DevScroll v-if="activeEvolutionTab === 'scroll'" />
        <EraSnapshot v-else-if="activeEvolutionTab === 'snapshot'" />
        <RecordEvolution v-else-if="activeEvolutionTab === 'records'" />
        <AdoptionChart v-else-if="activeEvolutionTab === 'adoption'" />
        <PainPointSankey v-else-if="activeEvolutionTab === 'painpoints'" />
        <MainPath v-else-if="activeEvolutionTab === 'mainpath'" />
      </section>

      <!-- 板块 B / C / A -->
      <section
        v-if="['optics', 'themes', 'bibliometrics'].includes(activeWorkbenchTab)"
        class="section-block"
      >
        <!-- 板块 B: 光学指标边界（内置就地对比篮选文条） -->
        <div v-if="activeWorkbenchTab === 'optics'" class="section-block">
          <h2 class="section-title">
            {{ isEn ? "Overall Distribution" : "总体分布" }}
            <span class="count-pill">{{ filteredPapers.length }}</span>
          </h2>
          <div class="charts-grid">
            <ArchBoxplot />
            <CorrParallel />
          </div>

          <div class="compare-picker s-card">
            <div class="picker-head">
              <h2 class="section-title">
                {{ isEn ? "Paper Comparison Basket" : "指定文献光学对比" }}
                <span class="count-pill">{{ selectedIds.length }}/8</span>
              </h2>
              <div class="picker-presets">
                <button type="button" class="mini-action" @click="store.fillRepresentativeSelection()">
                  {{ isEn ? "Fill representative (6)" : "一键填入代表作" }}
                </button>
                <button type="button" class="mini-action" @click="store.fillTopFovSelection()">
                  {{ isEn ? "Top 5 FOV" : "视场 Top 5" }}
                </button>
                <button
                  v-if="selectedIds.length >= 2"
                  type="button"
                  class="mini-action primary"
                  @click="compareOpen = true"
                >
                  {{ isEn ? "Open comparison table" : "打开参数对照表" }}
                </button>
                <button
                  v-if="selectedIds.length"
                  type="button"
                  class="mini-action"
                  @click="store.clearSelected()"
                >
                  {{ isEn ? "Clear" : "清空" }}
                </button>
              </div>
            </div>

            <div class="picker-search-row">
              <div class="picker-input-wrap">
                <input
                  v-model="pickerQuery"
                  type="search"
                  class="picker-input"
                  :disabled="selectedIds.length >= 8"
                  :placeholder="
                    selectedIds.length >= 8
                      ? (isEn ? 'Compare basket full (max 8)' : '对比篮已满（最多 8 篇）')
                      : (isEn ? '+ Search PAL paper by title / author / year to add…' : '+ 搜索标题 / 作者 / 年份，直接加入对比篮…')
                  "
                  @focus="pickerOpen = true"
                  @blur="closePickerLater"
                />
                <ul v-if="pickerOpen && pickerCandidates.length" class="picker-dropdown s-card">
                  <li v-for="p in pickerCandidates" :key="p.id">
                    <button type="button" class="picker-opt" @mousedown.prevent="addFromPicker(p.id)">
                      <span class="opt-year">{{ p.year }}</span>
                      <span class="opt-title">{{ paperTitle(p, isEn, store.vocab) }}</span>
                      <span v-if="p.specs?.fullFov" class="opt-meta">{{ p.specs.fullFov }}°</span>
                    </button>
                  </li>
                </ul>
              </div>
              <div v-if="store.selectedPapers.length" class="picker-chips">
                <button
                  v-for="p in store.selectedPapers"
                  :key="p.id"
                  type="button"
                  class="sel-chip"
                  :title="p.title"
                  @click="store.toggleSelected(p.id)"
                >
                  {{ paperLabel(p) }} ×
                </button>
              </div>
            </div>
          </div>

          <div class="charts-grid">
            <SelectedScatter />
            <PolarFov />
          </div>
        </div>

        <!-- 板块 C: 主题演进与研究空白 -->
        <div v-else-if="activeWorkbenchTab === 'themes'" class="charts-grid themes-grid">
          <ThemeRiver />
          <GapMatrix />
          <TechSankey />
          <Lineage />
        </div>

        <!-- 板块 A: 科学文献计量 -->
        <div v-else-if="activeWorkbenchTab === 'bibliometrics'" class="charts-grid">
          <p class="full-width">{{ isEn ? "These statistics describe the author’s personal collection" : "以下统计仅描述作者个人文献库" }}（n = {{ store.papers.length }}）。</p>
          <Growth />
          <Bradford />
          <Ecosystem />
          <StrategicBurst />
        </div>
      </section>

      <!-- [5] 论文阅读式卡片墙 (D2) -->
      <section v-if="activeWorkbenchTab === 'papers'" ref="wall" class="section-block">
        <div class="wall-header">
          <h2 class="section-title">
            {{ isEn ? "PAL Literature List" : "PAL 文献精读列表" }}
            <span class="count-pill">{{ sortedPapers.length }}</span>
          </h2>
          <div class="wall-controls">
            <button
              v-if="store.filters.threads.length && sortBy !== 'year-asc'"
              type="button"
              class="mini-action"
              @click="sortBy = 'year-asc'"
            >
              {{ isEn ? "Read chronologically" : "按时间正序阅读" }}
            </button>
            <select v-model="sortBy" class="sort-select">
              <option value="year-desc">{{ t("pal.sortYearDesc") }}</option>
              <option value="year-asc">{{ t("pal.sortYearAsc") }}</option>
              <option value="fov-desc">{{ t("pal.sortFovDesc") }}</option>
              <option value="fno-asc">{{ t("pal.sortFnoAsc") }}</option>
            </select>
          </div>
        </div>

        <div v-if="visiblePapers.length" class="cards-list">
          <PalPaperCard v-for="p in visiblePapers" :key="p.id" :paper="p" />
        </div>
        <EmptyState v-else />

        <div v-if="visibleCount < sortedPapers.length" class="load-more-wrap">
          <button type="button" class="load-more-btn" @click="visibleCount += 24">
            {{
              isEn
                ? `Load more (${sortedPapers.length - visibleCount} remaining)`
                : `加载更多（剩余 ${sortedPapers.length - visibleCount} 篇）`
            }}
          </button>
        </div>
      </section>

      <!-- 底部唯一悬浮条：对比篮 (D1) -->
      <div v-if="selectedIds.length && activeWorkbenchTab !== 'optics'" class="floating-compare s-card">
        <strong class="cmp-title">{{ isEn ? "Compare" : "对比篮" }} {{ selectedIds.length }}/8</strong>
        <div class="selection-chips">
          <button
            v-for="p in store.selectedPapers"
            :key="p.id"
            type="button"
            :title="p.title"
            class="cmp-btn"
            @click="store.toggleSelected(p.id)"
          >
            {{ paperLabel(p) }} ×
          </button>
        </div>
        <button
          v-if="activeWorkbenchTab !== 'optics'"
          type="button"
          class="cmp-btn"
          @click="viewOptics"
        >
          {{ isEn ? "View in Optics" : "在光学图中对比" }}
        </button>
        <button
          type="button"
          class="cmp-btn primary"
          :disabled="selectedIds.length < 2"
          @click="compareOpen = true"
        >
          {{ isEn ? "Compare table" : "参数对照表" }}
        </button>
        <button type="button" class="cmp-btn" @click="store.clearSelected()">
          {{ t("pal.compareClear") }}
        </button>
      </div>

      <!-- [6] Compare Modal & Knowledge Drawer -->
      <CompareModal />
      <PaperDrawer />
    </template>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperLabel, isReviewed, paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const {
  loading,
  loaded,
  error,
  meta,
  filteredPapers,
  activeWorkbenchTab,
  activeEvolutionTab,
  sortBy,
  selectedIds,
  sortedPapers,
  compareOpen,
} = storeToRefs(store);

const visibleCount = ref(24);
const pickerQuery = ref("");
const pickerOpen = ref(false);

const evoTabs = [
  { id: "scroll", zh: "发展时间线", en: "Timeline" },
  { id: "snapshot", zh: "阶段对比", en: "Era Comparison" },
  { id: "records", zh: "指标纪录", en: "Records" },
  { id: "adoption", zh: "首现与占比", en: "First & Share" },
  { id: "painpoints", zh: "问题迁移", en: "Pain→Solution" },
  { id: "mainpath", zh: "主发展路径", en: "Main Path" },
];

const sections = [
  ["evolution", "发展脉络", "Evolution"],
  ["optics", "光学指标", "Optics"],
  ["themes", "技术脉络与研究空白", "Themes & Gaps"],
  ["bibliometrics", "文献计量", "Bibliometrics"],
  ["papers", "文献列表", "Papers"],
];

const pickerCandidates = computed(() => {
  const sel = new Set(selectedIds.value);
  const q = pickerQuery.value.trim().toLowerCase();
  return filteredPapers.value
    .filter((p) => !sel.has(p.id))
    .filter((p) => {
      if (!q) return true;
      const authors = (p.authors || []).map((a) => a.name).join(" ").toLowerCase();
      return (
        (p.title || "").toLowerCase().includes(q) ||
        (p.titleZh || "").toLowerCase().includes(q) ||
        authors.includes(q) ||
        String(p.year).includes(q)
      );
    })
    .slice(0, 8);
});

function addFromPicker(id) {
  store.toggleSelected(id);
  pickerQuery.value = "";
  pickerOpen.value = false;
}

function closePickerLater() {
  setTimeout(() => {
    pickerOpen.value = false;
  }, 150);
}

const visiblePapers = computed(() => sortedPapers.value.slice(0, visibleCount.value));

function setWbTab(id) {
  activeWorkbenchTab.value = id;
  store.syncToUrl();
}

function viewOptics() {
  setWbTab("optics");
}

watch(
  () => [activeEvolutionTab.value, sortBy.value],
  () => {
    if (loaded.value) store.syncToUrl();
  },
);

watch(filteredPapers, () => {
  visibleCount.value = 24;
});

onMounted(() => {
  store.init();
});
</script>

<style lang="scss" scoped>
.pal-survey-page {
  --pal-fs-page: 1.45rem;
  --pal-fs-sec: 1.02rem;
  --pal-fs-body: 0.875rem;
  --pal-fs-sub: 0.8125rem;
  --pal-fs-xs: 0.75rem;

  width: 100%;
  max-width: 1320px;
  margin: 0.5rem auto 4.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.05rem;
  font-family: var(--main-font-family);
  font-size: var(--pal-fs-body);
  animation: fade-up 0.4s backwards;

  :deep(:is(button, input, select, summary, table)) {
    font-family: inherit;
  }
}

.survey-header {
  padding: 0.95rem 1.25rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  cursor: default;
  overflow: visible;
  position: relative;
  z-index: 30;

  .page-title {
    margin: 0;
    font-size: var(--pal-fs-page);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }

  .page-subtitle {
    margin: 0.3rem 0 0;
    font-size: var(--pal-fs-sub);
    color: var(--main-font-second-color);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .review-pill {
    font-size: 0.72rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    padding: 0.08rem 0.5rem;
    border-radius: 999px;
    background: var(--main-color-bg);
    color: var(--main-color);
  }

  .corpus-note {
    margin: 0.35rem 0 0;
    font-size: 0.76rem;
    line-height: 1.5;
    color: var(--main-font-second-color);
    opacity: 0.82;
    max-width: 960px;
  }

  .updated-tag {
    font-variant-numeric: tabular-nums;
    opacity: 0.85;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }
}

.loading-banner,
.error-banner {
  padding: 2rem;
  text-align: center;
  color: var(--main-font-second-color);
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.section-title {
  margin: 0;
  font-size: var(--pal-fs-sec);
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.count-pill {
  font-variant-numeric: tabular-nums;
  font-size: var(--pal-fs-xs);
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
}

.workbench-tabs,
.subtab-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.wb-tab,
.subtab-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.42rem 0.9rem;
  border-radius: 9px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-body);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s;

  &:hover {
    border-color: var(--main-color);
  }
  &.active {
    border-color: var(--main-color);
    background: var(--main-color);
    color: #ffffff;
    .tab-badge {
      background: rgba(255, 255, 255, 0.22);
      color: #ffffff;
    }
  }
}

.subtab-btn {
  padding: 0.3rem 0.72rem;
  font-size: var(--pal-fs-sub);
  font-weight: 500;
}

.tab-badge {
  font-size: var(--pal-fs-xs);
  font-variant-numeric: tabular-nums;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
}

.full-width { grid-column: 1 / -1; }
.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.2rem;
  align-items: stretch;

  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
  }
}

.compare-picker {
  padding: 0.8rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  overflow: visible;
  position: relative;
  z-index: 15;
  cursor: default;
}

.picker-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.picker-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.mini-action {
  height: 30px;
  padding: 0 0.65rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-xs);
  font-weight: 600;
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
  &.primary {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #ffffff;
    &:hover {
      opacity: 0.9;
      color: #ffffff;
    }
  }
}

.picker-search-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.picker-input-wrap {
  position: relative;
  flex: 1 1 260px;
  max-width: 420px;
}

.picker-input {
  width: 100%;
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: var(--pal-fs-sub);
  &:focus {
    outline: none;
    border-color: var(--main-color);
  }
}

.picker-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  margin: 0;
  padding: 0.3rem;
  list-style: none;
  max-height: 260px;
  overflow-y: auto;
  z-index: 60;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.2);
}

.picker-opt {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.55rem;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--main-font-color);
  font-size: var(--pal-fs-xs);
  text-align: left;
  cursor: pointer;
  &:hover {
    background: var(--main-color-bg);
    color: var(--main-color);
  }
  .opt-year {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    flex-shrink: 0;
  }
  .opt-title {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .opt-meta {
    font-variant-numeric: tabular-nums;
    color: var(--main-font-second-color);
    flex-shrink: 0;
  }
}

.picker-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.sel-chip {
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--main-color);
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: var(--pal-fs-xs);
  font-weight: 600;
  cursor: pointer;
}

.wall-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;

  .wall-controls {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .sort-select {
    height: 34px;
    padding: 0 0.65rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: var(--pal-fs-sub);
  }
}

.cards-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 0.5rem;
}

.load-more-btn {
  padding: 0.45rem 1.3rem;
  border-radius: 999px;
  border: 1px solid var(--main-color);
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: var(--pal-fs-sub);
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: var(--main-color);
    color: #ffffff;
  }
}

.selection-chips {
  display: flex;
  gap: 0.3rem;
  overflow-x: auto;
}

.floating-compare {
  border: 1px solid var(--main-color);
  max-width: 96vw;
  width: max-content;
  white-space: nowrap;
  position: fixed;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 800;
  padding: 0.5rem 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);

  @media (max-width: 680px) {
    flex-wrap: wrap;
    .selection-chips {
      order: 1;
      width: 100%;
    }
  }

  .cmp-title {
    font-size: var(--pal-fs-sub);
    font-variant-numeric: tabular-nums;
  }

  .cmp-btn {
    padding: 0.26rem 0.68rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: var(--pal-fs-xs);
    font-weight: 600;
    cursor: pointer;
    &.primary {
      background: var(--main-color);
      border-color: var(--main-color);
      color: #ffffff;
      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }
}
</style>
