<!-- 通用科学图表外框（标题、n、数据截至日期、方法说明弹层 G7、数据表视图、SVG/3x PNG 导出 G5） -->
<template>
  <section class="chart-frame s-card" :class="{ 'academic-mode': academicWhite }">
    <header class="frame-header">
      <div class="frame-title-group">
        <div class="frame-title-row">
          <h3 class="frame-title">
            {{ title }}
          </h3>
          <span v-if="hints[interaction] && !showTable" class="interaction-hint">{{
            hints[interaction][isEn ? 1 : 0]
          }}</span>
        </div>
        <span v-if="subtitle" class="frame-subtitle">{{ subtitle }}</span>
      </div>
      <div class="frame-actions">
        <slot name="controls" />
        <button
          v-if="tableData?.rows?.length"
          type="button"
          class="frame-btn"
          :class="{ active: showTable }"
          @click="showTable = !showTable"
        >
          {{ showTable ? t("pal.chartView") : t("pal.tableView") }}
        </button>
        <div v-if="canExport && !showTable" class="export-pop-wrap">
          <button
            type="button"
            class="frame-btn"
            :class="{ active: showExport }"
            @click.stop="showExport = !showExport"
          >
            {{ isEn ? "Export" : "导出" }} ▾
          </button>
          <div v-if="showExport" class="export-pop s-card" @click.stop>
            <button
              type="button"
              class="export-item"
              @click="
                onExportSvg();
                showExport = false;
              "
            >
              SVG
            </button>
            <button
              type="button"
              class="export-item"
              @click="
                onExportPng();
                showExport = false;
              "
            >
              3× PNG
            </button>
          </div>
        </div>
      </div>
    </header>

    <div v-if="methodNote" class="method-box">
      <button
        class="frame-btn"
        type="button"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        {{ isEn ? "How to read this chart" : "如何读这张图" }} {{ collapsed ? "+" : "−" }}
      </button>
      <ul v-show="!collapsed">
        <li>{{ methodNote }}</li>
      </ul>
    </div>

    <div class="frame-body">
      <div v-if="showTable && tableData?.rows?.length" class="data-table-wrap">
        <table class="pal-data-table">
          <thead>
            <tr>
              <th v-for="(h, i) in tableData.headers" :key="i">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, ri) in tableData.rows" :key="ri">
              <td v-for="(cell, ci) in row" :key="ci">{{ cell ?? "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <slot v-else />
    </div>

    <footer class="frame-footer">
      <span class="footer-meta">
        <strong>n = {{ sampleCount }}</strong>
        <template v-if="updatedAt"> · {{ t("pal.updatedAt") }} {{ updatedAt }}</template>
      </span>
      <span v-if="samplePapers"
        >{{ isEn ? "Reviewed" : "已核对" }} {{ reviewedCount }} /
        {{ isEn ? "AI drafts" : "AI 草稿" }} {{ samplePapers.length - reviewedCount }}</span
      >
      <slot name="footer-extra" />
    </footer>
  </section>
</template>

<script setup>
import { useGuideState } from "./useGuideState.mjs";
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { isReviewed, usePalSurveyStore } from "@/store/palSurvey.mjs";

const props = defineProps({
  interaction: { type: String, default: "none" },
  code: { type: String, default: "" },
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  samplePapers: { type: Array, default: null },
  sampleCount: { type: Number, default: 0 },
  methodNote: { type: String, default: "" },
  tableData: { type: Object, default: null },
  canExport: { type: Boolean, default: true },
});

const emit = defineEmits(["export-svg", "export-png"]);

const hints = {
  filter: ["点击可筛选", "Click a category to filter"],
  drawer: ["点击数据点查看详情 / 加入对比", "Click a point for details or compare"],
  mixed: [
    "点击阶段筛选，点击论文查看详情 / 加入对比",
    "Click an era to filter or a paper for details",
  ],
  brush: ["拖动轴框选筛选", "Brush an axis to filter"],
};
const { t, isEn } = useI18n();
const palStore = usePalSurveyStore();
const { academicWhite, meta } = storeToRefs(palStore);

const reviewedCount = computed(() => (props.samplePapers || []).filter(isReviewed).length);
const showTable = ref(false);
const { collapsed } = useGuideState(`frame:${props.code}`);
const showExport = ref(false);
function closeExport() {
  showExport.value = false;
}
onMounted(() => document.addEventListener("click", closeExport));
onBeforeUnmount(() => document.removeEventListener("click", closeExport));
const updatedAt = computed(() => meta.value?.updatedAt || "");

const dateStamp = computed(() =>
  (updatedAt.value || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, ""),
);
const slug = computed(() => (props.code || "chart").toLowerCase().replace(/[^a-z0-9]+/g, "-"));

function onExportSvg() {
  emit("export-svg", `pal-${slug.value}-${dateStamp.value}.svg`);
}
function onExportPng() {
  emit("export-png", `pal-${slug.value}-${dateStamp.value}.png`);
}
</script>

<style lang="scss" scoped>
.chart-frame {
  display: flex;
  flex-direction: column;
}
.frame-header {
  order: 0;
}
.method-box {
  order: 1;
}
.frame-body {
  order: 2;
}
.frame-footer {
  order: 4;
}
@media (max-width: 640px) {
  .method-box {
    order: 3;
  }
}

.export-pop-wrap {
  position: relative;
}
.export-pop {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 96px;
  padding: 0.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  z-index: 40;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);
}
.export-item {
  border: none;
  background: transparent;
  color: var(--main-font-color);
  font-size: var(--pal-fs-xs, 0.75rem);
  padding: 0.3rem 0.5rem;
  border-radius: 5px;
  text-align: left;
  cursor: pointer;
  &:hover {
    background: var(--main-color-bg);
    color: var(--main-color);
  }
}

.chart-frame {
  min-width: 0;
  box-sizing: border-box;
  padding: 1.25rem 1.35rem 1.1rem;
  display: flex;
  flex-direction: column;
  overflow: visible;
  gap: 0.85rem;
  cursor: default;
  user-select: text;
  transition:
    box-shadow 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06);
  }

  :global(html.dark) &:not(.academic-mode) {
    background: linear-gradient(180deg, rgba(28, 34, 43, 0.72) 0%, #161b22 100%);
    border-color: #2c3543;
    &:hover {
      border-color: rgba(110, 168, 232, 0.36);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.38);
    }
  }

  &.academic-mode {
    background: #ffffff !important;
    color: #111827 !important;
    border-color: #cbd5e1 !important;
    box-shadow: none !important;
  }

  .frame-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.65rem 0.85rem;
  }

  .frame-title-group {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    min-width: 0;
    flex: 1 1 240px;
  }

  .frame-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .interaction-hint {
    font-size: 0.7rem;
    font-weight: 500;
    padding: 0.08rem 0.48rem;
    border-radius: 999px;
    background: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    color: var(--main-font-second-color);
  }

  .chart-code {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.12rem 0.48rem;
    border-radius: 6px;
    background: var(--main-color-bg);
    color: var(--main-color);
  }

  .frame-title {
    margin: 0;
    font-size: 1.02rem;
    font-weight: 700;
    color: inherit;
  }

  .frame-subtitle {
    font-size: 0.8rem;
    color: var(--main-font-second-color);
  }

  .frame-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .frame-btn {
    padding: 0.2rem 0.56rem;
    border-radius: 7px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;

    &:hover,
    &.active {
      border-color: var(--main-color);
      color: var(--main-color);
      background: var(--main-color-bg);
    }
  }

  .method-box {
    padding: 0.65rem 0.85rem;
    border-radius: 8px;
    background: var(--main-card-second-background);
    border-left: 3px solid var(--main-color);
    font-size: 0.8rem;
    line-height: 1.55;
    color: var(--main-font-second-color);
    p {
      margin: 0;
    }
  }

  .frame-body {
    width: 100%;
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .data-table-wrap {
    max-height: 360px;
    overflow: auto;
    border: 1px solid var(--main-card-border);
    border-radius: 8px;
  }

  .pal-data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
    th,
    td {
      padding: 0.45rem 0.65rem;
      border-bottom: 1px solid var(--main-card-border);
      text-align: left;
      white-space: nowrap;
    }
    th {
      position: sticky;
      top: 0;
      background: var(--main-card-second-background);
      font-weight: 700;
    }
  }

  .frame-footer {
    margin-top: auto;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.76rem;
    color: var(--main-font-second-color);
    border-top: 1px dashed var(--main-card-border);
    padding-top: 0.6rem;
  }
}
</style>
