<!-- B1 / B2 多目标光学性能帕累托前沿图（6 组预设 + 时代前沿外推 + 本人工作星标） -->
<template>
  <ChartFrame interaction="drawer"
    code="B1/B2"
    :title="isEn ? 'Multi-Objective Optical Pareto Frontier' : '多目标光学性能帕累托前沿与时代推进'"
    :subtitle="tr(activePreset.label)"
    :sample-count="pareto.n"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Automatically computes non-dominated Pareto set using metric optimization directions. Includes optional benchmark papers (fisheye/catadioptric) and highlights own work (★). Toggle Era Frontiers (B2) to see boundary push over time.'
        : '依据指标优劣方向自动求解非支配帕累托解集（支持 6 组物理权衡视角）；本人工作以金色星标高亮；开启“分时代前沿”可观察性能边界随年代外推。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="presetId" class="mini-select">
        <option v-for="pr in PARETO_PRESETS" :key="pr.id" :value="pr.id">{{ tr(pr.label) }}</option>
      </select>
      <button type="button" class="mini-btn" :class="{ active: showEraFrontiers }" @click="showEraFrontiers = !showEraFrontiers">
        {{ isEn ? "Era Frontiers (B2)" : "分时代前沿 (B2)" }}
      </button>
      <button v-if="pareto.frontier.length >= 2" type="button" class="mini-btn" @click="compareFrontier">
        {{ isEn ? "Compare Frontier" : "对比前沿代表作" }}
      </button>
    </template>

    <EChartBox v-if="pareto.n >= 2" ref="chartRef" :option="option" height="400px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import {
  computeEraParetoFrontiers,
  computeParetoFrontier,
  PARETO_PRESETS,
} from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredBenchmarkablePapers, eras, vocab, filters } = storeToRefs(store);

const chartRef = ref(null);
const presetId = ref("fov-fno");
const showEraFrontiers = ref(false);

const activePreset = computed(() => PARETO_PRESETS.find((p) => p.id === presetId.value) || PARETO_PRESETS[0]);

const sourcePapers = computed(() =>
  filters.value.includeBenchmark
    ? filteredBenchmarkablePapers.value
    : store.filteredCorePapers,
);

const pareto = computed(() =>
  computeParetoFrontier(
    sourcePapers.value,
    activePreset.value.x,
    activePreset.value.y,
    vocab.value,
    filters.value.includeLowConfidence,
  ),
);

const eraFrontiers = computed(() =>
  showEraFrontiers.value
    ? computeEraParetoFrontiers(
        sourcePapers.value,
        eras.value,
        activePreset.value.x,
        activePreset.value.y,
        vocab.value,
        filters.value.includeLowConfidence,
      )
    : [],
);

const archColor = (aid) => vocab.value?.architectures?.find((a) => a.id === aid)?.color || "#1f5f9e";
const metricName = (m) => {
  if (m === "invFno") return "1 / F#";
  const item = vocab.value?.metrics?.[m];
  return item ? `${tr(item.label)}${item.unit ? ` (${item.unit})` : ""}` : m;
};

const option = computed(() => {
  const series = [
    {
      name: isEn.value ? "Papers" : "文献",
      type: "scatter",
      symbolSize: (d) => (d.isOwnWork ? 16 : d.isPareto ? 12 : 8),
      symbol: (d) => (d.isOwnWork ? "star" : d.scope === "benchmark" ? "diamond" : "circle"),
      data: pareto.value.points.map((pt) => ({
        value: [pt.x, pt.y],
        paperId: pt.paperId,
        title: pt.title,
        year: pt.year,
        isOwnWork: pt.isOwnWork,
        isPareto: pt.isPareto,
        scope: pt.scope,
        itemStyle: {
          color: pt.isOwnWork ? "#eab308" : archColor(pt.architecture),
          borderColor: pt.isPareto ? "#ef4444" : undefined,
          borderWidth: pt.isPareto ? 2 : 0,
        },
      })),
    },
    {
      name: isEn.value ? "Pareto Frontier" : "当前帕累托前沿",
      type: "line",
      smooth: false,
      symbol: "none",
      lineStyle: { width: 2.2, color: "#ef4444" },
      data: pareto.value.frontier.map((pt) => [pt.x, pt.y]),
    },
  ];

  if (showEraFrontiers.value) {
    for (const ef of eraFrontiers.value) {
      if (ef.frontier.length >= 2) {
        series.push({
          name: tr(ef.name),
          type: "line",
          symbol: "none",
          lineStyle: { width: 1.5, type: "dashed", color: ef.color },
          data: ef.frontier.map((pt) => [pt.x, pt.y]),
        });
      }
    }
  }

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) =>
        p.data?.paperId
          ? `<b>${p.data.year}</b> ${p.data.isPareto ? "🏆 Pareto" : ""}<br/>${p.data.title}<br/>X: ${p.data.value[0]} · Y: ${p.data.value[1]}`
          : p.seriesName,
    },
    legend: { top: 4, type: "scroll" },
    grid: { top: 42, left: 56, right: 26, bottom: 44 },
    xAxis: { type: "value", name: metricName(activePreset.value.x), nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "value", name: metricName(activePreset.value.y) },
    series,
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Year" : "年份", isEn.value ? "Pareto Paper" : "前沿论文", metricName(activePreset.value.x), metricName(activePreset.value.y)],
  rows: pareto.value.frontier.map((pt) => [pt.year, pt.title, pt.x, pt.y]),
}));

function onClick(params) {
  if (params?.data?.paperId) store.openDrawer(params.data.paperId);
}

function compareFrontier() {
  store.setCompareIds(pareto.value.frontier.map((p) => p.paperId).slice(0, 6));
  store.compareOpen = true;
}
</script>

<style lang="scss" scoped>
.mini-select,
.mini-btn {
  height: 28px;
  padding: 0 0.5rem;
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
