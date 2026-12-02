<!-- ② 表格校对面板：可编辑面表 + 可疑单元格高亮 + 原文对照 + 非球面展开 + 玻璃匹配 -->
<template>
  <div class="surface-editor">
    <!-- 解析与审查提示 -->
    <div v-if="allWarnings.length" :class="['warnings-box', 's-card', `has-${highestWarningLevel}`]">
      <div class="warnings-head">
        <strong>
          {{ isEn ? `Diagnostics & Notices (${allWarnings.length})` : `解析与合理性提示（${allWarnings.length} 条）` }}
        </strong>
        <button
          v-if="allWarnings.length > 4"
          type="button"
          class="tool-btn"
          @click="warningsExpanded = !warningsExpanded"
        >
          {{ warningsExpanded ? (isEn ? "Collapse" : "收起") : (isEn ? "Show All" : "展开全部") }}
        </button>
      </div>
      <ul :class="['warnings-list', { expanded: warningsExpanded }]">
        <li v-for="(w, idx) in visibleWarnings" :key="idx" :class="['w-item', `w-${w.level}`]">
          <span class="w-badge">{{ w.level.toUpperCase() }}</span>
          <span class="w-msg">{{ w.msg }}</span>
        </li>
      </ul>
    </div>

    <!-- 系统全局参数栏 -->
    <div class="sys-bar s-card">
      <div class="sys-grid">
        <label class="sys-field">
          <span>{{ isEn ? "Patent / Title" : "专利号 / 名称" }}</span>
          <input
            :value="system.meta.source"
            type="text"
            placeholder="CN1xxxxxxxA"
            @input="updateMeta('source', $event.target.value)"
          />
        </label>
        <label class="sys-field">
          <span>{{ isEn ? "Aperture" : "孔径类型" }}</span>
          <div class="inline-pair">
            <select :value="system.aperture.type" @change="updateAperture('type', $event.target.value)">
              <option value="FNO">F/#</option>
              <option value="EPD">EPD (mm)</option>
            </select>
            <input
              :value="system.aperture.value ?? ''"
              type="number"
              step="0.1"
              placeholder="2.0"
              @input="updateApertureNum($event.target.value)"
            />
          </div>
        </label>
        <label class="sys-field">
          <span>{{ isEn ? "Fields" : "视场" }}</span>
          <div class="inline-pair">
            <select :value="system.fields.type" @change="updateFieldType($event.target.value)">
              <option value="ANGLE">Angle (°)</option>
              <option value="IMAGE_HEIGHT">Img H (mm)</option>
            </select>
            <input
              :value="(system.fields.values || []).join(', ')"
              type="text"
              placeholder="0, 10, 15"
              @change="updateFieldValues($event.target.value)"
            />
          </div>
        </label>
        <label class="sys-field">
          <span>{{ isEn ? "Object Dist." : "物距 (mm)" }}</span>
          <input
            :value="fmtInf(system.object.distance)"
            type="text"
            @change="updateObjectDist($event.target.value)"
          />
        </label>
        <label class="sys-field sys-field-wide">
          <span>{{ isEn ? "Asphere K Convention" : "非球面 K 公式约定" }}</span>
          <select :value="system.asphereConvention" @change="updateConvention($event.target.value)">
            <option value="STANDARD">
              {{ isEn ? "Standard / Zemax: 1 + √(1 - (1+K)c²r²)" : "标准 / Zemax：1 + √(1 - (1+K)c²r²)" }}
            </option>
            <option value="K_IS_KAPPA">
              {{ isEn ? "JP K-form: 1 + √(1 - Kc²r²)  (conic = K - 1)" : "日本 K 写法：1 + √(1 - Kc²r²)（导出 conic = K - 1）" }}
            </option>
          </select>
        </label>
      </div>

      <!-- 批量操作工具条 -->
      <div class="batch-bar">
        <button type="button" class="tool-btn" @click="addSurfaceAt(system.surfaces.length)">
          + {{ isEn ? "Add Surface" : "新增面" }}
        </button>
        <button type="button" class="tool-btn" @click="flipAllRadii">
          ± {{ isEn ? "Flip All R Signs" : "全部 R 乘 -1" }}
        </button>
        <div class="scale-group">
          <input
            v-model.number="targetScaleEfl"
            type="number"
            step="0.1"
            min="0.1"
            :placeholder="isEn ? 'Target EFL (mm)' : '目标焦距 (mm)'"
            class="scale-input"
          />
          <button type="button" class="tool-btn" :disabled="!targetScaleEfl" @click="scaleToTargetEfl">
            {{ isEn ? "Scale Focal Length" : "缩放到目标焦距" }}
          </button>
        </div>
        <div v-if="system.zoom?.positions?.length" class="zoom-group">
          <span class="zoom-label">{{ isEn ? "Zoom:" : "变焦位:" }}</span>
          <button
            v-for="(pos, idx) in system.zoom.positions"
            :key="pos"
            type="button"
            :class="['tool-btn', { active: activeZoomIdx === idx }]"
            @click="switchZoomPosition(idx)"
          >
            {{ pos }}
          </button>
        </div>
        <button
          v-if="sourceLines.length"
          type="button"
          :class="['tool-btn', { active: showSourcePanel }]"
          @click="showSourcePanel = !showSourcePanel"
        >
          {{ showSourcePanel ? (isEn ? "Hide Source" : "收起原文对照") : (isEn ? "Show Source" : "原文对照") }}
        </button>
      </div>
    </div>

    <!-- 主体：可选原文对照 + 可编辑表格 -->
    <div :class="['editor-split', { 'with-source': showSourcePanel && sourceLines.length }]">
      <!-- 左侧原文对照 -->
      <aside v-if="showSourcePanel && sourceLines.length" class="source-aside s-card">
        <div class="aside-head">
          <strong>{{ isEn ? "Source Lines" : "专利原文对照" }}</strong>
          <span class="aside-tip">{{ isEn ? "Click a row to highlight" : "点击右侧行自动高亮" }}</span>
        </div>
        <div class="source-lines">
          <div
            v-for="(ln, idx) in sourceLines"
            :key="idx"
            :class="['src-line', { highlighted: idx === activeSourceLine }]"
          >
            <span class="ln-no">{{ idx + 1 }}</span>
            <span class="ln-txt">{{ ln }}</span>
          </div>
        </div>
      </aside>

      <!-- 右侧可编辑面表 -->
      <div class="table-card s-card">
        <div class="table-scroll">
          <table class="lens-table">
            <thead>
              <tr>
                <th>#</th>
                <th title="Aperture Stop">STO</th>
                <th>{{ isEn ? "Type" : "面型" }}</th>
                <th>R (mm)</th>
                <th>d (mm)</th>
                <th>{{ isEn ? "Medium" : "介质" }}</th>
                <th>nd</th>
                <th>νd</th>
                <th>{{ isEn ? "Glass" : "牌号" }}</th>
                <th>{{ isEn ? "Semi-Dia" : "半口径" }}</th>
                <th>{{ isEn ? "Asph" : "非球面" }}</th>
                <th>{{ isEn ? "Ops" : "操作" }}</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="(s, idx) in system.surfaces" :key="idx">
                <tr
                  :class="['surf-row', { selected: selectedRow === idx, stop: s.isStop }]"
                  @click="selectRow(idx)"
                >
                  <td class="col-id">
                    <input
                      :value="s.id"
                      type="text"
                      class="cell-inp w-xs"
                      @input="updateSurface(idx, 'id', $event.target.value)"
                    />
                  </td>
                  <td class="col-sto">
                    <input
                      type="radio"
                      name="stopSurface"
                      :checked="s.isStop"
                      @change="setStopSurface(idx)"
                    />
                  </td>
                  <td>
                    <select
                      :value="s.type"
                      class="cell-sel"
                      @change="updateSurface(idx, 'type', $event.target.value)"
                    >
                      <option value="STANDARD">STD</option>
                      <option value="EVENASPH">EVEN</option>
                      <option value="ODDASPH">ODD</option>
                    </select>
                  </td>
                  <td :class="cellClass(idx, 'radius')" :title="cellTitle(idx, 'radius')">
                    <input
                      :value="fmtInf(s.radius)"
                      type="text"
                      class="cell-inp w-md"
                      @change="updateRadius(idx, $event.target.value)"
                    />
                  </td>
                  <td :class="cellClass(idx, 'thickness')" :title="cellTitle(idx, 'thickness')">
                    <input
                      :value="s.thickness"
                      type="number"
                      step="any"
                      class="cell-inp w-sm"
                      @input="updateThickness(idx, $event.target.value)"
                    />
                  </td>
                  <td>
                    <select
                      :value="s.material.kind"
                      class="cell-sel"
                      @change="updateMaterialKind(idx, $event.target.value)"
                    >
                      <option value="AIR">AIR</option>
                      <option value="MODEL">MODEL</option>
                      <option value="CATALOG">GLASS</option>
                      <option value="MIRROR">MIRROR</option>
                    </select>
                  </td>
                  <td :class="cellClass(idx, 'nd', s.material?.nd)" :title="cellTitle(idx, 'nd')">
                    <input
                      v-if="isGlass(s.material)"
                      :value="s.material.nd ?? ''"
                      type="number"
                      step="0.00001"
                      class="cell-inp w-md"
                      @input="updateGlassNum(idx, 'nd', $event.target.value)"
                    />
                    <span v-else class="dash">—</span>
                  </td>
                  <td :class="cellClass(idx, 'vd', s.material?.vd)" :title="cellTitle(idx, 'vd')">
                    <input
                      v-if="isGlass(s.material)"
                      :value="s.material.vd ?? ''"
                      type="number"
                      step="0.01"
                      class="cell-inp w-sm"
                      @input="updateGlassNum(idx, 'vd', $event.target.value)"
                    />
                    <span v-else class="dash">—</span>
                  </td>
                  <td>
                    <div v-if="isGlass(s.material)" class="glass-cell">
                      <input
                        :value="s.material.name || ''"
                        type="text"
                        placeholder="Model"
                        class="cell-inp w-md"
                        @change="updateGlassName(idx, $event.target.value)"
                      />
                      <button
                        type="button"
                        class="mini-btn"
                        :title="isEn ? 'Match nearest catalog glass' : '匹配最接近的真实玻璃牌号'"
                        @click.stop="openGlassMatcher(idx)"
                      >
                        🔍
                      </button>
                    </div>
                    <span v-else class="dash">{{ s.material.kind === 'MIRROR' ? 'MIRROR' : '—' }}</span>
                  </td>
                  <td>
                    <input
                      :value="s.semiDiameter ?? ''"
                      type="number"
                      step="0.01"
                      placeholder="Auto"
                      class="cell-inp w-sm"
                      @input="updateSemiDia(idx, $event.target.value)"
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      :class="['mini-btn', { active: expandedAsph[idx], flagged: Boolean(auditResult.cellFlags[`${idx}.coeffs`]) }]"
                      @click.stop="toggleAsph(idx)"
                    >
                      {{ s.type === 'STANDARD' && !s.conic ? '—' : 'K/A' }}
                    </button>
                  </td>
                  <td class="col-ops">
                    <button type="button" class="mini-btn" title="Insert below" @click.stop="addSurfaceAt(idx + 1)">+</button>
                    <button type="button" class="mini-btn" :disabled="idx === 0" title="Move up" @click.stop="moveSurface(idx, -1)">↑</button>
                    <button type="button" class="mini-btn" :disabled="idx === system.surfaces.length - 1" title="Move down" @click.stop="moveSurface(idx, 1)">↓</button>
                    <button type="button" class="mini-btn danger" :disabled="system.surfaces.length <= 1" title="Delete" @click.stop="removeSurface(idx)">×</button>
                  </td>
                </tr>

                <!-- 展开的非球面系数编辑行 -->
                <tr v-if="expandedAsph[idx]" class="asph-row">
                  <td colspan="12">
                    <div class="asph-editor">
                      <label class="asph-field">
                        <span>K (Conic)</span>
                        <input
                          :value="s.conic ?? 0"
                          type="number"
                          step="any"
                          @input="updateConic(idx, $event.target.value)"
                        />
                      </label>
                      <label v-for="pow in powersFor(s)" :key="pow" class="asph-field">
                        <span>A{{ pow }}</span>
                        <input
                          :value="s.coeffs?.[String(pow)] ?? 0"
                          type="text"
                          @change="updateCoeff(idx, pow, $event.target.value)"
                        />
                      </label>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <!-- OCR 低置信度对照裁剪图（仅当选中行存在低置信度 OCR 词时显示） -->
        <div v-if="activeOcrSnippets.length" class="ocr-snippets">
          <div class="snip-title">
            {{ isEn ? "OCR Low-Confidence Original Crops (verify digits):" : "OCR 低置信度原图对照（请核对数字）：" }}
          </div>
          <div class="snip-list">
            <div v-for="(sn, k) in activeOcrSnippets" :key="k" class="snip-item">
              <img :src="sn.imgUrl" :alt="sn.text" />
              <span>{{ sn.text }} ({{ sn.confidence }}%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 玻璃牌号匹配弹窗 -->
    <Modal
      :show="glassModal.show"
      :title="isEn ? 'Match Optical Glass' : '匹配最接近的真实玻璃牌号'"
      :maxWidth="540"
      @mask-click="glassModal.show = false"
      @modal-close="glassModal.show = false"
    >
      <div v-if="glassModal.surfaceIdx >= 0" class="glass-modal-body">
        <p class="gm-target">
          {{ isEn ? "Current:" : "当前数值：" }}
          <strong>nd = {{ glassModal.nd ?? '—' }}, νd = {{ glassModal.vd ?? '—' }}</strong>
        </p>
        <table v-if="glassModal.candidates.length" class="gm-table">
          <thead>
            <tr>
              <th>{{ isEn ? "Maker" : "厂商" }}</th>
              <th>{{ isEn ? "Glass" : "牌号" }}</th>
              <th>nd</th>
              <th>νd</th>
              <th>Δnd</th>
              <th>Δνd</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in glassModal.candidates" :key="`${c.maker}-${c.name}`">
              <td>{{ c.maker }}</td>
              <td><strong>{{ c.name }}</strong></td>
              <td>{{ c.nd.toFixed(5) }}</td>
              <td>{{ c.vd.toFixed(2) }}</td>
              <td>{{ (c.deltaNd >= 0 ? '+' : '') + c.deltaNd.toFixed(5) }}</td>
              <td>{{ (c.deltaVd >= 0 ? '+' : '') + c.deltaVd.toFixed(2) }}</td>
              <td>
                <button type="button" class="apply-btn" @click="applyGlassMatch(c)">
                  {{ isEn ? "Apply" : "选用" }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="gm-empty">
          {{ isEn ? "Please enter nd and νd first." : "请先填写有效的 nd 与 νd。" }}
        </p>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useI18n } from "@/i18n";
import { cloneLens, createSurface, isGlass } from "@/tools-core/lens/schema.mjs";
import { analyzeParaxial, scaleLensSystem } from "@/tools-core/optics/paraxial.mjs";
import { auditLensSystem } from "@/tools-core/optics/audit.mjs";
import { lookupGlass, matchGlass } from "@/tools-core/glass/match.mjs";

const props = defineProps({
  system: { type: Object, required: true },
  parseWarnings: { type: Array, default: () => [] },
  sourceLines: { type: Array, default: () => [] },
  surfaceLines: { type: Array, default: () => [] },
  ocrMeta: { type: Object, default: null },
});

const emit = defineEmits(["update:system"]);
const { isEn } = useI18n();

const selectedRow = ref(0);
const showSourcePanel = ref(false);
const warningsExpanded = ref(false);
const expandedAsph = reactive({});
const targetScaleEfl = ref(null);
const activeZoomIdx = ref(0);

const emitUpdated = (next) => {
  emit("update:system", next);
};

const mutateSystem = (fn) => {
  const next = cloneLens(props.system);
  fn(next);
  emitUpdated(next);
};

const auditResult = computed(() => auditLensSystem(props.system));
const allWarnings = computed(() => [...props.parseWarnings, ...auditResult.value.warnings]);
const visibleWarnings = computed(() =>
  warningsExpanded.value ? allWarnings.value : allWarnings.value.slice(0, 6),
);
const highestWarningLevel = computed(() => {
  if (allWarnings.value.some((w) => w.level === "error")) return "error";
  if (allWarnings.value.some((w) => w.level === "warn")) return "warn";
  return "info";
});

const activeSourceLine = computed(() => props.surfaceLines[selectedRow.value] ?? -1);

const fmtInf = (v) => {
  if (v === Infinity) return "Infinity";
  if (v === -Infinity) return "-Infinity";
  return v ?? "";
};

const selectRow = (idx) => {
  selectedRow.value = idx;
};

// 系统级字段修改
const updateMeta = (key, val) => mutateSystem((s) => { s.meta[key] = val; });
const updateAperture = (key, val) => mutateSystem((s) => { s.aperture[key] = val; });
const updateApertureNum = (val) => {
  const n = Number(val);
  mutateSystem((s) => { s.aperture.value = val === "" || !Number.isFinite(n) ? null : n; });
};
const updateFieldType = (val) => mutateSystem((s) => { s.fields.type = val; });
const updateFieldValues = (val) => {
  const arr = String(val)
    .split(/[,，\s]+/)
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
  mutateSystem((s) => { s.fields.values = arr.length ? arr : [0]; });
};
const updateObjectDist = (val) => {
  const t = String(val).trim();
  const v = /^inf/i.test(t) || t === "∞" ? Infinity : Number(t);
  mutateSystem((s) => { s.object.distance = Number.isFinite(v) || v === Infinity ? v : Infinity; });
};
const updateConvention = (val) => mutateSystem((s) => { s.asphereConvention = val; });

// 批量操作
const flipAllRadii = () => {
  mutateSystem((s) => {
    for (const surf of s.surfaces) {
      if (Number.isFinite(surf.radius)) surf.radius = -surf.radius;
    }
  });
};

const scaleToTargetEfl = () => {
  if (!Number.isFinite(targetScaleEfl.value) || targetScaleEfl.value <= 0) return;
  const parax = analyzeParaxial(props.system);
  if (!parax.valid || !Number.isFinite(parax.efl) || Math.abs(parax.efl) < 1e-6) return;
  const factor = targetScaleEfl.value / Math.abs(parax.efl);
  emitUpdated(scaleLensSystem(cloneLens(props.system), factor));
};

const switchZoomPosition = (idx) => {
  activeZoomIdx.value = idx;
  mutateSystem((s) => {
    if (!s.zoom?.variables) return;
    for (const surf of s.surfaces) {
      if (surf.thicknessVar && Array.isArray(s.zoom.variables[surf.thicknessVar])) {
        const v = s.zoom.variables[surf.thicknessVar][idx];
        if (Number.isFinite(v)) surf.thickness = v;
      }
    }
  });
};

// 行内修改
const updateSurface = (idx, key, val) => {
  mutateSystem((s) => {
    s.surfaces[idx][key] = val;
    if (key === "type" && val !== "STANDARD") expandedAsph[idx] = true;
  });
};

const setStopSurface = (idx) => {
  mutateSystem((s) => {
    s.surfaces.forEach((surf, i) => {
      surf.isStop = i === idx;
    });
  });
};

const updateRadius = (idx, val) => {
  const t = String(val).trim();
  let r = Infinity;
  if (!/^[-+]?(?:inf|infinity|∞|plano)$/i.test(t) && t !== "") {
    const n = Number(t);
    if (Number.isFinite(n)) r = n;
  }
  mutateSystem((s) => { s.surfaces[idx].radius = r; });
};

const updateThickness = (idx, val) => {
  const n = Number(val);
  mutateSystem((s) => { s.surfaces[idx].thickness = Number.isFinite(n) ? n : 0; });
};

const updateMaterialKind = (idx, kind) => {
  mutateSystem((s) => {
    const cur = s.surfaces[idx].material || {};
    if (kind === "AIR") s.surfaces[idx].material = { kind: "AIR" };
    else if (kind === "MIRROR") s.surfaces[idx].material = { kind: "MIRROR" };
    else if (kind === "MODEL") s.surfaces[idx].material = { kind: "MODEL", nd: cur.nd ?? 1.5168, vd: cur.vd ?? 64.17 };
    else if (kind === "CATALOG") s.surfaces[idx].material = { kind: "CATALOG", name: cur.name || "N-BK7", nd: cur.nd ?? 1.5168, vd: cur.vd ?? 64.17 };
  });
};

const updateGlassNum = (idx, field, val) => {
  const n = Number(val);
  mutateSystem((s) => {
    s.surfaces[idx].material[field] = val === "" || !Number.isFinite(n) ? null : n;
  });
};

const updateGlassName = (idx, val) => {
  const name = String(val || "").trim().toUpperCase();
  mutateSystem((s) => {
    const mat = s.surfaces[idx].material;
    if (!name) {
      s.surfaces[idx].material = { kind: "MODEL", nd: mat.nd ?? 1.5, vd: mat.vd ?? 50 };
      return;
    }
    const found = lookupGlass(name);
    if (found) {
      s.surfaces[idx].material = { kind: "CATALOG", name: found.name, nd: found.nd, vd: found.vd };
    } else {
      s.surfaces[idx].material = { kind: "CATALOG", name, nd: mat.nd ?? null, vd: mat.vd ?? null };
    }
  });
};

const updateSemiDia = (idx, val) => {
  const n = Number(val);
  mutateSystem((s) => {
    s.surfaces[idx].semiDiameter = val === "" || !Number.isFinite(n) || n <= 0 ? null : n;
  });
};

const addSurfaceAt = (idx) => {
  mutateSystem((s) => {
    s.surfaces.splice(idx, 0, createSurface({ id: String(idx + 1) }));
  });
};

const removeSurface = (idx) => {
  mutateSystem((s) => {
    if (s.surfaces.length <= 1) return;
    s.surfaces.splice(idx, 1);
    if (!s.surfaces.some((x) => x.isStop)) s.surfaces[0].isStop = true;
  });
};

const moveSurface = (idx, dir) => {
  const target = idx + dir;
  if (target < 0 || target >= props.system.surfaces.length) return;
  mutateSystem((s) => {
    const [item] = s.surfaces.splice(idx, 1);
    s.surfaces.splice(target, 0, item);
  });
};

// 非球面子行
const toggleAsph = (idx) => {
  expandedAsph[idx] = !expandedAsph[idx];
};

const powersFor = (s) => (s.type === "ODDASPH" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 4, 6, 8, 10, 12, 14, 16]);

const updateConic = (idx, val) => {
  const n = Number(val);
  mutateSystem((s) => { s.surfaces[idx].conic = Number.isFinite(n) ? n : 0; });
};

const updateCoeff = (idx, pow, val) => {
  const n = Number(val);
  mutateSystem((s) => {
    const surf = s.surfaces[idx];
    surf.coeffs ??= {};
    surf.coeffs[String(pow)] = Number.isFinite(n) ? n : 0;
    if (surf.type === "STANDARD" && n !== 0) {
      surf.type = pow % 2 === 1 ? "ODDASPH" : "EVENASPH";
    }
  });
};

// 单元格可疑状态 & OCR 低置信度检测
const isLowOcrVal = (val) => {
  if (val == null || !props.ocrMeta?.lowConfidenceWords?.length) return false;
  const s = String(val);
  return props.ocrMeta.lowConfidenceWords.some((w) => w.text.includes(s) || s.includes(w.text));
};

const cellClass = (idx, field, val = null) => {
  const f = auditResult.value.cellFlags[`${idx}.${field}`];
  const lowOcr = isLowOcrVal(val);
  return {
    "cell-error": f?.level === "error",
    "cell-warn": f?.level === "warn" || (!f && lowOcr),
  };
};

const cellTitle = (idx, field) => auditResult.value.cellFlags[`${idx}.${field}`]?.msg || "";

// OCR 低置信度原图裁剪预览
const activeOcrSnippets = ref([]);
watch(
  [selectedRow, () => props.ocrMeta],
  () => {
    activeOcrSnippets.value = [];
    if (!props.ocrMeta?.lowConfidenceWords?.length || !props.ocrMeta.sourceDataUrl || typeof document === "undefined") {
      return;
    }
    const surf = props.system.surfaces[selectedRow.value];
    if (!surf) return;
    const vals = [surf.radius, surf.thickness, surf.material?.nd, surf.material?.vd]
      .filter((v) => v != null && Number.isFinite(v))
      .map((v) => String(v));
    const matched = props.ocrMeta.lowConfidenceWords.filter((w) =>
      vals.some((v) => v.includes(w.text) || w.text.includes(v)),
    );
    if (!matched.length) return;

    const img = new Image();
    img.onload = () => {
      const out = [];
      for (const w of matched.slice(0, 4)) {
        const sc = props.ocrMeta.scale || 2;
        const pad = 10;
        const sx = Math.max(0, w.bbox.x0 / sc + (props.ocrMeta.offsetX || 0) - pad);
        const sy = Math.max(0, w.bbox.y0 / sc + (props.ocrMeta.offsetY || 0) - pad);
        const sw = Math.max(20, (w.bbox.x1 - w.bbox.x0) / sc + pad * 2);
        const sh = Math.max(16, (w.bbox.y1 - w.bbox.y0) / sc + pad * 2);
        const c = document.createElement("canvas");
        c.width = Math.round(sw * 2);
        c.height = Math.round(sh * 2);
        c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
        out.push({ text: w.text, confidence: w.confidence, imgUrl: c.toDataURL("image/png") });
      }
      activeOcrSnippets.value = out;
    };
    img.src = props.ocrMeta.sourceDataUrl;
  },
  { immediate: true },
);

// 玻璃牌号匹配弹窗
const glassModal = reactive({
  show: false,
  surfaceIdx: -1,
  nd: null,
  vd: null,
  candidates: [],
});

const openGlassMatcher = (idx) => {
  const mat = props.system.surfaces[idx]?.material;
  glassModal.surfaceIdx = idx;
  glassModal.nd = mat?.nd ?? null;
  glassModal.vd = mat?.vd ?? null;
  glassModal.candidates = Number.isFinite(mat?.nd) && Number.isFinite(mat?.vd)
    ? matchGlass(mat.nd, mat.vd, { topK: 5 })
    : [];
  glassModal.show = true;
};

const applyGlassMatch = (candidate) => {
  const idx = glassModal.surfaceIdx;
  if (idx < 0) return;
  mutateSystem((s) => {
    s.surfaces[idx].material = {
      kind: "CATALOG",
      name: candidate.name,
      nd: candidate.nd,
      vd: candidate.vd,
    };
  });
  glassModal.show = false;
};
</script>

<style lang="scss" scoped>
.surface-editor {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.warnings-box {
  padding: 1rem 1.25rem;
  cursor: default;
  border-left: 4px solid var(--main-info-color);
  &.has-warn {
    border-left-color: var(--main-warning-color);
  }
  &.has-error {
    border-left-color: var(--main-error-color);
  }
  .warnings-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.6rem;
    font-size: 0.94rem;
    color: var(--main-font-color);
  }
  .warnings-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    max-height: 260px;
    overflow-y: auto;
    &.expanded {
      max-height: 520px;
    }
  }
  .w-item {
    display: flex;
    align-items: flex-start;
    gap: 0.55rem;
    font-size: 0.88rem;
    line-height: 1.55;
    padding: 0.35rem 0.55rem;
    border-radius: 8px;
    background: var(--main-card-second-background);
    .w-badge {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.1rem 0.42rem;
      border-radius: 5px;
      flex-shrink: 0;
      margin-top: 0.12rem;
    }
    .w-msg {
      color: var(--main-font-color);
      word-break: break-word;
    }
    &.w-info .w-badge {
      background: var(--main-color-bg);
      color: var(--main-color);
    }
    &.w-warn .w-badge {
      background: var(--main-warning-color-gray);
      color: var(--main-warning-color);
    }
    &.w-error .w-badge {
      background: var(--main-error-color-gray);
      color: var(--main-error-color);
    }
  }
}

.sys-bar {
  padding: 1rem 1.2rem;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.sys-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 0.7rem;
}

.sys-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.78rem;
  color: var(--main-font-second-color);

  &.sys-field-wide {
    grid-column: span 2;
    @media (max-width: 640px) {
      grid-column: span 1;
    }
  }

  input,
  select {
    padding: 0.38rem 0.55rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.84rem;
    width: 100%;
    min-width: 0;
  }
}

.inline-pair {
  display: flex;
  gap: 0.35rem;
  select {
    width: auto;
    flex-shrink: 0;
  }
}

.batch-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.55rem;
  border-top: 1px dashed var(--main-card-border);
}

.tool-btn {
  padding: 0.34rem 0.72rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  &:hover:not(:disabled) {
    border-color: var(--main-color);
  }
  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.scale-group,
.zoom-group {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.scale-input {
  width: 118px;
  padding: 0.32rem 0.5rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
}

.zoom-label {
  font-size: 0.8rem;
  color: var(--main-font-second-color);
}

.editor-split {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  &.with-source {
    grid-template-columns: 320px minmax(0, 1fr);
    @media (max-width: 1050px) {
      grid-template-columns: 1fr;
    }
  }
}

.source-aside {
  padding: 0.9rem;
  cursor: default;
  max-height: 540px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  .aside-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 0.85rem;
    .aside-tip {
      font-size: 0.75rem;
      color: var(--main-font-second-color);
    }
  }
  .source-lines {
    overflow: auto;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    line-height: 1.5;
    user-select: text;
  }
  .src-line {
    display: flex;
    gap: 0.5rem;
    padding: 0.1rem 0.3rem;
    border-radius: 4px;
    &.highlighted {
      background: var(--main-warning-color-gray);
      color: var(--main-font-color);
      font-weight: 600;
    }
    .ln-no {
      min-width: 24px;
      color: var(--main-font-second-color);
      text-align: right;
      user-select: none;
    }
    .ln-txt {
      white-space: pre-wrap;
      word-break: break-all;
    }
  }
}

.table-card {
  padding: 0.9rem;
  cursor: default;
  min-width: 0;
}

.table-scroll {
  overflow-x: auto;
}

.lens-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;

  th {
    text-align: left;
    padding: 0.45rem 0.35rem;
    border-bottom: 2px solid var(--main-card-border);
    color: var(--main-font-second-color);
    font-weight: 600;
    white-space: nowrap;
  }

  td {
    padding: 0.32rem 0.28rem;
    border-bottom: 1px solid var(--main-card-border);
    vertical-align: middle;
  }

  .surf-row.selected {
    background: var(--main-color-bg);
  }
  .surf-row.stop td:first-child {
    border-left: 3px solid var(--main-color);
  }
}

.cell-inp,
.cell-sel {
  padding: 0.25rem 0.38rem;
  border-radius: 6px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  &.w-xs {
    width: 44px;
  }
  &.w-sm {
    width: 68px;
  }
  &.w-md {
    width: 88px;
  }
}

.cell-warn .cell-inp {
  border-color: var(--main-warning-color);
  background: var(--main-warning-color-gray);
}
.cell-error .cell-inp {
  border-color: var(--main-error-color);
  background: var(--main-error-color-gray);
}

.glass-cell,
.col-ops {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.dash {
  color: var(--main-font-second-color);
  font-size: 0.78rem;
}

.mini-btn {
  padding: 0.18rem 0.42rem;
  border-radius: 6px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
  cursor: pointer;
  &:hover:not(:disabled) {
    border-color: var(--main-color);
  }
  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
  &.flagged {
    border-color: var(--main-warning-color);
    color: var(--main-warning-color);
  }
  &.danger:hover:not(:disabled) {
    border-color: var(--main-error-color);
    color: var(--main-error-color);
  }
  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.asph-row td {
  background: var(--main-site-background);
  padding: 0.6rem 0.75rem;
}

.asph-editor {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(135px, 1fr));
  gap: 0.5rem;
  .asph-field {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.74rem;
    color: var(--main-font-second-color);
    input {
      padding: 0.24rem 0.4rem;
      border-radius: 6px;
      border: 1px solid var(--main-card-border);
      background: var(--main-card-background);
      color: var(--main-font-color);
      font-family: var(--font-mono);
      font-size: 0.78rem;
    }
  }
}

.ocr-snippets {
  margin-top: 0.75rem;
  padding-top: 0.65rem;
  border-top: 1px dashed var(--main-card-border);
  .snip-title {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--main-warning-color);
    margin-bottom: 0.45rem;
  }
  .snip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .snip-item {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.3rem 0.5rem;
    border-radius: 8px;
    border: 1px solid var(--main-warning-color);
    background: var(--main-warning-color-gray);
    font-size: 0.78rem;
    img {
      height: 28px;
      width: auto;
      border-radius: 4px;
      background: #fff;
    }
  }
}

.glass-modal-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.gm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
  th,
  td {
    padding: 0.45rem 0.4rem;
    border-bottom: 1px solid var(--main-card-border);
    text-align: left;
  }
}

.apply-btn {
  padding: 0.25rem 0.65rem;
  border-radius: 6px;
  border: none;
  background: var(--main-color);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
