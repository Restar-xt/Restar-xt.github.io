<template>
  <ChartFrame
    code="A2"
    :title="isEn ? 'Top 10 publication venues' : '发表渠道 Top 10'"
    :subtitle="
      isEn
        ? 'Journal and conference articles only; normalized venue names'
        : '仅统计期刊与会议论文；渠道名称已归一化'
    "
    :sample-count="eligible.length"
    :sample-papers="eligible"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Ranks normalized venues by article count; SPIE proceedings are merged. No Bradford zones are inferred.'
        : '按归一化发表渠道统计篇数，SPIE 会议论文集统一合并；不做 Bradford 分区。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="venues.length" ref="chartRef" :option="option" height="360px" /><EmptyState
      v-else
    />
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

import { computeBradfordZones } from "@/tools-core/literature/bibliometrics.mjs";
const eligible = computed(() =>
  filteredCorePapers.value.filter((p) => ["journal", "conference"].includes(p.venueType)),
);
const venues = computed(() => computeBradfordZones(eligible.value).venues);
const option = computed(() => ({
  tooltip: { trigger: "axis" },
  grid: { top: 20, left: 135, right: 30, bottom: 30 },
  xAxis: { type: "value", minInterval: 1 },
  yAxis: {
    type: "category",
    inverse: true,
    data: venues.value.slice(0, 10).map((v) => v.venue),
    axisLabel: { width: 120, overflow: "truncate" },
  },
  series: [
    {
      type: "bar",
      data: venues.value.slice(0, 10).map((v) => v.count),
      itemStyle: { color: "#1f5f9e" },
      label: { show: true, position: "right" },
    },
  ],
}));
const tableData = computed(() => ({
  headers: [isEn.value ? "Venue" : "发表渠道", isEn.value ? "Papers" : "篇数"],
  rows: venues.value.map((v) => [v.venue, v.count]),
}));
</script>
