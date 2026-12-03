<!-- B5 参数相关性矩阵 (Spearman) 与多维平行坐标刷选图 -->
<template>
  <ChartFrame
    :interaction="view === 'parallel' ? 'brush' : 'none'"
    code="B5"
    :title="
      isEn ? 'Parameter Correlation Matrix & Parallel Coordinates' : '光学参数相关性与平行坐标'
    "
    :subtitle="
      (isEn
        ? `Filtered: ${filteredPapers.length} papers · `
        : `当前筛选 ${filteredPapers.length} 篇 · `) +
      (view === 'corr'
        ? isEn
          ? 'Spearman rank correlation (n < 20 dimmed)'
          : 'Spearman 秩相关矩阵（成对删除缺失值，n < 20 灰显）'
        : isEn
          ? 'Drag on any axis to brush-filter papers'
          : '在任意竖轴上拖动框选可实时联动筛选全页文献')
    "
    :sample-count="samplePapers.length"
    :sample-papers="samplePapers"
    :method-note="
      isEn
        ? 'Spearman correlation handles monotonic non-linear optical trade-offs with pairwise deletion; cells with n < 20 are dimmed. Parallel coordinates let you brush multiple dimensions simultaneously.'
        : '采用 Spearman 秩相关系数量化光学参数物理制约关系（成对删除缺失值，样本量 n < 20 不着色）；平行坐标支持多轴联合框选并写入全局筛选状态。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small
        >{{ isEn ? "Single-band designs" : "单波段设计" }} ·
        {{ (filters.spectrum[0] || "vis").toUpperCase() }}</small
      >
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'corr' }"
        @click="view = 'corr'"
      >
        {{ isEn ? "Spearman Matrix" : "相关性矩阵" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'parallel' }"
        @click="view = 'parallel'"
      >
        {{ isEn ? "Parallel Coords" : "平行坐标" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :key="view + brushReset"
      :option="option"
      @brush-selected="onBrush"
      height="390px"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { designsInBand } from "@/tools-core/literature/schema.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { computeSpearmanMatrix } from "@/tools-core/literature/optics-analytics.mjs";
import { getMetricValue } from "@/tools-core/literature/schema.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredPapers, vocab, filters } = storeToRefs(store);

const brushReset = ref(0);
watch(
  () => filters.value.parallelBrushIds,
  (next, prev) => {
    if (next === null && prev !== null) brushReset.value++;
  },
);
const chartRef = ref(null);
const view = ref("parallel");

const corrMetrics = ["verticalFov", "fno", "compactness", "distortion"];
const mLabel = (m) => {
  if (m === "year") return isEn.value ? "Year" : "年份";
  return vocab.value?.metrics?.[m] ? tr(vocab.value.metrics[m].label) : m;
};

const spearmanMat = computed(() =>
  computeSpearmanMatrix(
    designsInBand(filteredPapers.value, filters.value.spectrum[0]),
    corrMetrics,
    filters.value.includeLowConfidence,
  ),
);

const parallelRows = computed((previous) => {
  const rows = filterPapers(store.papers, { ...filters.value, parallelBrushIds: null }, store.eras)
    .map((p) => ({
      id: p.id,
      value: [
        p.year,
        ...["fullFov", "fno", "blindZone", "ttl", "elementCount"].map((metric) =>
          getMetricValue(p, metric, filters.value.includeLowConfidence),
        ),
      ],
    }))
    .filter((row) => row.value.slice(1).filter((v) => v != null).length >= 2);
  return previous &&
    rows.length === previous.length &&
    rows.every(
      (row, i) =>
        row.id === previous[i].id && row.value.every((v, j) => v === previous[i].value[j]),
    )
    ? previous
    : rows;
});
function onBrush(indices) {
  store.changeFilters({
    parallelBrushIds: indices === null ? null : indices.map((i) => parallelRows.value[i].id),
  });
}
const samplePapers = computed(() =>
  view.value === "parallel"
    ? store.papers.filter((p) => parallelRows.value.some((row) => row.id === p.id))
    : designsInBand(filteredPapers.value, filters.value.spectrum[0]),
);
const option = computed(() => {
  if (view.value === "corr") {
    const labels = corrMetrics.map(mLabel);
    const data = spearmanMat.value.cells.map((c) => ({
      value: [c.x, c.y, c.reliable ? (c.r ?? 0) : null],
      rawR: c.reliable ? c.r : null,
      n: c.n,
      reliable: c.reliable,
      itemStyle: !c.reliable ? { color: "rgba(148,163,184,0.22)" } : undefined,
    }));

    return {
      tooltip: {
        formatter: (p) => {
          const d = p.data;
          return `${labels[d.value[0]]} × ${labels[d.value[1]]}<br/>r = <b>${d.rawR ?? "—"}</b> (n = ${d.n})${!d.reliable ? "<br/><i>n < 20 (low reliability)</i>" : ""}`;
        },
      },
      grid: { top: 20, left: 86, right: 64, bottom: 72 },
      xAxis: { type: "category", data: labels, axisLabel: { rotate: 28, interval: 0 } },
      yAxis: { type: "category", data: labels },
      visualMap: {
        min: -1,
        max: 1,
        calculable: true,
        orient: "vertical",
        right: 8,
        top: "center",
        inRange: { color: ["#1f5f9e", "#f8fafc", "#d95f02"] },
      },
      series: [
        {
          type: "heatmap",
          data,
          label: {
            show: true,
            fontSize: 10,
            formatter: (p) => (p.data.rawR == null ? "—" : `${p.data.rawR}\n(${p.data.n})`),
          },
        },
      ],
    };
  }

  // Parallel coordinates
  const rows = parallelRows.value;
  if (!rows.length) return null;
  return {
    parallelAxis: [
      { dim: 0, name: mLabel("year") },
      { dim: 1, name: mLabel("fullFov") },
      { dim: 2, name: mLabel("fno") },
      { dim: 3, name: mLabel("blindZone") },
      { dim: 4, name: mLabel("ttl") },
      { dim: 5, name: mLabel("elementCount") },
    ],
    parallel: { left: 48, right: 48, top: 44, bottom: 28 },
    series: [
      {
        type: "parallel",
        lineStyle: { width: 1.6, opacity: 0.55, color: "#1f5f9e" },
        data: rows.map((row) =>
          store.selectedIds.includes(row.id)
            ? { ...row, lineStyle: { width: 3, color: "#c08b20", opacity: 1 } }
            : row,
        ),
      },
    ],
  };
});
</script>

<style lang="scss" scoped>
.mini-btn {
  height: 28px;
  padding: 0 0.55rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.74rem;
  cursor: pointer;
  &.active {
    border-color: var(--main-color);
    color: var(--main-color);
    background: var(--main-color-bg);
  }
}
</style>
