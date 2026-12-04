<!-- D3 右侧深度知识抽屉（完整参数与出处、问题/创新/局限、上下游关联文献、BibTeX） -->
<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      v-if="drawerPaper"
      :aria-label="isEn ? 'Paper details' : '论文详情'"
      @cancel.prevent="store.closeDrawer()"
      class="drawer-backdrop"
      @click.self="store.closeDrawer()"
    >
      <aside class="paper-drawer s-card">
        <span v-if="store.notice" role="status">{{ store.notice }}</span>
        <header class="drawer-head">
          <div class="head-meta">
            <span class="year-tag">{{ drawerPaper.year }}</span>
            <span class="venue-tag">{{ drawerPaper.venue }}</span>
          </div>
          <button type="button" class="close-btn" @click="store.closeDrawer()">✕</button>
        </header>

        <div class="drawer-body">
          <PalVenueCover :paper="drawerPaper" class="drawer-cover" />
          <h2 class="drawer-title" :title="drawerPaper.title">
            {{ paperTitle(drawerPaper, isEn) }}
          </h2>
          <small v-if="!isEn && !hasChineseTitle(drawerPaper)" class="no-zh-note">
            暂无中文译名
          </small>
          <small>{{
            isReviewed(drawerPaper)
              ? isEn
                ? "Human reviewed"
                : "已人工核对"
              : isEn
                ? "AI draft · pending review"
                : "AI 草稿 · 待人工核对"
          }}</small>
          <p class="drawer-authors">
            {{ (drawerPaper.authors || []).map((a) => a.name).join(", ") }}
          </p>
          <p v-if="drawerPaper.affiliations?.length" class="drawer-aff">
            {{ drawerPaper.affiliations.map((a) => `${a.name} (${a.country})`).join(" · ") }}
          </p>

          <div class="drawer-actions">
            <a
              v-if="drawerHref"
              :href="drawerHref"
              target="_blank"
              rel="noopener noreferrer"
              class="act-btn primary"
            >
              {{ drawerPaper.doi ? `DOI: ${drawerPaper.doi}` : drawerPaper.patentNo ? drawerPaper.patentNo : isEn ? "Source" : "原文" }} ↗
            </a>
            <button
              type="button"
              class="act-btn"
              :disabled="selectedIds.length >= MAX_SELECTED && !selectedIds.includes(drawerPaper.id)"
              :aria-pressed="selectedIds.includes(drawerPaper.id)"
              @click="store.toggleSelected(drawerPaper.id)"
            >
              {{
                selectedIds.includes(drawerPaper.id)
                  ? isEn
                    ? "✓ In compare"
                    : "✓ 已在对比"
                  : isEn
                    ? "+ Compare"
                    : "+ 加入对比"
              }}
            </button>
            <button type="button" class="act-btn" @click="copyBib">BibTeX</button>
          </div>

          <p v-if="drawerPaper.designGroupingStatus === 'provisional'">
            {{
              isEn
                ? "Provisional design grouping for optical statistics"
                : "光学统计暂按同一设计归组，归属待复核"
            }}
            · {{ drawerPaper.designId }}
          </p>
          <!-- Structured Summary -->
          <section v-if="tr(drawerDetail?.summary?.innovation)" class="drawer-sec">
            <h4>{{ isEn ? "Structured Synthesis" : "结构化精读" }}</h4>
            <div class="kv-box">
              <div v-if="tr(drawerDetail?.summary?.problem)">
                <strong>{{ isEn ? "Problem:" : "关注问题：" }}</strong>
                {{ tr(drawerDetail.summary.problem) }}
              </div>
              <div>
                <strong>{{ isEn ? "Innovation:" : "核心创新：" }}</strong>
                {{ tr(drawerDetail?.summary?.innovation || drawerPaper.innovation) }}
              </div>
              <div v-if="tr(drawerDetail?.summary?.limitation)">
                <strong>{{ isEn ? "Limitation:" : "局限性：" }}</strong>
                {{ tr(drawerDetail.summary.limitation) }}
              </div>
              <div v-if="tr(drawerDetail?.summary?.notes)">
                <strong>{{ isEn ? "Notes:" : "批注：" }}</strong>
                {{ tr(drawerDetail.summary.notes) }}
              </div>
            </div>
          </section>

          <!-- Original Abstract (Dev preview only per §11 Q2) -->
          <section v-if="drawerDetail?.abstract" class="drawer-sec">
            <h4>{{ isEn ? "Original Abstract" : "原文摘要" }}</h4>
            <p class="abs-text">
              {{
                typeof drawerDetail.abstract === "string"
                  ? drawerDetail.abstract
                  : tr(drawerDetail.abstract)
              }}
            </p>
          </section>

          <section class="drawer-sec">
            <h4>{{ isEn ? "Classification & sources" : "分类标签与出处" }}</h4>
            <p>
              {{ isEn ? "Structure" : "结构组合" }}:
              {{ labelOf("architectures", drawerPaper.architecture) }} ·
              {{ isEn ? "Migrated classification pending source review" : "迁移分类，待原文核对" }}
            </p>
            <p>
              {{ isEn ? "Surfaces" : "面型" }}:
              {{
                (drawerPaper.surfaces || []).map((id) => labelOf("surfaces", id)).join(" / ") ||
                (isEn ? "Unspecified" : "未说明")
              }}
            </p>
            <p>
              {{ isEn ? "Threads" : "技术脉络" }}:
              {{
                (drawerPaper.threads || []).map((id) => labelOf("threads", id)).join(" / ") || "—"
              }}
            </p>
            <p v-if="localizedKeywords.length">
              {{ isEn ? "Keywords" : "关键词" }}: {{ localizedKeywords.join(" · ") }}
            </p>
            <div v-for="app in drawerPaper.applications || []" :key="app" class="kv-box">
              <strong>{{ labelOf("applications", app) }}</strong>
              <small
                >{{ applicationSource(app) }} ·
                {{ isEn ? "Pending original-source review" : "待原文核对" }}</small
              >
              <p v-if="drawerDetail?.tagsMeta?.applications?.[app]?.quote">
                {{ drawerDetail.tagsMeta.applications[app].quote }}
              </p>
            </div>
            <p>
              {{ isEn ? "Pain points" : "关注问题" }}:
              {{
                (drawerPaper.painPoints || []).map((id) => labelOf("painPoints", id)).join(" / ") ||
                "—"
              }}
              · {{ isEn ? "Source pending" : "出处待核" }}
            </p>
          </section>
          <!-- Full Optical Specs Table with Provenance -->
          <section v-if="specRows.length" class="drawer-sec">
            <h4>{{ isEn ? "Optical Specifications & Provenance" : "光学参数与出处追溯" }}</h4>
            <table class="spec-table">
              <thead>
                <tr>
                  <th>{{ isEn ? "Metric" : "参数" }}</th>
                  <th>{{ isEn ? "Value" : "数值" }}</th>
                  <th>{{ isEn ? "Source / Conf." : "出处 / 置信度" }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in specRows" :key="r.key">
                  <td>{{ r.label }}</td>
                  <td>
                    <strong>{{ r.value }}</strong>
                  </td>
                  <td class="src-cell">
                    {{ r.src }}
                    <div v-if="r.note">{{ r.note }}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <!-- Related / Cited Papers -->
          <section v-if="relatedPapers.length" class="drawer-sec">
            <h4>{{ isEn ? "Related & Cited Works in Corpus" : "库内关联与引用文献" }}</h4>
            <div class="rel-list">
              <button
                v-for="item in relatedPapers"
                :key="item.paper.id"
                type="button"
                class="rel-item"
                @click="store.openDrawer(item.paper.id)"
              >
                <span class="rel-tag">{{ item.badge }} · {{ item.paper.year }}</span>
                <span class="rel-title">{{ paperTitle(item.paper, isEn, store.vocab) }}</span>
              </button>
            </div>
          </section>
        </div>
      </aside>
    </dialog>
  </Teleport>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import {
  hasChineseTitle,
  isReviewed,
  MAX_SELECTED,
  paperTitle,
  usePalSurveyStore,
} from "@/store/palSurvey.mjs";
import { paperToBibtex } from "@/tools-core/literature/export.mjs";
import { paperHref } from "@/tools-core/literature/venues.mjs";

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { drawerPaper, drawerDetail, selectedIds, papers, vocab } = storeToRefs(store);
const drawerHref = computed(() => paperHref(drawerPaper.value));

function labelOf(group, id) {
  return tr(vocab.value?.[group]?.find((item) => item.id === id)?.label) || id;
}
function applicationSource(id) {
  const source = drawerDetail.value?.tagsMeta?.applications?.[id]?.src;
  if (source === "Abstract") return isEn.value ? "Abstract excerpt" : "摘要摘录";
  return isEn.value
    ? "Application unspecified in available abstract"
    : "现有摘要未明确说明应用场景";
}
const localizedKeywords = computed(() =>
  (drawerPaper.value?.keywordsNorm || [])
    .map((id) => (isEn.value ? id.replaceAll("-", " ") : vocab.value?.keywordLabelsZh?.[id]))
    .filter(Boolean),
);
const specRows = computed(() => {
  const sp = drawerPaper.value?.specs || {};
  const meta = drawerDetail.value?.specsMeta || {};
  const rows = [];
  const add = (key, label, value, metaKey = key) => {
    if (value == null || value === "") return;
    const m = meta[metaKey];
    const src = m ? `${m.src} (${m.method}, ${m.confidence})` : "derived";
    rows.push({
      key,
      label,
      value: m?.operator ? m.operator + " " + value : value,
      src,
      note: (key === "theta" ? m : meta[key])?.note,
    });
  };
  add(
    "wavebandNm",
    isEn.value ? "Design band" : "设计波段",
    sp.wavebandNm?.join("–") && sp.wavebandNm.join("–") + " nm",
  );
  add(
    "blindRingWidth",
    isEn.value ? "Blind ring width" : "盲环宽度",
    sp.blindRingWidth != null ? sp.blindRingWidth + "°" : null,
  );
  add(
    "theta",
    "θmin – θmax",
    sp.thetaMin != null && sp.thetaMax != null ? `${sp.thetaMin}° – ${sp.thetaMax}°` : null,
    "thetaMax",
  );
  add(
    "azimuthFov",
    isEn.value ? "Azimuth span" : "水平视场跨度",
    sp.azimuthFov != null ? `${sp.azimuthFov}°` : null,
  );
  add(
    "verticalFov",
    isEn.value ? "Vertical span" : "垂直视场跨度",
    sp.verticalFov != null ? `${sp.verticalFov}°` : null,
    meta.verticalFov ? "verticalFov" : "thetaMax",
  );
  add(
    "frontChannel",
    isEn.value ? "Forward channel" : "前视通道",
    sp.frontChannel ? `0° – ${sp.frontChannel.thetaMax}°` : null,
  );
  add(
    "fullFov",
    "Full FOV",
    sp.fullFov != null ? `${sp.fullFov}°` : null,
    meta.fullFov ? "fullFov" : "thetaMax",
  );
  add(
    "blindZone",
    isEn.value ? "Blind Zone" : "中心盲区",
    sp.blindZone != null ? `${sp.blindZone}°` : null,
    "thetaMin",
  );
  const optionalSpecs = [
    ["pixelPitchUm", "像元尺寸", "Pixel pitch", "µm"],
    ["sensorWidthMm", "传感器宽度", "Sensor width", "mm"],
    ["sensorHeightMm", "传感器高度", "Sensor height", "mm"],
    ["angularResolutionPxPerDeg", "角分辨率", "Angular resolution", "px/°"],
    ["annularAreaUtilizationPct", "环带像面利用率", "Sensor area utilization", "%"],
    ["asphericSurfaceCount", "非球面数", "Aspheric surfaces", ""],
    ["freeformSurfaceCount", "自由曲面数", "Freeform surfaces", ""],
    ["mtfAtNyquist", "奈奎斯特频率处全视场 MTF", "Full-field MTF at Nyquist", ""],
    [
      "toleranceMtfLossP90",
      "公差分析 MTF 损失第 90 百分位",
      "90th percentile tolerance MTF loss",
      "",
    ],
    ["thermalMtfRetentionPct", "工作温区 MTF 保持率", "Operating-range MTF retention", "%"],
  ];
  for (const [key, zh, en, unit] of optionalSpecs) {
    if (Number.isFinite(sp[key])) add(key, isEn.value ? en : zh, `${sp[key]} ${unit}`.trim());
  }
  add("fno", "F/#", sp.fno != null ? `F/${sp.fno}` : null);
  add("efl", "EFL", sp.efl != null ? `${sp.efl} mm` : null);
  add(
    "eflRange",
    isEn.value ? "EFL range" : "变焦焦距范围",
    sp.eflRange ? sp.eflRange.join(" – ") + " mm" : null,
  );
  add(
    "fnoRange",
    isEn.value ? "F-number range" : "变焦光圈范围",
    sp.fnoRange ? sp.fnoRange.join(" – ") : null,
  );
  add(
    "zoomRatios",
    isEn.value ? "Zoom designs" : "各设计变焦比",
    sp.zoomRatios?.map((v) => v + "×").join(" / "),
  );
  add(
    "meanSpotRadius",
    isEn.value ? "Mean geometric spot radius" : "平均几何弥散斑半径",
    sp.meanSpotRadius != null ? `${sp.meanSpotRadius} µm` : null,
  );
  add(
    "palDiameter",
    isEn.value ? "PAL diameter" : "PAL 直径",
    sp.palDiameter != null ? `${sp.palDiameter} mm` : null,
  );
  add(
    "imageHeight",
    isEn.value ? "Image height" : "像高",
    sp.imageHeight != null ? `${sp.imageHeight} mm` : null,
  );
  add(
    "relIllumination",
    isEn.value ? "Relative illumination" : "相对照度",
    sp.relIllumination != null ? `${sp.relIllumination}%` : null,
  );
  add("ttl", "TTL", sp.ttl != null ? `${sp.ttl} mm` : null);
  add(
    "compactness",
    isEn.value ? "Compactness" : "紧凑度",
    sp.compactness != null ? `${sp.compactness} (${sp.compactnessFormula || ""})` : null,
    "ttl",
  );
  add("elementCount", isEn.value ? "Elements" : "镜片数", sp.elementCount);
  add(
    "distortion",
    isEn.value ? "Distortion" : "最大畸变",
    sp.distortion != null ? `${sp.distortion}% (${sp.distortionModel || ""})` : null,
  );
  add(
    "tempRange",
    isEn.value ? "Temp Range" : "工作温宽",
    sp.tempRange != null ? `${sp.tempMin}~${sp.tempMax} °C (ΔT=${sp.tempRange} °C)` : null,
    "tempMin",
  );
  add(
    "coldShieldEff",
    isEn.value ? "Cold Shield" : "冷光阑效率",
    sp.coldShieldEff != null ? `${sp.coldShieldEff}%` : null,
  );
  if (sp.mtf?.value != null) {
    add("mtf", "MTF", `${sp.mtf.value} @ ${sp.mtf.freq} lp/mm ${sp.mtf.condition || ""}`);
  }
  if (sp.materials?.length) {
    add(
      "materials",
      isEn.value ? "Materials" : "光学材料",
      sp.materials.map((m) => m.name).join(", "),
    );
  }
  return rows;
});

const relatedPapers = computed(() => {
  if (!drawerPaper.value) return [];
  const map = new Map(papers.value.map((p) => [p.id, p]));
  const out = [];
  const seen = new Set();

  for (const rel of drawerPaper.value.relations || []) {
    const p = map.get(rel.targetId);
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      out.push({ badge: rel.type, paper: p });
    }
  }
  for (const cid of drawerDetail.value?.citesInternal || []) {
    const p = map.get(cid);
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      out.push({ badge: isEn.value ? "Cites" : "引用", paper: p });
    }
  }
  return out.slice(0, 12);
});

async function copyBib() {
  if (!drawerPaper.value) return;
  try {
    await navigator.clipboard.writeText(paperToBibtex(drawerPaper.value));
    store.notice = t("msg.bibCopied");
  } catch {
    store.notice = isEn.value ? "Copy failed" : "复制失败";
  }
}
const dialog = ref(null);
watch(
  dialog,
  (el) => {
    if (el && !el.open) el.showModal();
  },
  { flush: "post" },
);
</script>

<style lang="scss" scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  margin: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  border: 0;
  color: inherit;
  z-index: 910;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  justify-content: flex-end;
}

.paper-drawer {
  width: min(560px, 96vw);
  height: 100vh;
  border-radius: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  cursor: default;
  user-select: text;
}

.drawer-head {
  padding: 0.9rem 1.2rem;
  border-bottom: 1px solid var(--main-card-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  .head-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8rem;
  }
  .year-tag {
    font-family: var(--font-mono);
    font-weight: 700;
    color: var(--main-color);
  }
  .venue-tag {
    color: var(--main-font-second-color);
    font-style: italic;
  }
  .close-btn {
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    border-radius: 7px;
    padding: 0.25rem 0.6rem;
    cursor: pointer;
  }
}

.drawer-body {
  padding: 1.1rem 1.25rem 2rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.drawer-cover {
  max-height: 120px;
}

.no-zh-note {
  margin-top: -0.65rem;
  font-size: 0.72rem;
  color: var(--main-font-second-color);
}

.drawer-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.2rem;
  line-height: 1.4;
}

.drawer-authors,
.drawer-aff {
  margin: 0;
  font-size: 0.84rem;
  color: var(--main-font-second-color);
}

.drawer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  .act-btn {
    padding: 0.28rem 0.72rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    &.primary {
      border-color: var(--main-color);
      background: var(--main-color-bg);
      color: var(--main-color);
    }
  }
}

.drawer-sec {
  h4 {
    margin: 0 0 0.45rem;
    font-size: 0.86rem;
    color: var(--main-color);
  }
}

.kv-box {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.75rem 0.9rem;
  border-radius: 9px;
  background: var(--main-card-second-background);
  font-size: 0.84rem;
  line-height: 1.55;
}

.abs-text {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.62;
  color: var(--main-font-second-color);
}

.spec-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.78rem;
  th,
  td {
    padding: 0.42rem 0.55rem;
    border-bottom: 1px solid var(--main-card-border);
    text-align: left;
  }
  .src-cell {
    font-size: 0.72rem;
    color: var(--main-font-second-color);
  }
}

.rel-list {
  display: flex;
  flex-direction: column;
  gap: 0.38rem;
}

.rel-item {
  text-align: left;
  padding: 0.45rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
  &:hover {
    border-color: var(--main-color);
  }
  .rel-tag {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--main-color);
  }
  .rel-title {
    font-size: 0.8rem;
    color: var(--main-font-color);
  }
}
</style>
