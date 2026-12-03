<!-- E2 阶段代际快照（并排对比表 + 变化率 + LaTeX / Markdown / CSV 导出） -->
<template>
  <ChartFrame
    interaction="filter"
    code="E2"
    :title="isEn ? 'Era Generational Snapshot' : '各阶段指标对比'"
    :subtitle="
      isEn
        ? 'Median & best optical metrics, dominant architectures & pain points per era'
        : '各阶段主导结构类型、指标中位数/最优值、较上代变化率与关注问题'
    "
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :can-export="false"
    :method-note="
      isEn
        ? 'Every numeric cell displays sample size n. Era-over-era percentage change is computed only when both eras have n ≥ 5.'
        : '每个统计格均标注样本量 n；当相邻两阶段均有 n ≥ 5 时才计算代际变化率（↑↓ %），避免小样本误导。'
    "
  >
    <template #controls>
      <button type="button" class="mini-btn" @click="copyExport('latex')">LaTeX</button>
      <button type="button" class="mini-btn" @click="copyExport('markdown')">Markdown</button>
      <button type="button" class="mini-btn" @click="copyExport('csv')">CSV</button>
    </template>

    <p v-if="backgroundEra">
      {{ tr(backgroundEra.name) }} ({{ backgroundEra.start }}–{{ backgroundEra.end }}):
      {{ tr(backgroundEra.summary) }}
      {{
        isEn
          ? "Qualitative background only; excluded from quantitative comparison."
          : "仅作定性背景，不参与定量比较。"
      }}
    </p>
    <div class="snapshot-wrap">
      <table class="snapshot-table">
        <thead>
          <tr>
            <th>{{ isEn ? "Dimension" : "对比维度" }}</th>
            <th
              v-for="s in comparisonSnapshots"
              :key="s.era.id"
              :style="{ borderTop: `3px solid ${s.era.color}` }"
            >
              <div class="th-era" @click="store.setEra(s.era.id)">
                <span>{{ tr(s.era.name) }}</span>
                <small>{{ s.era.start }}–{{ s.era.end }} (n={{ s.count }})</small>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="row-label">{{ isEn ? "Annual Output" : "发文量 / 年均" }}</td>
            <td v-for="s in comparisonSnapshots" :key="s.era.id">
              <strong>{{ s.count }}</strong> ({{ s.annualAvg }}/yr)
            </td>
          </tr>
          <tr>
            <td class="row-label">{{ isEn ? "Top Architectures" : "主导结构类型" }}</td>
            <td v-for="s in comparisonSnapshots" :key="s.era.id">
              <div
                v-for="a in s.topArchitectures"
                :key="a.id"
                class="cell-item"
                @click="store.toggleArrayFilter('architectures', a.id)"
              >
                {{ labelOf("architectures", a.id) }} <small>({{ a.share }}%)</small>
              </div>
            </td>
          </tr>
          <tr>
            <td class="row-label">{{ isEn ? "Top Pain Points" : "主要问题驱动" }}</td>
            <td v-for="s in comparisonSnapshots" :key="s.era.id">
              <div
                v-for="p in s.topPainPoints"
                :key="p.id"
                class="cell-item"
                @click="store.toggleArrayFilter('painPoints', p.id)"
              >
                {{ labelOf("painPoints", p.id) }} <small>({{ p.count }})</small>
              </div>
            </td>
          </tr>
          <tr v-for="mk in metricKeys" :key="mk">
            <td class="row-label">{{ metricLabel(mk) }}</td>
            <td
              v-for="s in comparisonSnapshots"
              :key="s.era.id"
              :class="{ muted: s.metrics[mk].n < 5 }"
            >
              <template v-if="s.metrics[mk].n > 0">
                <strong>{{ s.metrics[mk].median }}</strong>
                <small>
                  ({{ isEn ? "best" : "最优" }} {{ s.metrics[mk].best }}, n={{
                    s.metrics[mk].n
                  }})</small
                >
                <span
                  v-if="s.metrics[mk].deltaPct != null"
                  :style="{ color: deltaColor(mk, s.metrics[mk].deltaPct) }"
                  class="delta-badge"
                >
                  {{ s.metrics[mk].deltaPct > 0 ? "↑" : s.metrics[mk].deltaPct < 0 ? "↓" : ""
                  }}{{ Math.abs(s.metrics[mk].deltaPct) }}%
                </span>
              </template>
              <template v-else>—</template>
            </td>
          </tr>
          <tr>
            <td class="row-label">{{ isEn ? "Active Institutions" : "活跃机构 Top 3" }}</td>
            <td v-for="s in comparisonSnapshots" :key="s.era.id">
              <div v-for="a in s.topAffiliations" :key="a.id" class="cell-plain">
                {{ a.id }} <small>({{ a.count }})</small>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeEraSnapshots } from "@/tools-core/literature/evolution.mjs";
import { toCsv, toLatexTable, toMarkdownTable } from "@/tools-core/literature/export.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab, filters } = storeToRefs(store);

const metricKeys = ["fullFov", "blindZone", "fno", "compactness", "elementCount", "tempRange"];

function deltaColor(metric, delta) {
  const direction = vocab.value?.metrics?.[metric]?.better;
  if (!delta || !["min", "max"].includes(direction)) return "inherit";
  return (direction === "max") === delta > 0 ? "#18835d" : "#bd4840";
}

const snapshots = computed(() =>
  computeEraSnapshots(
    filteredCorePapers.value,
    eras.value,
    vocab.value,
    filters.value.includeLowConfidence,
  ),
);

const backgroundEra = computed(() => eras.value.find((e) => e.id === "era-origin"));
const comparisonSnapshots = computed(() =>
  snapshots.value.filter((s) => s.era.id !== "era-origin"),
);
function labelOf(group, id) {
  const item = vocab.value?.[group]?.find((x) => x.id === id);
  return item ? tr(item.short || item.label) : id;
}

function metricLabel(mk) {
  const m = vocab.value?.metrics?.[mk];
  if (!m) return mk;
  return `${tr(m.label)}${m.unit ? ` (${m.unit})` : ""}`;
}

async function copyExport(fmt) {
  const headers = [
    isEn.value ? "Dimension" : "维度",
    ...comparisonSnapshots.value.map((s) => `${tr(s.era.name)} (${s.era.start}-${s.era.end})`),
  ];
  const rows = [
    [
      isEn.value ? "Papers (n)" : "文献数",
      ...comparisonSnapshots.value.map((s) => String(s.count)),
    ],
    ...metricKeys.map((mk) => [
      metricLabel(mk),
      ...comparisonSnapshots.value.map((s) =>
        s.metrics[mk].n
          ? `${s.metrics[mk].median} (best ${s.metrics[mk].best}, n=${s.metrics[mk].n})`
          : "—",
      ),
    ]),
  ];
  let out = "";
  if (fmt === "latex")
    out = toLatexTable({
      headers,
      rows,
      caption: "PAL Era Generational Snapshot",
      label: "tab:pal-eras",
    });
  else if (fmt === "markdown") out = toMarkdownTable({ headers, rows });
  else out = toCsv({ headers, rows });
  try {
    await navigator.clipboard.writeText(out);
    store.notice = isEn.value ? `${fmt.toUpperCase()} copied` : `已复制 ${fmt.toUpperCase()} 表格`;
  } catch {
    store.notice = isEn.value ? "Copy failed" : "复制失败";
  }
}
</script>

<style lang="scss" scoped>
.mini-btn {
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
}

.snapshot-wrap {
  overflow-x: auto;
}

.snapshot-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;

  th,
  td {
    padding: 0.55rem 0.7rem;
    border-bottom: 1px solid var(--main-card-border);
    vertical-align: top;
    text-align: left;
  }

  .th-era {
    cursor: pointer;
    display: flex;
    flex-direction: column;
    small {
      font-weight: 400;
      font-family: var(--font-mono);
      color: var(--main-font-second-color);
    }
  }

  .row-label {
    font-weight: 700;
    white-space: nowrap;
    color: var(--main-font-second-color);
  }

  .muted {
    opacity: 0.65;
  }

  .cell-item {
    cursor: pointer;
    padding: 0.08rem 0;
    &:hover {
      color: var(--main-color);
      text-decoration: underline;
    }
  }

  .delta-badge {
    display: inline-block;
    margin-left: 0.3rem;
    padding: 0.02rem 0.3rem;
    border-radius: 4px;
    background: var(--main-color-bg);
    color: var(--main-color);
    font-family: var(--font-mono);
    font-size: 0.7rem;
  }
}
</style>
