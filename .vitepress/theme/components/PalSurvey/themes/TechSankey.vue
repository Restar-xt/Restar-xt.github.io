<!-- C5 四列技术路线演化桑基图 (Era -> Architecture -> Thread -> Application) -->
<template>
  <ChartFrame
    interaction="filter"
    code="C5"
    :title="
      isEn ? '4-Stage Technology Route Sankey' : '阶段 → 结构类型 → 技术脉络 → 应用场景 桑基图'
    "
    :subtitle="
      isEn
        ? 'Era → Architecture → Tech Thread → Application (equal weight per paper)'
        : '阶段 → 结构类型 → 技术脉络 → 应用场景（每篇文献总权重为 1；点击节点可筛选）'
    "
    :sample-count="samplePapers.length"
    :sample-papers="samplePapers"
    :method-note="
      isEn
        ? 'Each paper contributes total weight 1 across columns so multi-label papers are never over-counted.'
        : '采用多标签权重均分机制，确保每篇论文在各列的总流量恒为 1。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="500px"
      @chart-click="onClick"
    />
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

const samplePapers = computed(() =>
  filteredCorePapers.value.filter((p) => p.architecture !== "n/a"),
);
const sankey = computed(() => computeTechSankey(samplePapers.value, eras.value));

function nodeMeta(raw) {
  const [kind, id] = raw.split(":");
  if (kind === "era") {
    const e = eras.value.find((x) => x.id === id);
    return { label: e ? tr(e.name) : id, color: e?.color || "#1f5f9e" };
  }
  const map = { arch: "architectures", thread: "threads", app: "applications" };
  if (kind === "thread" && id === "unspecified")
    return { label: isEn.value ? "Unspecified" : "未标注脉络", color: "#94a3b8" };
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
    media: [
      { query: { maxWidth: 440 }, option: { series: [{ right: 16, label: { show: false } }] } },
    ],
    series: [
      {
        type: "sankey",
        labelLayout: { hideOverlap: true },
        left: 16,
        right: 118,
        top: 16,
        bottom: 16,
        nodeWidth: 14,
        nodeGap: 11,
        emphasis: { focus: "adjacency" },
        lineStyle: { color: "gradient", curveness: 0.48, opacity: 0.38 },
        data: sankey.value.nodes.map((id) => {
          const m = nodeMeta(id);
          return {
            name: id,
            itemStyle: { color: m.color, borderRadius: 3 },
            label: { formatter: m.label, fontSize: 10.5 },
          };
        }),
        links: sankey.value.links,
      },
    ],
  };
});

function onClick(params) {
  if (params.dataType !== "node") return;
  const [kind, id] = String(params.name || "").split(":");
  if (kind === "era") store.setEra(id, "C5");
  else if (kind === "arch") store.toggleArrayFilter("architectures", id, "C5");
  else if (kind === "thread" && id !== "unspecified") store.setSingleThread(id, "C5");
  else if (kind === "app") store.toggleArrayFilter("applications", id, "C5");
}
</script>
