<!-- A3 核心课题组 / 作者生态与学术生命周期图 + 合作网络 -->
<template>
  <ChartFrame interaction="none"
    code="A3"
    :title="isEn ? 'Author & Institution Ecosystem' : '主要作者 / 机构活跃年份与合作网络'"
    :subtitle="view === 'lifecycle' ? (isEn ? 'Top 15 active timeline (bubble = annual papers)' : 'Top 15 活跃起止年份与年度发文气泡') : (isEn ? 'Co-authorship communities (Louvain)' : 'Louvain 合作社群聚类网络')"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Supports Author or Institution mode. Co-authorship network applies Louvain modularity clustering and hides isolated degree < 2 nodes.'
        : '支持切换作者/机构维度及“学术生命周期 / Louvain 合作网络”双视图；合作网络默认隐藏度 < 2 的孤立节点。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="mode" class="mini-select">
        <option value="author">{{ isEn ? "Authors" : "作者" }}</option>
        <option value="institution">{{ isEn ? "Institutions" : "机构" }}</option>
      </select>
      <button type="button" class="mini-btn" @click="view = view === 'lifecycle' ? 'network' : 'lifecycle'">
        {{ view === "lifecycle" ? (isEn ? "Network View" : "切换合作网络") : (isEn ? "Lifecycle View" : "切换生命周期") }}
      </button>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="440px" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeAuthorEcosystem } from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);

const chartRef = ref(null);
const mode = ref("author");
const view = ref("lifecycle");

const eco = computed(() => computeAuthorEcosystem(filteredCorePapers.value, mode.value, 15));

const option = computed(() => {
  const pal = vocab.value?.palette || ["#1f5f9e", "#d95f02", "#1b9e77", "#7570b3", "#e7298a"];
  if (view.value === "network") {
    const { nodes, edges } = eco.value.network;
    if (!nodes.length) return null;
    return {
      tooltip: {},
      series: [
        {
          type: "graph",
          layout: "force",
          roam: true,
          force: { repulsion: 160, edgeLength: [40, 110] },
          label: { show: true, position: "right", fontSize: 10 },
          data: nodes.map((n) => ({
            id: n.id,
            name: n.name,
            value: n.value,
            symbolSize: Math.max(10, Math.min(36, 8 + n.value * 3)),
            itemStyle: { color: pal[n.community % pal.length] },
          })),
          links: edges.map((e) => ({
            source: e.source,
            target: e.target,
            value: e.weight,
            lineStyle: { width: Math.min(5, 1 + e.weight * 0.7), opacity: 0.55 },
          })),
        },
      ],
    };
  }

  const list = [...eco.value.lifecycle].reverse();
  if (!list.length) return null;
  const names = list.map((x) => `${x.name} (${x.total})`);
  const scatterData = [];
  list.forEach((item, yIdx) => {
    item.points.forEach((pt) => {
      scatterData.push({ value: [pt.year, yIdx, pt.count], name: item.name });
    });
  });

  return {
    tooltip: {
      formatter: (p) => `${p.data.name} · ${p.data.value[0]}: <b>${p.data.value[2]}</b>`,
    },
    grid: { top: 20, left: 155, right: 24, bottom: 36 },
    xAxis: { type: "value", min: "dataMin", max: "dataMax", axisLabel: { formatter: (v) => String(Math.round(v)) } },
    yAxis: { type: "category", data: names },
    series: [
      {
        type: "scatter",
        symbolSize: (d) => Math.max(9, Math.min(28, 7 + d[2] * 5)),
        itemStyle: { color: "#1f5f9e", opacity: 0.85 },
        data: scatterData,
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [mode.value === "author" ? (isEn.value ? "Author" : "作者") : (isEn.value ? "Institution" : "机构"), isEn.value ? "Papers" : "发文量", isEn.value ? "Active Span" : "活跃年份"],
  rows: eco.value.lifecycle.map((x) => [x.name, x.total, `${x.startYear}–${x.endYear}`]),
}));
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
}
</style>
