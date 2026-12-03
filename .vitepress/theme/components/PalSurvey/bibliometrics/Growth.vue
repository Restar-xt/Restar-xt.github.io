<template>
  <ChartFrame
    code="A1"
    :title="isEn ? 'Annual & cumulative collection counts' : '年度文献数与累计收录量'"
    :subtitle="
      isEn
        ? 'Describes this collection; recent-year coverage may be incomplete'
        : '仅描述本库收录分布；近期年份收录可能不完整'
    "
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Annual publication years and cumulative counts in the filtered personal collection. No field-growth model is inferred.'
        : '按当前筛选文献的发表年份统计年度数量和累计数量，不拟合领域增长模型。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox
      v-if="growth.years.length"
      ref="chartRef"
      :option="option"
      height="360px"
    /><EmptyState v-else />
  </ChartFrame>
</template>
<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);
const chartRef = ref(null);

import { computeGrowthAnalysis } from "@/tools-core/literature/bibliometrics.mjs";
const growth = computed(() =>
  computeGrowthAnalysis(filteredCorePapers.value, "venueType", -Infinity),
);
const option = computed(() => ({
  tooltip: { trigger: "axis" },
  legend: { bottom: 0 },
  grid: { top: 35, left: 45, right: 45, bottom: 55 },
  xAxis: { type: "category", data: growth.value.years },
  yAxis: [
    { type: "value", name: isEn.value ? "Annual" : "年度" },
    { type: "value", name: isEn.value ? "Cumulative" : "累计" },
  ],
  series: [
    {
      name: isEn.value ? "Annual" : "年度",
      type: "bar",
      data: growth.value.annual,
      itemStyle: { color: "#1f5f9e" },
    },
    {
      name: isEn.value ? "Cumulative" : "累计",
      type: "line",
      yAxisIndex: 1,
      data: growth.value.cumulative,
    },
  ],
}));
const tableData = computed(() => ({
  headers: [
    isEn.value ? "Year" : "年份",
    isEn.value ? "Annual" : "年度",
    isEn.value ? "Cumulative" : "累计",
  ],
  rows: growth.value.years.map((y, i) => [y, growth.value.annual[i], growth.value.cumulative[i]]),
}));
</script>
