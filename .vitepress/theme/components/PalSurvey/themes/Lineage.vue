<!-- C4 文献继承关系图 (Technology Lineage DAG) -->
<template>
  <ChartFrame
    interaction="drawer"
    code="C4"
    :title="isEn ? 'Technology Lineage DAG' : '文献继承关系图'"
    :subtitle="
      isEn
        ? 'Connected literature only; publication years are spaced by rank'
        : '年份按序等距排布；仅显示有连边的文献'
    "
    :sample-count="graphData.nodes.length"
    :sample-papers="graphData.nodes"
    :method-note="
      isEn
        ? 'Displays explicit extends/solves lineage links among filtered papers. Click any node to open its deep knowledge drawer.'
        : '基于论文间显式继承关系（继承 / 解决）绘制有向脉络图；悬停连线查看演进说明，点击节点打开右侧文献详情。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls
      ><label
        ><input type="checkbox" v-model="mainOnly" :disabled="mainPath.degraded" />{{
          isEn ? "Main path only" : "仅主路径"
        }}</label
      ></template
    >
    <p v-if="mainPath.degraded">
      {{
        isEn
          ? "Internal citation edges below 30; showing explicit literature relations."
          : "内部引用边不足 30 条，展示显式文献关系。"
      }}
    </p>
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
import { mainStore } from "@/store";
import { paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";

import { computeMainPathSpc } from "@/tools-core/literature/evolution.mjs";
const { isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");
const chartRef = ref(null);

const mainOnly = ref(false);
onMounted(() => store.ensureCitations());
const mainPath = computed(() =>
  computeMainPathSpc(filteredCorePapers.value, store.citations?.edges || []),
);
watch(mainPath, (path) => {
  if (path.degraded) mainOnly.value = false;
});
const graphData = computed(() => {
  const byId = new Map(filteredCorePapers.value.map((p) => [p.id, p]));
  const links = [];
  const activeIds = new Set();
  for (const p of filteredCorePapers.value) {
    for (const rel of p.relations || []) {
      if (byId.has(rel.targetId)) {
        links.push({ source: rel.targetId, target: p.id, type: rel.type, note: rel.note });
        activeIds.add(rel.targetId);
        activeIds.add(p.id);
      }
    }
  }
  if (mainOnly.value && !mainPath.value.degraded) {
    const path = mainPath.value.mainPath;
    return {
      nodes: path.map((id) => byId.get(id)).filter(Boolean),
      links: path
        .slice(1)
        .map((id, i) => ({ source: path[i], target: id, type: "citation", note: "SPC" })),
    };
  }
  const nodes = [...activeIds].map((id) => byId.get(id)).filter(Boolean);
  return { nodes, links };
});

const archColor = (aid) =>
  vocab.value?.architectures?.find((a) => a.id === aid)?.color || "#1f5f9e";

const option = computed(() => {
  const { nodes, links } = graphData.value;
  if (!nodes.length || !links.length) return null;
  const years = [...new Set(nodes.map((n) => n.year))].sort((a, b) => a - b);

  return {
    tooltip: {
      formatter: (p) =>
        p.dataType === "edge"
          ? `<b>${p.data.relType}</b><br/>${p.data.note || ""}`
          : `<b>${p.data.year}</b><br/>${p.data.title}`,
    },
    series: [
      {
        type: "graph",
        labelLayout: { hideOverlap: true },
        layout: "none",
        roam: true,
        edgeSymbol: ["none", "arrow"],
        edgeSymbolSize: [3, 7],
        label: { show: true, position: "top", fontSize: 11, distance: 6 },
        data: nodes.map((p, idx) => ({
          id: p.id,
          name: `${p.authors?.[0]?.name || ""} (${p.year})`,
          x: (years.indexOf(p.year) / Math.max(1, years.length - 1)) * 680 + 40,
          y: nodes.slice(0, idx).filter((n) => n.year === p.year).length * 64 + 36,
          symbolSize: p.isOwnWork ? 20 : 13,
          itemStyle: {
            color: p.isOwnWork ? (isDark.value ? "#f0b94a" : "#eab308") : archColor(p.architecture),
            borderColor: isDark.value ? "#161b22" : "#ffffff",
            borderWidth: 1.6,
            shadowBlur: isDark.value ? 8 : 6,
            shadowColor: isDark.value ? "rgba(0, 0, 0, 0.45)" : "rgba(15, 23, 42, 0.14)",
          },
          label: { show: p.isOwnWork || links.filter((l) => l.target === p.id).length >= 3 },
          paperId: p.id,
          title: paperTitle(p, isEn.value, store.vocab),
          year: p.year,
        })),
        links: links.map((l) => ({
          source: l.source,
          target: l.target,
          relType: isEn.value ? l.type : l.type === "solves" ? "解决" : "继承",
          note: l.note,
          lineStyle: {
            color:
              l.type === "solves"
                ? isDark.value
                  ? "#3fb8a4"
                  : "#1b9e77"
                : isDark.value
                  ? "#64748b"
                  : "#94a3b8",
            width: l.type === "solves" ? 2 : 1.3,
            curveness: 0.14,
          },
        })),
      },
    ],
  };
});

function onClick(params) {
  if (params?.data?.paperId) store.openDrawer(params.data.paperId);
}
</script>
