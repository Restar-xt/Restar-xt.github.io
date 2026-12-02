<!-- C3 多维交叉研究空白矩阵 (Observed O vs Expected E 残差分析) -->
<template>
  <ChartFrame interaction="filter"
    code="C3"
    :title="isEn ? 'Research Gap Matrix (Observed vs Expected)' : '多维交叉研究空白矩阵（残差检验）'"
    :subtitle="isEn ? 'Dashed GAP = O=0 & E≥2; Gray = sparse (E<2); Colored = residual (O−E)/√E' : '虚线框 GAP 表示 O=0 且期望值 E≥2 的潜在研究空白；浅灰为整体样本稀疏'"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Expected count E = (rowTotal × colTotal) / grandTotal. Cells with O = 0 and E ≥ 2 are flagged as potential Research Gaps; O = 0 and E < 2 are marked Insufficient; O > 0 is shaded by standardized residual (O − E)/√E.'
        : '计算期望值 E = 行合计 × 列合计 / 总数：观测值 O=0 且 E≥2 判定为「潜在研究空白」，O=0 且 E<2 判定为「数据不足」，避免把整体稀疏误判为空白。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="presetKey" class="mini-select">
        <option value="arch-spec">{{ isEn ? "Architecture × Spectrum" : "结构流派 × 工作波段" }}</option>
        <option value="thread-app">{{ isEn ? "Thread × Application" : "技术脉络 × 应用场景" }}</option>
        <option value="athermal-spec">{{ isEn ? "Athermal Method × Spectrum" : "无热化方法 × 波段" }}</option>
      </select>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="410px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeResearchGapMatrix } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);

const chartRef = ref(null);
const presetKey = ref("arch-spec");

const presets = {
  "arch-spec": { rowField: "architecture", rowVocab: "architectures", colField: "spectrum", colVocab: "spectrum" },
  "thread-app": { rowField: "threads", rowVocab: "threads", colField: "applications", colVocab: "applications" },
  "athermal-spec": { rowField: "athermalMethod", rowVocab: "athermalMethods", colField: "spectrum", colVocab: "spectrum" },
};

const cfg = computed(() => presets[presetKey.value]);

const rowItems = computed(() => (vocab.value?.[cfg.value.rowVocab] || []).slice(0, 10));
const colItems = computed(() => (vocab.value?.[cfg.value.colVocab] || []).slice(0, 8));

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
    return {
      value: [c.colIndex, c.rowIndex, c.status === "present" ? c.residual : null],
      cell: c,
      itemStyle,
    };
  });

  return {
    tooltip: {
      formatter: (p) => {
        const c = p.data.cell;
        return `<b>${rLabels[c.rowIndex]} × ${cLabels[c.colIndex]}</b><br/>O = <b>${c.observed}</b> · E = ${c.expected}<br/>Status: <b>${c.status}</b>${c.residual != null ? ` · Residual: ${c.residual}` : ""}`;
      },
    },
    grid: { top: 20, left: 130, right: 60, bottom: 68 },
    xAxis: { type: "category", data: cLabels, axisLabel: { rotate: 24, interval: 0 } },
    yAxis: { type: "category", data: rLabels },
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
    .filter((c) => c.status === "gap" || c.observed > 0)
    .sort((a, b) => (a.status === "gap" ? -1 : 1) || b.observed - a.observed)
    .map((c) => [c.rowId, c.colId, c.observed, c.expected, c.status]),
}));

function onClick(params) {
  const c = params?.data?.cell;
  if (!c || c.observed === 0) return;
  if (cfg.value.rowField === "architecture") store.toggleArrayFilter("architectures", c.rowId);
  if (cfg.value.rowField === "threads") store.setSingleThread(c.rowId);
  if (cfg.value.rowField === "athermalMethod") store.toggleArrayFilter("spectrum", c.colId);
}
</script>

<style lang="scss" scoped>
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
