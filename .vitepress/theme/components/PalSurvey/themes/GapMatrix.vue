<!-- C3 多维交叉研究空白矩阵 (Observed O vs Expected E 残差分析) -->
<template>
  <ChartFrame interaction="filter"
    code="C3"
    :title="isEn ? 'Research Gap Matrix (Observed vs Expected)' : '交叉组合文献数与研究空白（观测值/期望值）'"
    :subtitle="isEn ? 'Number = papers · GAP = potential gap · dot = sparse · × = infeasible' : '数字 = 文献数 · GAP = 潜在空白 · 点 = 样本不足 · × = 不可行'"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="isEn ? 'Multi-label heuristic. E = row total × column total / total assignments. GAP requires O = 0, E ≥ 5 and n ≥ 30.' : '多标签启发式指标。E = 行合计 × 列合计 / 标签组合总数。潜在空白须满足 O = 0、E ≥ 5 且 n ≥ 30。'"
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="presetKey" class="mini-select">
        <option value="arch-spec">{{ isEn ? "Architecture × Spectrum" : "结构类型 × 工作波段" }}</option>
        <option value="thread-app">{{ isEn ? "Thread × Application" : "技术脉络 × 应用场景" }}</option>
        <option value="athermal-spec">{{ isEn ? "Athermal Method × Spectrum" : "无热化方法 × 波段" }}</option>
      </select>
    </template>

    <div class="guide-layout"><aside><details :open="wide"><summary>{{ isEn ? "Reading guide" : "读图指南" }}</summary>{{ isEn ? "Cells count matching papers. Select a cell to filter both dimensions. Select it again to clear. The matrix keeps its reference sample." : "格内数字是同时符合行、列条件的文献数。点击按两个条件筛选，再点同一格取消。矩阵保留原统计基数。" }}</details>
    <p v-if="filteredCorePapers.length < 30">{{ isEn ? "Small sample (n < 30)" : "样本不足（n < 30）" }}</p>
    <p role="status">{{ message || (gapMat.cells.some(isSelected) ? (isEn ? "Selected papers: " : "所选组合文献数：") + store.filteredPapers.length : "") }}</p>
    </aside><div class="matrix-scroll"><div :style="{ minWidth: (190 + colItems.length * 54) + 'px' }"><EChartBox v-if="option" ref="chartRef" :option="option" :height="(146 + rowItems.length * 30) + 'px'" @chart-click="onClick" />
    </div></div></div>
  </ChartFrame>
</template>

<script setup>
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeResearchGapMatrix } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { vocab } = storeToRefs(store);

const wide = ref(false);
onMounted(() => { wide.value = window.matchMedia("(min-width: 900px)").matches; });
const chartRef = ref(null);
const presetKey = ref("arch-spec");

const presets = {
  "arch-spec": { rowField: "architecture", rowVocab: "architectures", colField: "spectrum", colVocab: "spectrum" },
  "thread-app": { rowField: "threads", rowVocab: "threads", colField: "applications", colVocab: "applications" },
  "athermal-spec": { rowField: "athermalMethod", rowVocab: "athermalMethods", colField: "spectrum", colVocab: "spectrum" },
};

const cfg = computed(() => presets[presetKey.value]);

const filteredCorePapers = computed(() => filterPapers(store.papers, {
  ...store.filters, [cfg.value.rowVocab]: [], [cfg.value.colVocab]: [],
}, store.eras));
const message = ref("");
watch([cfg, () => store.filters], () => { message.value = ""; });
const statusLabel = status => isEn.value ? status : ({
  present: "有文献", gap: "潜在空白", insufficient: "样本不足", infeasible: "不可行",
})[status];
function isSelected(cell) {
  return store.filters[cfg.value.rowVocab].includes(cell.rowId) &&
    store.filters[cfg.value.colVocab].includes(cell.colId);
}
const rowItems = computed(() => {
  const counts = new Map();
  for (const p of filteredCorePapers.value) {
    const value = cfg.value.rowField === "athermalMethod" ? p.specs?.athermalMethod : p[cfg.value.rowField];
    for (const id of Array.isArray(value) ? value : [value]) counts.set(id, (counts.get(id) || 0) + 1);
  }
  return [...(vocab.value?.[cfg.value.rowVocab] || [])].sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));
});
const colItems = computed(() => (vocab.value?.[cfg.value.colVocab] || []));

const gapMat = computed(() => {
  const infeasibleKey = `${cfg.value.rowField}:${cfg.value.colField}`;
  const inf = vocab.value?.infeasiblePairs?.[infeasibleKey] || [];
  return computeResearchGapMatrix(
    filteredCorePapers.value,
    cfg.value.rowField,
    cfg.value.colField,
    rowItems.value.map((x) => x.id),
    colItems.value.map((x) => x.id),
    inf,
  );
});

const option = computed(() => {
  if (!gapMat.value.cells.length) return null;
  const rLabels = rowItems.value.map((x) => tr(x.short || x.label));
  const cLabels = colItems.value.map((x) => tr(x.short || x.label));

  const data = gapMat.value.cells.map((c) => {
    let itemStyle;
    if (c.status === "gap") {
      itemStyle = { color: "rgba(239,68,68,0.14)", borderColor: "#ef4444", borderWidth: 2, borderType: "dashed" };
    } else if (c.status === "insufficient" || c.status === "infeasible") {
      itemStyle = { color: "rgba(148,163,184,0.14)" };
    }
    if (isSelected(c)) itemStyle = { ...itemStyle, borderWidth: 3, borderColor: "#111827", borderType: "solid" };
    return {
      value: [c.colIndex, c.rowIndex, c.residual ?? 0],
      cell: c,
      itemStyle,
    };
  });

  return {
    tooltip: {
      formatter: (p) => {
        const c = p.data.cell;
        return `<b>${rLabels[c.rowIndex]} × ${cLabels[c.colIndex]}</b><br/>O = <b>${c.observed}</b> · E = ${c.expected}<br/>${isEn.value ? "Status" : "判定"}: <b>${statusLabel(c.status)}</b>${c.residual != null ? ` · ${isEn.value ? "Residual" : "标准化残差"}: ${c.residual}` : ""}`;
      },
    },
    grid: { top: 20, left: 130, right: 60, bottom: 110 },
    xAxis: { type: "category", data: cfg.value.colVocab === "spectrum" ? colItems.value.map(c => c.id.toUpperCase()) : cLabels, axisLabel: { rotate: 45, interval: 0 } },
    yAxis: { type: "category", inverse: true, data: rLabels, axisLabel: { interval: 0 } },
    visualMap: {
      min: -2.5,
      max: 3.5,
      orient: "vertical",
      right: 6,
      top: "center",
      inRange: { color: ["#dbeafe", "#60a5fa", "#1f5f9e"] },
    },
    series: [
      {
        type: "heatmap",
        data,
        label: {
          show: true,
          fontSize: 10,
          formatter: (p) => {
            const c = p.data.cell;
            if (c.status === "gap") return "GAP";
            if (c.status === "infeasible") return "×";
            if (c.status === "insufficient") return "·";
            return String(c.observed);
          },
        },
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Row" : "行维度", isEn.value ? "Column" : "列维度", "O", "E", isEn.value ? "Status" : "判定"],
  rows: gapMat.value.cells

    .sort((a, b) => (Number(b.status === "gap") - Number(a.status === "gap")) || b.observed - a.observed)
    .map((c) => [tr(rowItems.value[c.rowIndex].label), tr(colItems.value[c.colIndex].label), c.observed, c.expected, statusLabel(c.status)]),
}));

function onClick(params) {
  const c = params?.data?.cell;
  if (!c) return;
  if (!c.observed) {
    message.value = isEn.value ? `No matching papers (E = ${c.expected})` : `该组合暂无文献（期望值 E = ${c.expected}）`;
    return;
  }
  const clear = isSelected(c);
  store.changeFilters({
    [cfg.value.rowVocab]: clear ? [] : [c.rowId],
    [cfg.value.colVocab]: clear ? [] : [c.colId],
  }, "C3");
}
</script>

<style lang="scss" scoped>
.guide-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(180px, 24%);
  gap: 1rem;
  align-items: start;
  aside { grid-column: 2; grid-row: 1; background: var(--main-card-second-background); padding: .8rem; border-radius: 8px; }
  summary { font-weight: 600; cursor: pointer; }
  > div { min-width: 0; grid-column: 1; grid-row: 1; }
  @media (max-width: 899px) {
    display: flex;
    flex-direction: column;
    > * { width: 100%; box-sizing: border-box; }
  }
}
.matrix-scroll { overflow-x: auto; }
.mini-select {
  height: 28px;
  padding: 0 0.5rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.74rem;
}
</style>
