<!-- B2 光学参数相关性矩阵 (Spearman) 与多维平行坐标刷选图 -->
<template>
  <ChartFrame
    :interaction="view === 'parallel' ? 'brush' : 'none'"
    code="B2"
    :title="
      isEn ? 'Parameter Correlation Matrix & Parallel Coordinates' : '光学参数相关性与平行坐标'
    "
    :subtitle="
      (isEn
        ? `Optics scope: ${opticsFilteredPapers.length} papers · `
        : `光学视图 ${opticsFilteredPapers.length} 篇 · `) +
      (view === 'corr'
        ? isEn
          ? 'Spearman rank correlation (n < 20 dimmed)'
          : 'Spearman 秩相关矩阵（成对删除缺失值，n < 20 灰显）'
        : isEn
          ? 'Drag along any vertical axis to brush-filter optics charts'
          : '在任意竖轴上拖动框选可筛选当前光学页文献，可按需应用到全部视图')
    "
    :sample-count="samplePapers.length"
    :sample-papers="samplePapers"
    :method-note="
      isEn
        ? 'Spearman correlation quantifies monotonic non-linear optical trade-offs with pairwise deletion; cells with n < 20 are dimmed. Parallel coordinates brush filters the Optics view by default, with an explicit button to promote the brush to all tabs; highlighted amber lines indicate papers in the compare basket.'
        : '采用 Spearman 秩相关系数量化光学参数物理制约关系（成对删除缺失值，样本量 n < 20 不着色）；平行坐标框选默认仅作用于光学指标页，可点击「应用到全部视图」写入全局筛选，金色高亮线表示对比篮中的文献。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <small v-if="view === 'corr'" class="band-pill"
        >{{ isEn ? "Band" : "波段" }} · {{ (filters.spectrum[0] || "vis").toUpperCase() }}</small
      >
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'corr' }"
        @click="view = 'corr'"
      >
        {{ isEn ? "Spearman Matrix" : "相关性矩阵" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'parallel' }"
        @click="view = 'parallel'"
      >
        {{ isEn ? "Parallel Coords" : "平行坐标" }}
      </button>
    </template>

    <div v-if="opticsBrushIds?.length" class="brush-bar" role="status">
      <span>
        {{
          isEn
            ? `Brushed ${opticsBrushIds.length} papers (Optics tab only)`
            : `已框选 ${opticsBrushIds.length} 篇（仅光学指标页生效）`
        }}
      </span>
      <button type="button" class="mini-btn active" @click="store.applyOpticsBrushToGlobal()">
        {{ isEn ? "Apply to all views" : "应用到全部视图" }}
      </button>
      <button type="button" class="mini-btn" @click="clearBrush">
        {{ isEn ? "Clear brush" : "清除框选" }}
      </button>
    </div>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :key="view + brushReset"
      :option="option"
      height="390px"
      @brush-selected="onBrush"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { computeSpearmanMatrix } from "@/tools-core/literature/optics-analytics.mjs";
import { designsInBand, getMetricValue } from "@/tools-core/literature/schema.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { opticsFilteredPapers, opticsBrushIds, vocab, filters, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const brushReset = ref(0);
watch(
  () => [filters.value.parallelBrushIds, opticsBrushIds.value],
  ([nextGlobal, nextLocal], [prevGlobal, prevLocal]) => {
    if ((nextGlobal === null && prevGlobal !== null) || (nextLocal === null && prevLocal !== null))
      brushReset.value++;
  },
);
const chartRef = ref(null);
const view = ref("corr");

const corrMetrics = ["verticalFov", "fno", "compactness", "distortion"];
const SHORT_LABELS = {
  year: { zh: "年份", en: "Year" },
  verticalFov: { zh: "竖直视场", en: "vFOV" },
  fullFov: { zh: "全视场", en: "Full FOV" },
  fno: { zh: "F/#", en: "F/#" },
  blindZone: { zh: "盲区角", en: "Blind Zone" },
  ttl: { zh: "总长 TTL", en: "TTL" },
  elementCount: { zh: "镜片数", en: "Elements" },
  compactness: { zh: "紧凑度", en: "Compact." },
  distortion: { zh: "畸变", en: "Distortion" },
};

const mLabel = (m) => {
  if (SHORT_LABELS[m]) return isEn.value ? SHORT_LABELS[m].en : SHORT_LABELS[m].zh;
  return vocab.value?.metrics?.[m] ? tr(vocab.value.metrics[m].label) : m;
};

const spearmanMat = computed(() =>
  computeSpearmanMatrix(
    designsInBand(opticsFilteredPapers.value, filters.value.spectrum[0]),
    corrMetrics,
    false,
  ),
);

const parallelRows = computed((previous) => {
  const rows = filterPapers(store.papers, { ...filters.value, parallelBrushIds: null }, store.eras)
    .map((p) => ({
      id: p.id,
      value: [
        p.year,
        ...["fullFov", "fno", "blindZone", "ttl", "elementCount"].map((metric) =>
          getMetricValue(p, metric, false),
        ),
      ],
    }))
    .filter((row) => row.value.slice(1).filter((v) => v != null).length >= 2);
  return previous &&
    rows.length === previous.length &&
    rows.every(
      (row, i) =>
        row.id === previous[i].id && row.value.every((v, j) => v === previous[i].value[j]),
    )
    ? previous
    : rows;
});

function onBrush(indices) {
  if (!indices || !indices.length) {
    store.setOpticsBrush(null);
    return;
  }
  const ids = indices.map((i) => parallelRows.value[i]?.id).filter(Boolean);
  store.setOpticsBrush(ids.length ? ids : null);
}

function clearBrush() {
  store.clearOpticsBrush();
  brushReset.value++;
}

const samplePapers = computed(() =>
  view.value === "parallel"
    ? store.papers.filter((p) => parallelRows.value.some((row) => row.id === p.id))
    : designsInBand(opticsFilteredPapers.value, filters.value.spectrum[0]),
);

const option = computed(() => {
  const dark = isDark.value;
  if (view.value === "corr") {
    const labels = corrMetrics.map(mLabel);
    const cellBorder = dark ? "#0f172a" : "#ffffff";
    const dimBg = dark ? "rgba(148,163,184,0.14)" : "rgba(148,163,184,0.16)";
    const data = spearmanMat.value.cells.map((c) => {
      const strong = c.reliable && c.r != null && Math.abs(c.r) >= 0.48;
      return {
        value: [c.x, c.y, c.reliable ? (c.r ?? 0) : null],
        rawR: c.reliable ? c.r : null,
        n: c.n,
        reliable: c.reliable,
        itemStyle: {
          borderRadius: 6,
          borderColor: cellBorder,
          borderWidth: 3,
          ...(c.reliable ? {} : { color: dimBg }),
        },
        label: {
          color: !c.reliable
            ? dark
              ? "#64748b"
              : "#94a3b8"
            : strong
              ? "#ffffff"
              : dark
                ? "#e2e8f0"
                : "#1e293b",
        },
      };
    });

    return {
      tooltip: {
        formatter: (p) => {
          const d = p.data;
          const rStr = d.rawR != null ? d.rawR.toFixed(3) : "—";
          return `<strong>${labels[d.value[0]]} × ${labels[d.value[1]]}</strong><br/>Spearman r = <b>${rStr}</b> (n = ${d.n})${!d.reliable ? `<br/><i>${isEn.value ? "n < 20 (dimmed)" : "n < 20（低置信灰显）"}</i>` : ""}`;
        },
      },
      grid: { top: 18, left: 78, right: 20, bottom: 72 },
      xAxis: {
        type: "category",
        data: labels,
        splitArea: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { interval: 0, fontSize: 11.5, fontWeight: 500 },
      },
      yAxis: {
        type: "category",
        data: labels,
        splitArea: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11.5, fontWeight: 500 },
      },
      visualMap: {
        min: -1,
        max: 1,
        precision: 2,
        calculable: false,
        orient: "horizontal",
        left: "center",
        bottom: 6,
        itemWidth: 12,
        itemHeight: 160,
        text: ["+1.0", "-1.0"],
        inRange: {
          color: dark
            ? ["#2563eb", "#1e293b", "#ea580c"]
            : ["#1d4ed8", "#f1f5f9", "#d95f02"],
        },
      },
      series: [
        {
          type: "heatmap",
          data,
          label: {
            show: true,
            fontSize: 11.5,
            lineHeight: 15,
            fontWeight: 600,
            formatter: (p) => {
              const d = p.data;
              if (d.rawR == null) return `—\n(n=${d.n})`;
              return `${d.rawR > 0 ? "+" : ""}${d.rawR.toFixed(2)}\n(n=${d.n})`;
            },
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: "rgba(15, 23, 42, 0.25)",
            },
          },
        },
      ],
    };
  }

  // Parallel coordinates
  const rows = parallelRows.value;
  if (!rows.length) return null;
  const axisCommon = {
    nameLocation: "start",
    nameGap: 14,
    nameTextStyle: { fontSize: 11, fontWeight: 600 },
    axisLine: { lineStyle: { width: 1.5, color: dark ? "#475569" : "#94a3b8" } },
    axisTick: { lineStyle: { color: dark ? "#475569" : "#94a3b8" } },
    axisLabel: { fontSize: 10, color: dark ? "#94a3b8" : "#64748b" },
    areaSelectStyle: {
      width: 16,
      borderWidth: 1.5,
      borderColor: "#1f5f9e",
      color: "rgba(31, 95, 158, 0.18)",
    },
  };
  return {
    parallelAxis: [
      {
        dim: 0,
        name: mLabel("year"),
        ...axisCommon,
        axisLabel: { ...axisCommon.axisLabel, formatter: (v) => String(Math.round(v)) },
      },
      { dim: 1, name: mLabel("fullFov"), ...axisCommon },
      { dim: 2, name: mLabel("fno"), ...axisCommon },
      { dim: 3, name: mLabel("blindZone"), ...axisCommon },
      { dim: 4, name: mLabel("ttl"), ...axisCommon },
      { dim: 5, name: mLabel("elementCount"), ...axisCommon },
    ],
    parallel: {
      left: 44,
      right: 44,
      top: 44,
      bottom: 24,
      parallelAxisDefault: { type: "value" },
    },
    series: [
      {
        type: "parallel",
        smooth: 0.15,
        inactiveOpacity: 0.08,
        activeOpacity: 0.65,
        lineStyle: {
          width: 1.4,
          opacity: 0.34,
          color: dark ? "#38bdf8" : "#2563eb",
        },
        data: rows.map((row) =>
          store.selectedIds.includes(row.id)
            ? { ...row, lineStyle: { width: 2.8, color: "#f59e0b", opacity: 0.96 } }
            : row,
        ),
      },
    ],
  };
});
</script>

<style lang="scss" scoped>
.brush-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.6rem;
  border-radius: 8px;
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: 0.76rem;
  font-weight: 600;
}

.band-pill {
  font-size: 0.72rem;
  color: var(--main-font-second-color);
  padding: 0 0.35rem;
}

.mini-btn {
  height: 28px;
  padding: 0 0.55rem;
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
