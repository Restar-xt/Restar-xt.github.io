<!-- D1 代表作多维雷达图与综述对比表弹窗（支持 LaTeX / Markdown / CSV / BibTeX 导出） -->
<template>
  <Teleport to="body">
    <dialog ref="dialog" v-if="compareOpen" :aria-label="isEn ? 'Compare papers' : '文献对比'" @cancel.prevent="compareOpen = false" class="compare-backdrop" @click.self="compareOpen = false">
      <div class="compare-dialog s-card">
        <span v-if="store.notice" role="status">{{ store.notice }}</span>
        <header class="dialog-head">
          <h3>⚖ {{ t("pal.compareBar") }} ({{ comparePapers.length }})</h3>
          <div class="head-actions">
            <button type="button" class="mini-btn" @click="copyAs('latex')">LaTeX (booktabs)</button>
            <button type="button" class="mini-btn" @click="copyAs('markdown')">Markdown</button>
            <button type="button" class="mini-btn" @click="copyAs('csv')">CSV</button>
            <button type="button" class="mini-btn" @click="copyAs('bibtex')">BibTeX</button>
            <button type="button" class="close-btn" @click="compareOpen = false">✕</button>
          </div>
        </header>

        <div class="dialog-body">
          <p v-if="store.selectedIds.length > 6">{{ isEn ? "Comparing the first 6 selected papers." : "本次对比展示最先选中的 6 篇文献。" }}</p>
          <div class="charts-row">
            <div class="radar-box">
              <h4>{{ isEn ? "6-Axis Normalized Radar" : "六维归一化性能雷达图" }}</h4>
              <EChartBox v-if="radarOption" :option="radarOption" height="320px" />
            </div>
            <div class="polar-box">
              <PolarFov :papers-override="comparePapers" />
            </div>
          </div>

          <div class="table-wrap">
            <table class="cmp-table">
              <thead>
                <tr>
                  <th v-for="(h, i) in tableData.headers" :key="i">{{ h }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, ri) in tableData.rows" :key="ri">
                  <td v-for="(cell, ci) in row" :key="ci">{{ cell }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import {
  buildCompareTableData,
  papersToBibtex,
  toCsv,
  toLatexTable,
  toMarkdownTable,
} from "@/tools-core/literature/export.mjs";

const { t, isEn } = useI18n();
const store = usePalSurveyStore();
const { compareOpen, comparePapers, papers, vocab } = storeToRefs(store);

const tableData = computed(() => buildCompareTableData(comparePapers.value, isEn.value ? "en" : "zh"));

// 6-axis normalized radar (min-max across entire corpus; missing -> null break)
const radarOption = computed(() => {
  if (comparePapers.value.length < 2) return null;
  const axes = [
    { key: "fullFov", label: isEn.value ? "Full FOV" : "全视场", better: "max" },
    { key: "invFno", label: "1 / F#", better: "max", get: (p) => (p.specs?.fno ? 1 / p.specs.fno : null) },
    { key: "blindZone", label: isEn.value ? "Low Blind Zone" : "低盲区", better: "min" },
    { key: "compactness", label: isEn.value ? "Compactness" : "紧凑度", better: "min" },
    { key: "elementCount", label: isEn.value ? "Simplicity" : "镜片简洁度", better: "min" },
    { key: "distortion", label: isEn.value ? "Low Distortion" : "低畸变", better: "min" },
  ];

  const bounds = axes.map((ax) => {
    const vals = papers.value
      .map((p) => (ax.get ? ax.get(p) : p.specs?.[ax.key]))
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    return { min: vals.length ? Math.min(...vals) : 0, max: vals.length ? Math.max(...vals) : 1 };
  });

  const pal = vocab.value?.palette || ["#1f5f9e", "#d95f02", "#1b9e77", "#7570b3", "#e7298a", "#66a61e"];
  const seriesData = comparePapers.value.map((p, idx) => {
    const vec = axes.map((ax, ai) => {
      const raw = ax.get ? ax.get(p) : p.specs?.[ax.key];
      if (typeof raw !== "number" || !Number.isFinite(raw)) return null;
      const { min, max } = bounds[ai];
      if (max === min) return 0.5;
      const norm = (raw - min) / (max - min);
      return Math.round((ax.better === "max" ? norm : 1 - norm) * 100);
    });
    return {
      name: `${p.authors?.[0]?.name || "Anon."} (${p.year})`,
      value: vec,
      itemStyle: { color: pal[idx % pal.length] },
    };
  });

  return {
    tooltip: {},
    legend: { bottom: 0, type: "scroll" },
    radar: {
      indicator: axes.map((a) => ({ name: a.label, max: 100 })),
      radius: "62%",
    },
    series: [{ type: "radar", data: seriesData }],
  };
});

async function copyAs(fmt) {
  let out = "";
  if (fmt === "latex") out = toLatexTable({ ...tableData.value, caption: "Comparison of Representative PAL Systems", label: "tab:pal-compare" });
  else if (fmt === "markdown") out = toMarkdownTable(tableData.value);
  else if (fmt === "csv") out = toCsv(tableData.value);
  else out = papersToBibtex(comparePapers.value);
  try {
    await navigator.clipboard.writeText(out);
    store.notice = isEn.value ? `${fmt.toUpperCase()} copied` : `已复制 ${fmt.toUpperCase()}`;
  } catch {
    store.notice = isEn.value ? "Copy failed" : "复制失败";
  }
}
const dialog = ref(null);
watch(dialog, el => { if (el && !el.open) el.showModal(); }, { flush: "post" });
</script>

<style lang="scss" scoped>
.compare-backdrop {
  position: fixed;
  inset: 0; margin: 0; width: 100%; max-width: none; height: 100%; max-height: none; border: 0; color: inherit;
  z-index: 900;
  background: rgba(15, 23, 42, 0.58);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
}

.compare-dialog {
  width: min(1120px, 100%);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  cursor: default;
}

.dialog-head {
  padding: 0.9rem 1.2rem;
  border-bottom: 1px solid var(--main-card-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  h3 {
    margin: 0;
    font-size: 1.05rem;
  }
  .head-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
}

.mini-btn,
.close-btn {
  padding: 0.25rem 0.6rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
}

.dialog-body {
  padding: 1rem 1.2rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
  h4 {
    margin: 0 0 0.4rem;
    font-size: 0.9rem;
  }
}

.table-wrap {
  overflow-x: auto;
}

.cmp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  th,
  td {
    padding: 0.5rem 0.65rem;
    border-bottom: 1px solid var(--main-card-border);
    text-align: left;
    white-space: nowrap;
  }
  th {
    background: var(--main-card-second-background);
    font-weight: 700;
  }
}
</style>
