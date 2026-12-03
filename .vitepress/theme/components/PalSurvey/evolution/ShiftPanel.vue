<!-- E7 多维变迁面板（波段 / 应用 / 范式 / 论文类型 / 工艺 / 国家 / 材料 100% 堆叠面积图） -->
<template>
  <ChartFrame interaction="none"
    code="E7"
    :title="isEn ? 'Multi-Facet Share Shift Panel' : '分类占比变化（3 年窗口）'"
    :subtitle="isEn ? '3-year binned share or count evolution across 7 dimensions' : '按 3 年窗口聚合展示波段、应用、范式、工艺、地域与材料份额变迁'"
    :sample-count="filteredCorePapers.length"
    :method-note="
      isEn
        ? 'Bins sparse years into 3-year intervals; multi-label fields divide each paper weight equally across its labels.'
        : '年度跨度较大时按 3 年窗口合并以消除小样本抖动，支持在 100% 份额与绝对篇数间切换。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="facet" class="mini-select">
        <option v-for="f in facets" :key="f.id" :value="f.id">{{ isEn ? f.en : f.zh }}</option>
      </select>
      <button type="button" class="mini-btn" @click="mode = mode === 'share' ? 'count' : 'share'">
        {{ mode === "share" ? (isEn ? "Share %" : "100% 份额") : (isEn ? "Count" : "绝对篇数") }}
      </button>
    </template>

    <EChartBox v-if="option" ref="chartRef" :option="option" height="360px" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeFacetShifts } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, vocab } = storeToRefs(store);

const chartRef = ref(null);
const facet = ref("spectrum");
const mode = ref("share");

const facets = [
  { id: "spectrum", vocabKey: "spectrum", zh: "工作波段", en: "Spectral Band" },
  { id: "applications", vocabKey: "applications", zh: "应用场景", en: "Application" },
  { id: "paradigm", vocabKey: "paradigms", zh: "研究范式", en: "Research Paradigm" },
  { id: "paperType", vocabKey: "paperTypes", zh: "论文类型", en: "Paper Type" },
  { id: "manufacturing", vocabKey: "manufacturing", zh: "制造工艺", en: "Manufacturing" },
  { id: "country", vocabKey: null, zh: "国家 / 地区", en: "Country / Region" },
  { id: "materialClass", vocabKey: "materialClasses", zh: "材料大类", en: "Material Class" },
];

const shiftData = computed(() => {
  const f = facets.find((x) => x.id === facet.value);
  const vItems = f?.vocabKey ? vocab.value?.[f.vocabKey] || [] : [];
  return computeFacetShifts(filteredCorePapers.value, facet.value, vItems);
});

const option = computed(() => {
  if (!shiftData.value.bins.length || !shiftData.value.categories.length) return null;
  const f = facets.find((x) => x.id === facet.value);
  const vItems = f?.vocabKey ? vocab.value?.[f.vocabKey] || [] : [];

  const series = shiftData.value.categories.map((cat) => {
    const meta = vItems.find((v) => v.id === cat.id);
    return {
      name: meta ? tr(meta.label) : cat.id,
      type: "line",
      stack: "total",
      areaStyle: { opacity: 0.72 },
      smooth: 0.2,
      itemStyle: meta?.color ? { color: meta.color } : undefined,
      data: mode.value === "share" ? cat.shares : cat.counts,
    };
  });

  return {
    tooltip: { trigger: "axis" },
    legend: { top: 4, type: "scroll" },
    grid: { top: 42, left: 48, right: 20, bottom: 38 },
    xAxis: { type: "category", boundaryGap: false, data: shiftData.value.bins.map((b) => b.label) },
    yAxis: {
      type: "value",
      max: mode.value === "share" ? 100 : undefined,
      name: mode.value === "share" ? "%" : isEn.value ? "Papers" : "篇数",
    },
    series,
  };
});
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
}
</style>
