<!-- E8 主发展路径 (Main Path Analysis — SPC on Citation DAG) -->
<template>
  <ChartFrame interaction="drawer"
    code="E8"
    :title="isEn ? 'Knowledge Main Path Analysis (SPC)' : '引用主路径（SPC）'"
    :subtitle="isEn ? 'Global knowledge backbone extracted from internal PDF citations' : '基于库内 PDF 参考文献互引 DAG 计算 SPC 权重并提取主干路径'"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Computes Search Path Count (SPC = N_minus(u) × N_plus(v)) on the internal citation DAG and extracts the maximum-weight global main path. Degrades gracefully if citation edges < 30.'
        : '基于库内互引构建有向无环图（知识由被引流向施引），计算每条边的 SPC 遍历权重并动态规划求解全局主路径；若互引边 < 30 自动降级提示。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <div v-if="citationsLoading" class="loading-box">{{ isEn ? "Loading citation graph…" : "正在按需加载互引网络…" }}</div>
    <template v-else-if="spcResult && !spcResult.degraded && spcResult.mainPath.length">
      <div class="main-path-strip">
        <button
          v-for="(pid, idx) in spcResult.mainPath"
          :key="pid"
          type="button"
          class="mp-node"
          @click="store.openDrawer(pid)"
        >
          <span class="mp-step">#{{ idx + 1 }} · {{ paperMap.get(pid)?.year }}</span>
          <span class="mp-title">{{ paperTitle(paperMap.get(pid), isEn, store.vocab) }}</span>
        </button>
      </div>
      <EChartBox ref="chartRef" :option="option" height="320px" @chart-click="onClick" />
    </template>
    <EmptyState
      v-else
      :message="
        isEn
          ? `Citation edges (${spcResult?.edgeCount || 0}) below threshold (30) under current filter.`
          : `当前筛选条件下库内互引边数（${spcResult?.edgeCount || 0}）不足阈值（30），请放宽筛选或查看 C4 技术继承图。`
      "
    />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeMainPathSpc } from "@/tools-core/literature/evolution.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, citations, citationsLoading, papers } = storeToRefs(store);
const chartRef = ref(null);

onMounted(() => {
  store.ensureCitations();
});

const paperMap = computed(() => new Map(papers.value.map((p) => [p.id, p])));

const spcResult = computed(() => {
  if (!citations.value?.edges) return null;
  return computeMainPathSpc(filteredCorePapers.value, citations.value.edges, { minEdges: 30 });
});

const option = computed(() => {
  if (!spcResult.value || spcResult.value.degraded) return null;
  const mpSet = new Set(spcResult.value.mainPath);
  const topEdges = spcResult.value.spcEdges.slice(0, 35);
  const activeNodes = new Set(spcResult.value.mainPath);
  topEdges.forEach((e) => {
    activeNodes.add(e.source);
    activeNodes.add(e.target);
  });

  const nodesList = [...activeNodes].map((id) => paperMap.value.get(id)).filter(Boolean);
  const minY = Math.min(...nodesList.map((p) => p.year));
  const maxY = Math.max(...nodesList.map((p) => p.year), minY + 1);

  const data = nodesList.map((p, idx) => ({
    id: p.id,
    name: `${p.authors?.[0]?.name || ""} (${p.year})`,
    x: mpSet.has(p.id) ? spcResult.value.mainPath.indexOf(p.id) * 55 : ((p.year - minY) / (maxY - minY)) * 720 + 40,
    label: { show: mpSet.has(p.id), formatter: String(p.year) },
    y: mpSet.has(p.id) ? 140 : 40 + (idx % 4) * 65,
    symbolSize: mpSet.has(p.id) ? 22 : 11,
    itemStyle: { color: mpSet.has(p.id) ? "#ef4444" : "#1f5f9e" },
    paperId: p.id,
    title: paperTitle(p, isEn.value, store.vocab),
  }));

  const links = topEdges.map((e) => {
    const onMain = mpSet.has(e.source) && mpSet.has(e.target);
    return {
      source: e.source,
      target: e.target,
      value: e.spc,
      lineStyle: {
        width: onMain ? 3 : 1,
        color: onMain ? "#ef4444" : "#94a3b8",
        opacity: onMain ? 0.9 : 0.45,
        curveness: 0.12,
      },
    };
  });

  return {
    tooltip: {
      formatter: (p) =>
        p.dataType === "node"
          ? `<b>${p.data.name}</b><br/>${p.data.title}`
          : `SPC = <b>${p.data.value}</b>`,
    },
    series: [
      {
        type: "graph",
        labelLayout: { hideOverlap: true },
        layout: "none",
        roam: true,
        edgeSymbol: ["none", "arrow"],
        edgeSymbolSize: [3, 7],
        label: { show: true, position: "top", fontSize: 10 },
        data,
        links,
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: ["#", isEn.value ? "Year" : "年份", isEn.value ? "Paper on Main Path" : "主路径论文"],
  rows: (spcResult.value?.mainPath || []).map((id, i) => [i + 1, paperMap.value.get(id)?.year, paperMap.value.get(id)?.title]),
}));

function onClick(params) {
  if (params?.data?.paperId) store.openDrawer(params.data.paperId);
}
</script>

<style lang="scss" scoped>
.loading-box {
  padding: 2rem;
  text-align: center;
  color: var(--main-font-second-color);
}

.main-path-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.mp-node {
  max-width: 240px;
  text-align: left;
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  border: 1px solid #ef4444;
  background: var(--main-card-second-background);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;

  .mp-step {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    font-weight: 700;
    color: #ef4444;
  }
  .mp-title {
    font-size: 0.74rem;
    color: var(--main-font-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
