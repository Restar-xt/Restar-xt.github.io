<!-- A4 Callon 战略坐标图与 Kleinberg 两状态突现词时间轴 -->
<template>
  <ChartFrame interaction="filter"
    code="A4"
    :title="isEn ? 'Callon Strategic Diagram & Kleinberg Burst Terms' : '主题战略坐标图与突现关键词'"
    :subtitle="view === 'callon' ? (isEn ? 'Centrality × Density 4-quadrant theme map' : '向心度 × 密度四象限主题战略图') : (isEn ? '2-state Kleinberg burst detection (s=2, γ=1)' : 'Kleinberg 两状态突发检测（s=2, γ=1）')"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Uses normalized keywords excluding retrieval anchor terms. Callon clusters require ≥ 3 keywords; Kleinberg burst detection excludes keywords with total frequency < 3.'
        : '仅使用归一化且剔除检索锚词后的关键词。Callon 战略图用 Louvain 聚类（剔除 <3 词的小簇），以中位数划四象限；突现词采用 CiteSpace 同源 Kleinberg 两状态算法。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button type="button" class="mini-btn" :class="{ active: view === 'callon' }" @click="view = 'callon'">
        {{ isEn ? "Callon Diagram" : "Callon 战略图" }}
      </button>
      <button type="button" class="mini-btn" :class="{ active: view === 'burst' }" @click="view = 'burst'">
        {{ isEn ? "Burst Terms" : "突现词时间轴" }}
      </button>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="440px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeCallonStrategicDiagram, computeKleinbergBursts } from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers } = storeToRefs(store);

const chartRef = ref(null);
const view = ref("callon");

const callon = computed(() => computeCallonStrategicDiagram(filteredCorePapers.value, { minFreq: 2, minClusterSize: 3 }));
const bursts = computed(() => computeKleinbergBursts(filteredCorePapers.value, { s: 2.0, gamma: 1.0, minFreq: 3, topN: 16 }));

const quadColors = { motor: "#1b9e77", niche: "#7570b3", emerging: "#d95f02", basic: "#1f5f9e" };

function termLabel(term) {
  if (isEn.value) return term;
  return store.vocab?.keywordLabelsZh?.[term] ||
    Object.entries(store.vocab?.keywordSynonyms || {}).find(([word, id]) => id === term && /[\u3400-\u9fff]/u.test(word))?.[0] || term;
}
const option = computed(() => {
  if (view.value === "callon") {
    const cls = callon.value.clusters;
    if (!cls.length) return null;
    return {
      tooltip: {
        formatter: (p) => {
          const c = p.data.cluster;
          return `<b>${termLabel(c.label)}</b> (${c.quadrant})<br/>Centrality: ${c.centrality} · Density: ${c.density}<br/>Keywords: ${c.keywords.slice(0, 6).map(termLabel).join(", ")}`;
        },
      },
      grid: { top: 36, left: 56, right: 66, bottom: 44 },
      xAxis: { type: "value", name: isEn.value ? "Centrality" : "向心度" },
      yAxis: { type: "value", name: isEn.value ? "Density" : "密度" },
      series: [
        {
          type: "scatter",
          symbolSize: (d) => Math.max(22, Math.min(64, 16 + Math.sqrt(d[2]) * 6)),
          label: { show: true, position: "top", formatter: (p) => termLabel(p.data.cluster.label), fontSize: 11 },
          labelLayout: { hideOverlap: true },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { type: "dashed", color: "#94a3b8" },
            data: [{ xAxis: callon.value.medianCentrality }, { yAxis: callon.value.medianDensity }],
          },
          data: cls.map((c) => ({
            value: [c.centrality, c.density, c.totalFreq],
            cluster: c,
            itemStyle: { color: quadColors[c.quadrant], opacity: 0.82 },
          })),
        },
      ],
    };
  }

  const list = [...bursts.value.bursts].reverse();
  if (!list.length) return null;
  const minY = Math.min(...bursts.value.years);
  const maxY = Math.max(...bursts.value.years);

  return {
    tooltip: {
      formatter: (p) => {
        const b = p.data.burst;
        return `<b>${termLabel(b.keyword)}</b><br/>Burst: ${b.startYear}–${b.endYear}<br/>Strength: ${b.strength} (freq=${b.totalFreq})`;
      },
    },
    grid: { top: 20, left: 150, right: 24, bottom: 36 },
    xAxis: { type: "value", min: minY, max: maxY, axisLabel: { formatter: (v) => String(Math.round(v)) } },
    yAxis: { type: "category", data: list.map((b) => termLabel(b.keyword)) },
    series: [
      {
        type: "custom",
        renderItem(params, api) {
          const yIdx = api.value(0);
          const start = api.coord([api.value(1), yIdx]);
          const end = api.coord([api.value(2) + 0.85, yIdx]);
          const h = Math.min(18, api.size([0, 1])[1] * 0.55);
          return {
            type: "rect",
            shape: { x: start[0], y: start[1] - h / 2, width: Math.max(8, end[0] - start[0]), height: h, r: 4 },
            style: { fill: "#ef4444" },
          };
        },
        data: list.map((b, i) => ({ value: [i, b.startYear, b.endYear, b.strength], burst: b })),
      },
    ],
  };
});

const tableData = computed(() =>
  view.value === "callon"
    ? {
        headers: ["Cluster", "Quadrant", "Centrality", "Density", "Keywords"],
        rows: callon.value.clusters.map((c) => [termLabel(c.label), c.quadrant, c.centrality, c.density, c.keywords.map(termLabel).join(", ")]),
      }
    : {
        headers: ["Keyword", "Start", "End", "Strength", "Freq"],
        rows: bursts.value.bursts.map((b) => [termLabel(b.keyword), b.startYear, b.endYear, b.strength, b.totalFreq]),
      },
);

function onClick(params) {
  const kw = params?.data?.burst?.keyword || params?.data?.cluster?.label;
  if (kw) store.toggleKeyword(kw);
}
</script>

<style lang="scss" scoped>
.mini-btn {
  height: 28px;
  padding: 0 0.55rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.74rem;
  cursor: pointer;
  &.active {
    border-color: var(--main-color);
    color: var(--main-color);
    background: var(--main-color-bg);
  }
}
</style>
