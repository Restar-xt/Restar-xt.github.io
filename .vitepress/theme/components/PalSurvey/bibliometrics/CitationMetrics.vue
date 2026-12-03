<!-- D5 语料内部引文计量（库内高被引 LCS、引文时滞与半衰期、跨阶段知识流动矩阵） -->
<template>
  <ChartFrame
    interaction="drawer"
    code="D5"
    :title="titleText"
    :subtitle="subtitleText"
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Local Citation Score (LCS) counts citations strictly within the filtered corpus (not global WoS/Scholar citations). Citation lag Δt = citing year − cited year; half-life is median Δt; Price Index is the share of citations with Δt ≤ 5 years.'
        : '库内被引数（LCS）仅统计当前筛选语料内部的互相引用（非 WoS/Google Scholar 外部总被引）。引文时滞 Δt = 引用年 − 被引年；半衰期为 Δt 中位数；普赖斯指数为 Δt ≤ 5 年的引文占比。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'lcs' }"
        @click="view = 'lcs'"
      >
        {{ isEn ? "Top LCS" : "库内高被引" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'lag' }"
        @click="view = 'lag'"
      >
        {{ isEn ? "Lag & Half-Life" : "时滞与半衰期" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'eraFlow' }"
        @click="view = 'eraFlow'"
      >
        {{ isEn ? "Era Flow" : "跨阶段引用" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="390px"
      @chart-click="onChartClick"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeLocalCitationMetrics } from "@/tools-core/literature/bibliometrics.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, eras, citations, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const view = ref("lcs");

onMounted(() => {
  store.ensureCitations();
});

const metrics = computed(() =>
  computeLocalCitationMetrics(
    filteredCorePapers.value,
    citations.value?.edges || [],
    eras.value,
    { topN: 12 },
  ),
);

const eraColorMap = computed(
  () => new Map(eras.value.map((e) => [e.id, e.color || "#1f5f9e"])),
);

const titleText = computed(() => {
  if (view.value === "lag") {
    return isEn.value
      ? "Citation Lag Distribution & Half-Life"
      : "内部引文时滞分布与半衰期";
  }
  if (view.value === "eraFlow") {
    return isEn.value ? "Cross-Era Citation Matrix" : "跨阶段知识引用矩阵";
  }
  return isEn.value
    ? "Top Locally Cited Papers (LCS)"
    : "库内高被引文献 Top 12（LCS）";
});

const subtitleText = computed(() => {
  const m = metrics.value;
  if (!m.totalEdges) {
    return isEn.value
      ? "No internal citation edges within current filter"
      : "当前筛选子集内无内部引用边";
  }
  return isEn.value
    ? `E=${m.totalEdges} internal edges (avg ${m.avgInternalRefs}/paper) · Half-life ${m.halfLife ?? "—"} yr · Price Index (≤5 yr) ${m.priceIndex ?? "—"}%`
    : `库内引文边 E=${m.totalEdges}（篇均 ${m.avgInternalRefs} 条）· 半衰期 ${m.halfLife ?? "—"} 年 · 普赖斯指数（≤5 年）${m.priceIndex ?? "—"}%`;
});

const option = computed(() => {
  const m = metrics.value;
  if (!m.totalEdges) return null;

  if (view.value === "lcs") {
    const list = m.topCited;
    if (!list.length) return null;
    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const item = list[params[0]?.dataIndex];
          if (!item) return "";
          const t = !isEn.value && item.titleZh ? item.titleZh : item.title;
          return `<strong>${item.author} (${item.year})</strong><br/>${t}<br/>LCS: ${item.lcs} (${item.lcsPerYear}/yr)`;
        },
      },
      grid: { top: 20, left: 155, right: 82, bottom: 30 },
      xAxis: { type: "value", name: "LCS", minInterval: 1 },
      yAxis: {
        type: "category",
        inverse: true,
        data: list.map((x) => `${x.author} (${x.year})`),
        axisLabel: { width: 142, overflow: "truncate", fontSize: 11 },
      },
      series: [
        {
          type: "bar",
          barMaxWidth: 20,
          data: list.map((x) => ({
            value: x.lcs,
            itemStyle: { color: eraColorMap.value.get(x.eraId) || "#1f5f9e" },
          })),
          label: {
            show: true,
            position: "right",
            fontSize: 10.5,
            formatter: (p) => {
              const item = list[p.dataIndex];
              return `${item.lcs} (${item.lcsPerYear}/yr)`;
            },
          },
        },
      ],
    };
  }

  if (view.value === "lag") {
    const lags = m.lags;
    if (!lags.length) return null;
    const lineColor = isDark.value ? "#f59e0b" : "#d95f02";
    return {
      tooltip: { trigger: "axis" },
      legend: { bottom: 0 },
      grid: { top: 34, left: 48, right: 50, bottom: 52 },
      xAxis: {
        type: "category",
        name: isEn.value ? "Lag (yr)" : "时滞（年）",
        data: lags.map((d) => String(d.lag)),
      },
      yAxis: [
        { type: "value", name: isEn.value ? "Edges" : "引文数", minInterval: 1 },
        { type: "value", name: isEn.value ? "Cum %" : "累计 %", min: 0, max: 100 },
      ],
      series: [
        {
          name: isEn.value ? "Citation count" : "引文数",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: "#1f5f9e" },
          data: lags.map((d) => d.count),
        },
        {
          name: isEn.value ? "Cumulative %" : "累计占比 (%)",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.2,
          symbolSize: 4,
          itemStyle: { color: lineColor },
          lineStyle: { color: lineColor, width: 2 },
          data: lags.map((d) => d.cumShare),
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { type: "dashed", color: "#ef4444", width: 1.3 },
            data: [{ yAxis: 50, name: isEn.value ? "Half-life 50%" : "半衰期 50%" }],
          },
        },
      ],
    };
  }

  const eraList = eras.value;
  if (!eraList.length) return null;
  const idxMap = new Map(eraList.map((e, i) => [e.id, i]));
  const data = [];
  let maxC = 1;
  for (const row of m.eraMatrix) {
    const r = idxMap.get(row.fromEraId);
    const c = idxMap.get(row.toEraId);
    if (r != null && c != null) {
      data.push([c, r, row.count]);
      if (row.count > maxC) maxC = row.count;
    }
  }
  const labels = eraList.map((e) => `${tr(e.name)} (${e.start}–${e.end})`);
  return {
    tooltip: {
      formatter: (p) => {
        const [c, r, v] = p.data;
        return `${isEn.value ? "Citing" : "引用阶段"}: <strong>${labels[r]}</strong><br/>${isEn.value ? "Cited" : "被引阶段"}: <strong>${labels[c]}</strong><br/>${isEn.value ? "Citations" : "引用次数"}: ${v}`;
      },
    },
    grid: { top: 24, left: 145, right: 32, bottom: 72 },
    xAxis: {
      type: "category",
      name: isEn.value ? "Cited Era" : "被引阶段",
      nameLocation: "middle",
      nameGap: 52,
      data: eraList.map((e) => tr(e.name)),
      axisLabel: { interval: 0, rotate: 16, fontSize: 11 },
    },
    yAxis: {
      type: "category",
      name: isEn.value ? "Citing Era" : "引用阶段",
      data: eraList.map((e) => tr(e.name)),
      axisLabel: { width: 132, overflow: "truncate", fontSize: 11 },
    },
    visualMap: {
      min: 0,
      max: maxC,
      show: false,
      inRange: {
        color: isDark.value
          ? ["#1e293b", "#1d4ed8", "#38bdf8"]
          : ["#eff6ff", "#60a5fa", "#1e3a8a"],
      },
    },
    series: [
      {
        type: "heatmap",
        data,
        label: { show: true, fontSize: 12, fontWeight: 600 },
        itemStyle: { borderColor: isDark.value ? "#0f172a" : "#ffffff", borderWidth: 2 },
      },
    ],
  };
});

function onChartClick(params) {
  if (view.value === "lcs") {
    const item = metrics.value.topCited[params.dataIndex];
    if (item?.id) store.openDrawer(item.id);
  }
}

const tableData = computed(() => {
  const m = metrics.value;
  if (view.value === "lag") {
    return {
      headers: [
        isEn.value ? "Lag (yr)" : "时滞（年）",
        isEn.value ? "Edges" : "引文数",
        isEn.value ? "Cum %" : "累计占比 (%)",
      ],
      rows: m.lags.map((d) => [d.lag, d.count, `${d.cumShare}%`]),
    };
  }
  return {
    headers: [
      isEn.value ? "Paper" : "文献",
      isEn.value ? "Year" : "年份",
      "LCS",
      isEn.value ? "LCS/yr" : "年均 LCS",
    ],
    rows: m.topCited.map((x) => [
      `${x.author} · ${!isEn.value && x.titleZh ? x.titleZh : x.title}`,
      x.year,
      x.lcs,
      x.lcsPerYear,
    ]),
  };
});
</script>

<style lang="scss" scoped>
.mini-btn {
  padding: 0.22rem 0.55rem;
  font-size: 0.74rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  cursor: pointer;

  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
}
</style>
