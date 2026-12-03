<!-- ECharts 5 统一封装（SSR 安全、按需引入、SVG 渲染、暗黑/学术白底联动、SVG/3x PNG 导出） -->
<template>
  <ClientOnly>
    <p v-if="renderError" role="alert">{{ isEn ? "Chart rendering failed" : "图表渲染失败" }} · {{ renderError }}</p>
    <div
      ref="chartEl"
      class="pal-echart-box"
      :class="{ 'is-academic-white': academicWhite }"
      :style="{ height }"
    />
  </ClientOnly>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: "380px" },
  chartId: { type: String, default: "chart" },
});

const emit = defineEmits(["chart-click", "brush-selected"]);

const siteStore = mainStore();
const palStore = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { academicWhite } = storeToRefs(palStore);

const { isEn } = useI18n();
const renderError = ref("");
const chartEl = ref(null);
let echartsLib = null;
let instance = null;
let resizeObserver = null;

const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

async function loadECharts() {
  if (echartsLib) return echartsLib;
  const [
    core,
    features,
    charts,
    components,
    renderers,
  ] = await Promise.all([
    import("echarts/core"),
    import("echarts/features"),
    import("echarts/charts"),
    import("echarts/components"),
    import("echarts/renderers"),
  ]);
  core.use([
    features.LabelLayout,
    charts.BarChart,
    charts.LineChart,
    charts.ScatterChart,
    charts.BoxplotChart,
    charts.SankeyChart,
    charts.GraphChart,
    charts.ThemeRiverChart,
    charts.ParallelChart,
    charts.HeatmapChart,
    charts.RadarChart,
    charts.PieChart,
    charts.CustomChart,
    components.TitleComponent,
    components.TooltipComponent,
    components.LegendComponent,
    components.GridComponent,
    components.PolarComponent,
    components.SingleAxisComponent,
    components.ParallelComponent,
    components.VisualMapComponent,
    components.DataZoomComponent,
    components.MarkLineComponent,
    components.MarkAreaComponent,
    components.MarkPointComponent,
    components.ToolboxComponent,
    renderers.SVGRenderer,
    renderers.CanvasRenderer,
  ]);
  echartsLib = core;
  return core;
}

function resolveChartFont(white) {
  if (white) return '"Times New Roman", "Noto Serif SC", "Songti SC", Georgia, serif';
  if (typeof window === "undefined") return 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
  return getComputedStyle(document.body).fontFamily || 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
}

function buildThemedOption(raw) {
  const dark = isDark.value;
  const white = academicWhite.value;
  const textColor = white ? "#111827" : dark ? "#d8dee9" : "#2c3e50";
  const subColor = white ? "#4b5563" : dark ? "#9aa5b1" : "#64748b";
  const splitColor = white ? "#e5e7eb" : dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
  const bg = white ? "#ffffff" : "transparent";
  const fontFamily = resolveChartFont(white);

  return {
    backgroundColor: bg,
    textStyle: {
      color: textColor,
      fontFamily,
      fontSize: 12,
    },
    tooltip: {
      backgroundColor: dark ? "#1e2430" : "#ffffff",
      borderColor: dark ? "#334155" : "#e2e8f0",
      textStyle: { color: dark ? "#e2e8f0" : "#1e293b", fontSize: 12, fontFamily },
      ...(raw.tooltip || {}),
    },
    ...raw,
    ...(Array.isArray(raw.series) ? { series: raw.series.map(series => ({ labelLayout: { hideOverlap: true }, ...series })) } : {}),
    // Keep axis label colors readable
    ...(raw.xAxis
      ? {
          xAxis: Array.isArray(raw.xAxis)
            ? raw.xAxis.map((ax) => ({
                axisLabel: { color: subColor },
                axisLine: { lineStyle: { color: splitColor } },
                splitLine: { lineStyle: { color: splitColor } },
                ...ax,
              }))
            : {
                axisLabel: { color: subColor },
                axisLine: { lineStyle: { color: splitColor } },
                splitLine: { lineStyle: { color: splitColor } },
                ...raw.xAxis,
              },
        }
      : {}),
    ...(raw.yAxis
      ? {
          yAxis: Array.isArray(raw.yAxis)
            ? raw.yAxis.map((ax) => ({
                axisLabel: { color: subColor },
                axisLine: { lineStyle: { color: splitColor } },
                splitLine: { lineStyle: { color: splitColor } },
                ...ax,
              }))
            : {
                axisLabel: { color: subColor },
                axisLine: { lineStyle: { color: splitColor } },
                splitLine: { lineStyle: { color: splitColor } },
                ...raw.yAxis,
              },
        }
      : {}),
  };
}

function applyOption() {
  try {
    instance.setOption(buildThemedOption(props.option), true);
    renderError.value = "";
  } catch (error) {
    renderError.value = error.message || String(error);
  }
}

async function initChart() {
  if (typeof window === "undefined" || !chartEl.value) return;
  const ec = await loadECharts();
  if (!chartEl.value) return;
  if (instance) {
    instance.dispose();
    instance = null;
  }
  instance = ec.init(chartEl.value, null, { renderer: "svg" });
  applyOption();

  instance.on("click", (params) => emit("chart-click", params));
  instance.on("axisareaselected", () => {
    const series = instance.getModel().getSeriesByType("parallel")[0];
    if (!series) return;
    const brushing = instance.getModel().findComponents({ mainType: "parallelAxis" }).some(axis => axis.activeIntervals.length);
    emit("brush-selected", brushing ? series.getRawIndicesByActiveState("active") : null);
  });

  if (!resizeObserver && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      instance?.resize();
    });
    resizeObserver.observe(chartEl.value);
  }
}

watch(
  () => [props.option, isDark.value, academicWhite.value],
  () => {
    if (instance) {
      applyOption();
    } else {
      initChart();
    }
  },
  { deep: true },
);

onMounted(() => {
  nextTick(initChart);
});

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (instance) {
    instance.dispose();
    instance = null;
  }
});

// G5: Export vector SVG or 3x high-DPI PNG
function exportSvg(filename) {
  if (!instance) return;
  const dataUrl = instance.getDataURL({
    type: "svg",
    backgroundColor: academicWhite.value ? "#ffffff" : isDark.value ? "#161b22" : "#ffffff",
  });
  triggerDownload(dataUrl, filename);
}

async function exportPng(filename) {
  if (!instance || !chartEl.value) return;
  const ec = await loadECharts();
  const off = document.createElement("div");
  off.style.width = `${chartEl.value.clientWidth || 900}px`;
  off.style.height = `${chartEl.value.clientHeight || 420}px`;
  off.style.position = "fixed";
  off.style.left = "-99999px";
  document.body.appendChild(off);
  const canvasInst = ec.init(off, null, { renderer: "canvas", devicePixelRatio: 3 });
  canvasInst.setOption(buildThemedOption(props.option), true);
  const url = canvasInst.getDataURL({
    type: "png",
    pixelRatio: 3,
    backgroundColor: "#ffffff",
  });
  canvasInst.dispose();
  off.remove();
  triggerDownload(url, filename);
}

function triggerDownload(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

defineExpose({ exportSvg, exportPng });
</script>

<style lang="scss" scoped>
.pal-echart-box {
  width: 100%;
  min-height: 260px;
  border-radius: 10px;
  transition: background-color 0.2s ease;

  &.is-academic-white {
    background-color: #ffffff;
    border: 1px solid #d1d5db;
    padding: 0.4rem;
  }
}
</style>
