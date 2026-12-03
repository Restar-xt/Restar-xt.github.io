<!-- A1 年度发文与生长曲线（堆叠柱 + 累计曲线 + 指数/Logistic 拟合 R²/AIC） -->
<template>
  <ChartFrame interaction="none"
    code="A1"
    :title="isEn ? 'Publication Growth & Price / Logistic Fit' : '年发文量及增长拟合（指数 / Logistic）'"
    :subtitle="fitSummary"
    :sample-count="growth.total"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Fits both Exponential and Logistic S-curves to cumulative counts and reports R² and AIC (omitted if year span < 10 or total < 30). Also displays 3-year JS divergence peaks for era periodization evidence.'
        : '对累计发文量同时执行指数与 Logistic 生长曲线拟合，给出 R² 与 AIC 择优展示（跨度 < 10 年或总数 < 30 篇时不拟合）；可切换查看分期依据（3年窗口 JS 散度）。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="groupBy" class="mini-select">
        <option value="architecture">{{ isEn ? "By Architecture" : "按结构类型" }}</option>
        <option value="venueType">{{ isEn ? "By Venue Type" : "按文献类型" }}</option>
        <option value="paradigm">{{ isEn ? "By Paradigm" : "按研究范式" }}</option>
      </select>
      <button type="button" class="mini-btn" :class="{ active: showJs }" @click="showJs = !showJs">
        {{ isEn ? "JS Periodization" : "分期依据 (JSD)" }}
      </button>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="420px" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeGrowthAnalysis } from "@/tools-core/literature/bibliometrics.mjs";
import { computePeriodizationJsCurve } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const groupBy = ref("architecture");
const showJs = ref(false);

const growth = computed(() => computeGrowthAnalysis(filteredCorePapers.value, groupBy.value, store.meta.lastCompleteYear));
const jsCurve = computed(() => computePeriodizationJsCurve(filteredCorePapers.value, 3));

const fitSummary = computed(() => {
  const f = growth.value.fit;
  if (!f) return isEn.value ? "Sample/span below fitting threshold" : "跨度或样本不足，暂不拟合";
  const pref = f[f.preferred];
  if (!pref) return "";
  return `${isEn.value ? "Fit through" : "拟合截至"} ${store.meta.lastCompleteYear} · ${f.preferred === "logistic" ? "Logistic S-curve" : "Exponential"} · R²=${pref.r2} · AIC=${pref.aic}`;
});

function labelColor(k) {
  const mapKey = groupBy.value === "architecture" ? "architectures" : groupBy.value === "venueType" ? "venueTypes" : "paradigms";
  const item = vocab.value?.[mapKey]?.find((x) => x.id === k);
  return { name: item ? tr(item.short || item.label) : k, color: item?.color };
}

const option = computed(() => {
  if (!growth.value.years.length) return null;
  if (showJs.value) {
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 36, left: 52, right: 24, bottom: 36 },
      xAxis: { type: "category", data: jsCurve.value.map((d) => d.year) },
      yAxis: { type: "value", name: "JS Divergence (bits)", max: 1 },
      series: [
        {
          name: "3-yr Window JSD",
          type: "line",
          smooth: 0.25,
          areaStyle: { opacity: 0.25 },
          itemStyle: { color: "#d95f02" },
          data: jsCurve.value.map((d) => d.jsd),
        },
      ],
    };
  }

  const stackSeries = Object.entries(growth.value.stacks).map(([k, arr]) => {
    const m = labelColor(k);
    return { name: m.name, type: "bar", stack: "annual", itemStyle: m.color ? { color: m.color } : undefined, data: arr };
  });

  const series = [
    ...stackSeries,
    {
      name: isEn.value ? "Cumulative" : "累计发文",
      type: "line",
      yAxisIndex: 1,
      smooth: 0.2,
      symbolSize: 5,
      lineStyle: { width: 2.2, color: isDark.value ? "#e6edf3" : "#111827" },
      itemStyle: { color: isDark.value ? "#e6edf3" : "#111827" },
      data: growth.value.cumulative.map((value, i) => ({ value, symbol: growth.value.years[i] > store.meta.lastCompleteYear ? "emptyCircle" : "circle" })),
    },
  ];

  const f = growth.value.fit;
  if (f?.[f.preferred]) {
    series.push({
      name: `${f.preferred === "logistic" ? "Logistic Fit" : "Exp Fit"} (R²=${f[f.preferred].r2})`,
      type: "line",
      yAxisIndex: 1,
      symbol: "none",
      lineStyle: { width: 2, type: "dashed", color: "#ef4444" },
      data: f[f.preferred].predicted,
    });
  }

  return {
    tooltip: { trigger: "axis" },
    legend: { bottom: 0, type: "scroll" },
    grid: { top: 44, left: 46, right: 52, bottom: 62 },
    xAxis: { type: "category", data: growth.value.years },
    yAxis: [
      { type: "value", name: isEn.value ? "Annual" : "年发文" },
      { type: "value", name: isEn.value ? "Cumulative" : "累计" },
    ],
    series,
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Year" : "年份", isEn.value ? "Annual" : "年发文", isEn.value ? "Cumulative" : "累计"],
  rows: growth.value.years.map((y, i) => [y, growth.value.annual[i], growth.value.cumulative[i]]),
}));
</script>

<style lang="scss" scoped>
.mini-select,
.mini-btn {
  height: 28px;
  padding: 0 0.5rem;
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
