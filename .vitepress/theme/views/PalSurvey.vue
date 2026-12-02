<!-- 全景环带发展与全面文献分析独立主视图 (PAL Scientific Survey) -->
<template>
  <div class="pal-survey-page">
    <!-- [1] 顶部栏头 -->
    <header class="survey-header s-card">
      <div>
        <h1 class="page-title">{{ t("pal.pageTitle") }}</h1>
        <p class="page-subtitle">{{ t("pal.pageSubtitle") }}</p>
      </div>
      <div v-if="meta?.updatedAt" class="header-meta">
        <span
          >{{ t("pal.updatedAt") }}: <strong>{{ meta.updatedAt }}</strong></span
        >
      </div>
      <div id="pal-header-actions" class="subtab-row" />
    </header>

    <div v-if="loading" class="loading-banner s-card">
      {{ isEn ? "Loading PAL scientific survey corpus…" : "正在加载全景环带文献数据库…" }}
    </div>
    <div v-else-if="error" class="error-banner s-card">
      {{ error }}
    </div>

    <template v-else-if="loaded">
      <!-- [1b] 核心 KPI -->
      <KpiCards />
      <aside v-if="intro" class="survey-note s-card">
        {{
          isEn
            ? "Choose a thread or era → Explore a chart → Open a paper or compare papers"
            : "① 选择脉络或阶段 → ② 在图表中探索 → ③ 查看论文详情或点 ☆ 选择文献"
        }}
        <button @click="dismissIntro">{{ isEn ? "Got it" : "知道了" }}</button>
      </aside>

      <!-- [2] 全局控制条 + 技术脉络导航条 -->
      <ControlBar @show-papers="showPapers" />

      <GuideBanner />
      <nav class="workbench-tabs">
        <button
          v-for="tab in sections"
          :key="tab[0]"
          class="wb-tab"
          :class="{ active: activeWorkbenchTab === tab[0] }"
          @click="setWbTab(tab[0])"
        >
          {{ tab[isEn ? 2 : 1] }} {{ tab[0] === "papers" ? "(" + filteredPapers.length + ")" : "" }}
        </button>
      </nav>
      <section v-if="activeWorkbenchTab === 'evolution'" class="section-block">
        <div class="subtab-row">
          <button
            v-for="g in groups"
            :key="g.ids[0]"
            class="subtab-btn"
            :class="{ active: group === g }"
            @click="activeEvolutionTab = g.ids[0]"
          >
            {{ isEn ? g.en : g.zh }}
          </button>
          <select
            v-model="activeEvolutionTab"
            :aria-label="isEn ? 'Evolution chart' : '发展脉络图表'"
          >
            <option v-for="id in group.ids" :key="id" :value="id">
              {{ isEn ? evoLabels[id].en : evoLabels[id].zh }}
            </option>
          </select>
        </div>
        <TimeReplay v-if="group === groups[0]" />
        <DevScroll v-if="activeEvolutionTab === 'scroll'" />
        <EraSnapshot v-else-if="activeEvolutionTab === 'snapshot'" />
        <AdoptionChart v-else-if="activeEvolutionTab === 'adoption'" />
        <ArchPhylogeny v-else-if="activeEvolutionTab === 'phylogeny'" />
        <PainPointSankey v-else-if="activeEvolutionTab === 'painpoints'" />
        <RecordEvolution v-else-if="activeEvolutionTab === 'records'" />
        <ShiftPanel v-else-if="activeEvolutionTab === 'shifts'" />
        <MainPath v-else-if="activeEvolutionTab === 'mainpath'" />
      </section>

      <section
        v-if="['optics', 'themes', 'bibliometrics'].includes(activeWorkbenchTab)"
        class="section-block"
      >
        <!-- 板块 B: 光学性能边界 -->
        <div v-if="activeWorkbenchTab === 'optics'" class="section-block">
          <label><input type="checkbox" :checked="store.filters.includeBenchmark"
            @change="store.changeFilters({ includeBenchmark: $event.target.checked })" />
            {{ isEn ? "Include fisheye / catadioptric benchmarks" : "含对标（鱼眼 / 折反射）" }}</label>
          <h2 class="section-title">{{ isEn ? "Overall distribution" : "总体分布" }} ({{ filteredPapers.length }})</h2>
          <div class="charts-grid"><ArchBoxplot /><CorrParallel /></div>
          <h2 class="section-title">{{ isEn ? "Selected papers" : "已选文献对比" }} ({{ store.selectedOpticsPapers.length }})</h2>
          <div class="charts-grid"><SelectedScatter /><PolarFov /></div>
        </div>

        <!-- 板块 C: 主题演进与研究空白 -->
        <div v-else-if="activeWorkbenchTab === 'themes'" class="charts-grid">
          <ThemeRiver />
          <GapMatrix />
          <TechSankey />
          <Lineage />
        </div>

        <!-- 板块 A: 科学文献计量 -->
        <div v-else-if="activeWorkbenchTab === 'bibliometrics'" class="charts-grid">
          <Growth />
          <Bradford />
          <Ecosystem />
          <StrategicBurst />
        </div>
      </section>

      <!-- [5] 脉络 / 阶段演进导读横幅 -->

      <div v-if="store.lastFilterChange || store.notice" role="status" class="survey-toast s-card">
        <template v-if="store.notice">{{ store.notice }}</template>
        <template v-else>
          {{ changeLabel }} · {{ filteredPapers.length }} {{ isEn ? "papers" : "篇文献" }}
          <button @click="store.undoFilter()">{{ isEn ? "Undo" : "撤销" }}</button>
          <button @click="showPapers">{{ isEn ? "View papers" : "查看文献" }}</button>
        </template>
        <button
          aria-label="Close"
          @click="
            store.notice = '';
            store.lastFilterChange = null;
          "
        >
          ×
        </button>
      </div>
      <!-- [6] 论文阅读式卡片墙 (D2) -->
      <section v-if="activeWorkbenchTab === 'papers'" ref="wall" class="section-block">
        <div class="wall-header">
          <h2 class="section-title">
            {{ isEn ? "Literature Cards" : "文献精读卡片墙" }}
            <span class="count-pill">{{ sortedPapers.length }}</span>
          </h2>
          <div class="wall-controls">
            <button
              v-if="store.filters.threads.length && sortBy !== 'year-asc'"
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

      <!-- Floating Compare Bar (D1) -->
      <div v-if="selectedIds.length" class="floating-compare s-card">
        <strong>{{ isEn ? "Selected" : "已选文献" }} {{ selectedIds.length }}/12</strong>
        <div class="selection-chips">
          <button v-for="p in store.selectedPapers" :key="p.id" :title="p.title" class="cmp-btn" @click="store.toggleSelected(p.id)">
            {{ paperLabel(p) }} ×
          </button>
        </div>
        <button class="cmp-btn" @click="viewOptics">{{ isEn ? "View optics" : "在光学图中查看" }}</button>
        <button
          type="button"
          class="cmp-btn primary"
          :disabled="selectedIds.length < 2"
          @click="compareOpen = true"
        >
          {{ t("pal.compareOpen") }}
        </button>
        <button type="button" class="cmp-btn" @click="store.clearSelected()">
          {{ t("pal.compareClear") }}
        </button>
      </div>

      <!-- [7] Compare Modal & Knowledge Drawer -->
      <CompareModal />
      <PaperDrawer />
    </template>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { filterFields, paperLabel, usePalSurveyStore } from "@/store/palSurvey.mjs";

const { t, isEn } = useI18n();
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

const evoTabs = [
  { id: "scroll", code: "E1", zh: "发展长卷", en: "Dev Scroll" },
  { id: "snapshot", code: "E2", zh: "代际快照", en: "Era Snapshot" },
  { id: "adoption", code: "E3", zh: "首现与采纳", en: "Adoption" },
  { id: "records", code: "E6", zh: "指标纪录", en: "Records" },
  { id: "painpoints", code: "E5", zh: "痛点迁移", en: "Pain→Solution" },
  { id: "shifts", code: "E7", zh: "多维份额", en: "Multi-Facet" },
  { id: "phylogeny", code: "E4", zh: "结构谱系", en: "Phylogeny" },
  { id: "mainpath", code: "E8", zh: "主发展路径", en: "Main Path" },
];

const sections = [
  ["evolution", "发展脉络", "Evolution"],
  ["optics", "光学性能", "Optics"],
  ["themes", "主题与空白", "Themes & gaps"],
  ["bibliometrics", "文献计量", "Bibliometrics"],
  ["papers", "文献列表", "Papers"],
];
const groups = [
  { zh: "时间线", en: "Timeline", ids: ["scroll", "snapshot", "mainpath"] },
  { zh: "技术演进", en: "Technology", ids: ["adoption", "phylogeny", "painpoints"] },
  { zh: "指标", en: "Metrics", ids: ["records", "shifts"] },
];
const evoLabels = Object.fromEntries(evoTabs.map((tab) => [tab.id, tab]));
const group = computed(
  () => groups.find((g) => g.ids.includes(activeEvolutionTab.value)) || groups[0],
);
const intro = ref(false);
function dismissIntro() {
  intro.value = false;
  try {
    localStorage.setItem("pal-guide-dismissed", "1");
  } catch {}
}
const wall = ref(null);
async function showPapers() {
  setWbTab("papers");
  await nextTick();
  wall.value?.scrollIntoView({ block: "start" });
}
const changeLabel = computed(() => {
  const keys = store.lastFilterChange?.fields || [];
  if (keys.length !== 1) return isEn.value ? "Filters reset" : "已重置筛选";
  const field = keys[0];
  const value = store.filters[field];
  const id = Array.isArray(value) ? value[0] : value;
  const options = field === "eraId" ? store.eras : store.vocab?.[field];
  const item = Array.isArray(options) && options.find((x) => x.id === id);
  const label = item?.label || item?.name;
  const detail =
    field === "parallelBrushIds" && value
      ? value.length
      : label?.[isEn.value ? "en" : "zh"] ||
        (id === true ? (isEn.value ? "On" : "已开启") : id || null);
  return (
    filterFields[field][isEn.value ? 2 : 1] +
    " · " +
    (detail ?? (isEn.value ? "Cleared" : "已清除"))
  );
});
let feedbackTimer;
watch([() => store.lastFilterChange, () => store.notice], () => {
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    store.notice = "";
    store.lastFilterChange = null;
  }, 10000);
});
onBeforeUnmount(() => {
  clearTimeout(feedbackTimer);
  store.notice = "";
  store.lastFilterChange = null;
});
watch([activeEvolutionTab, sortBy], () => store.syncToUrl());
async function viewOptics() {
  setWbTab("optics");
  await nextTick();
  document.querySelector(".workbench-tabs")?.scrollIntoView({ block: "center" });
}
function setWbTab(tab) {
  activeWorkbenchTab.value = tab;
  store.syncToUrl();
}



const visiblePapers = computed(() => sortedPapers.value.slice(0, visibleCount.value));

watch(filteredPapers, () => {
  visibleCount.value = 24;
});

onMounted(() => {
  try {
    intro.value = !localStorage.getItem("pal-guide-dismissed");
  } catch {
    intro.value = true;
  }
  store.init();
});
</script>

<style lang="scss" scoped>
.survey-note,
.survey-toast {
  padding: 1rem;
}
.survey-note button,
.survey-toast button {
  color: var(--main-color);
  cursor: pointer;
  text-align: start;
}
.survey-toast {
  position: fixed;
  z-index: 80;
  bottom: 5rem;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 94vw;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.loading-banner::after {
  content: "";
  display: block;
  margin: 1rem auto;
  height: 3rem;
  border-radius: 0.5rem;
  background: var(--main-card-second-background);
}

.pal-survey-page {
  width: 100%;
  max-width: 1320px;
  margin: 0.75rem auto 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  animation: fade-up 0.45s backwards;
}

.survey-header {
  padding: 1.4rem 1.65rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  cursor: default;

  .page-title {
    margin: 0;
    font-family: var(--font-serif);
    font-size: 1.7rem;
    font-weight: 700;
  }

  .page-subtitle {
    margin: 0.35rem 0 0;
    font-size: 0.9rem;
    color: var(--main-font-second-color);
  }

  .header-meta {
    font-size: 0.8rem;
    font-family: var(--font-mono);
    color: var(--main-font-second-color);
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
  gap: 0.8rem;
}

.section-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
}

.section-title {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.count-pill {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
}

.subtab-row,
.workbench-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.subtab-btn,
.wb-tab {
  padding: 0.34rem 0.72rem;
  border-radius: 9px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.78rem;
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
  }
}

.wb-tab {
  padding: 0.44rem 0.95rem;
  font-size: 0.86rem;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;

  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
  }
}

.wall-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;

  .sort-select {
    height: 34px;
    padding: 0 0.65rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.8rem;
  }
}

.cards-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 0.5rem;
}

.load-more-btn {
  padding: 0.5rem 1.4rem;
  border-radius: 999px;
  border: 1px solid var(--main-color);
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: var(--main-color);
    color: #ffffff;
  }
}

.selection-chips { display: flex; gap: .3rem; overflow-x: auto; }
.floating-compare {
  border: 1px solid #bb963d;
  max-width: 96vw;
  width: max-content;
  white-space: nowrap;
  @media (max-width: 680px) { flex-wrap: wrap; .selection-chips { order: 1; width: 100%; } }
  position: fixed;
  bottom: 1.25rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 800;
  padding: 0.6rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.25);

  .cmp-btn {
    padding: 0.28rem 0.72rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.78rem;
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
