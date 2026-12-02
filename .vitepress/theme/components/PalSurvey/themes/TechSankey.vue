<!-- C1 四列技术路线演化桑基图 (Era -> Architecture -> Thread -> Application) -->
<template>
  <ChartFrame interaction="filter"
    code="C1"
    :title="isEn ? '4-Stage Technology Route Sankey' : '四维技术路线演化桑基图'"
    :subtitle="isEn ? 'Era → Architecture → Tech Thread → Application (equal weight per paper)' : '时代 → 结构流派 → 核心技术脉络 → 应用场景（点击节点联动筛选）'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Each paper contributes total weight 1 across columns so multi-label papers are never over-counted.'
        : '采用多标签权重均分机制，确保每篇论文在各列的总流量恒为 1。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="option" ref="chartRef" :option="option" height="440px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeTechSankey } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab } = storeToRefs(store);
const chartRef = ref(null);

const sankey = computed(() => computeTechSankey(filteredCorePapers.value, eras.value));

function nodeMeta(raw) {
  const [kind, id] = raw.split(":");
  if (kind === "era") {
    const e = eras.value.find((x) => x.id === id);
    return { label: e ? tr(e.name) : id, color: e?.color || "#1f5f9e" };
  }
  const map = { arch: "architectures", thread: "threads", app: "applications" };
  const item = vocab.value?.[map[kind]]?.find((x) => x.id === id);
  return { label: item ? tr(item.short || item.label) : id, color: item?.color || "#64748b" };
}

const option = computed(() => {
  if (!sankey.value.links.length) return null;
  return {
    tooltip: {
      trigger: "item",
      formatter: (p) =>
        p.dataType === "edge"
          ? `${nodeMeta(p.data.source).label} → ${nodeMeta(p.data.target).label}: <b>${p.data.value}</b>`
          : `${nodeMeta(p.name).label}: <b>${Math.round((p.value || 0) * 10) / 10}</b>`,
    },
    series: [
      {
        type: "sankey",
        left: 14,
        right: 110,
        top: 12,
        bottom: 12,
        nodeGap: 9,
        emphasis: { focus: "adjacency" },
        lineStyle: { color: "gradient", curveness: 0.45, opacity: 0.42 },
        data: sankey.value.nodes.map((id) => {
          const m = nodeMeta(id);
          return { name: id, itemStyle: { color: m.color }, label: { formatter: m.label, fontSize: 11 } };
        }),
        links: sankey.value.links,
      },
    ],
  };
});

function onClick(params) {
  if (params.dataType !== "node") return;
  const [kind, id] = String(params.name || "").split(":");
  if (kind === "era") store.setEra(id);
  else if (kind === "arch") store.toggleArrayFilter("architectures", id);
  else if (kind === "thread") store.setSingleThread(id);
  else if (kind === "app") store.toggleArrayFilter("applications", id);
}
</script>
