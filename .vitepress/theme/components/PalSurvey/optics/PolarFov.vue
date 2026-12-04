<!-- B4 PAL 专属：极坐标环带视场覆盖与盲区对比图 (0° 前向 — 90° 水平 — 180° 后向) -->
<template>
  <ChartFrame
    interaction="drawer"
    code="B4"
    :title="
      isEn ? 'PAL Polar Annular FOV Coverage & Blind Zone' : '环带视场范围与中心盲区（极坐标）'
    "
    :subtitle="subtitle"
    :sample-count="polar.tracks.length"
    :sample-papers="samplePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? '0° is forward optical axis, 90° is horizon, 180° is rear. Colored annular arcs show θmin–θmax; dashed center cone shows blind zone; dual-channel systems display frontal channel coverage. Dashed outline = selected paper outside current filter. Shows up to 12 papers.'
        : '以光轴前向为 0°、水平为 90°、后向为 180° 建立极坐标，实心扇环表示环带视场 θmin–θmax，前向虚线区表示中心盲区，双通道无盲区系统叠加前视通道扇区；虚线描边 = 不在当前筛选中的已选文献（最多 12 条）。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox
      v-if="polar.tracks.length"
      ref="chartRef"
      :option="option"
      height="420px"
      @chart-click="onClick"
    />
    <ul v-if="polar.tracks.length" class="track-key">
      <li
        v-for="(track, i) in polar.tracks"
        :key="track.paperId"
        :class="{ 'is-outside': isOutsideFilter(track.paperId) }"
      >
        <span :style="{ color: track.isOwnWork ? '#eab308' : palette[i % palette.length] }">●</span>
        {{ track.label }} · {{ track.coverage.map(([lo, hi]) => lo + "°–" + hi + "°").join(" / ") }}
        <em v-if="isOutsideFilter(track.paperId)" class="outside-tag">
          ({{ isEn ? "outside filter" : "不在当前筛选中" }})
        </em>
      </li>
    </ul>
    <p v-if="noParamPapers.length" class="no-param-note">
      {{ isEn ? "No design field angles:" : "无设计视场参数：" }}
      {{ noParamPapers.map((p) => paperLabel(p)).join("、") }}
    </p>
    <p v-if="!polar.tracks.length">
      {{
        isEn
          ? "No papers in this source report both field angles."
          : "此范围内没有同时报告 θmin 和 θmax 的文献。"
      }}
    </p>
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperLabel, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computePolarFovSectors } from "@/tools-core/literature/optics-analytics.mjs";

const props = defineProps({
  papersOverride: { type: Array, default: null },
  interactive: { type: Boolean, default: true },
});

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { previewOpticsPapers, selectedOpticsPapers, opticsFilteredPapers, vocab } =
  storeToRefs(store);
const chartRef = ref(null);

const filteredIdSet = computed(() => new Set(opticsFilteredPapers.value.map((p) => p.id)));
const isOutsideFilter = (paperId) =>
  !props.papersOverride && store.selectedIds.length > 0 && !filteredIdSet.value.has(paperId);

const sourceList = computed(
  () =>
    props.papersOverride ??
    (store.selectedIds.length ? selectedOpticsPapers.value : previewOpticsPapers.value),
);
const polar = computed(() => computePolarFovSectors(sourceList.value));
const noParamPapers = computed(() => {
  if (!store.selectedIds.length && !props.papersOverride) return [];
  const plotted = new Set(polar.value.tracks.map((t) => t.paperId));
  return sourceList.value.filter((p) => !plotted.has(p.id));
});
const samplePapers = computed(() =>
  sourceList.value.filter((p) => polar.value.tracks.some((t) => t.paperId === p.id)),
);
const subtitle = computed(() => {
  const n = sourceList.value.length;
  const shown = polar.value.tracks.length;
  if (props.papersOverride || store.selectedIds.length)
    return isEn.value
      ? `Comparing ${n} · ${shown} with field angles`
      : `对比篮 ${n} 篇 · ${shown} 篇含视场参数`;
  return isEn.value
    ? `Representative preview (${shown} with angles) · add papers above to customize.`
    : `代表作预览（${shown} 篇含视场参数）· 可在上方快速添加或卡片点「+ 加入对比」自定义`;
});

const palette = computed(
  () =>
    vocab.value?.palette || [
      "#1f5f9e",
      "#d95f02",
      "#1b9e77",
      "#7570b3",
      "#e7298a",
      "#66a61e",
      "#e6ab02",
      "#a6761d",
    ],
);

const option = computed(() => {
  const tracks = polar.value.tracks;
  if (!tracks.length) return null;

  // Symmetric polar custom rendering: angles measured from top (0° = optical axis) on both left & right
  return {
    tooltip: {
      trigger: "item",
      formatter: (p) => {
        const t = tracks[p.dataIndex];
        if (!t) return "";
        return `<b>${t.label}</b><br/>${t.azimuthFov ?? "?"}° × (${t.thetaMin}°–${t.thetaMax}°)<br/>${isEn.value ? "Central blind zone" : "中心盲区"}: ${t.blindZone}°`;
      },
    },
    polar: { radius: ["16%", isEn.value ? "64%" : "70%"] },
    angleAxis: {
      type: "value",
      min: 0,
      max: 360,
      startAngle: 90,
      clockwise: true,
      interval: 30,
      axisLabel: {
        formatter: (v) => {
          const deg = v <= 180 ? v : 360 - v;
          const names = isEn.value
            ? { 0: "Forward", 90: "Horizon", 180: "Rear" }
            : { 0: "前向光轴", 90: "水平", 180: "后向" };
          return [deg + "°", names[deg]].filter(Boolean).join(" ");
        },
      },
    },
    radiusAxis: {
      type: "category",
      data: tracks.map((t) => t.label),
      axisLabel: { show: false },
    },
    series: [
      {
        type: "custom",
        coordinateSystem: "polar",
        renderItem(params, api) {
          const idx = params.dataIndex;
          const t = tracks[idx];
          const { cx, cy, r, r0 } = params.coordSys;
          const step = (r - r0) / tracks.length;
          const inner = r0 + (idx + 0.15) * step;
          const outer = inner + 0.7 * step;
          const radians = (deg) => ((deg - 90) * Math.PI) / 180;
          const sector = (from, to, style) => ({
            type: "sector",
            shape: {
              cx,
              cy,
              r0: inner,
              r: outer,
              startAngle: radians(from),
              endAngle: radians(to),
              clockwise: true,
            },
            style,
          });
          const color = t.isOwnWork ? "#eab308" : palette.value[idx % palette.value.length];
          const outside = isOutsideFilter(t.paperId);
          const fill = outside
            ? { fill: color, opacity: 0.32, stroke: color, lineWidth: 1.6, lineDash: [4, 3] }
            : { fill: color, opacity: 0.8 };
          const children = [
            sector(t.thetaMin, t.thetaMax, fill),
            sector(-t.thetaMax, -t.thetaMin, fill),
          ];
          if (t.blindZone > 0)
            children.push(
              sector(-t.blindZone / 2, t.blindZone / 2, {
                fill: "rgba(148,163,184,.12)",
                stroke: "#94a3b8",
                lineDash: [2, 2],
              }),
            );
          if (t.frontThetaMax)
            children.push(
              sector(-t.frontThetaMax, t.frontThetaMax, {
                fill: "#34b6b0",
                opacity: 0.65,
                stroke: "#168480",
                lineDash: [3, 2],
              }),
            );
          return { type: "group", children };
        },
        data: tracks.map((t, i) => ({ value: [i, t.thetaMax], paperId: t.paperId })),
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [
    isEn.value ? "Paper" : "文献",
    "θmin (°)",
    "θmax (°)",
    isEn.value ? "Blind Zone (°)" : "盲区 (°)",
    isEn.value ? "Front Ch." : "前视通道",
  ],
  rows: polar.value.tracks.map((t) => [
    t.label,
    t.thetaMin,
    t.thetaMax,
    t.blindZone,
    t.frontThetaMax ? `0–${t.frontThetaMax}°` : "—",
  ]),
}));

function onClick(params) {
  if (!props.interactive) return;
  const t = polar.value.tracks[params.dataIndex];
  if (t?.paperId) store.openDrawer(t.paperId);
}
</script>

<style scoped>
.track-key {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 1rem;
  list-style: none;
  padding: 0;
  font-size: 0.8rem;
}
.is-outside {
  opacity: 0.82;
}
.outside-tag {
  font-style: normal;
  font-size: 0.72rem;
  color: var(--main-font-second-color);
}
.no-param-note {
  margin: 0.25rem 0 0;
  font-size: 0.76rem;
  color: var(--main-font-second-color);
}
</style>
