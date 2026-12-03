<!-- D4 主题战略坐标（Callon 四象限）与前沿突现检测（Kleinberg 二态突现） -->
<template>
  <ChartFrame
    interaction="filter"
    code="D4"
    :title="
      view === 'callon'
        ? isEn
          ? 'Callon Strategic Diagram (Centrality × Density)'
          : '主题战略坐标（Callon 向心度 × 密度）'
        : isEn
          ? 'Kleinberg 2-State Keyword Burst Detection'
          : '前沿突现检测时间轴（Kleinberg 二态模型）'
    "
    :subtitle="subtitleText"
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Callon diagram clusters normalized keywords (freq ≥ 2, cluster ≥ 3) via Louvain on equivalence index e_ij = c_ij²/(c_i·c_j), splitting quadrants at medians. Kleinberg 2-state Viterbi burst detector uses s = 1.8, γ = 0.45, and minFreq = 3 calibrated for n ≈ 75.'
        : 'Callon 战略坐标基于规范关键词共现等价指数 e_ij = c_ij²/(c_i·c_j) 执行 Louvain 聚类（词频 ≥ 2、簇规模 ≥ 3），以向心度与密度中位数划分四象限；Kleinberg 二态突现检测采用 s = 1.8、γ = 0.45 且限定总词频 ≥ 3，适配小样本时间序列。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'callon' }"
        @click="view = 'callon'"
      >
        {{ isEn ? "Callon Diagram" : "Callon 战略坐标" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'burst' }"
        @click="view = 'burst'"
      >
        {{ isEn ? "Kleinberg Bursts" : "Kleinberg 突现" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="400px"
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
import {
  computeCallonStrategicDiagram,
  computeKleinbergBursts,
} from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const view = ref("callon");

const callon = computed(() =>
  computeCallonStrategicDiagram(filteredCorePapers.value, { minFreq: 2, minClusterSize: 3 }),
);
const burst = computed(() =>
  computeKleinbergBursts(filteredCorePapers.value, { s: 1.8, gamma: 0.45, minFreq: 3, topN: 15 }),
);

const QUAD_COLOR = {
  motor: "#1f5f9e",
  niche: "#7570b3",
  basic: "#1b9e77",
  emerging: "#d95f02",
};

const QUAD_LABEL = {
  motor: { zh: "核心驱动 (Motor)", en: "Motor" },
  niche: { zh: "专精孤立 (Niche)", en: "Niche" },
  basic: { zh: "基础共性 (Basic)", en: "Basic" },
  emerging: { zh: "新兴/边缘 (Emerging)", en: "Emerging" },
};

const KW_ZH_FALLBACK = {
  infrared: "红外",
  "freeform-surface": "自由曲面",
  "blind-zone-free": "无盲区",
  "aberration-theory": "像差理论",
  "compact-lightweight": "紧凑轻量化",
  "stray-light": "杂散光",
  athermalization: "无热化",
  "dual-channel": "双通道",
  "stereo-3d": "立体全景",
  "ultra-wide-fov": "超大视场",
  "fabrication-alignment": "加工装调",
  "zoom-varifocal": "变焦",
  "computational-imaging": "计算成像",
};

function kwLabel(k) {
  if (isEn.value) return k;
  return vocab.value?.keywordLabelsZh?.[k] || KW_ZH_FALLBACK[k] || k;
}

const subtitleText = computed(() => {
  if (view.value === "callon") {
    return isEn.value
      ? `${callon.value.clusters.length} keyword clusters · Median Centrality=${callon.value.medianCentrality}, Density=${callon.value.medianDensity}`
      : `共 ${callon.value.clusters.length} 个主题聚类 · 中位数向心度=${callon.value.medianCentrality}，密度=${callon.value.medianDensity}`;
  }
  return isEn.value
    ? `${burst.value.bursts.length} bursts detected (s=1.8, γ=0.45, freq≥3)`
    : `检出 ${burst.value.bursts.length} 条关键词突现区间（参数 s=1.8，γ=0.45，词频 ≥ 3）`;
});

const option = computed(() => {
  if (view.value === "callon") {
    const cs = callon.value.clusters;
    if (!cs.length) return null;
    const medC = callon.value.medianCentrality;
    const medD = callon.value.medianDensity;
    const maxC = Math.max(...cs.map((c) => c.centrality), medC * 1.5, 1);
    const maxD = Math.max(...cs.map((c) => c.density), medD * 1.5, 1);
    const watermarkColor = isDark.value ? "rgba(148,163,184,0.32)" : "rgba(100,116,139,0.42)";

    return {
      tooltip: {
        formatter: (p) => {
          const c = p.data?.raw;
          if (!c) return "";
          const q = isEn.value ? QUAD_LABEL[c.quadrant].en : QUAD_LABEL[c.quadrant].zh;
          return `<strong>${kwLabel(c.label)}</strong> (${q})<br/>${isEn.value ? "Centrality" : "向心度"}: ${c.centrality} · ${isEn.value ? "Density" : "密度"}: ${c.density}<br/>${isEn.value ? "Keywords" : "包含词"} (${c.size}): ${c.keywords.slice(0, 6).map(kwLabel).join("、")}`;
        },
      },
      grid: { top: 36, left: 56, right: 54, bottom: 48 },
      xAxis: {
        type: "value",
        name: isEn.value ? "Centrality (External Links)" : "向心度（外部联系强度）",
        nameLocation: "middle",
        nameGap: 28,
        min: 0,
        max: Math.ceil(maxC * 1.15),
      },
      yAxis: {
        type: "value",
        name: isEn.value ? "Density (Internal Cohesion)" : "密度（内部凝聚度）",
        min: 0,
        max: Math.ceil(maxD * 1.15),
      },
      graphic: [
        { type: "text", right: 44, top: 44, style: { text: isEn.value ? "Motor" : "核心驱动", fill: watermarkColor, fontSize: 11, fontWeight: 600 } },
        { type: "text", left: 66, top: 44, style: { text: isEn.value ? "Niche" : "专精孤立", fill: watermarkColor, fontSize: 11, fontWeight: 600 } },
        { type: "text", right: 44, bottom: 58, style: { text: isEn.value ? "Basic" : "基础共性", fill: watermarkColor, fontSize: 11, fontWeight: 600 } },
        { type: "text", left: 66, bottom: 58, style: { text: isEn.value ? "Emerging / Declining" : "新兴 / 边缘", fill: watermarkColor, fontSize: 11, fontWeight: 600 } },
      ],
      series: [
        {
          type: "scatter",
          label: {
            show: true,
            position: "top",
            distance: 6,
            fontSize: 11,
            color: isDark.value ? "#e2e8f0" : "#1e293b",
            formatter: (p) => kwLabel(p.data.raw.label),
          },
          labelLayout: { hideOverlap: true, moveOverlap: "shiftY" },
          data: cs.map((c) => ({
            value: [c.centrality, c.density],
            symbolSize: Math.max(16, Math.min(48, 12 + Math.sqrt(c.totalFreq) * 5.2)),
            itemStyle: { color: QUAD_COLOR[c.quadrant], opacity: 0.84 },
            raw: c,
          })),
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { type: "dashed", color: isDark.value ? "#94a3b8" : "#64748b", width: 1.2 },
            data: [{ xAxis: medC }, { yAxis: medD }],
          },
        },
      ],
    };
  }

  const list = burst.value.bursts;
  if (!list.length) return null;
  const minY = burst.value.years[0];
  const maxY = burst.value.years[burst.value.years.length - 1];

  return {
    tooltip: {
      formatter: (p) => {
        const b = list[p.dataIndex];
        if (!b) return "";
        return `<strong>${kwLabel(b.keyword)}</strong><br/>${isEn.value ? "Burst span" : "突现区间"}: ${b.startYear}–${b.endYear}<br/>${isEn.value ? "Strength" : "突现强度"}: ${b.strength}<br/>${isEn.value ? "Total freq" : "总词频"}: ${b.totalFreq}`;
      },
    },
    grid: { top: 24, left: 136, right: 86, bottom: 34 },
    xAxis: { type: "value", min: minY, max: maxY + 1, minInterval: 1 },
    yAxis: {
      type: "category",
      inverse: true,
      data: list.map((b) => kwLabel(b.keyword)),
      axisLabel: { width: 124, overflow: "truncate", fontSize: 11 },
    },
    series: [
      {
        type: "custom",
        renderItem: (params, api) => {
          const yIdx = api.value(0);
          const start = api.coord([api.value(1), yIdx]);
          const end = api.coord([api.value(2) + 0.85, yIdx]);
          const fullStart = api.coord([minY, yIdx]);
          const fullEnd = api.coord([maxY + 0.85, yIdx]);
          const h = Math.min(14, api.size([0, 1])[1] * 0.52);
          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: fullStart[0], y1: start[1], x2: fullEnd[0], y2: start[1] },
                style: { stroke: isDark.value ? "#334155" : "#e2e8f0", lineWidth: 2 },
              },
              {
                type: "rect",
                shape: {
                  x: start[0],
                  y: start[1] - h / 2,
                  width: Math.max(8, end[0] - start[0]),
                  height: h,
                  r: 3,
                },
                style: { fill: "#ef4444" },
              },
              {
                type: "text",
                style: {
                  x: end[0] + 6,
                  y: start[1],
                  text: `${api.value(1)}–${api.value(2)} (${api.value(3)})`,
                  textVerticalAlign: "middle",
                  fill: isDark.value ? "#cbd5e1" : "#334155",
                  fontSize: 10.5,
                },
              },
            ],
          };
        },
        data: list.map((b, i) => [i, b.startYear, b.endYear, b.strength]),
      },
    ],
  };
});

function onChartClick(params) {
  if (view.value === "callon" && params.data?.raw?.label) {
    const kw = params.data.raw.label;
    store.changeFilters({ keywordNorm: store.filters.keywordNorm === kw ? null : kw }, "D4");
  } else if (view.value === "burst") {
    const b = burst.value.bursts[params.dataIndex];
    if (b?.keyword) {
      store.changeFilters(
        { keywordNorm: store.filters.keywordNorm === b.keyword ? null : b.keyword },
        "D4",
      );
    }
  }
}

const tableData = computed(() => {
  if (view.value === "callon") {
    return {
      headers: [
        isEn.value ? "Cluster" : "主题聚类",
        isEn.value ? "Quadrant" : "象限",
        isEn.value ? "Centrality" : "向心度",
        isEn.value ? "Density" : "密度",
        isEn.value ? "Keywords" : "关键词",
      ],
      rows: callon.value.clusters.map((c) => [
        kwLabel(c.label),
        isEn.value ? QUAD_LABEL[c.quadrant].en : QUAD_LABEL[c.quadrant].zh,
        c.centrality,
        c.density,
        c.keywords.map(kwLabel).join(", "),
      ]),
    };
  }
  return {
    headers: [
      isEn.value ? "Keyword" : "关键词",
      isEn.value ? "Burst Span" : "突现区间",
      isEn.value ? "Strength" : "突现强度",
      isEn.value ? "Freq" : "总词频",
    ],
    rows: burst.value.bursts.map((b) => [
      kwLabel(b.keyword),
      `${b.startYear}–${b.endYear}`,
      b.strength,
      b.totalFreq,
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
