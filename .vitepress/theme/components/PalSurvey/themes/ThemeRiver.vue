<!-- C2 技术脉络河流图 & 脉络 × 年份气泡图 -->
<template>
  <ChartFrame
    interaction="filter"
    code="C1"
    :title="isEn ? 'Thread Evolution: ThemeRiver & Year Matrix' : '各技术脉络年度文献数'"
    :subtitle="
      isEn
        ? 'Click any stream or bubble to lock that technology thread'
        : '气泡大小 = 当年文献数；点击气泡按该技术脉络筛选'
    "
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :method-note="
      isEn
        ? 'ThemeRiver, annual matrix, or annual shares. Shares are omitted for years with fewer than three papers; multi-label shares may sum above 100%.'
        : '支持河流图、脉络×年份气泡矩阵与年度占比视图切换（年度样本不足 3 篇时占比断开；多标签占比之和可大于 100%），清晰呈现各年代热点兴衰与迁移。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small v-if="view === 'river'">{{
        isEn
          ? "Up to eight threads · see matrix for all"
          : "河流图最多显示八条脉络，完整数据见气泡图"
      }}</small>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'matrix' }"
        @click="view = 'matrix'"
      >
        {{ isEn ? "Bubble Matrix" : "气泡图" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'river' }"
        @click="view = 'river'"
      >
        {{ isEn ? "ThemeRiver" : "河流图" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'share' }"
        @click="view = 'share'"
      >
        {{ isEn ? "Annual share" : "年度占比" }}
      </button>
    </template>

    <div class="chart-wrap">
      <div v-if="store.filters.threads.length" class="status-pill">
        {{ isEn ? "Active thread:" : "已锁定脉络：" }}
        <strong>{{
          tr(activeThreads.find((t) => t.id === store.filters.threads[0])?.label)
        }}</strong>
      </div>
      <EChartBox
        v-if="option"
        ref="chartRef"
        :option="option"
        height="440px"
        @chart-click="onClick"
      />
      <EmptyState v-else />
    </div>
  </ChartFrame>
</template>

<script setup>
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

import { computeAdoptionCurves } from "@/tools-core/literature/evolution.mjs";
const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");
const filteredCorePapers = computed(() =>
  filterPapers(store.papers, { ...store.filters, threads: [] }, store.eras),
);

const chartRef = ref(null);
const view = ref("matrix");

const activeThreads = computed(() => {
  const list = vocab.value?.threads || [];
  return list
    .map((t) => ({
      ...t,
      total: filteredCorePapers.value.filter((p) => p.threads?.includes(t.id)).length,
    }))
    .sort(
      (a, b) =>
        Number(store.filters.threads.includes(b.id)) -
          Number(store.filters.threads.includes(a.id)) || b.total - a.total,
    );
});

const option = computed(() => {
  const papers = filteredCorePapers.value;
  const threads = activeThreads.value;
  if (!papers.length || !threads.length) return null;

  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);

  if (view.value === "share") {
    const adoption = computeAdoptionCurves(
      papers,
      threads.map((t) => t.id),
    );
    return {
      tooltip: { trigger: "axis" },
      legend: { bottom: 0, type: "scroll" },
      grid: { top: 25, left: 45, right: 25, bottom: 65 },
      xAxis: { type: "category", data: adoption.years },
      yAxis: { type: "value", name: "%", min: 0, max: 100 },
      series: adoption.series.map((row) => ({
        name: tr(threads.find((t) => t.id === row.id).label),
        type: "line",
        connectNulls: false,
        data: row.rawShare,
        itemStyle: { color: threads.find((t) => t.id === row.id).color },
      })),
    };
  }
  if (view.value === "river") {
    const riverData = [];
    for (let y = years[0]; y <= years.at(-1); y++) {
      for (const th of threads.slice(0, 8)) {
        const c = papers.filter((p) => p.year === y && p.threads?.includes(th.id)).length;
        riverData.push([`${y}-01-01`, c, tr(th.label)]);
      }
    }
    return {
      tooltip: { trigger: "axis" },
      legend: { top: 4, type: "scroll", data: threads.slice(0, 8).map((t) => tr(t.label)) },
      singleAxis: { top: 46, bottom: 32, type: "time" },
      series: [
        {
          type: "themeRiver",
          emphasis: { itemStyle: { shadowBlur: 12, shadowColor: "rgba(0,0,0,0.3)" } },
          label: { show: false },
          data: riverData,
        },
      ],
    };
  }

  // Matrix bubble view
  const reversed = [...threads].reverse();
  const data = [];
  reversed.forEach((th, yIdx) => {
    years.forEach((yr) => {
      const c = papers.filter((p) => p.year === yr && p.threads?.includes(th.id)).length;
      if (c > 0) {
        data.push({
          value: [yr, yIdx, c],
          threadId: th.id,
          threadName: tr(th.label),
          year: yr,
          itemStyle: {
            color: th.color,
            borderColor: isDark.value ? "rgba(22, 27, 34, 0.9)" : "rgba(255, 255, 255, 0.85)",
            borderWidth: 1.2,
            opacity:
              !store.filters.threads.length || store.filters.threads.includes(th.id) ? 0.9 : 0.18,
          },
        });
      }
    });
  });

  return {
    tooltip: {
      formatter: (p) => `<b>${p.data.threadName}</b> (${p.data.year}): <b>${p.data.value[2]}</b>`,
    },
    dataZoom: [{ type: "inside", xAxisIndex: 0 }],
    grid: { top: 18, left: isEn.value ? 142 : 136, right: 24, bottom: 34 },
    xAxis: {
      type: "value",
      min: years[0] - 1,
      max: years.at(-1) + 1,
      minInterval: 1,
      axisLabel: { formatter: String, fontSize: 11 },
      splitLine: { show: true, lineStyle: { type: "dashed", opacity: 0.25 } },
    },
    yAxis: {
      type: "category",
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: true, lineStyle: { type: "dashed", opacity: 0.18 } },
      axisLabel: {
        interval: 0,
        fontSize: 10.5,
        width: isEn.value ? 132 : 124,
        overflow: "truncate",
      },
      data: reversed.map((t) => ({
        value: tr(t.short || t.label),
        textStyle: {
          fontWeight: store.filters.threads.includes(t.id) ? "bold" : "normal",
          opacity: t.total ? 1 : 0.4,
        },
      })),
    },
    series: [
      {
        type: "scatter",
        symbolSize: (d) => Math.max(9, Math.min(30, 6 + d[2] * 5)),
        data,
      },
    ],
  };
});

function onClick(params) {
  const tid =
    params?.data?.threadId ||
    activeThreads.value.find(
      (t) =>
        tr(t.label) === ((Array.isArray(params?.data) ? params.data[2] : null) || params?.name),
    )?.id;
  if (tid) store.setSingleThread(tid, "C1");
}
</script>

<style lang="scss" scoped>
.chart-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  width: 100%;
  min-width: 0;
}
.status-pill {
  align-self: flex-start;
  font-size: 0.75rem;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
}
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
