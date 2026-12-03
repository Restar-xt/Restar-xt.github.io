<!-- E4 结构谱系树 (Architecture Phylogeny) -->
<template>
  <ChartFrame interaction="filter"
    code="E4"
    :title="isEn ? 'Architecture Phylogeny' : '结构类型演化关系'"
    :subtitle="isEn ? 'Node size = paper count; horizontal position = first appearance year' : '横轴为首现年份，节点大小为文献数，连线为跨结构类型演进关系'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Aggregates cross-architecture extends relations into a directed phylogeny ordered by each architecture first-appearance year.'
        : '聚合跨结构类型的 extends 演进关系，按各结构类型首现年份排列；点击节点筛选该结构类型。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="option" ref="chartRef" :option="option" height="360px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeArchitecturePhylogeny } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);
const chartRef = ref(null);

const phylo = computed(() => computeArchitecturePhylogeny(filteredCorePapers.value, vocab.value));

const option = computed(() => {
  const nodesRaw = phylo.value.nodes;
  if (!nodesRaw.length) return null;
  const minY = Math.min(...nodesRaw.map((n) => n.firstYear));
  const maxY = Math.max(...nodesRaw.map((n) => n.firstYear), minY + 1);

  const nodes = nodesRaw.map((n, idx) => ({
    id: n.id,
    name: `${tr(n.label)}\n(${n.firstYear}, n=${n.count})`,
    x: ((n.firstYear - minY) / (maxY - minY)) * 680 + 60,
    y: (idx % 4) * 85 + 50,
    symbolSize: Math.max(24, Math.min(58, 18 + Math.sqrt(n.count) * 7)),
    itemStyle: { color: n.color },
    archId: n.id,
  }));

  const links = phylo.value.links.map((l) => ({
    source: l.source,
    target: l.target,
    value: l.weight,
    lineStyle: { width: Math.min(6, 1.5 + l.weight), curveness: 0.18 },
    tooltip: { formatter: () => `${l.source} → ${l.target} (${l.weight})<br/>${l.notes.slice(0, 2).join("<br/>")}` },
  }));

  return {
    tooltip: {},
    series: [
      {
        type: "graph",
        layout: "none",
        roam: true,
        edgeSymbol: ["none", "arrow"],
        edgeSymbolSize: [4, 9],
        label: { show: true, position: "bottom", fontSize: 11 },
        data: nodes,
        links,
      },
    ],
  };
});

function onClick(params) {
  const aid = params?.data?.archId;
  if (aid) store.toggleArrayFilter("architectures", aid);
}
</script>
