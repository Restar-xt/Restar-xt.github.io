<!-- C4 多维交叉研究空白矩阵 (Observed O vs Expected E 残差分析) -->
<template>
  <ChartFrame
    interaction="filter"
    code="C4"
    :title="
      isEn
        ? 'Research Gap Matrix (Observed vs Expected)'
        : '交叉组合文献数与研究空白（观测值/期望值）'
    "
    :subtitle="
      isEn
        ? 'Number = papers · GAP = potential gap · dot = sparse · × = infeasible'
        : '数字 = 文献数 · GAP = 潜在空白 · 点 = 样本不足 · × = 不可行'
    "
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Includes provisional AI labels and abstract-derived applications pending review. Exploratory multi-label heuristic. E = row total × column total / total assignments. GAP requires O = 0, E ≥ 5 and n ≥ 30.'
        : '分类含 AI 草稿标签，应用场景仅按现有摘要摘录待核；结果为探索性线索。多标签启发式指标。E = 行合计 × 列合计 / 标签组合总数。潜在空白须满足 O = 0、E ≥ 5 且 n ≥ 30。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <select v-model="presetKey" class="mini-select">
        <option value="arch-spec">
          {{ isEn ? "Architecture × Spectrum" : "结构类型 × 工作波段" }}
        </option>
        <option value="thread-app">
          {{ isEn ? "Thread × Application" : "技术脉络 × 应用场景" }}
        </option>
        <option value="thread-pain">
          {{ isEn ? "Thread × Design Challenge" : "技术脉络 × 设计难点" }}
        </option>
        <option value="athermal-spec">
          {{ isEn ? "Athermal Method × Spectrum" : "无热化方法 × 波段" }}
        </option>
      </select>
    </template>

    <div class="chart-wrap">
      <div
        v-if="filteredCorePapers.length < 30 || message || gapMat.cells.some(isSelected)"
        class="status-row"
        role="status"
      >
        <span v-if="filteredCorePapers.length < 30" class="status-chip warn">{{
          isEn ? "Small sample (n < 30)" : "样本不足（n < 30）"
        }}</span>
        <span v-if="message" class="status-chip">{{ message }}</span>
        <span v-else-if="gapMat.cells.some(isSelected)" class="status-chip">
          {{ (isEn ? "Selected papers: " : "所选组合文献数：") + store.filteredPapers.length }}
        </span>
      </div>
      <div class="matrix-scroll">
        <div :style="colItems.length > 9 ? { minWidth: 150 + colItems.length * 46 + 'px' } : {}">
          <EChartBox
            v-if="option"
            ref="chartRef"
            :option="option"
            height="440px"
            @chart-click="onClick"
          />
        </div>
      </div>
    </div>
  </ChartFrame>
</template>

<script setup>
import { filterPapers } from "@/tools-core/literature/filters.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeResearchGapMatrix } from "@/tools-core/literature/optics-analytics.mjs";

const props = defineProps({
  modelValue: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue"]);

const { tr, isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { vocab, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const localPreset = ref("arch-spec");
const presetKey = computed({
  get: () => props.modelValue || localPreset.value,
  set: (v) => {
    localPreset.value = v;
    emit("update:modelValue", v);
  },
});

const presets = {
  "arch-spec": {
    rowField: "architecture",
    rowVocab: "architectures",
    colField: "spectrum",
    colVocab: "spectrum",
  },
  "thread-app": {
    rowField: "threads",
    rowVocab: "threads",
    colField: "applications",
    colVocab: "applications",
  },
  "thread-pain": {
    rowField: "threads",
    rowVocab: "threads",
    colField: "painPoints",
    colVocab: "painPoints",
  },
  "athermal-spec": {
    rowField: "athermalMethod",
    rowVocab: "athermalMethods",
    colField: "spectrum",
    colVocab: "spectrum",
  },
};

const cfg = computed(() => presets[presetKey.value]);

const filteredCorePapers = computed(() =>
  filterPapers(
    store.papers,
    {
      ...store.filters,
      [cfg.value.rowVocab]: [],
      [cfg.value.colVocab]: [],
    },
    store.eras,
  ),
);
const message = ref("");
watch([cfg, () => store.filters], () => {
  message.value = "";
});
const statusLabel = (status) =>
  isEn.value
    ? status
    : {
        present: "有文献",
        gap: "潜在空白",
        insufficient: "样本不足",
        infeasible: "不可行",
      }[status];
function isSelected(cell) {
  return (
    store.filters[cfg.value.rowVocab].includes(cell.rowId) &&
    store.filters[cfg.value.colVocab].includes(cell.colId)
  );
}
const rowItems = computed(() => {
  const counts = new Map();
  for (const p of filteredCorePapers.value) {
    const value =
      cfg.value.rowField === "athermalMethod" ? p.specs?.athermalMethod : p[cfg.value.rowField];
    for (const id of Array.isArray(value) ? value : [value])
      counts.set(id, (counts.get(id) || 0) + 1);
  }
  return [...(vocab.value?.[cfg.value.rowVocab] || [])].sort(
    (a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0),
  );
});
const colItems = computed(() => vocab.value?.[cfg.value.colVocab] || []);

const gapMat = computed(() => {
  const infeasibleKey = `${cfg.value.rowField}:${cfg.value.colField}`;
  const inf = vocab.value?.infeasiblePairs?.[infeasibleKey] || [];
  return computeResearchGapMatrix(
    filteredCorePapers.value,
    cfg.value.rowField,
    cfg.value.colField,
    rowItems.value.map((x) => x.id),
    colItems.value.map((x) => x.id),
    inf,
  );
});

const option = computed(() => {
  if (!gapMat.value.cells.length) return null;
  const rLabels = rowItems.value.map((x) => tr(x.short || x.label));
  const cLabels = colItems.value.map((x) => tr(x.short || x.label));

  const dark = isDark.value;
  const seamColor = dark ? "#161b22" : "rgba(255,255,255,0.75)";
  const data = gapMat.value.cells.map((c) => {
    let itemStyle = { borderColor: seamColor, borderWidth: 2, borderRadius: 4 };
    let labelColor;
    if (c.status === "gap") {
      itemStyle = {
        color: dark ? "rgba(248, 113, 113, 0.16)" : "rgba(239, 68, 68, 0.14)",
        borderColor: dark ? "#f87171" : "#ef4444",
        borderWidth: 1.8,
        borderType: "dashed",
        borderRadius: 4,
      };
      labelColor = dark ? "#fca5a5" : "#dc2626";
    } else if (c.status === "insufficient" || c.status === "infeasible") {
      itemStyle = {
        color: dark ? "rgba(148, 163, 184, 0.08)" : "rgba(148, 163, 184, 0.12)",
        borderColor: seamColor,
        borderWidth: 2,
        borderRadius: 4,
      };
      labelColor = dark ? "#64748b" : "#94a3b8";
    } else if (dark) {
      labelColor = "#e6edf3";
    }
    if (isSelected(c)) {
      itemStyle = {
        ...itemStyle,
        borderWidth: 2.5,
        borderColor: dark ? "#f0b94a" : "#111827",
        borderType: "solid",
      };
    }
    return {
      value: [c.colIndex, c.rowIndex, c.residual ?? 0],
      cell: c,
      itemStyle,
      ...(labelColor ? { label: { color: labelColor } } : {}),
    };
  });

  return {
    tooltip: {
      formatter: (p) => {
        const c = p.data.cell;
        return `<b>${rLabels[c.rowIndex]} × ${cLabels[c.colIndex]}</b><br/>O = <b>${c.observed}</b> · E = ${c.expected}<br/>${isEn.value ? "Status" : "判定"}: <b>${statusLabel(c.status)}</b>${c.residual != null ? ` · ${isEn.value ? "Residual" : "标准化残差"}: ${c.residual}` : ""}`;
      },
    },
    grid: { top: 18, left: 108, right: 54, bottom: 86 },
    xAxis: {
      type: "category",
      data:
        cfg.value.colVocab === "spectrum" ? colItems.value.map((c) => c.id.toUpperCase()) : cLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { rotate: 38, interval: 0, fontSize: 11 },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: rLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { interval: 0, fontSize: 11 },
    },
    visualMap: {
      min: -2.5,
      max: 3.5,
      orient: "vertical",
      itemWidth: 12,
      itemHeight: 110,
      right: 4,
      top: "center",
      inRange: {
        color: dark ? ["#1e3a5f", "#2f6ea8", "#6ea8e8"] : ["#dbeafe", "#60a5fa", "#1f5f9e"],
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
            const c = p.data.cell;
            if (c.status === "gap") return "GAP";
            if (c.status === "infeasible") return "×";
            if (c.status === "insufficient") return "·";
            return String(c.observed);
          },
        },
      },
    ],
  };
});

const tableData = computed(() => ({
  headers: [
    isEn.value ? "Row" : "行维度",
    isEn.value ? "Column" : "列维度",
    "O",
    "E",
    isEn.value ? "Status" : "判定",
  ],
  rows: gapMat.value.cells

    .sort(
      (a, b) => Number(b.status === "gap") - Number(a.status === "gap") || b.observed - a.observed,
    )
    .map((c) => [
      tr(rowItems.value[c.rowIndex].label),
      tr(colItems.value[c.colIndex].label),
      c.observed,
      c.expected,
      statusLabel(c.status),
    ]),
}));

function onClick(params) {
  const c = params?.data?.cell;
  if (!c) return;
  if (!c.observed) {
    message.value = isEn.value
      ? `No matching papers (E = ${c.expected})`
      : `该组合暂无文献（期望值 E = ${c.expected}）`;
    return;
  }
  const clear = isSelected(c);
  store.changeFilters(
    {
      [cfg.value.rowVocab]: clear ? [] : [c.rowId],
      [cfg.value.colVocab]: clear ? [] : [c.colId],
    },
    "C4",
  );
}
</script>

<style lang="scss" scoped>
.chart-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  width: 100%;
  min-width: 0;
}
.status-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.status-chip {
  font-size: 0.74rem;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  background: var(--main-color-bg);
  color: var(--main-color);
  &.warn {
    background: rgba(239, 68, 68, 0.1);
    color: #dc2626;
  }
}
.matrix-scroll {
  overflow-x: auto;
}
.mini-select {
  height: 28px;
  padding: 0 0.5rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.74rem;
}
</style>
