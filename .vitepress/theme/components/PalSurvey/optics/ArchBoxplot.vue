<!-- B3 各结构类型光学指标箱线图 + 散点抖动 + Mann-Whitney U 检验 -->
<template>
  <ChartFrame
    interaction="drawer"
    code="B1"
    :title="isEn ? 'Optical Metric Distribution by Architecture' : '各结构类型光学指标箱线图'"
    :subtitle="
      isEn
        ? `Optics scope: ${opticsFilteredPapers.length} papers · * n < 5, points only`
        : `当前光学视图 ${opticsFilteredPapers.length} 篇 · * n < 5，仅绘散点`
    "
    :sample-count="totalN"
    :sample-papers="samplePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Displays median, Q1/Q3, and 1.5×IQR whiskers for architectures with n ≥ 5; smaller groups show raw jittered points only. Optional Mann-Whitney U p-value is exploratory.'
        : '定量对比不同结构类型的指标分布；n < 5 的结构类型仅显示原始散点，避免伪箱线。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small
        >{{ isEn ? "Single-band designs" : "单波段设计" }} ·
        {{ (filters.spectrum[0] || "vis").toUpperCase() }}</small
      >
      <select v-model="metric" class="mini-select">
        <option v-for="m in metricList" :key="m.id" :value="m.id">{{ m.label }}</option>
      </select>
    </template>

    <EChartBox
      v-if="boxData.groups.length"
      ref="chartRef"
      :option="option"
      height="360px"
      @chart-click="onClick"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { designsInBand } from "@/tools-core/literature/schema.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeArchitectureBoxplot } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { opticsFilteredPapers, vocab, filters } = storeToRefs(store);

const chartRef = ref(null);
const metric = ref("fullFov");

const metricList = computed(() =>
  ["fullFov", "fno", "blindZone", "ttl", "compactness", "elementCount", "distortion"].map((id) => ({
    id,
    label: vocab.value?.metrics?.[id] ? tr(vocab.value.metrics[id].label) : id,
  })),
);

const boxData = computed(() =>
  computeArchitectureBoxplot(
    designsInBand(opticsFilteredPapers.value, filters.value.spectrum[0]),
    metric.value,
    vocab.value,
    false,
  ),
);

const samplePapers = computed(() =>
  opticsFilteredPapers.value.filter((p) =>
    boxData.value.groups.some((g) => g.points.some((point) => point.paperId === p.id)),
  ),
);
const totalN = computed(() => boxData.value.groups.reduce((s, g) => s + g.n, 0));

const option = computed(() => {
  const gs = boxData.value.groups;
  if (!gs.length) return null;

  const boxSeriesData = gs.map((g) =>
    g.summary ? [g.summary.min, g.summary.q1, g.summary.median, g.summary.q3, g.summary.max] : [],
  );
  const jitterData = [];
  gs.forEach((g, idx) => {
    g.points.forEach((pt, pi) => {
      const offset = ((pi % 5) - 2) * 0.08;
      const selected = store.selectedOpticsPapers.find((p) => p.id === pt.paperId);
      jitterData.push({
        value: [idx + offset, pt.value],
        paperId: pt.paperId,
        title: pt.title,
        year: pt.year,
        symbolSize: selected ? 14 : 8,
        itemStyle: {
          color: g.color,
          opacity: 0.85,
          borderColor: "#b88619",
          borderWidth: selected ? 2 : 0,
        },
      });
    });
  });

  return {
    tooltip: {
      trigger: "item",
      formatter: (p) =>
        p.data?.paperId
          ? `<b>${p.data.year}</b> · ${p.data.value[1]}<br/>${p.data.title}`
          : `${p.name}: ${Array.isArray(p.value) ? `Med ${p.value[3]}` : p.value}`,
    },
    grid: { top: 28, left: 54, right: 20, bottom: isEn.value ? 80 : 56 },
    xAxis: [
      {
        type: "category",
        data: gs.map((g) => ({
          value: `${tr(g.short)} (n=${g.n})${g.scatterOnly ? "*" : ""}`,
          textStyle: g.scatterOnly ? { color: "#8491a1" } : undefined,
        })),
        axisLabel: {
          rotate: isEn.value ? 26 : 18,
          interval: 0,
          fontSize: 10.5,
          width: 118,
          overflow: "truncate",
        },
      },
      { type: "value", min: -0.5, max: gs.length - 0.5, show: false },
    ],
    yAxis: {
      scale: true,
      type: "value",
      name: metricList.value.find((m) => m.id === metric.value)?.label,
    },
    series: [
      {
        name: "Boxplot",
        type: "boxplot",
        data: boxSeriesData,
        itemStyle: { borderColor: "#1f5f9e", color: "rgba(31,95,158,0.18)" },
      },
      {
        name: "Papers",
        type: "scatter",
        xAxisIndex: 1,
        labelLayout: { hideOverlap: true },
        data: jitterData,
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Architecture" : "结构类型", "n", "Min", "Q1", "Median", "Q3", "Max"],
  rows: boxData.value.groups.map((g) => [
    tr(g.short),
    g.n,
    g.summary?.min ?? "—",
    g.summary?.q1 ?? "—",
    g.summary?.median ?? "—",
    g.summary?.q3 ?? "—",
    g.summary?.max ?? "—",
  ]),
}));

function onClick(params) {
  if (params?.data?.paperId) store.openDrawer(params.data.paperId);
}
</script>

<style lang="scss" scoped>
.mini-select {
  height: 28px;
  padding: 0 0.5rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.74rem;
}
</style>
