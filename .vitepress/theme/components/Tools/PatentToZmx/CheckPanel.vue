<!-- ③ 近轴校验与 2D 截面图面板 -->
<template>
  <div class="check-panel">
    <!-- 近轴指标卡片 -->
    <div class="metrics-grid">
      <div class="metric-card s-card">
        <span class="m-label">EFL (f')</span>
        <strong class="m-val">{{ fmtVal(parax.efl, 'mm') }}</strong>
      </div>
      <div class="metric-card s-card">
        <span class="m-label">BFL</span>
        <strong class="m-val">{{ fmtVal(parax.bfl, 'mm') }}</strong>
        <span v-if="Number.isFinite(parax.defocus)" class="m-sub">
          Δ {{ parax.defocus >= 0 ? '+' : '' }}{{ parax.defocus.toFixed(3) }} mm
        </span>
        <span v-if="parax.coverGlass" class="m-sub">
          {{ isEn ? 'Lens → IMG / cover air gap' : '末透镜至像面 / 滤光片后空气隙' }}:
          {{ fmtVal(parax.coverGlass.lensToImage, '') }} / {{ fmtVal(parax.coverGlass.airGap, 'mm') }}
        </span>
      </div>
      <div class="metric-card s-card">
        <span class="m-label">TTL</span>
        <strong class="m-val">{{ fmtVal(parax.ttl, 'mm') }}</strong>
        <span class="m-sub" :title="`Σ|d| = ${fmtVal(parax.pathLength, 'mm')}`">
          {{ parax.ttlDefinition === 'mechanical_span' ? (isEn ? 'Mechanical span' : '机械轴向跨度') : (isEn ? 'First lens → IMG' : '首实体面至像面') }}
        </span>
      </div>
      <div class="metric-card s-card">
        <span class="m-label">EPD / F/#</span>
        <strong class="m-val">
          {{ fmtVal(parax.epd, 'mm') }} · F/{{ parax.fno ? parax.fno.toFixed(2) : '—' }}
        </strong>
        <span v-if="parax.epdEstimated" class="m-sub">{{ isEn ? "Assumed F/4" : "按 F/4 估算" }}</span>
      </div>
      <div class="metric-card s-card">
        <span class="m-label">{{ isEn ? "ENP / EXP" : "入瞳 / 出瞳" }}</span>
        <strong class="m-val">
          {{ fmtVal(parax.enpPos, '') }} / {{ fmtVal(parax.expPos, 'mm') }}
        </strong>
      </div>
      <div class="metric-card s-card">
        <span class="m-label">{{ isEn ? "Axial Color (C-F)" : "轴向色差 (C-F)" }}</span>
        <strong class="m-val">{{ parax.axialColor != null ? `${parax.axialColor.toFixed(4)} mm` : '—' }}</strong>
        <span class="m-sub">
          Petzval R: {{ fmtVal(parax.petzvalRadius, 'mm') }}
        </span>
      </div>
      <div v-if="parax.finiteObject" class="metric-card s-card">
        <span class="m-label">{{ isEn ? 'Finite conjugate / magnification' : '有限共轭像距 / 放大率' }}</span>
        <strong class="m-val">{{ fmtVal(parax.conjugateDistance, 'mm') }} / {{ fmtVal(parax.magnification, '') }}</strong>
        <span class="m-sub">{{ isEn ? 'Working F/#' : '工作 F/#' }} {{ fmtVal(parax.workingFno, '') }} · Δ {{ fmtVal(parax.conjugateDefocus, 'mm') }}</span>
      </div>
    </div>

    <!-- 与专利规格对比 -->
    <div class="compare-card s-card">
      <div class="card-head">
        <strong>{{ isEn ? "Patent Spec Comparison" : "与专利规格并排对比" }}</strong>
        <span class="head-tip">
          {{ isEn ? "Pass < 0.5% · Warn 0.5–2% · Fail > 2%" : "误差 < 0.5% 通过 · 0.5–2% 注意 · > 2% 异常" }}
        </span>
      </div>

      <div class="spec-inputs">
        <label class="spec-field">
          <span>{{ isEn ? "Patent EFL (mm)" : "专利焦距 f (mm)" }}</span>
          <input :value="system.patentSpec.efl ?? ''" type="number" step="any" @change="updateSpec('efl', $event.target.value)" />
        </label>
        <label class="spec-field">
          <span>{{ isEn ? "Patent BFL (mm)" : "专利后焦 BFL (mm)" }}</span>
          <input :value="system.patentSpec.bfl ?? ''" type="number" step="any" @change="updateSpec('bfl', $event.target.value)" />
        </label>
        <label class="spec-field">
          <span>{{ isEn ? "Patent TTL (mm)" : "专利总长 TTL (mm)" }}</span>
          <input :value="system.patentSpec.ttl ?? ''" type="number" step="any" @change="updateSpec('ttl', $event.target.value)" />
        </label>
        <label class="spec-field">
          <span>{{ isEn ? "Image Height (mm)" : "专利像高 Y (mm)" }}</span>
          <input :value="system.patentSpec.imageHeight ?? ''" type="number" step="any" @change="updateSpec('imageHeight', $event.target.value)" />
        </label>
      </div>

      <table v-if="parax.comparisons?.rows?.length" class="cmp-table">
        <thead>
          <tr>
            <th>{{ isEn ? "Metric" : "指标" }}</th>
            <th>{{ isEn ? "Patent" : "专利值" }}</th>
            <th>{{ isEn ? "Paraxial Calc" : "近轴计算值" }}</th>
            <th>{{ isEn ? "Rel. Error" : "相对误差" }}</th>
            <th>{{ isEn ? "Status" : "校验" }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in parax.comparisons.rows" :key="r.key">
            <td><strong>{{ r.label }}</strong></td>
            <td>{{ r.patent.toFixed(3) }} {{ r.unit }}</td>
            <td>{{ r.calculated.toFixed(3) }} {{ r.unit }}</td>
            <td>{{ (r.relErrPct >= 0 ? '+' : '') + r.relErrPct.toFixed(3) }}%</td>
            <td>
              <span :class="['status-badge', `st-${r.status}`]">
                {{ r.status === 'pass' ? '✓ Pass' : r.status === 'warn' ? '⚠ Check' : '✗ Mismatch' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty-cmp">
        {{ isEn ? "Enter patent EFL / BFL / TTL above to verify automatically." : "在上方填入专利标称焦距 / 后焦 / 总长，即可自动核对误差。" }}
      </p>

      <ul v-if="parax.comparisons?.hints?.length" class="hint-list">
        <li v-for="h in parax.comparisons.hints" :key="h">{{ hintText(h) }}</li>
      </ul>
    </div>

    <!-- 2D 截面图 SVG -->
    <div class="layout-card s-card">
      <div class="card-head">
        <strong>{{ isEn ? "2D Optical Cross-Section" : "2D 镜头截面图与光线验证" }}</strong>
        <div class="layout-controls">
          <label class="toggle-inline">
            <input v-model="showRays" type="checkbox" />
            <span>{{ isEn ? "Rays" : "光线" }}</span>
          </label>
          <select v-model="rayMode" :aria-label="isEn ? 'Ray engine' : '光线模式'">
            <option value="real">{{ isEn ? 'Real meridional rays' : '真实子午光线' }}</option>
            <option value="paraxial">{{ isEn ? 'First-order approximation' : '一阶近轴近似' }}</option>
            <option value="optiland" :disabled="!optiland">Optiland</option>
          </select>
          <button type="button" :disabled="busy" @click="runOptiland">{{ isEn ? 'Optiland review' : 'Optiland 精确复核' }}</button>
          <button v-if="busy" type="button" @click="cancelOptiland">{{ isEn ? 'Cancel' : '取消' }}</button>
          <button type="button" :aria-label="isEn ? 'Zoom in' : '放大'" @click="zoomView(0.8)">＋</button>
          <button type="button" :aria-label="isEn ? 'Zoom out' : '缩小'" @click="zoomView(1.25)">−</button>
          <button type="button" @click="resetView">{{ isEn ? 'Reset view' : '重置视图' }}</button>
          <label class="toggle-inline">
            <input v-model="showLabels" type="checkbox" />
            <span>{{ isEn ? "Surface IDs" : "面号标注" }}</span>
          </label>
        </div>
      </div>

      <p class="empty-cmp">
        {{ isEn
          ? "Real meridional tracing uses d-line indices and iterative stop aiming. Dashed rays end at failure or the preview aperture limit; estimated edges are not measured vignetting. Paraxial mode projects approximate heights onto the surfaces."
          : "真实子午追迹采用 d 线折射率与迭代光阑瞄准。虚线在追迹失败或预览口径超限处截断；估计边界不代表实测渐晕。近轴模式将一阶近似高度投影到曲面。" }}
      </p>
      <p v-if="!real.valid" class="empty-cmp">{{ isEn ? 'Real tracing unavailable; using paraxial preview.' : '真实追迹未得到有效光束，已回退近轴预览。' }} {{ failureText(real.reason) }}</p>
      <p v-if="busy" role="status" class="empty-cmp">Optiland: {{ progress }}</p>
      <p v-if="optilandError" role="alert" class="geo-alert-item">{{ optilandError }}</p>
      <table v-if="optiland" class="cmp-table">
        <thead><tr><th>{{ isEn ? 'Engine' : '引擎' }}</th><th>EFL / BFL (mm)</th><th>{{ isEn ? 'Failed / total rays' : '失败 / 总光线数' }}</th></tr></thead>
        <tbody>
          <tr><td>{{ isEn ? 'JS (d-line; EFL/BFL first order)' : 'JS（d 线；EFL/BFL 为近轴值）' }}</td><td>{{ fmtVal(parax.efl, '') }} / {{ fmtVal(parax.bfl, '') }}</td><td>{{ real.failedRays }} / {{ real.rays.length }}</td></tr>
          <tr><td>Optiland {{ optiland.version }} ({{ fmtVal(optiland.wavelength, 'μm') }})</td><td>{{ fmtVal(optiland.efl, '') }} / {{ fmtVal(optiland.bfl, '') }}</td><td>{{ optiland.failedRays }} / {{ optiland.rays.length }}</td></tr>
        </tbody>
      </table>
      <p v-if="optiland" class="empty-cmp">{{ isEn ? 'Ray counts may use different field samples. Optiland uses the selected primary wavelength.' : '两引擎的视场采样可能不同；Optiland 使用当前主波长。' }} {{ optiland.notes?.join(' · ') }}</p>
      <details>
        <summary>{{ isEn ? "Surface aperture details" : "各面口径明细表（展开查看）" }}</summary>
        <p class="empty-cmp">
          {{ isEn
            ? "Clear apertures use successful real rays, with a paraxial fallback. Mechanical edges share one radius per element. Estimates are not exported unless explicitly adopted below."
            : "通光口径优先取成功的真实光线包络，失败时回退近轴估计；同一元件共用机械外径。估计值默认不导出，只有主动采纳后才写入面表。" }}
        </p>
        <div class="aperture-table-wrap"><table class="cmp-table">
          <thead><tr><th>{{ isEn ? 'Surface' : '面号' }}</th><th>{{ isEn ? 'Source' : '来源' }}</th><th>CA (mm)</th><th>MD (mm)</th><th>{{ isEn ? 'Status' : '状态' }}</th><th>{{ isEn ? 'Specified radius (mm)' : '填写半口径 (mm)' }}</th></tr></thead>
          <tbody><tr v-for="(a, i) in geo.apertures" :key="i">
            <td>{{ a.id }}</td><td>{{ apertureSource(a.source) }}</td><td>{{ a.clearSemiDia.toFixed(3) }}</td><td>{{ a.mechSemiDia.toFixed(3) }}</td>
            <td>{{ a.rayEnvelopeExceeded ? (isEn ? 'Envelope exceeded' : '光束超限') : a.limited ? (isEn ? 'Geometry limited' : '几何受限') : (isEn ? 'Normal' : '正常') }}</td>
            <td><input type="number" min="0" step="any" :aria-label="`${a.id} semi-diameter`" :value="system.surfaces[i].semiDiameter ?? ''" @change="updateAperture(i, $event)" /></td>
          </tr></tbody>
        </table></div>
        <button type="button" :disabled="!geo.apertures.some(a => a.estimated && a.clearSemiDia > 0)" @click="adoptApertures">{{ isEn ? 'Optional: write estimated clear apertures to surface table' : '可选：将当前估算通光口径写入面表' }}</button>
      </details>
      <p v-if="geo.apertures.some(a => a.rayEnvelopeExceeded)" class="hint-list">
        {{ isEn
          ? "Some ray envelopes exceed the geometry-safe preview aperture. Check possible vignetting or R/d errors; a non-overlapping preview does not establish optical feasibility."
          : "部分面的光束包络超出几何安全半径，可能存在渐晕或 R/d 录入误差；预览不重叠不代表光学设计可行。" }}
      </p>

      <div v-if="geo.issues.length" class="geo-alerts">
        <div v-for="(iss, idx) in geo.issues" :key="idx" :class="['geo-alert-item', { warning: iss.level !== 'error' }]">
          ⚠️
          <span v-if="iss.type === 'negative_edge_thickness'">
            {{ isEn
              ? `Negative edge thickness between Surface ${iss.fromId} and ${iss.toId} (${iss.edgeThickness.toFixed(3)} mm at r=${iss.atR.toFixed(2)} mm) — lens crossing!`
              : `第 ${iss.fromId} 面与第 ${iss.toId} 面之间边缘厚度为负（${iss.edgeThickness.toFixed(3)} mm @ r=${iss.atR.toFixed(2)} mm），镜片出现交叉！` }}
          </span>
          <span v-else-if="iss.type === 'air_crossing'">
            {{ isEn
              ? `Air gap collision between Surface ${iss.fromId} and ${iss.toId} (${iss.edgeThickness.toFixed(3)} mm) — check R sign or thickness!`
              : `第 ${iss.fromId} 面与第 ${iss.toId} 面空气间隙为负（${iss.edgeThickness.toFixed(3)} mm），两个面在边缘处相交！` }}
          </span>
          <span v-else-if="iss.type === 'aperture_limited'">
            {{ isEn ? `Surface ${iss.fromId}: preview aperture limited` : `第 ${iss.fromId} 面预览口径已按几何约束收缩` }} ({{ limitText(iss.reason) }})
          </span>
          <span v-else>
            {{ isEn
              ? `Surface ${iss.fromId} exceeds hemisphere limit at estimated clear aperture.`
              : `第 ${iss.fromId} 面矢高在当前口径下超出半球极限，请核对曲率半径。` }}
          </span>
        </div>
      </div>

      <div class="svg-wrap">
        <svg :viewBox="viewBox" class="lens-svg" preserveAspectRatio="xMidYMid meet"
          @wheel.prevent="zoomView($event.deltaY > 0 ? 1.15 : 1 / 1.15)"
          @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="stopDrag" @pointercancel="stopDrag" @lostpointercapture="stopDrag">
          <!-- 光轴 -->
          <line
            :x1="svgData.minZ - svgData.padZ"
            y1="0"
            :x2="svgData.maxZ + svgData.padZ"
            y2="0"
            class="optical-axis"
          />

          <!-- 玻璃元件填充 -->
          <path
            v-for="(el, idx) in svgData.elements"
            :key="`el-${idx}`"
            :d="el.d"
            :class="['lens-fill', { crossed: el.crossed }]"
          ><title>{{ el.title }}</title></path>

          <!-- 单独的空气界面 / 反射面轮廓 -->
          <path
            v-for="(sf, idx) in svgData.surfacePaths"
            :key="`sf-${idx}`"
            :d="sf.d"
            :class="['surf-stroke', { mirror: sf.isMirror, crossed: sf.crossed }]"
          />

          <!-- 反射镜背面斜线标记 -->
          <g v-for="(mk, idx) in svgData.mirrorTicks" :key="`mk-${idx}`">
            <line :x1="mk.x1" :y1="mk.y1" :x2="mk.x2" :y2="mk.y2" class="mirror-tick" />
          </g>

          <!-- 孔径光阑标志 -->
          <g v-if="svgData.stopMarker" class="stop-marker">
            <line
              :x1="svgData.stopMarker.z"
              :y1="-svgData.stopMarker.r - svgData.stopMarker.tick"
              :x2="svgData.stopMarker.z"
              :y2="-svgData.stopMarker.r"
              class="stop-line"
            />
            <line
              :x1="svgData.stopMarker.z"
              :y1="svgData.stopMarker.r"
              :x2="svgData.stopMarker.z"
              :y2="svgData.stopMarker.r + svgData.stopMarker.tick"
              class="stop-line"
            />
            <line
              :x1="svgData.stopMarker.z - svgData.stopMarker.tick * 0.45"
              :y1="-svgData.stopMarker.r"
              :x2="svgData.stopMarker.z + svgData.stopMarker.tick * 0.45"
              :y2="-svgData.stopMarker.r"
              class="stop-line"
            />
            <line
              :x1="svgData.stopMarker.z - svgData.stopMarker.tick * 0.45"
              :y1="svgData.stopMarker.r"
              :x2="svgData.stopMarker.z + svgData.stopMarker.tick * 0.45"
              :y2="svgData.stopMarker.r"
              class="stop-line"
            />
          </g>

          <!-- 像面 -->
          <line
            :x1="svgData.imgZ"
            :y1="-svgData.imgH"
            :x2="svgData.imgZ"
            :y2="svgData.imgH"
            class="image-plane"
          />

          <!-- 近轴光线束 -->
          <g v-if="showRays">
            <g v-for="(ray, idx) in svgData.rays" :key="idx">
              <polyline :points="ray.points" :class="[ray.field ? 'ray-field' : 'ray-axial', { 'ray-failed': ray.failed }]">
                <title>{{ ray.failed ? failureText(ray.reason) : (isEn ? 'Transmitted ray' : '通过光线') }}</title>
              </polyline>
              <text v-if="ray.failed && ray.end" :x="ray.end.z" :y="-ray.end.y" :font-size="svgData.fontSize" text-anchor="middle" class="failure-mark">×<title>{{ failureText(ray.reason) }}</title></text>
            </g>
          </g>

          <!-- 面号标注 -->
          <g v-if="showLabels">
            <text
              v-for="(lb, idx) in svgData.labels"
              :key="`lb-${idx}`"
              :x="lb.x"
              :y="lb.y"
              :font-size="svgData.fontSize"
              text-anchor="middle"
              class="surf-label"
            >
              {{ lb.text }}
            </text>
          </g>
        </svg>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, onBeforeUnmount } from "vue";
import { withBase } from "vitepress";
import { useI18n } from "@/i18n";
import { cloneLens } from "@/tools-core/lens/schema.mjs";
import { analyzeParaxial } from "@/tools-core/optics/paraxial.mjs";
import { checkGeometry } from "@/tools-core/optics/sag.mjs";
import { traceMeridional } from "@/tools-core/optics/realray.mjs";
import { buildLayout } from "@/tools-core/optics/layout.mjs";
import { createOptilandClient } from "@/tools-core/optics/optiland-client.mjs";

const props = defineProps({
  system: { type: Object, required: true },
});

const emit = defineEmits(["update:system"]);
const { isEn } = useI18n();

const showRays = ref(true);
const showLabels = ref(true);
const rayMode = ref("real");
const optiland = ref(null);
const busy = ref(false);
const progress = ref("");
const optilandError = ref("");
let client;
let revision = 0;

const parax = computed(() => analyzeParaxial(props.system));
const real = computed(() => traceMeridional(props.system, parax.value));
const geo = computed(() => checkGeometry(props.system, parax.value, real.value));

const cancelOptiland = () => {
  revision++;
  client?.cancel();
  busy.value = false;
};
const runOptiland = async () => {
  const request = ++revision;
  busy.value = true;
  optilandError.value = "";
  progress.value = isEn.value ? "Loading…" : "正在加载…";
  try {
    client ||= createOptilandClient(withBase("/optics/optiland.worker.js"));
    const result = await client.trace(cloneLens(props.system), stage => {
      if (request === revision) progress.value = stage;
    });
    if (request === revision) { optiland.value = result; rayMode.value = "optiland"; }
  } catch (error) {
    if (request === revision) optilandError.value = error.message;
  } finally {
    if (request === revision) busy.value = false;
  }
};
watch(() => props.system, () => {
  cancelOptiland(); optiland.value = null; optilandError.value = "";
  if (rayMode.value === "optiland") rayMode.value = "real";
  resetView();
}, { deep: true, flush: "sync" });
onBeforeUnmount(cancelOptiland);

const updateAperture = (i, event) => {
  const raw = event.target.value, n = Number(raw);
  if (raw !== "" && (!Number.isFinite(n) || n <= 0)) {
    event.target.value = props.system.surfaces[i].semiDiameter ?? "";
    return;
  }
  const next = cloneLens(props.system);
  next.surfaces[i].semiDiameter = raw === "" ? null : n;
  emit("update:system", next);
};
const adoptApertures = () => {
  const next = cloneLens(props.system);
  for (const a of geo.value.apertures) if (a.estimated && a.clearSemiDia > 0) next.surfaces[a.surfaceIndex].semiDiameter = a.clearSemiDia;
  emit("update:system", next);
};
const apertureSource = source => ({ specified: isEn.value ? "Specified" : "已填写", real_ray: isEn.value ? "Real rays" : "真实追迹", paraxial_fallback: isEn.value ? "Paraxial fallback" : "近轴回退" })[source];
const limitText = reason => isEn.value ? reason : ({ hemisphere: "圆锥面有效域", edge_thickness: "边缘厚度", air_gap: "空气间隙", asphere_domain: "非球面有效域", fallback_cap: "近轴估计上限" })[reason];
const failureText = reason => isEn.value ? reason : ({ miss_surface: "未求得曲面交点", backward_intersection: "交点落在传播方向后方", TIR: "全反射", blocked_aperture: "指定口径遮挡", preview_aperture_limit: "超出估计预览口径（非实测渐晕）", aim_failed: "光阑瞄准未收敛", image_behind_ray: "像面在传播方向后方", no_valid_bundle: "无有效通光光束", missing_aperture: "请填写有效 F/# 或 EPD", unresolved_zoom: "变焦间隔未解析", invalid_stop: "光阑半径无效", empty_surfaces: "无光学面" })[reason] || reason;

const fmtVal = (v, unit) => {
  if (v === Infinity || v === -Infinity) return "∞";
  if (v == null || !Number.isFinite(v)) return "—";
  return `${v.toFixed(3)}${unit ? ` ${unit}` : ""}`;
};

const updateSpec = (key, val) => {
  const next = cloneLens(props.system);
  const n = Number(val);
  next.patentSpec[key] = val === "" || !Number.isFinite(n) ? null : n;
  emit("update:system", next);
};

const hintText = (code) => {
  const zhMap = {
    full_vs_half_fov: "近轴像高约为专利值的 2 倍，请检查是否将全视场角 2ω 填成了半视场角 ω。",
    cover_glass_bfl: "末端含平行平板：BFL 卡片另列末透镜至像面距离和滤光片后空气隙，请核对专利采用的定义。",
    negative_efl: "计算焦距为负而专利为正：可能是某个曲率半径漏了负号，或整列 R 符号相反。",
    unit_scale: "数值疑似相差 10 倍：请检查原专利是否使用 cm 而非 mm，或先执行焦距缩放。",
    radius_or_thickness_mismatch: "请核对是否有曲率半径漏掉负号、小数点错位、玻璃折射率填错，或非球面 K 公式约定差异。",
    ttl_mismatch: "总长与专利不符：请检查是否漏掉某行间隔 d，或错把“像面距离”删掉了。",
  };
  const enMap = {
    full_vs_half_fov: "Image height is about twice the patent value. Check full field 2ω versus half field ω.",
    cover_glass_bfl: "A rear cover plate is present. Compare lens-to-image distance and cover air gap with the patent's BFL definition.",
    negative_efl: "Calculated EFL is negative while patent spec is positive — check for a missing minus sign on a radius.",
    unit_scale: "Off by ~10× — check whether the patent used cm instead of mm.",
    radius_or_thickness_mismatch: "Check for missing minus signs, shifted decimals, wrong nd, or K-convention mismatch.",
    ttl_mismatch: "Total track differs from patent spec — check if any thickness row is missing or shifted.",
  };
  return (isEn.value ? enMap : zhMap)[code] || code;
};

// 生成 2D 截面 SVG 数据
const effectiveMode = computed(() => rayMode.value === "real" && !real.value.valid ? "paraxial" : rayMode.value);
const svgData = computed(() => buildLayout(props.system, parax.value, geo.value,
  effectiveMode.value === "optiland" ? optiland.value : real.value, effectiveMode.value));
const viewport = ref(null);
const viewBox = computed(() => (viewport.value || svgData.value.viewBox.split(" ").map(Number)).join(" "));
const resetView = () => { viewport.value = null; };
const zoomView = factor => {
  const [x, y, w, h] = (viewport.value || svgData.value.viewBox.split(" ").map(Number));
  const baseW = Number(svgData.value.viewBox.split(" ")[2]);
  const nw = Math.min(baseW * 5, Math.max(baseW / 100, w * factor));
  const nh = h * nw / w;
  viewport.value = [x + (w - nw) / 2, y + (h - nh) / 2, nw, nh];
};
let drag = null;
const startDrag = event => {
  if (event.button !== 0) return;
  event.currentTarget.setPointerCapture(event.pointerId);
  drag = { x: event.clientX, y: event.clientY, box: viewBox.value.split(" ").map(Number) };
};
const moveDrag = event => {
  if (!drag) return;
  const matrix = event.currentTarget.getScreenCTM();
  if (!matrix) return;
  viewport.value = [drag.box[0] - (event.clientX - drag.x) / matrix.a,
    drag.box[1] - (event.clientY - drag.y) / matrix.d, drag.box[2], drag.box[3]];
};
const stopDrag = () => { drag = null; };
</script>

<style lang="scss" scoped>
.check-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 0.75rem;
}

.metric-card {
  padding: 0.85rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  cursor: default;
  .m-label {
    font-size: 0.76rem;
    color: var(--main-font-second-color);
    font-weight: 600;
  }
  .m-val {
    font-family: var(--font-mono);
    font-size: 1.05rem;
    color: var(--main-font-color);
  }
  .m-sub {
    font-size: 0.74rem;
    color: var(--main-font-second-color);
  }
}

.compare-card,
.layout-card {
  padding: 1.1rem 1.25rem;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  .head-tip {
    font-size: 0.78rem;
    color: var(--main-font-second-color);
  }
}

.spec-inputs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 0.65rem;
}

.spec-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.76rem;
  color: var(--main-font-second-color);
  input {
    padding: 0.35rem 0.5rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-family: var(--font-mono);
    font-size: 0.82rem;
  }
}

.cmp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
  th,
  td {
    padding: 0.45rem 0.5rem;
    border-bottom: 1px solid var(--main-card-border);
    text-align: left;
  }
  th {
    color: var(--main-font-second-color);
    font-weight: 600;
  }
}

.status-badge {
  display: inline-block;
  padding: 0.14rem 0.5rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  &.st-pass {
    background: var(--main-success-color-gray);
    color: var(--main-success-color);
  }
  &.st-warn {
    background: var(--main-warning-color-gray);
    color: var(--main-warning-color);
  }
  &.st-fail {
    background: var(--main-error-color-gray);
    color: var(--main-error-color);
  }
}

.empty-cmp {
  margin: 0;
  font-size: 0.84rem;
  color: var(--main-font-second-color);
}

.hint-list {
  margin: 0;
  padding-left: 1.2rem;
  font-size: 0.82rem;
  color: var(--main-warning-color);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.layout-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem;
  .toggle-inline {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.82rem;
    color: var(--main-font-second-color);
    cursor: pointer;
  }
}

.geo-alerts {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.geo-alert-item {
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: var(--main-error-color-gray);
  color: var(--main-error-color);
  font-size: 0.82rem;
  font-weight: 600;
  &.warning {
    background: var(--main-warning-color-gray);
    color: var(--main-warning-color);
  }
}

.aperture-table-wrap { overflow-x: auto; }
.aperture-table-wrap input { width: 7rem; }
.layout-card button, .layout-card select, .aperture-table-wrap input {
  border: 1px solid var(--main-card-border);
  border-radius: 6px;
  padding: 0.25rem 0.5rem;
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
}
.layout-card button { cursor: pointer; }
.layout-card button:disabled { opacity: 0.5; cursor: default; }

.svg-wrap {
  width: 100%;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-site-background);
  padding: 0.5rem;
  overflow: hidden;
}

.lens-svg {
  touch-action: none;
  cursor: grab;
  &:active { cursor: grabbing; }
  width: 100%;
  height: 360px;
  display: block;

  .optical-axis {
    stroke: var(--main-font-second-color);
    stroke-width: 0.4%;
    stroke-dasharray: 4 2;
    opacity: 0.45;
    vector-effect: non-scaling-stroke;
    stroke-width: 1px;
  }

  .lens-fill {
    fill: rgba(31, 95, 158, 0.16);
    stroke: var(--main-color);
    stroke-width: 1.6px;
    vector-effect: non-scaling-stroke;
    &.crossed {
      fill: rgba(217, 56, 72, 0.2);
      stroke: var(--main-error-color);
    }
  }

  .surf-stroke {
    fill: none;
    stroke: var(--main-color);
    stroke-width: 1.6px;
    vector-effect: non-scaling-stroke;
    &.mirror {
      stroke: var(--main-font-color);
      stroke-width: 2.6px;
    }
    &.crossed {
      stroke: var(--main-error-color);
    }
  }

  .mirror-tick {
    stroke: var(--main-font-second-color);
    stroke-width: 1.1px;
    vector-effect: non-scaling-stroke;
  }

  .stop-line {
    stroke: var(--main-font-color);
    stroke-width: 2px;
    vector-effect: non-scaling-stroke;
  }

  .image-plane {
    stroke: var(--main-success-color);
    stroke-width: 2px;
    vector-effect: non-scaling-stroke;
  }

  .ray-axial {
    fill: none;
    stroke: #2f81f7;
    stroke-width: 1.15px;
    opacity: 0.85;
    vector-effect: non-scaling-stroke;
  }

  .ray-field {
    fill: none;
    stroke: #c98a12;
    stroke-width: 1.15px;
    opacity: 0.8;
    vector-effect: non-scaling-stroke;
  }

  .surf-label {
    fill: var(--main-font-second-color);
    font-family: var(--font-mono);
  }
  .ray-failed { stroke-dasharray: 4 3; opacity: 0.5; }
  .failure-mark { fill: var(--main-error-color); }
}
</style>
