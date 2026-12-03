<!-- E5 问题 → 方案迁移图 (Era -> PainPoints -> Threads 权重均分桑基图) -->
<template>
  <ChartFrame interaction="filter"
    code="E5"
    :title="isEn ? 'Problem-Driven Evolution (Era → Pain Point → Thread)' : '阶段 → 问题 → 技术脉络 桑基图'"
    :subtitle="isEn ? 'Equal weight 1 / (|painPoints| × |threads|) per paper' : '每篇文献总权重为 1，按问题数 × 脉络数均分，防止多标签放大'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Three-column weighted Sankey diagram tracing how each era’s dominant optical pain points drove specific technical threads.'
        : '三列桑基图回答“每个阶段主要解决什么问题、采用了什么技术方案”；点击节点可筛选对应阶段、问题或技术脉络。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="option" ref="chartRef" :option="option" height="590px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computePainPointFlow } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab } = storeToRefs(store);
const chartRef = ref(null);

const flow = computed(() => computePainPointFlow(filteredCorePapers.value, eras.value));

function nodeMeta(rawId) {
  const [kind, id] = rawId.split(":");
  if (kind === "era") {
    const e = eras.value.find((x) => x.id === id);
    return { label: e ? tr(e.name) : id, color: e?.color || "#1f5f9e" };
  }
  if (kind === "pain") {
    const p = vocab.value?.painPoints?.find((x) => x.id === id);
    return { label: p ? tr(p.label) : id, color: p?.color || "#d95f02" };
  }
  const t = vocab.value?.threads?.find((x) => x.id === id);
  return { label: t ? tr(t.label) : id, color: t?.color || "#1b9e77" };
}

const option = computed(() => {
  if (!flow.value.links.length) return null;
  const nodeIds = new Set();
  flow.value.links.forEach((l) => {
    nodeIds.add(l.source);
    nodeIds.add(l.target);
  });
  const data = [...nodeIds].map((id) => {
    const m = nodeMeta(id);
    return { name: id, itemStyle: { color: m.color }, label: { formatter: m.label } };
  });

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) => {
        if (p.dataType === "edge") {
          return `${nodeMeta(p.data.source).label} → ${nodeMeta(p.data.target).label}: <b>${p.data.value}</b>`;
        }
        return `${nodeMeta(p.name).label}: <b>${Math.round((p.value || 0) * 10) / 10}</b>`;
      },
    },
    media: [{ query: { maxWidth: 440 }, option: { series: [{ right: 16, label: { show: false } }] } }],
    series: [
      {
        type: "sankey",
        labelLayout: { hideOverlap: true },
        left: 16,
        right: 120,
        top: 12,
        bottom: 12,
        nodeGap: 10,
        emphasis: { focus: "adjacency" },
        lineStyle: { color: "gradient", curveness: 0.45, opacity: 0.45 },
        data,
        links: flow.value.links,
      },
    ],
  };
});

function onClick(params) {
  if (params.dataType !== "node") return;
  const [kind, id] = String(params.name || "").split(":");
  if (kind === "era") store.setEra(id);
  else if (kind === "pain") store.toggleArrayFilter("painPoints", id);
  else if (kind === "thread") store.setSingleThread(id);
}
</script>
