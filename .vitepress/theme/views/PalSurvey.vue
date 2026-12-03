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

        <!-- 板块 C: 主题演进与研究空白（2×2 + 左右对称翼侧导读卡片） -->
        <div v-else-if="activeWorkbenchTab === 'themes'" class="charts-grid winged-grid">
          <ChartWithGuide
            side="left"
            code="C2"
            accent="var(--badge-journal)"
            :lead="isEn ? 'Track how each research thread rises and shifts over time.' : '看各条技术脉络在不同年份的活跃度与兴衰迁移。'"
            :points="isEn ? [
              'Bubble size encodes annual paper count; multi-thread papers count in each.',
              'Click any bubble or stream to lock that thread; click again to clear.',
              'Switch to ThemeRiver to compare top 8 streams smoothly.'
            ] : [
              '气泡大小代表当年文献数；一篇论文可归属多条脉络。',
              '点击任意气泡或河道可锁定筛选，再次点击取消。',
              '可切换河流图观察前 8 条核心脉络的连续演变。'
            ]"
            :tip="isEn ? 'Recent two years may have partial indexing coverage.' : '注：最近两年收录尚在持续更新中；浅色行保留原基数。'"
          >
            <ThemeRiver />
          </ChartWithGuide>

          <ChartWithGuide
            side="right"
            code="C3"
            accent="var(--accent-color)"
            :lead="isEn ? 'Spot under-explored combinations via Observed vs Expected counts.' : '通过观测值 O 与期望值 E 的残差识别潜在研究空白。'"
            :points="isEn ? [
              'Numbers show papers matching both row and column criteria.',
              'Red dashed GAP marks O = 0 with E ≥ 5 (requires n ≥ 30).',
              'Click any populated cell to cross-filter both dimensions.'
            ] : [
              '格内数字表示同时满足行、列条件的文献数量。',
              '红虚线 GAP 表示 O = 0 且期望 E ≥ 5（需 n ≥ 30）。',
              '点击有文献的格子可双向联动筛选，再点取消。'
            ]"
            :tip="isEn ? '× denotes physically infeasible pairs; dot means sparse sample.' : '注：× 表示物理不可行组合，· 表示样本稀疏暂不判为空白。'"
          >
            <GapMatrix />
          </ChartWithGuide>

          <ChartWithGuide
            side="left"
            code="C1"
            accent="var(--badge-conference)"
            :lead="isEn ? 'Trace macro flow from Era → Architecture → Thread → Application.' : '从宏观视角追踪阶段、结构、脉络到应用场景的演化流向。'"
            :points="isEn ? [
              'Every paper carries total weight 1 across each column (no over-counting).',
              'Hover a node or band to highlight connected upstream/downstream paths.',
              'Click any node to filter the entire workbench.'
            ] : [
              '每篇文献在各列总流量恒为 1，避免多标签重复放大。',
              '悬停任意节点或连线可高亮其上下游完整技术路径。',
              '点击节点即可全局联动筛选对应文献。'
            ]"
            :tip="isEn ? 'Band thickness reflects share of corpus moving along that route.' : '提示：连线越粗，表示沿该技术路线演进的文献占比越高。'"
          >
            <TechSankey />
          </ChartWithGuide>

          <ChartWithGuide
            side="right"
            code="C4"
            accent="var(--badge-patent)"
            :lead="isEn ? 'Follow explicit extends / solves technical lineage across years.' : '沿时间轴查看文献间显式的继承（extends）与解决（solves）脉络。'"
            :points="isEn ? [
              'Horizontal position follows publication year; colors encode architecture.',
              'Green arrows indicate solves links; gray arrows indicate extends links.',
              'Drag/zoom to explore, and click any node to open its detail drawer.'
            ] : [
              '横轴按发表年份排布，节点颜色对应光学结构类型。',
              '绿色箭头表示解决痛点（solves），灰色表示继承改进（extends）。',
              '支持缩放拖拽，点击任意节点打开右侧精读详情抽屉。'
            ]"
            :tip="isEn ? 'Hover edges to read concise evolution notes between two papers.' : '提示：悬停连线可查看两篇文献间的具体演进关系说明。'"
          >
            <Lineage />
          </ChartWithGuide>
        </div>

        <!-- 板块 A: 科学文献计量（2×2 + 左右对称翼侧导读卡片） -->
        <div v-else-if="activeWorkbenchTab === 'bibliometrics'" class="charts-grid winged-grid">
          <p class="full-width corpus-disclaimer">
            {{ isEn ? "Note: Bibliometric statistics describe this curated personal PAL collection" : "说明：以下文献计量统计基于本个人精校 PAL 文献库" }}（n = {{ store.papers.length }}）。
          </p>

          <ChartWithGuide
            side="left"
            code="A1"
            accent="var(--badge-journal)"
            :lead="isEn ? 'Measure field maturity via annual output & cumulative growth fits.' : '从年度发文柱状与累计生长曲线判断 PAL 领域的发展阶段。'"
            :points="isEn ? [
              'Switch grouping by Architecture, Venue Type, or Research Paradigm.',
              'Compares Exponential vs Logistic S-curve using R² and AIC.',
              'Toggle JS Periodization to inspect structural shift peaks across eras.'
            ] : [
              '可按结构类型、文献类型或研究范式切换堆叠维度。',
              '自动拟合指数与 Logistic 曲线，并用 R² / AIC 择优。',
              '开启 JSD 分期依据可查看 3 年滑动窗口的突变峰值。'
            ]"
            :tip="isEn ? 'Fitting stops at the last complete year to avoid end-year truncation bias.' : '注：拟合截至最后一个完整年份，避免近期收录不全造成偏差。'"
          >
            <Growth />
          </ChartWithGuide>

          <ChartWithGuide
            side="right"
            code="A2"
            accent="var(--accent-color)"
            :lead="isEn ? 'Identify core journals and conferences via Bradford’s Law.' : '依据布拉德福定律定位 PAL 领域的核心发表期刊与会议。'"
            :points="isEn ? [
              'Ranks normalized journals/proceedings by article count (theses excluded).',
              'Splits cumulative papers into equal thirds: Core, Related, Peripheral.',
              'Use Table View to inspect exact counts and zone boundaries.'
            ] : [
              '仅统计期刊与会议论文，按归一化刊名降序排列。',
              '按累计发文量三等分划出核心区、相关区与外围区。',
              '点击右上角“数据表”可查看完整刊物清单与占比。'
            ]"
            :tip="isEn ? 'Orange bars highlight the high-concentration Core publishing venues.' : '提示：橙色柱体即承载前 1/3 文献量的高集中度核心刊物。'"
          >
            <Bradford />
          </ChartWithGuide>

          <ChartWithGuide
            side="left"
            code="A3"
            accent="var(--badge-conference)"
            :lead="isEn ? 'Explore key research groups, active spans, and collaboration clusters.' : '观察核心作者与机构的活跃时间跨度及团队合作社群。'"
            :points="isEn ? [
              'Toggle between Authors and Institutions for macro vs micro views.',
              'Lifecycle view shows active start/end years with annual bubble sizes.',
              'Network view applies Louvain clustering (hides isolated degree < 2 nodes).'
            ] : [
              '支持在“作者”与“机构”两个粒度之间自由切换。',
              '生命周期视图展示 Top 15 活跃起止年份与年度产出气泡。',
              '合作网络采用 Louvain 社群聚类（自动隐藏度 < 2 孤立点）。'
            ]"
            :tip="isEn ? 'Network view supports pan/zoom to inspect dense co-author cliques.' : '提示：合作网络视图支持鼠标缩放与拖拽查看紧密合作组。'"
          >
            <Ecosystem />
          </ChartWithGuide>

          <ChartWithGuide
            side="right"
            code="A4"
            accent="var(--badge-patent)"
            :lead="isEn ? 'Map theme maturity (Callon) and emerging hot-spots (Kleinberg).' : '识别成熟核心主题（战略坐标）与阶段性突现热点（突现词）。'"
            :points="isEn ? [
              'Callon X-axis = Centrality (external links); Y-axis = Density (internal cohesion).',
              'Top-right = Motor themes; bottom-right = Basic; top-left = Niche.',
              'Burst view detects sudden keyword surges (CiteSpace-style Kleinberg).'
            ] : [
              '战略图横轴为向心度（外部关联），纵轴为密度（内部成熟度）。',
              '右上为核心驱动主题，右下为基础主题，左上为专业细分方向。',
              '切换“突现词时间轴”可查看各时期突发兴起的关键词。'
            ]"
            :tip="isEn ? 'Click a cluster or burst term to filter matching papers.' : '提示：点击任意聚类气泡或突现词条可直接联动筛选对应文献。'"
          >
            <StrategicBurst />
          </ChartWithGuide>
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
import ChartWithGuide from "@/components/PalSurvey/common/ChartWithGuide.vue";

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

.full-width { grid-column: 1 / -1; }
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

  &.winged-grid {
    @media (min-width: 1360px) {
      width: min(1720px, calc(100vw - 2.4rem));
      margin-left: 50%;
      transform: translateX(-50%);
      gap: 1.25rem 1.35rem;
    }
  }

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
    color: var(--badge-text);
    &:hover {
      opacity: 0.9;
      color: var(--badge-text);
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
