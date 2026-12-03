<!-- C2 技术脉络河流图 & 脉络 × 年份气泡图 -->
<template>
  <ChartFrame interaction="filter"
    code="C2"
    :title="isEn ? 'Thread Evolution: ThemeRiver & Year Matrix' : '各技术脉络年度文献数'"
    :subtitle="isEn ? 'Click any stream or bubble to lock that technology thread' : '气泡大小 = 当年文献数；点击气泡按该技术脉络筛选'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Visualizes annual volume of top technology threads as either a continuous ThemeRiver streamgraph or a Thread × Year bubble matrix.'
        : '支持河流图（ThemeRiver）与脉络×年份气泡矩阵双视图切换，清晰呈现各年代热点兴衰与迁移。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small v-if="view === 'river'">{{ isEn ? "Up to eight threads · see matrix for all" : "河流图最多显示八条脉络，完整数据见气泡图" }}</small>
      <button type="button" class="mini-btn" :class="{ active: view === 'matrix' }" @click="view = 'matrix'">
        {{ isEn ? "Bubble Matrix" : "气泡图" }}
      </button>
      <button type="button" class="mini-btn" :class="{ active: view === 'river' }" @click="view = 'river'">
        {{ isEn ? "ThemeRiver" : "河流图" }}
      </button>
    </template>

    <div class="guide-layout"><aside><details :open="wide"><summary>{{ isEn ? "Reading guide" : "读图指南" }}</summary>{{ isEn ? "Bubble size counts papers. Papers can have multiple threads. Click again to clear. The river shows up to eight threads." : "气泡大小表示当年文献数。一篇文献可属于多条脉络。点击筛选，再点取消；浅色行保留原统计基数。河流图最多显示八条脉络。" }} {{ isEn ? "Recent years have partial coverage." : "最近两年的收录尚不完整。" }}</details>
    <p v-if="store.filters.threads.length">{{ tr(activeThreads.find(t => t.id === store.filters.threads[0])?.label) }}</p>
    </aside><div><EChartBox v-if="option" ref="chartRef" :option="option" :height="view === 'river' ? '400px' : (100 + activeThreads.length * 30) + 'px'" @chart-click="onClick" />
    <EmptyState v-else /></div></div>
  </ChartFrame>
</template>

<script setup>
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { vocab } = storeToRefs(store);
const filteredCorePapers = computed(() => filterPapers(store.papers, { ...store.filters, threads: [] }, store.eras));

const wide = ref(false);
onMounted(() => { wide.value = window.matchMedia("(min-width: 900px)").matches; });
const chartRef = ref(null);
const view = ref("matrix");

const activeThreads = computed(() => {
  const list = vocab.value?.threads || [];
  return list
    .map((t) => ({
      ...t,
      total: filteredCorePapers.value.filter((p) => p.threads?.includes(t.id)).length,
    }))
    .sort((a, b) => Number(store.filters.threads.includes(b.id)) - Number(store.filters.threads.includes(a.id)) || b.total - a.total);
});

const option = computed(() => {
  const papers = filteredCorePapers.value;
  const threads = activeThreads.value;
  if (!papers.length || !threads.length) return null;

  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);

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
          itemStyle: { color: th.color, opacity: !store.filters.threads.length || store.filters.threads.includes(th.id) ? 0.85 : 0.15 },
        });
      }
    });
  });

  return {
    tooltip: {
      formatter: (p) => `<b>${p.data.threadName}</b> (${p.data.year}): <b>${p.data.value[2]}</b>`,
    },
    dataZoom: [{ type: "inside", xAxisIndex: 0 }],
    grid: { top: 20, left: 150, right: 24, bottom: 38 },
    xAxis: { type: "value", min: years[0] - 1, max: years.at(-1) + 1, minInterval: 1, axisLabel: { formatter: String } },
    yAxis: { type: "category", axisLabel: { interval: 0 }, data: reversed.map(t => ({ value: tr(t.label), textStyle: { fontWeight: store.filters.threads.includes(t.id) ? "bold" : "normal", opacity: t.total ? 1 : 0.4 } })) },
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
  const tid = params?.data?.threadId || activeThreads.value.find(t => tr(t.label) === ((Array.isArray(params?.data) ? params.data[2] : null) || params?.name))?.id;
  if (tid) store.setSingleThread(tid, "C2");
}
</script>

<style lang="scss" scoped>
.guide-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(180px, 24%);
  gap: 1rem;
  align-items: start;
  aside { grid-column: 2; grid-row: 1; background: var(--main-card-second-background); padding: .8rem; border-radius: 8px; }
  summary { font-weight: 600; cursor: pointer; }
  > div { min-width: 0; grid-column: 1; grid-row: 1; }
  @media (max-width: 899px) {
    display: flex;
    flex-direction: column;
    > * { width: 100%; box-sizing: border-box; }
  }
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
