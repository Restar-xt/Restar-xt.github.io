<!-- B3 结构流派光学指标分布箱线图 + 散点抖动 + Mann-Whitney U 检验 -->
<template>
  <ChartFrame interaction="drawer"
    code="B3"
    :title="isEn ? 'Optical Metric Distribution by Architecture' : '结构流派光学指标分布箱线图'"
    :subtitle="isEn ? 'Boxplot (n ≥ 5) + Jitter scatter (n < 5 scatter-only)' : '箱线图（n ≥ 5）叠加原始散点；每组 n < 5 时仅绘散点'"
    :sample-count="totalN"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Displays median, Q1/Q3, and 1.5×IQR whiskers for architectures with n ≥ 5; smaller groups show raw jittered points only. Optional Mann-Whitney U p-value is exploratory.'
        : '定量对比不同结构流派的指标分布；n < 5 的流派仅显示原始散点，避免伪箱线。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="metric" class="mini-select">
        <option v-for="m in metricList" :key="m.id" :value="m.id">{{ m.label }}</option>
      </select>
    </template>

    <EChartBox v-if="boxData.groups.length" ref="chartRef" :option="option" height="360px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeArchitectureBoxplot } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab, filters } = storeToRefs(store);

const chartRef = ref(null);
const metric = ref("fullFov");

const metricList = computed(() =>
  ["fullFov", "fno", "blindZone", "ttl", "compactness", "elementCount", "distortion"].map((id) => ({
    id,
    label: vocab.value?.metrics?.[id] ? tr(vocab.value.metrics[id].label) : id,
  })),
);

const boxData = computed(() =>
  computeArchitectureBoxplot(filteredCorePapers.value, metric.value, vocab.value, filters.value.includeLowConfidence),
);

const totalN = computed(() => boxData.value.groups.reduce((s, g) => s + g.n, 0));

const option = computed(() => {
  const gs = boxData.value.groups;
  if (!gs.length) return null;

  const boxSeriesData = gs.map((g) =>
    g.summary ? [g.summary.min, g.summary.q1, g.summary.median, g.summary.q3, g.summary.max] : null,
  );
  const jitterData = [];
  gs.forEach((g, idx) => {
    g.points.forEach((pt, pi) => {
      const offset = ((pi % 5) - 2) * 0.08;
      jitterData.push({
        value: [idx + offset, pt.value],
        paperId: pt.paperId,
        title: pt.title,
        year: pt.year,
        itemStyle: { color: g.color, opacity: 0.85 },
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
    grid: { top: 28, left: 54, right: 20, bottom: 56 },
    xAxis: {
      type: "category",
      data: gs.map((g) => `${tr(g.short)} (n=${g.n})`),
      axisLabel: { rotate: 18, interval: 0 },
    },
    yAxis: { type: "value", name: metricList.value.find((m) => m.id === metric.value)?.label },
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
        symbolSize: 8,
        data: jitterData,
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Architecture" : "流派", "n", "Min", "Q1", "Median", "Q3", "Max"],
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
