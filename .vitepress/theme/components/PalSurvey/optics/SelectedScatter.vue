<template>
  <ChartFrame
    code="B3"
    interaction="drawer"
    :title="isEn ? 'Compare optical metrics' : '所选文献光学指标散点图'"
    :subtitle="subtitle"
    :sample-count="plottedCount"
    :sample-papers="samplePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Plots selected papers (or representative preview) over the filtered background. Dashed outline marks selected papers outside the current filter.'
        : '在当前筛选背景上叠加对比篮文献（未选时显示代表作预览）；虚线描边 = 不在当前筛选中的已选文献。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select
        class="mini-select"
        :aria-label="isEn ? 'Preset' : '指标组合'"
        :value="presetId"
        @change="setPreset($event.target.value)"
      >
        <option disabled value="">{{ isEn ? "Custom" : "自定义" }}</option>
        <option v-for="preset in SCATTER_PRESETS" :key="preset.id" :value="preset.id">
          {{ tr(preset.label) }}
        </option>
      </select>
      <label v-for="axis in ['x', 'y']" :key="axis"
        >{{ axis.toUpperCase() }}
        <select v-model="axes[axis]" class="mini-select">
          <option v-for="key in metrics" :key="key" :value="key">{{ metricName(key) }}</option>
        </select>
      </label>
      <label
        ><input v-model="background" type="checkbox" /> {{ isEn ? "Background" : "背景" }}</label
      >
    </template>
    <div class="band-key">
      <span v-for="band in store.vocab.spectrum" :key="band.id" :style="{ color: band.color }"
        >● {{ tr(band.label) }}
      </span>
      <span v-if="hasOutsideSelected" class="outside-legend">
        ◌ {{ isEn ? "Dashed = outside current filter" : "虚线 = 不在当前筛选中" }}
      </span>
    </div>
    <div class="scatter-wrap">
      <EChartBox
        ref="chartRef"
        :option="option"
        height="360px"
        @chart-click="(p) => p?.data?.id && store.openDrawer(p.data.id)"
      />
      <p v-if="!store.selectedIds.length && previewActive" class="guide preview-tip">
        {{
          isEn
            ? "Previewing representative PALs · add papers above or click '+ Compare' on any card."
            : "当前展示代表作预览 · 可在上方快速添加论文，或在任意卡片点「+ 加入对比」自定义"
        }}
      </p>
      <p v-else-if="store.selectedIds.length && !selected.length" class="guide">
        {{
          isEn
            ? "No papers in compare basket match current filters."
            : "当前筛选范围内没有对比篮中的文献"
        }}
      </p>
    </div>
    <p v-for="entry in missing" :key="entry.metric">
      {{ isEn ? "Missing" : "缺少" }} {{ metricName(entry.metric) }} ({{ entry.names.length }}) ·
      {{ entry.names.join("、") }}
    </p>
  </ChartFrame>
</template>

<script setup>
import { useI18n } from "@/i18n";
import { paperLabel, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { SCATTER_PRESETS } from "@/tools-core/literature/optics-analytics.mjs";
import { getMetricValue } from "@/tools-core/literature/schema.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const chartRef = ref(null);
const background = ref(true);
const axes = reactive({ x: SCATTER_PRESETS[0].x, y: SCATTER_PRESETS[0].y });
const presetId = computed(
  () => SCATTER_PRESETS.find((p) => p.x === axes.x && p.y === axes.y)?.id || "",
);
function setPreset(id) {
  const { x, y } = SCATTER_PRESETS.find((p) => p.id === id);
  Object.assign(axes, { x, y });
}
const metrics = computed(() => [...Object.keys(store.vocab?.metrics || {}), "invFno"]);
function metricName(key) {
  if (key === "invFno") return "1 / F#";
  const metric = store.vocab?.metrics?.[key];
  return metric ? [tr(metric.label), metric.unit].filter(Boolean).join(" ") : key;
}
const filteredIdSet = computed(() => new Set(store.opticsFilteredPapers.map((p) => p.id)));
const hasOutsideSelected = computed(
  () =>
    store.selectedIds.length > 0 &&
    store.selectedOpticsPapers.some((p) => !filteredIdSet.value.has(p.id)),
);
function point(paper, checkOutside = false) {
  const color = store.vocab?.spectrum.find(
    (b) => b.id === (paper.spectrum?.length === 1 ? paper.spectrum[0] : "multi"),
  )?.color;
  const outside = checkOutside && store.selectedIds.length > 0 && !filteredIdSet.value.has(paper.id);
  return {
    id: paper.id,
    name: paperLabel(paper),
    outside,
    itemStyle: outside
      ? { color, opacity: 0.45, borderColor: color || "#1f5f9e", borderWidth: 2, borderType: "dashed" }
      : { color },
    value: [axes.x, axes.y].map((m) => getMetricValue(paper, m, false)),
  };
}
const previewActive = computed(
  () => !store.selectedIds.length && store.previewOpticsPapers.length > 0,
);
const activePapers = computed(() =>
  store.selectedIds.length ? store.selectedOpticsPapers : store.previewOpticsPapers,
);
const subtitle = computed(() => {
  if (store.selectedIds.length) {
    const outHint = hasOutsideSelected.value
      ? isEn.value
        ? " · dashed = outside filter"
        : " · 虚线 = 不在当前筛选中"
      : "";
    return isEn.value
      ? `In compare basket: ${activePapers.value.length} · Optics scope: ${store.opticsFilteredPapers.length}${outHint}`
      : `对比篮内 ${activePapers.value.length} 篇 · 光学视图 ${store.opticsFilteredPapers.length} 篇${outHint}`;
  }
  return isEn.value
    ? `Representative preview (${activePapers.value.length}) · Optics scope: ${store.opticsFilteredPapers.length}`
    : `代表作预览 (${activePapers.value.length} 篇) · 光学视图 ${store.opticsFilteredPapers.length} 篇`;
});
const selected = computed(() =>
  activePapers.value.map((p) => ({
    ...point(p, true),
    symbol: p.isOwnWork
      ? "path://M0,-10 L2.4,-3.2 L9.5,-3.1 L3.8,1.2 L5.9,8.1 L0,4 L-5.9,8.1 L-3.8,1.2 L-9.5,-3.1 L-2.4,-3.2 Z"
      : "circle",
  })),
);
const complete = (p) => p.value.every(Number.isFinite);
const reference = computed(() =>
  background.value
    ? store.opticsFilteredPapers
        .filter((p) => !activePapers.value.some((sel) => sel.id === p.id))
        .map((p) => point(p, false))
        .filter(complete)
    : [],
);
const plotted = computed(() => selected.value.filter(complete));
const samplePapers = computed(() =>
  store.papers.filter((p) =>
    [...reference.value, ...plotted.value].some((pt) => pt.id === p.id),
  ),
);
const plottedCount = computed(() => reference.value.length + plotted.value.length);
const missing = computed(() =>
  [...new Set([axes.x, axes.y])]
    .map((metric) => ({
      metric,
      names: selected.value
        .filter((p) => p.value[metric === axes.x ? 0 : 1] == null)
        .map((p) => p.name),
    }))
    .filter((group) => group.names.length),
);
const tableData = computed(() => ({
  headers: [isEn.value ? "Paper" : "文献", metricName(axes.x), metricName(axes.y)],
  rows: selected.value.map((p) => [p.name, ...p.value.map((v) => v ?? "—")]),
}));
const option = computed(() => ({
  tooltip: { trigger: "item" },
  grid: { top: 40, left: 55, right: 30, bottom: 48 },
  xAxis: {
    type: "value",
    scale: true,
    name: metricName(axes.x),
    nameLocation: "middle",
    nameGap: 28,
  },
  yAxis: { type: "value", scale: true, name: metricName(axes.y) },
  series: [
    { type: "scatter", symbolSize: 7, itemStyle: { color: "#a2aab5" }, data: reference.value },
    {
      type: "scatter",
      symbolSize: 15,
      data: plotted.value,
      label: { show: true, position: "top", formatter: "{b}" },
      labelLayout: { hideOverlap: true },
    },
  ],
}));
</script>

<style lang="scss" scoped>
.band-key {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.75rem;
  font-size: 0.76rem;
}
.outside-legend {
  color: var(--main-font-second-color);
  font-style: italic;
}
.scatter-wrap {
  position: relative;
}
.guide {
  margin: 0.4rem 0;
  text-align: center;
  pointer-events: none;
}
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
