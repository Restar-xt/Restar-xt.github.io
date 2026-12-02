<!-- E3 首现时间表与技术采纳曲线 -->
<template>
  <ChartFrame interaction="drawer"
    code="E3"
    :title="isEn ? 'First Appearance & Technology Adoption Curves' : '技术首现时间表与采纳曲线'"
    :subtitle="isEn ? 'Select up to 5 threads to compare 3-yr moving average adoption share' : '最多叠加 5 条技术脉络对比 3 年滑动平均采纳率（当年 n < 3 断线）'"
    :sample-count="filteredCorePapers.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Adoption rate = papers containing thread / total papers in year (omitted when annual total < 3), smoothed with a 3-year moving average.'
        : '采纳率 = 当年含该脉络论文数 / 当年总论文数（当年总数 < 3 时不画点），并计算 3 年滑动平均。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <div class="adoption-layout">
      <div class="first-list">
        <div class="list-head">{{ isEn ? "Thread First Appearance (click to toggle curve)" : "脉络首现（勾选叠加曲线，最多 5 条）" }}</div>
        <div
          v-for="row in threadFirstRows"
          :key="row.key"
          class="first-row"
          :class="{ selected: selectedThreads.includes(row.key) }"
        >
          <button type="button" class="toggle-btn" @click="toggleThread(row.key)">
            <span class="dot" :style="{ backgroundColor: row.color }" />
            <span class="fname">{{ tr(row.label) }}</span>
          </button>
          <button type="button" class="year-link" @click="store.openDrawer(row.paperId)">
            {{ row.year }} ↗
          </button>
        </div>
      </div>

      <div class="adoption-chart">
        <EChartBox v-if="option" ref="chartRef" :option="option" height="360px" />
        <EmptyState v-else />
      </div>
    </div>
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeAdoptionCurves, computeFirstAppearances } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);

const chartRef = ref(null);
const selectedThreads = ref(["no-blind-zone", "freeform", "athermal", "miniaturization", "tolerance-stray"]);

function toggleThread(tid) {
  const idx = selectedThreads.value.indexOf(tid);
  if (idx >= 0) {
    if (selectedThreads.value.length > 1) selectedThreads.value.splice(idx, 1);
  } else if (selectedThreads.value.length < 5) {
    selectedThreads.value.push(tid);
  }
}

const threadFirstRows = computed(() => {
  const evs = computeFirstAppearances(filteredCorePapers.value, vocab.value);
  return evs
    .filter((e) => e.kind === "thread")
    .map((e) => ({
      ...e,
      color: vocab.value?.threads?.find((t) => t.id === e.key)?.color || "#1f5f9e",
    }));
});

const curveData = computed(() => computeAdoptionCurves(filteredCorePapers.value, selectedThreads.value, 3));

const option = computed(() => {
  if (!curveData.value.years.length) return null;
  const series = curveData.value.series.map((s) => {
    const meta = vocab.value?.threads?.find((t) => t.id === s.id);
    return {
      name: meta ? tr(meta.label) : s.id,
      type: "line",
      smooth: 0.25,
      connectNulls: false,
      symbolSize: 6,
      itemStyle: { color: meta?.color },
      data: s.ma3,
    };
  });
  return {
    tooltip: { trigger: "axis", valueFormatter: (v) => (v == null ? "—" : `${v}%`) },
    legend: { top: 4, type: "scroll" },
    grid: { top: 42, left: 48, right: 20, bottom: 36 },
    xAxis: { type: "category", data: curveData.value.years },
    yAxis: { type: "value", name: isEn.value ? "Adoption (%)" : "采纳率 (%)", max: 100 },
    series,
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Thread" : "技术脉络", isEn.value ? "First Year" : "首现年份", isEn.value ? "First Paper" : "首现论文"],
  rows: threadFirstRows.value.map((r) => [tr(r.label), r.year, r.paperTitle]),
}));
</script>

<style lang="scss" scoped>
.adoption-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 1rem;
  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
}

.first-list {
  display: flex;
  flex-direction: column;
  gap: 0.32rem;
  max-height: 360px;
  overflow-y: auto;
  padding-right: 0.25rem;

  .list-head {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--main-font-second-color);
    margin-bottom: 0.2rem;
  }
}

.first-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
  padding: 0.26rem 0.45rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  font-size: 0.76rem;

  &.selected {
    border-color: var(--main-color);
    background: var(--main-color-bg);
  }

  .toggle-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    border: none;
    background: transparent;
    color: var(--main-font-color);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    text-align: left;
    min-width: 0;
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .fname {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .year-link {
    border: none;
    background: transparent;
    color: var(--main-color);
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
  }
}
</style>
