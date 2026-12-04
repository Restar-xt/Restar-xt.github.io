<!-- C2 技术脉络活跃年份区间（首次–最近年份横线 + 中位年份圆点 + 右侧近 5 年占比） -->
<template>
  <ChartFrame
    interaction="filter"
    code="C2"
    :title="isEn ? 'Technology Thread Active Year Span' : '技术脉络活跃年份区间'"
    :subtitle="
      isEn
        ? 'Line = first to latest year · dot = median year (size = n) · right = recent 5y share'
        : '横线 = 首次至最近出现年份 · 圆点 = 中位年份（大小 = 文献数）· 右侧 = 近 5 年占比'
    "
    :sample-count="poolPapers.length"
    :sample-papers="poolPapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Multi-label papers are counted once per thread. Incomplete years beyond the last complete year are excluded from the recent 5-year share. Threads with n < 3 are muted.'
        : '多标签文献在每条所属脉络中各计一次；未满年份不计入近 5 年；n < 3 的脉络用浅色显示。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="440px"
      @chart-click="onClick"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { computeThreadLifespan } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { vocab, academicWhite, eras, meta } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);

const poolPapers = computed(() =>
  filterPapers(store.papers, { ...store.filters, threads: [], threadPair: null }, eras.value),
);

const lastComplete = computed(() => meta.value?.lastCompleteYear ?? new Date().getFullYear() - 1);

const threadMap = computed(() => new Map((vocab.value?.threads || []).map((t) => [t.id, t])));

const lifespan = computed(() => {
  const ids = (vocab.value?.threads || []).map((t) => t.id);
  return computeThreadLifespan(poolPapers.value, ids, lastComplete.value);
});

const activeRows = computed(() => lifespan.value.rows.filter((r) => r.n > 0));

const option = computed(() => {
  const rows = activeRows.value;
  if (!rows.length) return null;
  const dark = isDark.value;
  const minY = lifespan.value.minYear - 1;
  const maxY = lifespan.value.maxYear + 1;
  const labels = rows.map((r) => {
    const item = threadMap.value.get(r.id);
    return tr(item?.short || item?.label) || r.id;
  });
  const fullLabels = rows.map((r) => tr(threadMap.value.get(r.id)?.label) || r.id);
  const selectedThreads = new Set(store.filters.threads);

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) => {
        const r = rows[p.dataIndex];
        if (!r) return "";
        const name = fullLabels[p.dataIndex];
        return `<b>${name}</b> (n = ${r.n})<br/>${isEn.value ? "Span" : "活跃区间"}: ${r.firstYear}–${r.lastYear}<br/>${isEn.value ? "Median" : "中位年份"}: <b>${r.medianYear}</b><br/>${isEn.value ? "Recent 5y share" : "近 5 年占比"}: <b>${r.recentShare}%</b> (${r.recentCount}/${r.n})`;
      },
    },
    grid: { top: 20, left: isEn.value ? 142 : 132, right: 64, bottom: 32 },
    xAxis: {
      type: "value",
      min: minY,
      max: maxY,
      minInterval: 2,
      axisLabel: { formatter: String, fontSize: 11 },
      splitLine: { show: true, lineStyle: { type: "dashed", opacity: 0.25 } },
    },
    yAxis: [
      {
        type: "category",
        inverse: true,
        data: labels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: 0,
          fontSize: 10.5,
          width: isEn.value ? 132 : 122,
          overflow: "truncate",
          formatter: (val, idx) => (rows[idx]?.n < 3 ? `${val} *` : val),
        },
      },
      {
        type: "category",
        inverse: true,
        position: "right",
        data: rows.map((r) => `${Math.round(r.recentShare)}%`),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: 0,
          fontSize: 10.5,
          fontFamily: "var(--font-mono)",
          color: dark ? "#94a3b8" : "#64748b",
        },
      },
    ],
    series: [
      {
        type: "custom",
        renderItem(params, api) {
          const idx = params.dataIndex;
          const r = rows[idx];
          const metaItem = threadMap.value.get(r.id);
          const baseColor = metaItem?.color || "#1f5f9e";
          const muted = r.n < 3;
          const dimmed = selectedThreads.size > 0 && !selectedThreads.has(r.id);
          const opacity = dimmed ? 0.22 : muted ? 0.48 : 0.92;
          const pStart = api.coord([r.firstYear, idx]);
          const pEnd = api.coord([r.lastYear, idx]);
          const pMed = api.coord([r.medianYear, idx]);
          const radius = Math.max(4.5, Math.min(13, 3.5 + Math.sqrt(r.n) * 1.45));

          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: pStart[0], y1: pStart[1], x2: pEnd[0], y2: pEnd[1] },
                style: {
                  stroke: baseColor,
                  lineWidth: muted ? 2 : 3.2,
                  opacity,
                },
              },
              {
                type: "circle",
                shape: { cx: pStart[0], cy: pStart[1], r: 2.5 },
                style: { fill: baseColor, opacity },
              },
              {
                type: "circle",
                shape: { cx: pEnd[0], cy: pEnd[1], r: 2.5 },
                style: { fill: baseColor, opacity },
              },
              {
                type: "circle",
                shape: { cx: pMed[0], cy: pMed[1], r: radius },
                style: {
                  fill: baseColor,
                  stroke: dark ? "#0f172a" : "#ffffff",
                  lineWidth: 1.5,
                  opacity,
                },
              },
            ],
          };
        },
        data: rows.map((r, i) => ({ value: [r.medianYear, i], threadId: r.id })),
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [
    isEn.value ? "Thread" : "技术脉络",
    "n",
    isEn.value ? "First" : "首次",
    isEn.value ? "Median" : "中位",
    isEn.value ? "Latest" : "最近",
    isEn.value ? "Recent 5y" : "近 5 年占比",
  ],
  rows: lifespan.value.rows.map((r) => [
    tr(threadMap.value.get(r.id)?.label) || r.id,
    r.n,
    r.firstYear ?? "—",
    r.medianYear ?? "—",
    r.lastYear ?? "—",
    r.n ? `${r.recentShare}%` : "—",
  ]),
}));

function onClick(params) {
  const tid = params?.data?.threadId || activeRows.value[params?.dataIndex]?.id;
  if (tid) store.setSingleThread(tid, "C2");
}
</script>
