<!-- D6 语料构成画像：语种 × 文献载体类型 & 研究类型（paperType）跨阶段演进 -->
<template>
  <ChartFrame
    interaction="filter"
    code="D6"
    :title="
      view === 'langVenue'
        ? isEn
          ? 'Language × Document Type Profile'
          : '语种 × 文献载体构成画像'
        : isEn
          ? 'Research Type Evolution Across Eras'
          : '研究类型跨阶段占比演进'
    "
    :subtitle="subtitleText"
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Summarizes corpus composition by publication language (English vs. Chinese) across venue types, and shows 100% stacked shares of paperType across the four historical eras (note small sample size in Origin era).'
        : '统计语料库按语种（英文 / 中文）与载体类型的交叉构成，以及光学设计、系统集成、图像算法、综述、理论、测试、加工等研究类型在四个历史阶段中的占比迁移（起源期样本较少，仅作背景参考）。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'langVenue' }"
        @click="view = 'langVenue'"
      >
        {{ isEn ? "Language × Type" : "语种 × 载体" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'eraType' }"
        @click="view = 'eraType'"
      >
        {{ isEn ? "PaperType × Era" : "研究类型演进" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="390px"
      @chart-click="onChartClick"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeCorpusComposition } from "@/tools-core/literature/bibliometrics.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab } = storeToRefs(store);

const chartRef = ref(null);
const view = ref("langVenue");

const comp = computed(() => computeCorpusComposition(filteredCorePapers.value, eras.value));

function vocabLabel(group, id) {
  const item = vocab.value?.[group]?.find((x) => x.id === id);
  return item ? tr(item.label) : id;
}

function vocabColor(group, id, fallback = "#1f5f9e") {
  const item = vocab.value?.[group]?.find((x) => x.id === id);
  return item?.color || fallback;
}

const subtitleText = computed(() => {
  const { en, zh } = comp.value.langTotals;
  const total = filteredCorePapers.value.length || 1;
  if (view.value === "langVenue") {
    return isEn.value
      ? `English ${en} (${((en / total) * 100).toFixed(1)}%) · Chinese ${zh} (${((zh / total) * 100).toFixed(1)}%)`
      : `英文 ${en} 篇（${((en / total) * 100).toFixed(1)}%）· 中文 ${zh} 篇（${((zh / total) * 100).toFixed(1)}%）`;
  }
  return isEn.value
    ? `${comp.value.activeTypes.length} research types across ${comp.value.paperTypeByEra.length} eras (100% stacked)`
    : `${comp.value.activeTypes.length} 类研究内容在 ${comp.value.paperTypeByEra.length} 个阶段中的 100% 占比结构`;
});

const option = computed(() => {
  if (view.value === "langVenue") {
    const rows = comp.value.langByVenue;
    if (!rows.length) return null;
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { bottom: 0 },
      grid: { top: 24, left: 96, right: 44, bottom: 48 },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: {
        type: "category",
        inverse: true,
        data: rows.map((r) => vocabLabel("venueTypes", r.venueType)),
      },
      series: [
        {
          name: isEn.value ? "English" : "英文",
          type: "bar",
          stack: "lang",
          barMaxWidth: 26,
          itemStyle: { color: "#1f5f9e" },
          data: rows.map((r) => r.en),
          label: { show: true, formatter: (p) => (p.value ? String(p.value) : "") },
        },
        {
          name: isEn.value ? "Chinese" : "中文",
          type: "bar",
          stack: "lang",
          barMaxWidth: 26,
          itemStyle: { color: "#d95f02" },
          data: rows.map((r) => r.zh),
          label: { show: true, formatter: (p) => (p.value ? String(p.value) : "") },
        },
      ],
    };
  }

  const eraRows = comp.value.paperTypeByEra.filter((e) => e.total > 0);
  if (!eraRows.length) return null;
  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const idx = params[0]?.dataIndex;
        const er = eraRows[idx];
        if (!er) return "";
        const lines = params
          .filter((p) => p.value > 0)
          .map((p) => `${p.marker} ${p.seriesName}: ${er.counts[comp.value.activeTypes[p.seriesIndex]]} (${p.value}%)`);
        return `<strong>${tr(er.name)} (n=${er.total})</strong><br/>${lines.join("<br/>")}`;
      },
    },
    legend: { type: "scroll", bottom: 0 },
    grid: { top: 28, left: 48, right: 24, bottom: isEn.value ? 78 : 58 },
    xAxis: {
      type: "category",
      data: eraRows.map((e) => `${tr(e.name)}\n(n=${e.total})`),
      axisLabel: {
        interval: 0,
        fontSize: 10.5,
        width: isEn.value ? 110 : 96,
        overflow: "break",
      },
    },
    yAxis: { type: "value", name: "%", max: 100 },
    series: comp.value.activeTypes.map((pt) => ({
      name: vocabLabel("paperTypes", pt),
      type: "bar",
      stack: "pt",
      barMaxWidth: 46,
      itemStyle: { color: vocabColor("paperTypes", pt) },
      data: eraRows.map((e) => e.shares[pt] || 0),
    })),
  };
});

function onChartClick(params) {
  if (view.value === "langVenue") {
    const row = comp.value.langByVenue[params.dataIndex];
    if (row?.venueType) store.toggleArrayFilter("venueTypes", row.venueType, "D6");
  } else {
    const eraRow = comp.value.paperTypeByEra.filter((e) => e.total > 0)[params.dataIndex];
    if (eraRow?.eraId) store.setEra(eraRow.eraId);
  }
}

const tableData = computed(() => {
  if (view.value === "langVenue") {
    return {
      headers: [
        isEn.value ? "Venue Type" : "载体类型",
        isEn.value ? "English" : "英文",
        isEn.value ? "Chinese" : "中文",
        isEn.value ? "Total" : "合计",
      ],
      rows: comp.value.langByVenue.map((r) => [
        vocabLabel("venueTypes", r.venueType),
        r.en,
        r.zh,
        r.total,
      ]),
    };
  }
  return {
    headers: [
      isEn.value ? "Era" : "阶段",
      "n",
      ...comp.value.activeTypes.map((pt) => vocabLabel("paperTypes", pt)),
    ],
    rows: comp.value.paperTypeByEra.map((e) => [
      tr(e.name),
      e.total,
      ...comp.value.activeTypes.map((pt) => `${e.counts[pt] || 0} (${e.shares[pt] || 0}%)`),
    ]),
  };
});
</script>

<style lang="scss" scoped>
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
