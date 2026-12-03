<template>
  <ChartFrame
    code="C6"
    :title="isEn ? 'Top 10 authors / institutions' : '作者 / 机构 Top 10'"
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Each author or institution receives one count per paper. Author IDs merge verified spelling variants; cross-language identities require evidence.'
        : '每位作者或机构每篇文献计一次；使用 authorId 合并已确认的拼写变体，跨语言身份需另行核实。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls
      ><select v-model="mode">
        <option value="author">{{ isEn ? "Authors" : "作者" }}</option>
        <option value="institution">{{ isEn ? "Institutions" : "机构" }}</option>
      </select></template
    >
    <EChartBox v-if="list.length" ref="chartRef" :option="option" height="360px" /><EmptyState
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

import { computeAuthorEcosystem } from "@/tools-core/literature/bibliometrics.mjs";
const mode = ref("author");
const list = computed(
  () => computeAuthorEcosystem(filteredCorePapers.value, mode.value, 10).lifecycle,
);
const option = computed(() => ({
  tooltip: { trigger: "axis" },
  grid: { top: 20, left: 135, right: 30, bottom: 30 },
  xAxis: { type: "value", minInterval: 1 },
  yAxis: {
    type: "category",
    inverse: true,
    data: list.value.map((v) => v.name),
    axisLabel: { width: 120, overflow: "truncate" },
  },
  series: [
    {
      type: "bar",
      data: list.value.map((v) => v.total),
      itemStyle: { color: "#1b9e77" },
      label: { show: true, position: "right" },
    },
  ],
}));
const tableData = computed(() => ({
  headers: [isEn.value ? "Name" : "名称", isEn.value ? "Papers" : "篇数"],
  rows: list.value.map((v) => [v.name, v.total]),
}));
</script>
