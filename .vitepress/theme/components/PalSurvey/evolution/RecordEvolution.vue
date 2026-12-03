<!-- E6 指标纪录变迁（散点 + 纪录阶梯线 + 5年滚动中位数/IQR 带 + 纪录刷新表） -->
<template>
  <ChartFrame
    interaction="drawer"
    code="A3"
    :title="
      isEn
        ? 'Optical Metric Evolution & Record-Breaking Envelope'
        : '光学指标随年份变化及历史最优值'
    "
    :subtitle="
      isEn
        ? 'Step line marks historical best; shaded band = 5-yr rolling IQR (n ≥ 5)'
        : '阶梯线标出历史最优纪录刷新轨迹，叠加 5 年滚动中位数与四分位带'
    "
    :sample-count="evo.points.length"
    :sample-papers="samplePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Tracks historical record-breaking step frontier respecting metric optimization direction (max for FOV/ΔT, min for F/#, blindZone, TTL, distortion). Rolling median/IQR requires n ≥ 5 in a 5-year window.'
        : '按指标优劣方向绘制单调纪录阶梯线；同年多篇取最优者；5 年滚动窗口内样本 < 5 时中位线自动断开。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small
        >{{ isEn ? "Single-band designs" : "单波段设计" }} ·
        {{ (filters.spectrum[0] || "vis").toUpperCase() }}</small
      >
      <select v-model="metric" class="metric-select">
        <option v-for="m in metricOptions" :key="m.id" :value="m.id">{{ m.label }}</option>
      </select>
    </template>

    <div v-if="evo.points.length >= 2">
      <EChartBox ref="chartRef" :option="option" height="380px" @chart-click="onClick" />

      <div v-if="evo.records.length" class="record-strip">
        <span class="strip-label">{{ isEn ? "Record Breakers:" : "纪录刷新序列：" }}</span>
        <button
          v-for="r in evo.records"
          :key="`${r.year}-${r.paperId}`"
          type="button"
          class="rec-pill"
          @click="store.openDrawer(r.paperId)"
        >
          <strong>{{ r.year }}</strong> · {{ r.newValue }}{{ unit }}
        </button>
      </div>
    </div>
    <p v-else>
      {{
        isEn
          ? "Fewer than two designs report this metric in the selected band."
          : "当前波段报告该指标的设计不足两项。"
      }}
    </p>
  </ChartFrame>
</template>

<script setup>
import { designsInBand } from "@/tools-core/literature/schema.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeMetricRecordEvolution } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab, filters } = storeToRefs(store);

const chartRef = ref(null);
const metric = ref("fullFov");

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

const evo = computed(() =>
  computeMetricRecordEvolution(
    designsInBand(
      filteredCorePapers.value.filter((p) => p.paperType !== "review" && p.venueType !== "book"),
      filters.value.spectrum[0],
    ),
    metric.value,
    vocab.value,
    filters.value.includeLowConfidence,
  ),
);

const samplePapers = computed(() =>
  filteredCorePapers.value.filter((p) => evo.value.points.some((point) => point.paperId === p.id)),
);
const option = computed(() => {
  const pts = evo.value.points;
  const recs = evo.value.records;
  const roll = evo.value.rolling;

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) => {
        if (p.data?.paperId) {
          return `<b>${p.data.year}</b> · ${p.data.value[1]}${unit.value}<br/>${p.data.title}`;
        }
        return `${p.seriesName}: ${Array.isArray(p.value) ? p.value[1] : p.value}`;
      },
    },
    legend: { top: 4, type: "scroll" },
    grid: { top: 40, left: 54, right: 24, bottom: 36 },
    xAxis: {
      type: "value",
      min: "dataMin",
      max: "dataMax",
      axisLabel: { formatter: (v) => String(Math.round(v)) },
    },
    yAxis: {
      type: "value",
      name: `${metricOptions.value.find((m) => m.id === metric.value)?.label} ${unit.value ? `(${unit.value})` : ""}`,
    },
    series: [
      ...vocab.value.architectures
        .filter((a) => pts.some((p) => p.architecture === a.id))
        .map((a) => ({
          name: tr(a.short || a.label),
          type: "scatter",
          itemStyle: { color: a.color },
          data: pts
            .filter((p) => p.architecture === a.id)
            .map((p) => ({
              ...p,
              value: [p.year, p.value],
              symbolSize: p.isOwnWork ? 15 : 9,
            })),
        })),
      {
        type: "line",
        stack: "iqr",
        stackStrategy: "all",
        symbol: "none",
        silent: true,
        lineStyle: { opacity: 0 },
        data: roll.map((r) => [r.year, r.q1]),
      },
      {
        name: isEn.value ? "Interquartile range" : "四分位区间",
        type: "line",
        stack: "iqr",
        stackStrategy: "all",
        symbol: "none",
        lineStyle: { opacity: 0 },
        areaStyle: { color: "#8bbfea", opacity: 0.3 },
        data: roll.map((r) => [r.year, r.q3 == null ? null : r.q3 - r.q1]),
      },
      {
        name: isEn.value ? "Record Frontier" : "历史纪录包络",
        type: "line",
        step: "end",
        symbolSize: 8,
        lineStyle: { width: 2.5, color: "#ef4444" },
        itemStyle: { color: "#ef4444" },
        data: recs.map((r) => ({
          value: [r.year, r.newValue],
          paperId: r.paperId,
          title: r.title,
          year: r.year,
        })),
      },
      {
        name: isEn.value ? "5-yr Rolling Median" : "5年滚动中位数",
        type: "line",
        itemStyle: { color: "#1f5f9e" },
        symbol: "none",
        connectNulls: false,
        lineStyle: { width: 2, type: "dashed", color: "#1f5f9e" },
        data: roll.map((r) => [r.year, r.median]),
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [
    isEn.value ? "Year" : "年份",
    isEn.value ? "Old" : "旧纪录",
    isEn.value ? "New Record" : "新纪录",
    isEn.value ? "Paper" : "刷新论文",
  ],
  rows: evo.value.records.map((r) => [
    r.year,
    r.oldValue ?? "—",
    `${r.newValue}${unit.value}`,
    r.title,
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

.record-strip {
  margin-top: 0.6rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;

  .strip-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--main-font-second-color);
  }

  .rec-pill {
    padding: 0.16rem 0.52rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.74rem;
    font-family: var(--font-mono);
    cursor: pointer;
    &:hover {
      border-color: #ef4444;
      color: #ef4444;
    }
  }
}
</style>
