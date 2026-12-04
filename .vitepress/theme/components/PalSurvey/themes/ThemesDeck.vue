<!-- 技术脉络板块 2×2+1 布局（C1–C4 格内上方读图指南 + C5 通栏右侧翼卡，实时计算结论） -->
<template>
  <div class="themes-deck">
    <div class="themes-grid">
      <ChartWithGuide
        code="C1"
        stacked
        accent="#1f5f9e"
        :guide-title="
          isEn
            ? 'Annual thread counts across bubble matrix, ThemeRiver, and annual share views'
            : '各技术脉络年度文献数（气泡图 / 河流图 / 年度占比）'
        "
        :guide-points="c1Guide"
        :conclusions="c1Conclusions"
      >
        <ThemeRiver />
      </ChartWithGuide>

      <ChartWithGuide
        code="C2"
        stacked
        accent="#1b9e77"
        :guide-title="
          isEn
            ? 'Active year range (first to latest), median year, and recent 5-year share'
            : '脉络首次至最近出现年份区间、中位年份与近 5 年活跃度'
        "
        :guide-points="c2Guide"
        :conclusions="c2Conclusions"
      >
        <ThreadLifespan />
      </ChartWithGuide>

      <ChartWithGuide
        code="C3"
        stacked
        accent="#7570b3"
        :guide-title="
          isEn
            ? 'Lower-triangle thread co-occurrence matrix (Jaccard strength vs raw counts)'
            : '技术脉络下三角共现矩阵（Jaccard 关联强度与共现文献数）'
        "
        :guide-points="c3Guide"
        :conclusions="c3Conclusions"
      >
        <ThreadCooccur />
      </ChartWithGuide>

      <ChartWithGuide
        code="C4"
        stacked
        accent="#d95f02"
        :guide-title="
          isEn
            ? 'Observed vs expected counts and standardized residuals across cross dimensions'
            : '多维交叉组合的观测值 O、期望值 E 与潜在研究空白（GAP）'
        "
        :guide-points="c4Guide"
        :conclusions="c4Conclusions"
      >
        <GapMatrix v-model="gapPreset" />
      </ChartWithGuide>
    </div>

    <ChartWithGuide
      code="C5"
      side="right"
      accent="#0891b2"
      :guide-title="
        isEn
          ? 'Four-column equal-weight flow from Era to Architecture, Thread, and Application'
          : '阶段 → 结构类型 → 技术脉络 → 应用场景 四列等权技术路线流向'
      "
      :guide-points="c5Guide"
      :conclusions="c5Conclusions"
    >
      <TechSankey />
    </ChartWithGuide>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import {
  computeResearchGapMatrix,
  computeTechSankey,
  computeThreadCooccurrence,
  computeThreadLifespan,
} from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab, meta } = storeToRefs(store);

const gapPreset = ref("arch-spec");
const lastComplete = computed(() => meta.value?.lastCompleteYear ?? new Date().getFullYear() - 1);

const threadList = computed(() => vocab.value?.threads || []);
const threadName = (id) => {
  const item = threadList.value.find((t) => t.id === id);
  return item ? tr(item.label) : id;
};

// Pool ignoring single-thread / thread-pair lock so C1-C3 conclusions match chart pools
const threadPool = computed(() =>
  filterPapers(store.papers, { ...store.filters, threads: [], threadPair: null }, eras.value),
);

// --- C1 Guide & Live Conclusions ---
const c1Guide = computed(() =>
  isEn.value
    ? [
        "Bubble matrix: rows = threads, columns = years, bubble size = annual papers; click a bubble to filter by that thread.",
        "ThemeRiver shows only the top 8 threads by paper count; bandwidth = annual count. Use the bubble view for all threads.",
        "Annual share = thread papers / annual total; breaks when a year has < 3 papers. Multi-label shares can sum above 100%.",
      ]
    : [
        "气泡图：行 = 技术脉络，列 = 年份，气泡大小 = 当年含该脉络的文献数；点击气泡按该技术脉络筛选。",
        "河流图只显示文献数前 8 条脉络，带宽 = 当年文献数；其余脉络请看气泡图。",
        "年度占比 = 当年含该脉络的文献数 / 当年文献总数；当年不足 3 篇时曲线断开。一篇文献可有多条脉络，所以同一年的占比之和可以超过 100%。",
      ],
);

const c1Conclusions = computed(() => {
  const papers = threadPool.value;
  const threads = threadList.value;
  if (!papers.length || !threads.length) return [];
  const total = papers.length;
  const lc = lastComplete.value;
  const rStart = lc - 4;
  const pStart = lc - 9;
  const pEnd = lc - 5;

  const stats = threads.map((t) => {
    const matching = papers.filter((p) => p.threads?.includes(t.id));
    const recent = matching.filter((p) => p.year >= rStart && p.year <= lc).length;
    const prev = matching.filter((p) => p.year >= pStart && p.year <= pEnd).length;
    return { id: t.id, count: matching.length, recent, prev, diff: recent - prev };
  });

  const top = [...stats].sort((a, b) => b.count - a.count)[0];
  const fastest = [...stats].sort((a, b) => b.diff - a.diff || b.recent - a.recent)[0];
  const activeInLast = threads.filter((t) =>
    papers.some((p) => p.year === lc && p.threads?.includes(t.id)),
  ).length;

  const pct = top ? Math.round((top.count / total) * 100) : 0;
  return isEn.value
    ? [
        top && top.count > 0
          ? `Largest thread: ${threadName(top.id)} (${top.count} papers, ${pct}% of scope).`
          : "No thread tags in current scope.",
        fastest && fastest.diff > 0
          ? `Biggest 5-year gain (${rStart}–${lc} vs ${pStart}–${pEnd}): ${threadName(fastest.id)} (${fastest.recent} vs ${fastest.prev}).`
          : `No thread increased in ${rStart}–${lc} vs ${pStart}–${pEnd}.`,
        `Active threads in latest complete year (${lc}): ${activeInLast} of ${threads.length}.`,
      ]
    : [
        top && top.count > 0
          ? `文献数最多的脉络：${threadName(top.id)}（${top.count} 篇，占 ${pct}%）。`
          : "当前筛选范围内无脉络标签。",
        fastest && fastest.diff > 0
          ? `近 5 个完整年份（${rStart}–${lc}）较前 5 年（${pStart}–${pEnd}）增长最多：${threadName(fastest.id)}（${fastest.recent} 篇 vs ${fastest.prev} 篇）。`
          : `近 5 个完整年份（${rStart}–${lc}）较前 5 年无净增长脉络。`,
        `最近一个完整年份（${lc}）出现的脉络数：${activeInLast} / ${threads.length} 条。`,
      ];
});

// --- C2 Guide & Live Conclusions ---
const c2Guide = computed(() =>
  isEn.value
    ? [
        "Horizontal bar = first to latest appearance year; dot = median year (further right means newer overall).",
        "Dot size = paper count; threads with n < 3 are muted because short spans reflect small samples rather than narrow focus.",
        "Right percentage = share of papers published in the last 5 complete years, separating active threads from dormant ones.",
      ]
    : [
        "横线 = 该脉络从首次到最近一次出现的年份范围；圆点 = 中位年份，越靠右说明该脉络的文献整体越晚。",
        "圆点大小 = 文献数；n < 3 的脉络用浅色显示，区间短只说明样本少，不代表研究集中。",
        "右侧百分比 = 近 5 个完整年份的文献占该脉络全部文献的比例，用来区分仍在活跃的脉络和近年已无新文献的脉络。",
      ],
);

const lifespan = computed(() =>
  computeThreadLifespan(
    threadPool.value,
    threadList.value.map((t) => t.id),
    lastComplete.value,
  ),
);

const c2Conclusions = computed(() => {
  const rows = lifespan.value.rows.filter((r) => r.n > 0);
  if (!rows.length) return [];
  const latestMed = [...rows].sort((a, b) => b.medianYear - a.medianYear || b.n - a.n)[0];
  const topRecent = [...rows].sort((a, b) => b.recentShare - a.recentShare || b.n - a.n)[0];
  const dormant = rows.filter((r) => r.recentCount === 0);
  const dormantText = dormant.length
    ? dormant.map((r) => threadName(r.id)).join(isEn.value ? ", " : "、")
    : isEn.value
      ? "None"
      : "无";

  return isEn.value
    ? [
        `Latest median year: ${threadName(latestMed.id)} (${latestMed.medianYear}, n = ${latestMed.n}).`,
        `Highest recent 5-year share: ${threadName(topRecent.id)} (${topRecent.recentShare}%).`,
        `No new papers in last 5 complete years: ${dormantText}.`,
      ]
    : [
        `中位年份最晚的脉络：${threadName(latestMed.id)}（${latestMed.medianYear}，n = ${latestMed.n}）。`,
        `近 5 年占比最高：${threadName(topRecent.id)}（${topRecent.recentShare}%）。`,
        `近 5 个完整年份无新文献的脉络：${dormantText}。`,
      ];
});

// --- C3 Guide & Live Conclusions ---
const c3Guide = computed(() =>
  isEn.value
    ? [
        "Rows and columns are technology threads; diagonal = single-thread papers, off-diagonal = papers carrying both threads.",
        "Default color = Jaccard index (intersection / union), preventing large threads from dominating every pair; switchable to raw counts.",
        "Cells with co-occurrence < 2 show numbers only without shading.",
        "Click any off-diagonal cell to filter papers containing both threads and inspect how they combine.",
      ]
    : [
        "行和列都是技术脉络；对角格数字 = 该脉络文献数，其他格数字 = 同时属于两条脉络的文献数。",
        "默认颜色 = Jaccard 系数（共同文献数 / 两条脉络文献并集数），避免大脉络和所有脉络都显得关联很强；可切换为原始共现数。",
        "共现数 < 2 的格子只显示数字、不着色。",
        "点击格子可筛选同时属于两条脉络的文献，在文献列表中查看具体组合方式。",
      ],
);

const cooc = computed(() =>
  computeThreadCooccurrence(
    threadPool.value,
    threadList.value.map((t) => t.id),
  ),
);

const c3Conclusions = computed(() => {
  const { topCooccur, topJaccard, mostIsolated } = cooc.value;
  if (!topCooccur && !mostIsolated) return [];
  const out = [];
  if (topCooccur) {
    out.push(
      isEn.value
        ? `Most co-occurring pair: ${threadName(topCooccur.rowId)} + ${threadName(topCooccur.colId)} (${topCooccur.count} papers).`
        : `共现文献最多的两条脉络：${threadName(topCooccur.rowId)} + ${threadName(topCooccur.colId)}（${topCooccur.count} 篇）。`,
    );
  }
  if (topJaccard) {
    out.push(
      isEn.value
        ? `Highest Jaccard pair (n ≥ 2): ${threadName(topJaccard.rowId)} + ${threadName(topJaccard.colId)} (J = ${topJaccard.jaccard.toFixed(2)}).`
        : `Jaccard 最高的组合（共现 ≥ 2）：${threadName(topJaccard.rowId)} + ${threadName(topJaccard.colId)}（J = ${topJaccard.jaccard.toFixed(2)}）。`,
    );
  }
  if (mostIsolated) {
    out.push(
      isEn.value
        ? `Least co-occurring thread: ${threadName(mostIsolated.id)} (avg Jaccard ${mostIsolated.avgJaccard.toFixed(2)}).`
        : `与其他脉络共现最少的脉络：${threadName(mostIsolated.id)}（平均 Jaccard ${mostIsolated.avgJaccard.toFixed(2)}）。`,
    );
  }
  return out;
});

// --- C4 Guide & Live Conclusions ---
const c4Guide = computed(() =>
  isEn.value
    ? [
        "Use the top-right selector to switch dimensions: Architecture × Spectrum, Thread × Application, Thread × Design Challenge, or Athermal × Spectrum.",
        "Cell number = observed count O; E = row total × column total / grand total. Darker blue = larger positive standardized residual.",
        "Red GAP = O = 0, E ≥ 5 and n ≥ 30 (potential research gap); dot = sparse sample; × = physically infeasible.",
        "Includes AI draft tags for exploratory guidance; click any populated cell to filter matching papers.",
      ]
    : [
        "右上角下拉切换行列维度：结构类型 × 工作波段、技术脉络 × 应用场景、技术脉络 × 设计难点、无热化方法 × 波段。",
        "格内数字 = 观测文献数 O；E = 行合计 × 列合计 / 标签组合总数，即按行列总量估计应有的文献数。蓝色深浅 = 标准化残差，越深表示比期望多得越多。",
        "红色 GAP = O = 0、E ≥ 5 且 n ≥ 30，即按总量本应有文献却没有，是潜在研究空白；点 = 样本不足，无法判断；× = 物理上不可行的组合。",
        "分类含 AI 草稿标签，结果只作探索线索；点击格子可筛选对应文献。",
      ],
);

const GAP_PRESETS = {
  "arch-spec": {
    rowField: "architecture",
    rowVocab: "architectures",
    colField: "spectrum",
    colVocab: "spectrum",
  },
  "thread-app": {
    rowField: "threads",
    rowVocab: "threads",
    colField: "applications",
    colVocab: "applications",
  },
  "thread-pain": {
    rowField: "threads",
    rowVocab: "threads",
    colField: "painPoints",
    colVocab: "painPoints",
  },
  "athermal-spec": {
    rowField: "athermalMethod",
    rowVocab: "athermalMethods",
    colField: "spectrum",
    colVocab: "spectrum",
  },
};

const c4Conclusions = computed(() => {
  const cfg = GAP_PRESETS[gapPreset.value] || GAP_PRESETS["arch-spec"];
  const rowItems = vocab.value?.[cfg.rowVocab] || [];
  const colItems = vocab.value?.[cfg.colVocab] || [];
  if (!rowItems.length || !colItems.length) return [];
  const pool = filterPapers(
    store.papers,
    { ...store.filters, [cfg.rowVocab]: [], [cfg.colVocab]: [] },
    eras.value,
  );
  const inf = vocab.value?.infeasiblePairs?.[`${cfg.rowField}:${cfg.colField}`] || [];
  const mat = computeResearchGapMatrix(
    pool,
    cfg.rowField,
    cfg.colField,
    rowItems.map((x) => x.id),
    colItems.map((x) => x.id),
    inf,
  );
  if (!mat.cells.length) return [];

  const rName = (i) => tr(rowItems[i]?.short || rowItems[i]?.label);
  const cName = (i) => tr(colItems[i]?.short || colItems[i]?.label);

  const present = mat.cells.filter((c) => c.status === "present" && c.residual != null);
  const topRes = [...present].sort((a, b) => b.residual - a.residual)[0];
  const gaps = mat.cells.filter((c) => c.status === "gap");
  const insuff = mat.cells.filter((c) => c.status === "insufficient").length;
  const insuffPct = Math.round((insuff / mat.cells.length) * 100);

  const gapSummary = gaps.length
    ? gaps
        .slice(0, 3)
        .map((g) => `${rName(g.rowIndex)}×${cName(g.colIndex)}`)
        .join(isEn.value ? ", " : "、") + (gaps.length > 3 ? "…" : "")
    : isEn.value
      ? "None"
      : "无";

  return isEn.value
    ? [
        topRes
          ? `Largest positive residual: ${rName(topRes.rowIndex)} × ${cName(topRes.colIndex)} (O = ${topRes.observed}, E = ${topRes.expected}).`
          : "No populated cells in current preset.",
        `Potential GAPs (${gaps.length}): ${gapSummary}.`,
        `Sparse / insufficient cells: ${insuff}/${mat.cells.length} (${insuffPct}%).`,
      ]
    : [
        topRes
          ? `残差最大的组合：${rName(topRes.rowIndex)} × ${cName(topRes.colIndex)}（O = ${topRes.observed}，E = ${topRes.expected}）。`
          : "当前预设下暂无有效观测组合。",
        `当前预设下 GAP 数量：${gaps.length} 个（${gapSummary}）。`,
        `样本不足格子占比：${insuffPct}%（${insuff}/${mat.cells.length}）。`,
      ];
});

// --- C5 Guide & Live Conclusions ---
const c5Guide = computed(() =>
  isEn.value
    ? [
        "Four columns from left to right: Era, Architecture, Technology Thread, and Application; link width = paper flow.",
        "Multi-label papers split weight equally so each paper sums to 1 per column (flows may be fractional, e.g. 0.5).",
        "Read left-to-right to see which structures and threads emerged in an era; read right-to-left to see which threads serve an application.",
        "Hover a link to inspect exact paper flow; click any node to cross-filter the entire page.",
      ]
    : [
        "四列从左到右依次为阶段、结构类型、技术脉络、应用场景；带宽 = 文献数。",
        "一篇文献有多个标签时权重平分，每篇在每一列合计为 1，所以带宽可能是小数（如 0.5 篇）。",
        "从左往右读：某一阶段主要采用哪些结构类型、发展了哪些技术脉络；从右往左读：某一应用场景依赖哪些技术脉络。",
        "悬停连线查看两节点之间的文献数；点击节点按该节点筛选，全页联动。",
      ],
);

const sankeyData = computed(() =>
  computeTechSankey(
    filteredCorePapers.value.filter((p) => p.architecture !== "n/a"),
    eras.value,
  ),
);

function sankeyNodeLabel(raw) {
  const [kind, id] = String(raw).split(":");
  if (kind === "era") {
    const e = eras.value.find((x) => x.id === id);
    return e ? tr(e.name) : id;
  }
  if (kind === "thread" && id === "unspecified") return isEn.value ? "Unspecified" : "未标注脉络";
  const groupMap = { arch: "architectures", thread: "threads", app: "applications" };
  const item = vocab.value?.[groupMap[kind]]?.find((x) => x.id === id);
  return item ? tr(item.short || item.label) : id;
}

const c5Conclusions = computed(() => {
  const links = sankeyData.value.links;
  if (!links.length) return [];
  const topEraArch = links
    .filter((l) => l.source.startsWith("era:") && l.target.startsWith("arch:"))
    .sort((a, b) => b.value - a.value)[0];
  const topThreadApp = links
    .filter((l) => l.source.startsWith("thread:") && l.target.startsWith("app:"))
    .sort((a, b) => b.value - a.value)[0];

  const threadApps = new Map();
  for (const l of links) {
    if (l.source.startsWith("thread:") && l.target.startsWith("app:")) {
      if (!threadApps.has(l.source)) threadApps.set(l.source, new Set());
      threadApps.get(l.source).add(l.target);
    }
  }
  const mostDiverse = [...threadApps.entries()].sort((a, b) => b[1].size - a[1].size)[0];

  const out = [];
  if (topEraArch) {
    out.push(
      isEn.value
        ? `Strongest Era → Architecture flow: ${sankeyNodeLabel(topEraArch.source)} → ${sankeyNodeLabel(topEraArch.target)} (${topEraArch.value} papers).`
        : `流量最大的「阶段 → 结构类型」连线：${sankeyNodeLabel(topEraArch.source)} → ${sankeyNodeLabel(topEraArch.target)}（${topEraArch.value} 篇）。`,
    );
  }
  if (topThreadApp) {
    out.push(
      isEn.value
        ? `Strongest Thread → Application flow: ${sankeyNodeLabel(topThreadApp.source)} → ${sankeyNodeLabel(topThreadApp.target)} (${topThreadApp.value} papers).`
        : `流量最大的「技术脉络 → 应用场景」连线：${sankeyNodeLabel(topThreadApp.source)} → ${sankeyNodeLabel(topThreadApp.target)}（${topThreadApp.value} 篇）。`,
    );
  }
  if (mostDiverse) {
    out.push(
      isEn.value
        ? `Broadest application reach: ${sankeyNodeLabel(mostDiverse[0])} (${mostDiverse[1].size} applications).`
        : `应用场景最多样的技术脉络：${sankeyNodeLabel(mostDiverse[0])}（关联 ${mostDiverse[1].size} 类应用场景）。`,
    );
  }
  return out;
});
</script>

<style lang="scss" scoped>
.themes-deck {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
}

.themes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.2rem;
  align-items: stretch;

  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
  }
}
</style>
