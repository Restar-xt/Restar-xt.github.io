<!-- A3 光学指标逐篇演进图（展示全部文献散点 + 可选波段筛选 + 5年滚动中位数/IQR + 完整逐篇数据表） -->
<template>
  <ChartFrame
    interaction="drawer"
    code="A3"
    :title="
      isEn ? 'Optical Metric Distribution Across All Papers' : '各文献光学指标随年份演进'
    "
    :subtitle="
      isEn
        ? 'Every dot is a paper (click for details) · dashed line = 5-yr rolling median'
        : '每个点代表一篇文献（点击查看详情）· 虚线 = 5 年滚动中位数，阴影 = 四分位带'
    "
    :sample-count="evo.points.length"
    :sample-papers="samplePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Plots every paper reporting the selected metric (excluding reviews/books). Defaults to all wavebands so broadband/IR designs are included; use the band selector to isolate a single band. Rolling median/IQR requires n ≥ 5 in a 5-year window.'
        : '逐篇绘制报告该指标的全部文献（排除综述/专著）。默认包含全部波段（含宽波段/红外设计），也可通过右上角波段下拉切换单波段对比；5 年滚动窗口内样本 < 5 时中位线自动断开。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="bandScope" class="metric-select" :aria-label="isEn ? 'Waveband' : '波段范围'">
        <option value="all">{{ isEn ? "All bands" : "全部波段" }}</option>
        <option v-for="s in vocab?.spectrum || []" :key="s.id" :value="s.id">
          {{ tr(s.label) }}
        </option>
      </select>
      <select v-model="metric" class="metric-select" :aria-label="isEn ? 'Metric' : '光学指标'">
        <option v-for="m in metricOptions" :key="m.id" :value="m.id">{{ m.label }}</option>
      </select>
      <label class="frontier-check">
        <input v-model="showFrontier" type="checkbox" />
        <span>{{ isEn ? "Best envelope" : "最优包络" }}</span>
      </label>
    </template>

    <div v-if="evo.points.length >= 2">
      <EChartBox ref="chartRef" :option="option" height="400px" @chart-click="onClick" />

      <div class="paper-index-wrap">
        <div class="index-head">
          <span class="strip-label">
            {{
              isEn
                ? `All ${evo.points.length} papers with this metric (newest first):`
                : `全部 ${evo.points.length} 篇含该指标的文献（按年份倒序，点击看详情）：`
            }}
          </span>
        </div>
        <div class="paper-pills">
          <button
            v-for="pt in orderedPoints"
            :key="pt.paperId"
            type="button"
            class="rec-pill"
            :class="{ 'is-own': pt.isOwnWork }"
            :title="pt.title"
            @click="store.openDrawer(pt.paperId)"
          >
            <strong>{{ pt.year }}</strong> · {{ pt.value }}{{ unit }}
            <span class="pill-author">{{ pt.author }}</span>
          </button>
        </div>
      </div>
    </div>
    <p v-else>
      {{
        isEn
          ? "Fewer than two papers report this metric in the selected scope."
          : "当前范围内报告该指标的文献不足两篇。"
      }}
    </p>
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeMetricRecordEvolution } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab, filters } = storeToRefs(store);

const chartRef = ref(null);
const metric = ref("fullFov");
const bandScope = ref("all");
const showFrontier = ref(false);

// Sync band selector if user picks a global spectrum filter
watch(
  () => filters.value.spectrum[0],
  (spec) => {
    bandScope.value = spec || "all";
  },
  { immediate: true },
);

const metricKeys = [
  "fullFov",
  "fno",
  "blindZone",
  "ttl",
  "compactness",
  "elementCount",
  "distortion",
  "tempRange",
];
const metricOptions = computed(() =>
  metricKeys.map((id) => ({
    id,
    label: vocab.value?.metrics?.[id] ? tr(vocab.value.metrics[id].label) : id,
  })),
);
const unit = computed(() => vocab.value?.metrics?.[metric.value]?.unit || "");

const scopedPapers = computed(() => {
  const base = filteredCorePapers.value.filter(
    (p) => p.paperType !== "review" && p.venueType !== "book",
  );
  if (bandScope.value === "all") return base;
  return base.filter((p) => p.spectrum?.includes(bandScope.value));
});

const evo = computed(() =>
  computeMetricRecordEvolution(scopedPapers.value, metric.value, vocab.value, false),
);

const paperMap = computed(() => new Map(scopedPapers.value.map((p) => [p.id, p])));

const orderedPoints = computed(() =>
  [...evo.value.points]
    .sort((a, b) => b.year - a.year || b.value - a.value)
    .map((pt) => {
      const p = paperMap.value.get(pt.paperId);
      return {
        ...pt,
        author: p?.authors?.[0]?.name || "",
        bands: (p?.spectrum || []).map((s) => s.toUpperCase()).join("/"),
      };
    }),
);

const samplePapers = computed(() =>
  scopedPapers.value.filter((p) => evo.value.points.some((point) => point.paperId === p.id)),
);

const option = computed(() => {
  const pts = evo.value.points;
  const recs = evo.value.records;
  const roll = evo.value.rolling;

  const years = pts.map((p) => p.year).filter(Number.isFinite);
  const minYear = years.length ? Math.min(...years) - 1 : 1985;
  const maxYear = years.length ? Math.max(...years) + 1 : 2026;

  // Build contiguous IQR segments for custom polygon band (avoids ECharts stacking x-values on value axis)
  const iqrSegments = [];
  let curSeg = [];
  for (const r of roll) {
    if (r.q1 != null && r.q3 != null) {
      curSeg.push([r.year, r.q1, r.q3]);
    } else if (curSeg.length) {
      if (curSeg.length >= 2) iqrSegments.push(curSeg);
      curSeg = [];
    }
  }
  if (curSeg.length >= 2) iqrSegments.push(curSeg);

  const series = [
    ...vocab.value.architectures
      .filter((a) => pts.some((p) => p.architecture === a.id))
      .map((a) => ({
        name: tr(a.short || a.label),
        type: "scatter",
        itemStyle: { color: a.color },
        data: pts
          .filter((p) => p.architecture === a.id)
          .map((p) => {
            const raw = paperMap.value.get(p.paperId);
            return {
              ...p,
              author: raw?.authors?.[0]?.name || "",
              bands: (raw?.spectrum || []).map((s) => s.toUpperCase()).join("/"),
              value: [p.year, p.value],
              symbolSize: p.isOwnWork ? 15 : 9,
            };
          }),
      })),
    ...(iqrSegments.length
      ? [
          {
            name: isEn.value ? "Interquartile range" : "四分位区间",
            type: "custom",
            silent: true,
            z: 1,
            itemStyle: { color: "#8bbfea" },
            renderItem(params, api) {
              const seg = iqrSegments[params.dataIndex];
              if (!seg || seg.length < 2) return null;
              const upper = seg.map(([yr, , q3]) => api.coord([yr, q3]));
              const lower = [...seg].reverse().map(([yr, q1]) => api.coord([yr, q1]));
              return {
                type: "polygon",
                shape: { points: [...upper, ...lower] },
                style: { fill: "rgba(139, 191, 234, 0.28)" },
              };
            },
            data: iqrSegments.map((seg) => [seg[0][0], seg[0][1]]),
          },
        ]
      : []),
    {
      name: isEn.value ? "5-yr Rolling Median" : "5年滚动中位数",
      type: "line",
      itemStyle: { color: "#1f5f9e" },
      symbol: "none",
      connectNulls: false,
      lineStyle: { width: 2, type: "dashed", color: "#1f5f9e" },
      data: roll.map((r) => [r.year, r.median]),
    },
  ];

  if (showFrontier.value) {
    series.push({
      name: isEn.value ? "Record Frontier" : "历史最优包络",
      type: "line",
      step: "end",
      symbolSize: 8,
      lineStyle: { width: 2.2, color: "#ef4444" },
      itemStyle: { color: "#ef4444" },
      data: recs.map((r) => ({
        value: [r.year, r.newValue],
        paperId: r.paperId,
        title: r.title,
        year: r.year,
      })),
    });
  }

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) => {
        if (p.data?.paperId) {
          const meta = [p.data.author, p.data.bands].filter(Boolean).join(" · ");
          return `<b>${p.data.year}</b> · <b>${p.data.value[1]}${unit.value}</b>${meta ? `<br/>${meta}` : ""}<br/>${p.data.title}`;
        }
        return `${p.seriesName}: ${Array.isArray(p.value) ? p.value[1] : p.value}`;
      },
    },
    legend: { top: 4, type: "scroll" },
    grid: { top: 40, left: 54, right: 24, bottom: 36 },
    xAxis: {
      type: "value",
      min: minYear,
      max: maxYear,
      minInterval: 1,
      axisLabel: { formatter: (v) => String(Math.round(v)) },
    },
    yAxis: {
      type: "value",
      name: `${metricOptions.value.find((m) => m.id === metric.value)?.label} ${unit.value ? `(${unit.value})` : ""}`,
    },
    series,
  };
});

const tableData = computed(() => ({
  headers: [
    isEn.value ? "Year" : "年份",
    isEn.value ? "First Author" : "第一作者",
    `${metricOptions.value.find((m) => m.id === metric.value)?.label || metric.value}${unit.value ? ` (${unit.value})` : ""}`,
    isEn.value ? "Band" : "波段",
    isEn.value ? "Paper" : "文献标题",
  ],
  rows: orderedPoints.value.map((pt) => [
    pt.year,
    pt.author || "—",
    `${pt.value}${unit.value}`,
    pt.bands || "—",
    pt.title,
  ]),
}));

function onClick(params) {
  if (params?.data?.paperId) store.openDrawer(params.data.paperId);
}
</script>

<style lang="scss" scoped>
.metric-select {
  height: 28px;
  padding: 0 0.5rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
}

.frontier-check {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.74rem;
  color: var(--main-font-second-color);
  cursor: pointer;
}

.paper-index-wrap {
  margin-top: 0.65rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.index-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.strip-label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--main-font-second-color);
}

.paper-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  max-height: 150px;
  overflow-y: auto;
  padding-right: 0.2rem;
}

.rec-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  padding: 0.16rem 0.52rem;
  border-radius: 999px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.73rem;
  font-family: var(--font-mono);
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
  &.is-own {
    border-color: #eab308;
    background: rgba(234, 179, 8, 0.12);
  }
  .pill-author {
    font-family: var(--main-font-family);
    color: var(--main-font-second-color);
    font-size: 0.7rem;
  }
}
</style>
