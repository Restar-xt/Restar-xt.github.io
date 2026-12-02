<!-- B4 PAL 专属：极坐标环带视场覆盖与盲区对比图 (0° 前向 — 90° 水平 — 180° 后向) -->
<template>
  <ChartFrame interaction="drawer"
    code="B4"
    :title="isEn ? 'PAL Polar Annular FOV Coverage & Blind Zone' : 'PAL 极坐标环带视场覆盖与盲区对比图'"
    :subtitle="subtitle"
    :sample-count="polar.tracks.length"
    :table-data="tableData"
    :method-note="
      isEn
        ? '0° is forward optical axis, 90° is horizon, 180° is rear. Colored annular arcs show θmin–θmax; dashed center cone shows blind zone; dual-channel systems display frontal channel coverage. Shows up to 8 papers (uses Compare selection if ≥ 2 selected).'
        : '以光轴前向为 0°、水平为 90°、后向为 180° 建立极坐标，实心扇环表示环带视场 θmin–θmax，前向虚线区表示中心盲区，双通道无盲区系统叠加前视通道扇区（最多 8 条）。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <EChartBox v-if="polar.tracks.length" ref="chartRef" :option="option" height="420px" @chart-click="onClick" />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computePolarFovSectors } from "@/tools-core/literature/optics-analytics.mjs";

const props = defineProps({
  papersOverride: { type: Array, default: null },
});

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, comparePapers, vocab } = storeToRefs(store);
const chartRef = ref(null);

const sourceList = computed(() => {
  if (props.papersOverride?.length) return props.papersOverride;
  if (comparePapers.value.length >= 2) return comparePapers.value;
  return filteredCorePapers.value;
});

const polar = computed(() => computePolarFovSectors(sourceList.value, 8));

const subtitle = computed(() => {
  if (polar.value.truncated) {
    return isEn.value
      ? `Showing 8 of ${polar.value.totalValid} papers with FOV (select papers in Compare to customize)`
      : `已展示前 8 篇（共 ${polar.value.totalValid} 篇含视场参数；勾选对比可自定义展示）`;
  }
  return isEn.value ? "0° forward · 90° horizon · 180° rear" : "0° 前向光轴 · 90° 水平 · 180° 后向";
});

const palette = computed(() => vocab.value?.palette || ["#1f5f9e", "#d95f02", "#1b9e77", "#7570b3", "#e7298a", "#66a61e", "#e6ab02", "#a6761d"]);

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
        return `<b>${t.label}</b><br/>${t.title}<br/>Annular: ${t.thetaMin}°–${t.thetaMax}° · Blind Zone: ${t.blindZone}°${t.frontThetaMax ? `<br/>Front channel: 0°–${t.frontThetaMax}°` : ""}`;
      },
    },
    polar: { radius: ["18%", "84%"] },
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
          return `${deg}°`;
        },
      },
    },
    radiusAxis: {
      type: "category",
      data: tracks.map((t) => t.label),
      axisLabel: { fontSize: 10 },
    },
    series: [
      {
        type: "custom",
        coordinateSystem: "polar",
        renderItem(params, api) {
          const idx = params.dataIndex;
          const t = tracks[idx];
          const cx = params.coordSys.cx;
          const cy = params.coordSys.cy;
          const r0 = api.coord([idx, 0])[0] - 8;
          const r1 = r0 + 14;
          const color = t.isOwnWork ? "#eab308" : palette.value[idx % palette.value.length];
          const toRad = (deg) => ((90 - deg) * Math.PI) / 180;

          const children = [
            // Right annular sector (thetaMin -> thetaMax)
            {
              type: "sector",
              shape: {
                cx,
                cy,
                r0: Math.max(10, r0),
                r: Math.max(16, r1),
                startAngle: -toRad(t.thetaMax),
                endAngle: -toRad(t.thetaMin),
              },
              style: { fill: color, opacity: 0.78 },
            },
            // Symmetric left annular sector (-thetaMax -> -thetaMin)
            {
              type: "sector",
              shape: {
                cx,
                cy,
                r0: Math.max(10, r0),
                r: Math.max(16, r1),
                startAngle: -toRad(-t.thetaMin),
                endAngle: -toRad(-t.thetaMax),
              },
              style: { fill: color, opacity: 0.78 },
            },
          ];

          if (t.frontThetaMax) {
            children.push({
              type: "sector",
              shape: {
                cx,
                cy,
                r0: Math.max(10, r0),
                r: Math.max(16, r1),
                startAngle: -toRad(t.frontThetaMax),
                endAngle: -toRad(-t.frontThetaMax),
              },
              style: { fill: color, opacity: 0.35, stroke: color, lineDash: [3, 2] },
            });
          }

          return { type: "group", children };
        },
        data: tracks.map((t, i) => ({ value: [i, t.thetaMax], paperId: t.paperId })),
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [isEn.value ? "Paper" : "文献", "θmin (°)", "θmax (°)", isEn.value ? "Blind Zone (°)" : "盲区 (°)", isEn.value ? "Front Ch." : "前视通道"],
  rows: polar.value.tracks.map((t) => [t.label, t.thetaMin, t.thetaMax, t.blindZone, t.frontThetaMax ? `0–${t.frontThetaMax}°` : "—"]),
}));

function onClick(params) {
  const t = polar.value.tracks[params.dataIndex];
  if (t?.paperId) store.openDrawer(t.paperId);
}
</script>
