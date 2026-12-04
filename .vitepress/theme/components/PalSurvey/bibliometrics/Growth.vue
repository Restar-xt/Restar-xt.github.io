<!-- D1 年度发文趋势、技术路线堆叠与增长模型拟合（指数 / Logistic + 阶段底色带 + JSD 分期依据） -->
<template>
  <ChartFrame
    interaction="filter"
    code="D1"
    :title="
      showJs
        ? isEn
          ? 'Periodization Evidence (3-yr Sliding JSD)'
          : '分期量化依据（3 年滑动窗口 JS 散度）'
        : isEn
          ? 'Annual Publications by Route & Growth Fit'
          : '年度文献数量、技术路线分布与增长拟合'
    "
    :subtitle="subtitleText"
    :sample-count="growth.total"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Stacks annual publications by architecture, spectrum, venue type, or paper type, overlaid with cumulative counts (incomplete year shown as hollow circle and excluded from fitting) and Exponential / Logistic S-curve fits (R², AIC, ΔAIC; omitted if span < 10 yr or n < 30). Toggle JSD to inspect 3-year sliding Jensen-Shannon divergence against curated era boundaries.'
        : '按结构路线、波段、文献类型或研究类型堆叠展示年度发文量，右轴叠加累计曲线（未满年份以空心点与虚线标示且不参与拟合）及指数 / Logistic S 曲线拟合（展示 R²、AIC、ΔAIC；跨度 < 10 年或样本 < 30 篇时不拟合）。可切换 3 年滑动窗口 JS 散度对照人工分期边界。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-if="!showJs" v-model="groupBy" class="mini-select">
        <option value="architecture">{{ isEn ? "By Architecture" : "按结构路线" }}</option>
        <option value="spectrum">{{ isEn ? "By Spectrum" : "按工作波段" }}</option>
        <option value="venueType">{{ isEn ? "By Venue Type" : "按文献类型" }}</option>
        <option value="paperType">{{ isEn ? "By Paper Type" : "按研究类型" }}</option>
      </select>
      <button
        v-if="!showJs"
        type="button"
        class="mini-btn"
        :class="{ active: showMilestones }"
        @click="showMilestones = !showMilestones"
      >
        {{ isEn ? "Milestones" : "里程碑标注" }}
      </button>
      <button type="button" class="mini-btn" :class="{ active: showJs }" @click="showJs = !showJs">
        {{ isEn ? "JS Periodization" : "分期依据 (JSD)" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="420px"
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
import { computeGrowthAnalysis } from "@/tools-core/literature/bibliometrics.mjs";
import { computePeriodizationJsCurve } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, vocab, eras, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const groupBy = ref("architecture");
const showJs = ref(false);
const showMilestones = ref(true);

const lastComplete = computed(() => store.meta?.lastCompleteYear ?? new Date().getFullYear() - 1);
const growth = computed(() =>
  computeGrowthAnalysis(filteredCorePapers.value, groupBy.value, lastComplete.value),
);
const jsCurve = computed(() => computePeriodizationJsCurve(filteredCorePapers.value, 3));

const MILESTONES = [
  { year: 1985, zh: "1985 FCP原型", en: "1985 FCP" },
  { year: 2007, zh: "2007 胶合多块", en: "2007 Cemented" },
  { year: 2015, zh: "2015 双通道无盲区", en: "2015 Dual-Ch" },
  { year: 2022, zh: "2022 紧凑计算成像", en: "2022 Minimalist" },
];

const subtitleText = computed(() => {
  if (showJs.value) {
    return isEn.value
      ? "3-year sliding window JSD (bits) with curated era boundaries (2006 / 2013 / 2020)"
      : "3 年滑动窗口 JS 散度（bit），竖线标示人工历史分期边界（2006 / 2013 / 2020）";
  }
  const f = growth.value.fit;
  const incompleteSuffix = growth.value.years.some((y) => y > lastComplete.value)
    ? isEn.value
      ? ` · ${lastComplete.value + 1}* incomplete`
      : ` · ${lastComplete.value + 1}* 未满年`
    : "";
  if (!f) {
    return (
      (isEn.value ? "Sample/span below fitting threshold" : "跨度或样本不足，暂不拟合") +
      incompleteSuffix
    );
  }
  const pref = f[f.preferred];
  const other = f[f.preferred === "logistic" ? "exponential" : "logistic"];
  const deltaAic =
    pref && other && Number.isFinite(pref.aic) && Number.isFinite(other.aic)
      ? Math.abs(other.aic - pref.aic).toFixed(1)
      : null;
  const modelName = f.preferred === "logistic" ? "Logistic S" : isEn.value ? "Exponential" : "指数";
  const dStr = deltaAic != null ? ` · ΔAIC=${deltaAic}` : "";
  return `${isEn.value ? "Fit through" : "拟合截至"} ${lastComplete.value} · ${modelName} · R²=${pref.r2} · AIC=${pref.aic}${dStr}${incompleteSuffix}`;
});

function labelColor(k) {
  const mapKey =
    groupBy.value === "architecture"
      ? "architectures"
      : groupBy.value === "spectrum"
        ? "spectrum"
        : groupBy.value === "venueType"
          ? "venueTypes"
          : "paperTypes";
  const item = vocab.value?.[mapKey]?.find((x) => x.id === k);
  return { name: item ? tr(item.short || item.label) : k, color: item?.color };
}

const option = computed(() => {
  if (!growth.value.years.length) return null;
  const yearsStr = growth.value.years.map((y) =>
    y > lastComplete.value ? `${y}*` : String(y),
  );

  if (showJs.value) {
    const jsYears = jsCurve.value.map((d) => String(d.year));
    const eraLines = eras.value
      .slice(1)
      .map((era, ei) => ({
        xAxis: String(era.start),
        name: tr(era.name),
        lineStyle: { color: era.color || "#64748b", type: "dashed", width: 1.5 },
        label: {
          formatter: isEn.value ? `${era.start}` : `${era.start} ${tr(era.name)}`,
          position: "insideEndTop",
          distance: ei % 2 === 0 ? 4 : 20,
          fontSize: 10,
          color: isDark.value ? "#cbd5e1" : "#334155",
        },
      }))
      .filter((l) => jsYears.includes(l.xAxis));

    return {
      tooltip: { trigger: "axis" },
      grid: { top: 48, left: 56, right: 28, bottom: 42 },
      xAxis: { type: "category", data: jsYears },
      yAxis: { type: "value", name: "JS Divergence (bits)", max: 1 },
      series: [
        {
          name: isEn.value ? "3-yr Window JSD" : "3 年窗口 JSD",
          type: "line",
          smooth: 0.25,
          areaStyle: { opacity: 0.22 },
          itemStyle: { color: "#d95f02" },
          data: jsCurve.value.map((d) => d.jsd),
          markLine: eraLines.length ? { symbol: "none", data: eraLines } : undefined,
        },
      ],
    };
  }

  const stackSeries = Object.entries(growth.value.stacks).map(([k, arr], idx) => {
    const m = labelColor(k);
    return {
      name: m.name,
      type: "bar",
      stack: "annual",
      barMaxWidth: 22,
      itemStyle: m.color ? { color: m.color } : undefined,
      data: arr,
      markArea:
        idx === 0 && eras.value.length
          ? {
              silent: true,
              label: {
                show: true,
                position: "top",
                distance: 8,
                fontSize: isEn.value ? 9.5 : 10.5,
                lineHeight: 12,
                width: isEn.value ? 105 : 110,
                overflow: "break",
                fontWeight: 500,
                color: isDark.value ? "rgba(226,232,240,0.72)" : "rgba(30,41,59,0.68)",
              },
              data: eras.value
                .map((era, ei) => {
                  const startIdx = growth.value.years.findIndex((y) => y >= era.start);
                  let endIdx = -1;
                  for (let i = growth.value.years.length - 1; i >= 0; i--) {
                    if (growth.value.years[i] <= era.end) {
                      endIdx = i;
                      break;
                    }
                  }
                  if (startIdx < 0 || endIdx < startIdx) return null;
                  return [
                    {
                      name: tr(era.name),
                      xAxis: yearsStr[startIdx],
                      itemStyle: {
                        color:
                          ei % 2 === 0
                            ? isDark.value
                              ? "rgba(148,163,184,0.06)"
                              : "rgba(31,95,158,0.045)"
                            : "transparent",
                      },
                    },
                    { xAxis: yearsStr[endIdx] },
                  ];
                })
                .filter(Boolean),
            }
          : undefined,
      markLine:
        idx === 0 && showMilestones.value
          ? {
              silent: true,
              symbol: ["none", "none"],
              lineStyle: { type: "dotted", color: isDark.value ? "#94a3b8" : "#64748b", width: 1.2 },
              label: {
                show: true,
                position: "insideEndTop",
                distance: 4,
                padding: [2, 4, 2, 4],
                borderRadius: 3,
                backgroundColor: isDark.value ? "rgba(15,23,42,0.75)" : "rgba(255,255,255,0.82)",
                fontSize: 10,
                color: isDark.value ? "#cbd5e1" : "#334155",
                formatter: "{b}",
              },
              data: MILESTONES.filter((ms) => growth.value.years.includes(ms.year)).map(
                (ms, mi) => ({
                  name: isEn.value ? ms.en : ms.zh,
                  xAxis: ms.year > lastComplete.value ? `${ms.year}*` : String(ms.year),
                  label: {
                    distance: mi % 2 === 0 ? 4 : 24,
                  },
                }),
              ),
            }
          : undefined,
    };
  });

  const cumLineColor = isDark.value ? "#e6edf3" : "#111827";
  const series = [
    ...stackSeries,
    {
      name: isEn.value ? "Cumulative" : "累计发文",
      type: "line",
      yAxisIndex: 1,
      smooth: 0.2,
      symbolSize: 6,
      lineStyle: { width: 2.2, color: cumLineColor },
      itemStyle: { color: cumLineColor },
      data: growth.value.cumulative.map((value, i) => ({
        value,
        symbol: growth.value.years[i] > lastComplete.value ? "emptyCircle" : "circle",
        symbolSize: growth.value.years[i] > lastComplete.value ? 8 : 5,
      })),
    },
  ];

  const f = growth.value.fit;
  if (f?.[f.preferred]) {
    const fitCount = growth.value.years.filter((y) => y <= lastComplete.value).length;
    const padded = [
      ...f[f.preferred].predicted.slice(0, fitCount),
      ...new Array(Math.max(0, growth.value.years.length - fitCount)).fill(null),
    ];
    series.push({
      name: `${f.preferred === "logistic" ? "Logistic" : "Exp"} (R²=${f[f.preferred].r2})`,
      type: "line",
      yAxisIndex: 1,
      symbol: "none",
      lineStyle: { width: 2, type: "dashed", color: "#ef4444" },
      itemStyle: { color: "#ef4444" },
      data: padded,
    });
  }

  return {
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: { type: "scroll", bottom: 0 },
    grid: { top: isEn.value ? 80 : 64, left: 52, right: 54, bottom: 56 },
    xAxis: { type: "category", data: yearsStr },
    yAxis: [
      {
        type: "value",
        name: isEn.value ? "Annual" : "年度篇数",
        nameGap: 14,
        minInterval: 1,
      },
      {
        type: "value",
        name: isEn.value ? "Cumul." : "累计篇数",
        nameGap: 14,
        minInterval: 1,
      },
    ],
    series,
  };
});

function onChartClick(params) {
  if (showJs.value || !params?.name) return;
  const year = Number(String(params.name).replace("*", ""));
  if (Number.isInteger(year)) {
    const cur = store.filters.yearRange;
    if (cur && cur[0] === year && cur[1] === year) {
      store.changeFilters({ yearRange: null }, "D1");
    } else {
      store.changeFilters({ yearRange: [year, year] }, "D1");
    }
  }
}

const tableData = computed(() => {
  if (showJs.value) {
    return {
      headers: [isEn.value ? "Year" : "年份", "JSD (bits)"],
      rows: jsCurve.value.map((d) => [d.year, d.jsd]),
    };
  }
  return {
    headers: [
      isEn.value ? "Year" : "年份",
      isEn.value ? "Annual" : "年度篇数",
      isEn.value ? "Cumulative" : "累计篇数",
      isEn.value ? "Status" : "统计状态",
    ],
    rows: growth.value.years.map((y, i) => [
      y,
      growth.value.annual[i],
      growth.value.cumulative[i],
      y > lastComplete.value
        ? isEn.value
          ? "Incomplete"
          : "未满年"
        : isEn.value
          ? "Complete"
          : "完整年",
    ]),
  };
});
</script>

<style lang="scss" scoped>
.mini-select,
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
