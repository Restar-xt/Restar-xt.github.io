<!-- A2 期刊/会议分布与布拉德福定律核心区（按累计论文数三等分） -->
<template>
  <ChartFrame interaction="none"
    code="A2"
    :title="isEn ? 'Venue Distribution & Bradford Law Zones' : '期刊 / 会议分布（Bradford 分区）'"
    :subtitle="zoneSummary"
    :sample-count="bradford.totalEligible"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Journal & conference articles ranked by output and partitioned into Core, Related, and Peripheral zones by equal thirds of cumulative papers.'
        : '仅统计期刊与会议论文，按归一化期刊名发文量降序排列，以累计论文数三等分划出核心区、相关区与外围区。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="option" ref="chartRef" :option="option" height="360px" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeBradfordZones } from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers } = storeToRefs(store);
const chartRef = ref(null);

const bradford = computed(() => computeBradfordZones(filteredCorePapers.value));

const zoneSummary = computed(() => {
  const z = bradford.value.zones;
  return isEn.value
    ? `Core: ${z.core} venues · Related: ${z.related} · Peripheral: ${z.peripheral}`
    : `核心区 ${z.core} 种 · 相关区 ${z.related} 种 · 外围区 ${z.peripheral} 种`;
});

const zoneColors = { core: "#d95f02", related: "#1f5f9e", peripheral: "#94a3b8" };

const option = computed(() => {
  const top = bradford.value.venues.slice(0, 15);
  if (!top.length) return null;
  return {
    tooltip: { trigger: "axis" },
    grid: { top: 42, left: 138, right: 42, bottom: 36 },
    yAxis: { inverse: true,
      type: "category",
      data: top.map((v) => v.venue),
      axisLabel: {  interval: 0, width: 120, overflow: "truncate" },
    },
    xAxis: [
      { type: "value", name: isEn.value ? "Papers" : "篇数" },
      { type: "value", name: "%", max: 100 },
    ],
    series: [
      {
        name: isEn.value ? "Papers" : "发文量",
        type: "bar",
        data: top.map((v) => ({ value: v.count, itemStyle: { color: zoneColors[v.zone] } })),
      },
      {
        name: isEn.value ? "Cumulative %" : "累计占比 %",
        type: "line",
        xAxisIndex: 1,
        smooth: 0.2,
        itemStyle: { color: "#1b9e77" },
        data: top.map((v) => v.cumShare),
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: ["#", isEn.value ? "Venue" : "期刊 / 会议", isEn.value ? "Count" : "篇数", isEn.value ? "Cum %" : "累计%", isEn.value ? "Zone" : "布拉德福分区"],
  rows: bradford.value.venues.map((v) => [v.rank, v.venue, v.count, `${v.cumShare}%`, v.zone]),
}));
</script>
