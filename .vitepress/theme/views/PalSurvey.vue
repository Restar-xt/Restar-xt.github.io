<!-- 全景环带（PAL）文献分析独立主视图 (PAL Scientific Survey) -->
<template>
  <div class="pal-survey-page" :class="{ 'has-compare-bar': selectedIds.length > 0 }">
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
            <template v-if="store.allReviewed">
              {{ isEn ? "All entries human-verified" : "全部条目已人工核对" }}
            </template>
            <template v-else>
              {{ isEn ? "Verified" : "已核对" }} {{ store.papers.filter(isReviewed).length }} /
              {{ store.papers.length }}
            </template>
          </span>
        </p>
        <details v-if="meta?.corpusQuery" class="corpus-note">
          <summary>{{ isEn ? "Collection & methods" : "收录与方法说明" }}</summary>
          <p>{{ tr(meta.corpusQuery) }}</p>
          <p>
            {{
              isEn
                ? "Eras are curated historical intervals, not statistically inferred boundaries."
                : "阶段采用人工历史分期，不代表统计推断的突变边界。"
            }}
          </p>
        </details>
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
        <template v-if="activeEvolutionTab === 'scroll'">
          <DevScroll />
          <Lineage />
        </template>
        <EraSnapshot v-else-if="activeEvolutionTab === 'snapshot'" />
        <RecordEvolution v-else-if="activeEvolutionTab === 'records'" />
      </section>

      <!-- 板块 B / C / D -->
      <section
        v-if="['optics', 'themes', 'bibliometrics'].includes(activeWorkbenchTab)"
        class="section-block"
      >
        <!-- 板块 B: 光学指标边界（内置就地对比篮选文条） -->
        <div v-if="activeWorkbenchTab === 'optics'" class="section-block">
          <h2 class="section-title">
            {{ isEn ? "Overall Distribution" : "总体分布" }}
            <span class="count-pill">{{ opticsFilteredPapers.length }}</span>
          </h2>
          <div class="charts-grid">
            <ArchBoxplot />
            <CorrParallel />
          </div>

          <div ref="pickerAnchor">
            <OpticsComparePicker />
          </div>

          <div class="charts-grid">
            <SelectedScatter />
            <PolarFov />
          </div>
          <RepresentativeTable />
        </div>

        <div v-else-if="activeWorkbenchTab === 'themes'" class="section-block">
          <ThemesDeck />
        </div>

        <div v-else-if="activeWorkbenchTab === 'bibliometrics'" class="section-block">
          <BibliometricsDeck />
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
            <select v-model="sortBy" class="sort-select">
              <option value="year-desc">{{ t("pal.sortYearDesc") }}</option>
              <option value="year-asc">
                {{ isEn ? "Chronological (oldest first)" : "按时间正序阅读（由早到晚）" }}
              </option>
              <option value="venue">
                {{ isEn ? "Group by venue" : "按来源（期刊/会议）分组" }}
              </option>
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

      <!-- 全局提示 toast -->
      <div v-if="store.notice" class="pal-toast s-card" role="status">
        <span>{{ store.notice }}</span>
        <button type="button" class="toast-x" @click="store.notice = ''">✕</button>
      </div>

      <!-- 底部唯一悬浮条：对比篮 -->
      <div v-if="selectedIds.length" class="floating-compare s-card">
        <strong class="cmp-title">
          {{ isEn ? "Compare" : "对比篮" }} {{ selectedIds.length }}/{{ MAX_SELECTED }}
        </strong>
        <button
          type="button"
          class="cmp-btn primary"
          :disabled="selectedIds.length < 2"
          :title="
            selectedIds.length < 2
              ? isEn
                ? 'Select at least 2 papers'
                : '至少选择 2 篇'
              : ''
          "
          @click="compareOpen = true"
        >
          {{ isEn ? "Compare table" : "参数对照表" }}
          <small v-if="selectedIds.length < 2" class="cmp-min-hint">
            ({{ isEn ? "≥2" : "至少 2 篇" }})
          </small>
        </button>
        <button type="button" class="cmp-btn" @click="openCompareManager">
          {{ isEn ? "Manage basket" : "展开管理" }}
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
import { isReviewed, MAX_SELECTED, usePalSurveyStore } from "@/store/palSurvey.mjs";

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const {
  loading,
  loaded,
  error,
  meta,
  filteredPapers,
  opticsFilteredPapers,
  activeWorkbenchTab,
  activeEvolutionTab,
  sortBy,
  selectedIds,
  sortedPapers,
  compareOpen,
} = storeToRefs(store);

const visibleCount = ref(24);
const pickerAnchor = ref(null);
const evoTabs = [
  { id: "scroll", zh: "发展时间线", en: "Timeline" },
  { id: "snapshot", zh: "阶段对比", en: "Era Comparison" },
  { id: "records", zh: "指标纪录", en: "Records" },
];

const sections = [
  ["evolution", "发展脉络", "Evolution"],
  ["optics", "光学指标", "Optics"],
  ["themes", "技术脉络", "Technology Threads"],
  ["bibliometrics", "文献计量", "Bibliometrics"],
  ["papers", "文献列表", "Papers"],
];

const visiblePapers = computed(() => sortedPapers.value.slice(0, visibleCount.value));

function setWbTab(id) {
  if (activeWorkbenchTab.value === id) return;
  activeWorkbenchTab.value = id;
  store.syncToUrl({ push: true });
}

function openCompareManager() {
  if (activeWorkbenchTab.value !== "optics") {
    setWbTab("optics");
  }
  store.pickerOpen = true;
  nextTick(() => {
    pickerAnchor.value?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

function onPopState() {
  if (loaded.value) store.restoreFromUrl();
}

let noticeTimer = null;
watch(
  () => store.notice,
  (val) => {
    if (noticeTimer) clearTimeout(noticeTimer);
    if (val) {
      noticeTimer = setTimeout(() => {
        store.notice = "";
      }, 3600);
    }
  },
);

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
  window.addEventListener("popstate", onPopState);
});

onBeforeUnmount(() => {
  window.removeEventListener("popstate", onPopState);
  if (noticeTimer) clearTimeout(noticeTimer);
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

  &.has-compare-bar {
    padding-bottom: 4.5rem;
  }
}

.pal-toast {
  position: fixed;
  bottom: 4.75rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 850;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.45rem 0.85rem;
  border: 1px solid var(--main-color);
  font-size: 0.78rem;
  font-weight: 600;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22);

  .toast-x {
    border: none;
    background: transparent;
    color: var(--main-font-second-color);
    cursor: pointer;
    padding: 0;
  }
}

.cmp-min-hint {
  font-weight: 500;
  opacity: 0.85;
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

.sources-panel,
.relations-panel {
  min-width: 0;
  summary {
    cursor: pointer;
    padding: 0.7rem 0;
    font-weight: 600;
  }
}
.section-block {
  min-width: 0;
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
    color: var(--badge-text);
    .tab-badge {
      background: rgba(255, 255, 255, 0.22);
      color: var(--badge-text);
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

.full-width {
  grid-column: 1 / -1;
}
.corpus-disclaimer {
  margin: 0;
  padding: 0.48rem 0.85rem;
  border-radius: 9px;
  background: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  font-size: 0.78rem;
  color: var(--main-font-second-color);
}
.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.2rem;
  align-items: stretch;

  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
  }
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
    color: var(--badge-text);
    &:hover {
      opacity: 0.9;
      color: var(--badge-text);
    }
  }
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
    color: var(--badge-text);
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
      color: var(--badge-text);
      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }
}
</style>
