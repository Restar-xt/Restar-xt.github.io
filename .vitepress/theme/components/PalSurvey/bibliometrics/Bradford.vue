<!-- D2 出版渠道分布与 Bradford 离散定律三区检验（帕累托双轴 + 33.3%/66.7% 标线） -->
<template>
  <ChartFrame
    interaction="filter"
    code="D2"
    :title="
      view === 'bradford'
        ? isEn
          ? 'Publication Venues & Bradford 3-Zone Test'
          : '出版渠道分布与 Bradford 三区检验'
        : isEn
          ? 'Document Type Breakdown'
          : '文献载体类型构成'
    "
    :subtitle="subtitleText"
    :sample-count="view === 'bradford' ? eligible.length : filteredCorePapers.length"
    :sample-papers="view === 'bradford' ? eligible : filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Bradford 3-zone partitioning applies strictly to normalized journal and conference articles (excluding theses, books, and patents). Venues are ranked by count and split at 33.3% and 66.7% cumulative share. SPIE proceedings are normalized into a single channel.'
        : 'Bradford 三区检验严格限定于归一化后的期刊与会议论文（不含学位论文、专著与专利）：按发文量降序排列，以累计占比 33.3% 与 66.7% 划分为核心区、相关区与边缘区。SPIE 会议论文集已统一归一。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'bradford' }"
        @click="view = 'bradford'"
      >
        {{ isEn ? "Bradford Zones" : "Bradford 三区" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'types' }"
        @click="view = 'types'"
      >
        {{ isEn ? "Venue Types" : "载体类型" }}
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
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeBradfordZones } from "@/tools-core/literature/bibliometrics.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const view = ref("bradford");

const eligible = computed(() =>
  filteredCorePapers.value.filter((p) => ["journal", "conference"].includes(p.venueType)),
);
const bradford = computed(() => computeBradfordZones(filteredCorePapers.value));

const ZONE_COLOR = {
  core: "#1f5f9e",
  related: "#1b9e77",
  peripheral: "#94a3b8",
};

const ZONE_LABEL = {
  core: { zh: "核心区", en: "Core" },
  related: { zh: "相关区", en: "Related" },
  peripheral: { zh: "边缘区", en: "Peripheral" },
};

const subtitleText = computed(() => {
  if (view.value === "types") {
    const c = bradford.value.venueTypeCounts;
    return isEn.value
      ? `Journal ${c.journal || 0} · Conf ${c.conference || 0} · Thesis ${c.thesis || 0} · Book ${c.book || 0} · Patent ${c.patent || 0}`
      : `期刊 ${c.journal || 0} · 会议 ${c.conference || 0} · 学位论文 ${c.thesis || 0} · 专著 ${c.book || 0} · 专利 ${c.patent || 0}`;
  }
  const v = bradford.value.venues;
  const total = bradford.value.totalEligible || 1;
  const coreN = v.filter((x) => x.zone === "core").reduce((s, x) => s + x.count, 0);
  const relN = v.filter((x) => x.zone === "related").reduce((s, x) => s + x.count, 0);
  const perN = v.filter((x) => x.zone === "peripheral").reduce((s, x) => s + x.count, 0);
  const z = bradford.value.zones;
  return isEn.value
    ? `Core ${z.core} (${coreN}, ${((coreN / total) * 100).toFixed(1)}%) · Related ${z.related} (${relN}) · Peripheral ${z.peripheral} (${perN})`
    : `核心区 ${z.core} 刊（${coreN} 篇，${((coreN / total) * 100).toFixed(1)}%）· 相关区 ${z.related} 刊（${relN} 篇）· 边缘区 ${z.peripheral} 刊（${perN} 篇）`;
});

const option = computed(() => {
  if (view.value === "types") {
    const entries = Object.entries(bradford.value.venueTypeCounts).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return null;
    const labels = entries.map(([id]) => {
      const item = vocab.value?.venueTypes?.find((x) => x.id === id);
      return item ? tr(item.label) : id;
    });
    const colors = entries.map(([id]) => {
      const item = vocab.value?.venueTypes?.find((x) => x.id === id);
      return item?.color || "#1f5f9e";
    });
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      grid: { top: 28, left: 95, right: 44, bottom: 32 },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: { type: "category", inverse: true, data: labels },
      series: [
        {
          type: "bar",
          barMaxWidth: 26,
          data: entries.map(([, c], i) => ({
            value: c,
            itemStyle: { color: colors[i] },
          })),
          label: {
            show: true,
            position: "right",
            formatter: (p) =>
              `${p.value} (${((p.value / (filteredCorePapers.value.length || 1)) * 100).toFixed(1)}%)`,
          },
        },
      ],
    };
  }

  const topVenues = bradford.value.venues.slice(0, 10);
  if (!topVenues.length) return null;
  const lineColor = isDark.value ? "#f59e0b" : "#d95f02";
  const shortVenue = (v) => {
    const clean = v
      .replace(/^Proceedings of SPIE$/i, "Proc. SPIE")
      .replace(/\s*\([^)]*\)\s*/g, "")
      .trim();
    return clean.length > 16 ? clean.slice(0, 15) + "…" : clean;
  };

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const idx = params[0]?.dataIndex;
        const v = topVenues[idx];
        if (!v) return "";
        const zName = isEn.value ? ZONE_LABEL[v.zone].en : ZONE_LABEL[v.zone].zh;
        return `<strong>#${v.rank} ${v.venue}</strong><br/>${isEn.value ? "Zone" : "分区"}: ${zName}<br/>${isEn.value ? "Papers" : "篇数"}: ${v.count}<br/>${isEn.value ? "Cumulative" : "累计占比"}: ${v.cumCount} (${v.cumShare}%)`;
      },
    },
    legend: { bottom: 0 },
    grid: { top: 36, left: 64, right: 50, bottom: 106 },
    xAxis: {
      type: "category",
      data: topVenues.map((v) => shortVenue(v.venue)),
      axisLabel: {
        rotate: 36,
        interval: 0,
        margin: 10,
        align: "right",
        fontSize: 10.5,
      },
    },
    yAxis: [
      { type: "value", name: isEn.value ? "Papers" : "篇数", minInterval: 1 },
      { type: "value", name: isEn.value ? "Cum %" : "累计 %", min: 0, max: 100 },
    ],
    series: [
      {
        name: isEn.value ? "Articles (colored by zone)" : "发文量（按三区着色）",
        type: "bar",
        barMaxWidth: 28,
        data: topVenues.map((v) => ({
          value: v.count,
          itemStyle: { color: ZONE_COLOR[v.zone] },
        })),
        label: { show: true, position: "top", fontSize: 11 },
      },
      {
        name: isEn.value ? "Cumulative share (%)" : "累计占比 (%)",
        type: "line",
        yAxisIndex: 1,
        smooth: 0.2,
        symbolSize: 6,
        itemStyle: { color: lineColor },
        lineStyle: { color: lineColor, width: 2 },
        data: topVenues.map((v) => v.cumShare),
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { type: "dashed", color: isDark.value ? "#94a3b8" : "#64748b", width: 1.2 },
          label: { position: "insideEndTop", formatter: "{b}", fontSize: 10 },
          data: [
            { yAxis: 33.3, name: "33.3%" },
            { yAxis: 66.7, name: "66.7%" },
          ],
        },
      },
    ],
  };
});

function onChartClick(params) {
  if (view.value === "types") {
    const entries = Object.entries(bradford.value.venueTypeCounts).sort((a, b) => b[1] - a[1]);
    const id = entries[params.dataIndex]?.[0];
    if (id) store.toggleArrayFilter("venueTypes", id, "D2");
    return;
  }
  const v = bradford.value.venues[params.dataIndex];
  if (v?.venue) {
    store.changeFilters({ keyword: store.filters.keyword === v.venue ? "" : v.venue }, "D2");
  }
}

const tableData = computed(() => {
  if (view.value === "types") {
    return {
      headers: [isEn.value ? "Venue Type" : "载体类型", isEn.value ? "Papers" : "篇数"],
      rows: Object.entries(bradford.value.venueTypeCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([k, c]) => [k, c]),
    };
  }
  return {
    headers: [
      "#",
      isEn.value ? "Venue" : "出版渠道",
      isEn.value ? "Zone" : "Bradford 分区",
      isEn.value ? "Papers" : "篇数",
      isEn.value ? "Cum %" : "累计占比 (%)",
    ],
    rows: bradford.value.venues.map((v) => [
      v.rank,
      v.venue,
      isEn.value ? ZONE_LABEL[v.zone].en : ZONE_LABEL[v.zone].zh,
      v.count,
      `${v.cumShare}%`,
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
