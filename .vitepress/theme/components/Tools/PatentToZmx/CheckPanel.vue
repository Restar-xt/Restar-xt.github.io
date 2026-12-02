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
      </div>
      <div class="metric-card s-card">
        <span class="m-label">TTL</span>
        <strong class="m-val">{{ fmtVal(parax.ttl, 'mm') }}</strong>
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
        <strong>{{ isEn ? "2D Optical Cross-Section" : "2D 镜头截面图与近轴光路" }}</strong>
        <div class="layout-controls">
          <label class="toggle-inline">
            <input v-model="showRays" type="checkbox" />
            <span>{{ isEn ? "Paraxial Rays" : "近轴光线" }}</span>
          </label>
          <label class="toggle-inline">
            <input v-model="showLabels" type="checkbox" />
            <span>{{ isEn ? "Surface IDs" : "面号标注" }}</span>
          </label>
        </div>
      </div>

      <div v-if="geo.issues.length" class="geo-alerts">
        <div v-for="(iss, idx) in geo.issues" :key="idx" class="geo-alert-item">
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
          <span v-else>
            {{ isEn
              ? `Surface ${iss.fromId} exceeds hemisphere limit at estimated clear aperture.`
              : `第 ${iss.fromId} 面矢高在当前口径下超出半球极限，请核对曲率半径。` }}
          </span>
        </div>
      </div>

      <div class="svg-wrap">
        <svg :viewBox="svgData.viewBox" class="lens-svg" preserveAspectRatio="xMidYMid meet">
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
          />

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
            <polyline
              v-for="(poly, idx) in svgData.axialRays"
              :key="`ax-${idx}`"
              :points="poly"
              class="ray-axial"
            />
            <polyline
              v-for="(poly, idx) in svgData.fieldRays"
              :key="`fd-${idx}`"
              :points="poly"
              class="ray-field"
            />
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
import { computed, ref } from "vue";
import { useI18n } from "@/i18n";
import { cloneLens, isGlass } from "@/tools-core/lens/schema.mjs";
import { analyzeParaxial } from "@/tools-core/optics/paraxial.mjs";
import { checkGeometry, computeVertexZ, sampleSurfaceProfile, surfaceSag } from "@/tools-core/optics/sag.mjs";

const props = defineProps({
  system: { type: Object, required: true },
});

const emit = defineEmits(["update:system"]);
const { isEn } = useI18n();

const showRays = ref(true);
const showLabels = ref(true);

const parax = computed(() => analyzeParaxial(props.system));
const geo = computed(() => checkGeometry(props.system, parax.value));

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
    negative_efl: "计算焦距为负而专利为正：可能是某个曲率半径漏了负号，或整列 R 符号相反。",
    unit_scale: "数值疑似相差 10 倍：请检查原专利是否使用 cm 而非 mm，或先执行焦距缩放。",
    radius_or_thickness_mismatch: "请核对是否有曲率半径漏掉负号、小数点错位、玻璃折射率填错，或非球面 K 公式约定差异。",
    ttl_mismatch: "总长与专利不符：请检查是否漏掉某行间隔 d，或错把“像面距离”删掉了。",
  };
  const enMap = {
    negative_efl: "Calculated EFL is negative while patent spec is positive — check for a missing minus sign on a radius.",
    unit_scale: "Off by ~10× — check whether the patent used cm instead of mm.",
    radius_or_thickness_mismatch: "Check for missing minus signs, shifted decimals, wrong nd, or K-convention mismatch.",
    ttl_mismatch: "Total track differs from patent spec — check if any thickness row is missing or shifted.",
  };
  return (isEn.value ? enMap : zhMap)[code] || code;
};

// 生成 2D 截面 SVG 数据
const svgData = computed(() => {
  const surfaces = props.system?.surfaces || [];
  if (!surfaces.length || !parax.value.valid) {
    return {
      viewBox: "0 -10 100 20",
      minZ: 0,
      maxZ: 100,
      padZ: 5,
      elements: [],
      surfacePaths: [],
      mirrorTicks: [],
      stopMarker: null,
      imgZ: 100,
      imgH: 5,
      axialRays: [],
      fieldRays: [],
      labels: [],
      fontSize: 3,
    };
  }

  const convention = props.system.asphereConvention || "STANDARD";
  const zs = computeVertexZ(surfaces);
  const profiles = surfaces.map((s, i) => {
    const sd = parax.value.surfaces[i]?.effectiveSemiDia || 5;
    return sampleSurfaceProfile(s, zs[i], sd, convention, 24);
  });

  const crossedSet = new Set(geo.value.issues.map((x) => x.surfaceIndex));
  const elements = [];
  const surfacePaths = [];
  const mirrorTicks = [];

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    const p1 = profiles[i];
    const dPath = p1.points.map((pt, k) => `${k === 0 ? "M" : "L"}${pt.z.toFixed(3)},${(-pt.y).toFixed(3)}`).join(" ");
    surfacePaths.push({
      d: dPath,
      isMirror: s.material?.kind === "MIRROR",
      crossed: crossedSet.has(i),
    });

    if (s.material?.kind === "MIRROR") {
      const span = p1.semiDia * 0.14;
      for (let k = 4; k < p1.points.length - 4; k += 8) {
        const pt = p1.points[k];
        mirrorTicks.push({ x1: pt.z, y1: -pt.y, x2: pt.z + span, y2: -pt.y - span });
      }
    }

    if (isGlass(s.material) && i < surfaces.length - 1) {
      const p2 = profiles[i + 1];
      const topLine = `L${p2.points[p2.points.length - 1].z.toFixed(3)},${(-p2.points[p2.points.length - 1].y).toFixed(3)}`;
      const backPts = [...p2.points].reverse();
      const backPath = backPts.map((pt) => `L${pt.z.toFixed(3)},${(-pt.y).toFixed(3)}`).join(" ");
      elements.push({
        d: `${dPath} ${topLine} ${backPath} Z`,
        crossed: crossedSet.has(i),
      });
    }
  }

  // 光阑标记
  const stopIdx = surfaces.findIndex((s) => s.isStop);
  let stopMarker = null;
  if (stopIdx >= 0) {
    const sd = profiles[stopIdx].semiDia;
    stopMarker = { z: zs[stopIdx], r: sd, tick: Math.max(sd * 0.25, 0.4) };
  }

  // 光线折线（先在每个面取 sag 交点 z + sag）
  const axialRays = [];
  const fieldRays = [];
  const semiEpd = parax.value.epd / 2;
  const { traceA, traceB, alpha, chiefScale } = parax.value;

  const tracePts = (yFn) => {
    const pts = [];
    // 入射段（第 1 面左侧）
    const totalSpan = Math.max(1, Math.max(...zs) - Math.min(...zs));
    const leadZ = zs[0] - totalSpan * 0.12;
    const y0 = yFn(0);
    const u0 = traceA.rays[0].uIn * semiEpd;
    pts.push(`${leadZ.toFixed(3)},${(-(y0 - u0 * (zs[0] - leadZ))).toFixed(3)}`);

    for (let i = 0; i < surfaces.length; i++) {
      const y = yFn(i);
      const { sag } = surfaceSag(surfaces[i], y, convention);
      pts.push(`${(zs[i] + sag).toFixed(3)},${(-y).toFixed(3)}`);
    }
    // 像面
    const lastY = yFn(surfaces.length);
    pts.push(`${zs[surfaces.length].toFixed(3)},${(-lastY).toFixed(3)}`);
    return pts.join(" ");
  };

  for (const frac of [1, 0, -1]) {
    axialRays.push(
      tracePts((i) => (i < surfaces.length ? traceA.rays[i].y * semiEpd * frac : traceA.yAtImage * semiEpd * frac)),
    );
  }
  if (chiefScale > 0) {
    for (const frac of [1, 0, -1]) {
      fieldRays.push(
        tracePts((i) => {
          if (i < surfaces.length) {
            const yc = (alpha * traceA.rays[i].y + traceB.rays[i].y) * chiefScale;
            const ym = traceA.rays[i].y * semiEpd * frac;
            return yc + ym;
          }
          const ycImg = (alpha * traceA.yAtImage + traceB.yAtImage) * chiefScale;
          const ymImg = traceA.yAtImage * semiEpd * frac;
          return ycImg + ymImg;
        }),
      );
    }
  }

  // 计算视图包围盒
  const allZ = [...zs, ...profiles.flatMap((p) => p.points.map((pt) => pt.z))];
  const allY = [
    ...profiles.map((p) => p.semiDia),
    Math.abs(parax.value.paraxialImageHeight || 0),
    semiEpd,
  ];
  const minZ = Math.min(...allZ);
  const maxZ = Math.max(...allZ);
  const spanZ = Math.max(5, maxZ - minZ);
  const maxY = Math.max(1, ...allY);
  const padZ = spanZ * 0.16;
  const padY = maxY * 0.35;
  const fontSize = Math.max(maxY * 0.11, spanZ * 0.025);

  const labels = surfaces.map((s, i) => ({
    x: zs[i],
    y: profiles[i].semiDia + fontSize * 1.15,
    text: s.isStop ? `STO` : s.id,
  }));

  return {
    viewBox: `${(minZ - padZ).toFixed(2)} ${(-(maxY + padY)).toFixed(2)} ${(spanZ + padZ * 2).toFixed(2)} ${((maxY + padY) * 2).toFixed(2)}`,
    minZ,
    maxZ,
    padZ,
    elements,
    surfacePaths,
    mirrorTicks,
    stopMarker,
    imgZ: zs[surfaces.length],
    imgH: Math.max(maxY * 0.9, Math.abs(parax.value.paraxialImageHeight || 0) * 1.05),
    axialRays,
    fieldRays,
    labels,
    fontSize,
  };
});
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
}

.svg-wrap {
  width: 100%;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-site-background);
  padding: 0.5rem;
  overflow: hidden;
}

.lens-svg {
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
}
</style>
