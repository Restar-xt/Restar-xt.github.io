<!-- C2 技术脉络主题河流图 & 脉络 × 年份热点矩阵 -->
<template>
  <ChartFrame interaction="filter"
    code="C2"
    :title="isEn ? 'Thread Evolution: ThemeRiver & Year Matrix' : '技术脉络演进：主题河流与年代热点矩阵'"
    :subtitle="isEn ? 'Click any stream or bubble to lock that technology thread' : '点击任意河道或气泡立即锁定该技术脉络系列文章'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Visualizes annual volume of top technology threads as either a continuous ThemeRiver streamgraph or a Thread × Year bubble matrix.'
        : '支持主题河流图（ThemeRiver）与脉络×年份气泡矩阵双视图切换，清晰呈现各年代热点兴衰与迁移。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button type="button" class="mini-btn" :class="{ active: view === 'matrix' }" @click="view = 'matrix'">
        {{ isEn ? "Bubble Matrix" : "热点矩阵" }}
      </button>
      <button type="button" class="mini-btn" :class="{ active: view === 'river' }" @click="view = 'river'">
        {{ isEn ? "ThemeRiver" : "主题河流" }}
      </button>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="400px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);

const chartRef = ref(null);
const view = ref("matrix");

const activeThreads = computed(() => {
  const list = vocab.value?.threads || [];
  return list
    .map((t) => ({
      ...t,
      total: filteredCorePapers.value.filter((p) => p.threads?.includes(t.id)).length,
    }))
    .filter((t) => t.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);
});

const option = computed(() => {
  const papers = filteredCorePapers.value;
  const threads = activeThreads.value;
  if (!papers.length || !threads.length) return null;

  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);

  if (view.value === "river") {
    const riverData = [];
    for (const y of years) {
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
    years.forEach((yr, xIdx) => {
      const c = papers.filter((p) => p.year === yr && p.threads?.includes(th.id)).length;
      if (c > 0) {
        data.push({
          value: [xIdx, yIdx, c],
          threadId: th.id,
          threadName: tr(th.label),
          year: yr,
          itemStyle: { color: th.color, opacity: 0.85 },
        });
      }
    });
  });

  return {
    tooltip: {
      formatter: (p) => `<b>${p.data.threadName}</b> (${p.data.year}): <b>${p.data.value[2]}</b>`,
    },
    grid: { top: 20, left: 150, right: 24, bottom: 38 },
    xAxis: { type: "category", data: years },
    yAxis: { type: "category", data: reversed.map((t) => tr(t.label)) },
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
  const tid = params?.data?.threadId;
  if (tid) store.setSingleThread(tid);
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
