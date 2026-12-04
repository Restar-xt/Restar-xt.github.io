<!-- C3 技术脉络共现矩阵（下三角 + 对角线，支持 Jaccard / 原始共现数切换，点击筛选双脉络交集） -->
<template>
  <ChartFrame
    interaction="filter"
    code="C3"
    :title="isEn ? 'Technology Thread Co-occurrence Matrix' : '技术脉络共现矩阵'"
    :subtitle="
      mode === 'jaccard'
        ? isEn
          ? 'Lower triangle · color = Jaccard index · count < 2 uncolored · click cell to filter pair'
          : '下三角矩阵 · 颜色 = Jaccard 关联强度 · 共现 < 2 不着色 · 点击格子筛选双脉络交集'
        : isEn
          ? 'Lower triangle · color = co-occurring papers · count < 2 uncolored · click cell to filter pair'
          : '下三角矩阵 · 颜色 = 共现文献数 · 共现 < 2 不着色 · 点击格子筛选双脉络交集'
    "
    :sample-count="poolPapers.length"
    :sample-papers="poolPapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Diagonal shows single-thread paper counts; off-diagonal shows papers carrying both threads. Default coloring uses Jaccard (|A∩B|/|A∪B|) to avoid large-thread dominance. Cells with co-occurrence < 2 show counts without shading.'
        : '对角格显示单脉络文献数，非对角格显示同时标注两条脉络的文献数。默认按 Jaccard 系数（共同文献数 / 并集数）着色，避免大脉络主导视觉；共现 < 2 仅显示数字不着色。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: mode === 'jaccard' }"
        @click="mode = 'jaccard'"
      >
        {{ isEn ? "Jaccard" : "关联强度 (Jaccard)" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: mode === 'count' }"
        @click="mode = 'count'"
      >
        {{ isEn ? "Co-occurrence" : "共现文献数" }}
      </button>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="440px"
      @chart-click="onClick"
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
import { computeThreadCooccurrence } from "@/tools-core/literature/optics-analytics.mjs";

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { vocab, academicWhite, eras } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const mode = ref("jaccard"); // "jaccard" | "count"

const poolPapers = computed(() =>
  filterPapers(store.papers, { ...store.filters, threads: [], threadPair: null }, eras.value),
);

const orderedThreads = computed(() => {
  const list = vocab.value?.threads || [];
  return [...list].sort((a, b) => {
    const ca = poolPapers.value.filter((p) => p.threads?.includes(a.id)).length;
    const cb = poolPapers.value.filter((p) => p.threads?.includes(b.id)).length;
    return cb - ca || a.id.localeCompare(b.id);
  });
});

const cooc = computed(() =>
  computeThreadCooccurrence(
    poolPapers.value,
    orderedThreads.value.map((t) => t.id),
  ),
);

function isSelectedCell(cell) {
  if (cell.isDiag) return store.filters.threads.includes(cell.rowId);
  const pair = store.filters.threadPair;
  if (!Array.isArray(pair) || pair.length !== 2) return false;
  return (
    (pair[0] === cell.rowId && pair[1] === cell.colId) ||
    (pair[0] === cell.colId && pair[1] === cell.rowId)
  );
}

const option = computed(() => {
  const threads = orderedThreads.value;
  if (!threads.length || !poolPapers.value.length) return null;
  const dark = isDark.value;
  const labels = threads.map((t) => tr(t.short || t.label));
  const seam = dark ? "#161b22" : "#ffffff";
  const unshadedBg = dark ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.12)";
  const diagBg = dark ? "rgba(56,189,248,0.16)" : "rgba(31,95,158,0.12)";

  const offMaxCount = Math.max(
    2,
    ...cooc.value.cells.filter((c) => !c.isDiag).map((c) => c.count),
  );
  const offMaxJaccard = Math.max(
    0.2,
    ...cooc.value.cells.filter((c) => !c.isDiag && c.count >= 2).map((c) => c.jaccard),
  );

  const data = cooc.value.cells.map((c) => {
    const selected = isSelectedCell(c);
    let itemStyle = { borderColor: seam, borderWidth: 2, borderRadius: 4 };
    let val = null;
    let labelColor = dark ? "#cbd5e1" : "#1e293b";

    if (c.isDiag) {
      itemStyle.color = diagBg;
      labelColor = dark ? "#7dd3fc" : "#1f5f9e";
    } else if (c.count < 2) {
      itemStyle.color = unshadedBg;
      labelColor = dark ? "#64748b" : "#94a3b8";
    } else {
      val = mode.value === "jaccard" ? c.jaccard : c.count;
      const ratio = mode.value === "jaccard" ? c.jaccard / offMaxJaccard : c.count / offMaxCount;
      if (ratio >= 0.55) labelColor = "#ffffff";
    }

    if (selected) {
      itemStyle = {
        ...itemStyle,
        borderColor: dark ? "#f0b94a" : "#111827",
        borderWidth: 2.5,
      };
    }

    return {
      value: [c.colIndex, c.rowIndex, val],
      cell: c,
      itemStyle,
      label: { color: labelColor, fontWeight: c.isDiag || c.count >= 2 ? 700 : 500 },
    };
  });

  return {
    tooltip: {
      formatter: (p) => {
        const c = p.data?.cell;
        if (!c) return "";
        const rName = labels[c.rowIndex];
        const cName = labels[c.colIndex];
        if (c.isDiag) {
          return `<b>${rName}</b><br/>${isEn.value ? "Total papers" : "该脉络文献数"}: <b>${c.count}</b>`;
        }
        return `<b>${rName} × ${cName}</b><br/>${isEn.value ? "Co-occurring papers" : "共同文献数"}: <b>${c.count}</b><br/>Jaccard: <b>${c.jaccard.toFixed(2)}</b>`;
      },
    },
    grid: {
      top: 14,
      left: isEn.value ? 128 : 118,
      right: 44,
      bottom: isEn.value ? 104 : 92,
    },
    xAxis: {
      type: "category",
      data: labels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { rotate: 42, interval: 0, fontSize: 9.5, width: 96, overflow: "truncate" },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: labels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        fontSize: 9.5,
        width: isEn.value ? 118 : 110,
        overflow: "truncate",
      },
    },
    visualMap: {
      min: 0,
      max: mode.value === "jaccard" ? offMaxJaccard : offMaxCount,
      orient: "vertical",
      right: 2,
      top: "center",
      itemWidth: 10,
      itemHeight: 110,
      precision: mode.value === "jaccard" ? 2 : 0,
      inRange: {
        color: dark ? ["#1e3a5f", "#0284c7", "#38bdf8"] : ["#dbeafe", "#3b82f6", "#1d4ed8"],
      },
    },
    series: [
      {
        type: "heatmap",
        data,
        label: {
          show: true,
          fontSize: 10,
          formatter: (p) => {
            const c = p.data?.cell;
            if (!c) return "";
            if (c.isDiag) return String(c.count);
            return c.count > 0 ? String(c.count) : "·";
          },
        },
      },
    ],
  };
});

const tableData = computed(() => {
  const labels = orderedThreads.value.map((t) => tr(t.label));
  return {
    headers: [
      isEn.value ? "Thread A" : "脉络 A",
      isEn.value ? "Thread B" : "脉络 B",
      isEn.value ? "Papers" : "共现数",
      "Jaccard",
    ],
    rows: cooc.value.cells
      .filter((c) => !c.isDiag && c.count > 0)
      .sort((a, b) => b.count - a.count || b.jaccard - a.jaccard)
      .map((c) => [labels[c.rowIndex], labels[c.colIndex], c.count, c.jaccard.toFixed(2)]),
  };
});

function onClick(params) {
  const c = params?.data?.cell;
  if (!c) return;
  if (c.isDiag) {
    store.setSingleThread(c.rowId, "C3");
  } else if (c.count > 0) {
    store.setThreadPair(c.rowId, c.colId, "C3");
  }
}
</script>

<style lang="scss" scoped>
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
