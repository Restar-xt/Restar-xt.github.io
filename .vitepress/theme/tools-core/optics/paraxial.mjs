// 近轴光线追迹（y-nu / 约化角度法）与系统规格对比校验
// 纯 JS，无外部依赖，可用于浏览器实时校验与 Node 单元测试

import { isGlass } from "../lens/schema.mjs";
import { lookupGlass } from "../glass/match.mjs";
import { isVirtualSurface, identifyElements } from "./topology.mjs";

const EPS = 1e-12;

/**
 * 计算材料在指定波段（"d" | "F" | "C"）下的折射率绝对值
 * 模型玻璃使用 (nd - 1)/vd 估算 nF 与 nC（满足 nF - nC = (nd - 1)/vd）
 */
export function refractiveIndexAt(material, band = "d") {
  if (!material || material.kind === "AIR" || material.kind === "MIRROR") return 1;
  let nd = material.nd;
  let vd = material.vd;
  if ((!Number.isFinite(nd) || !Number.isFinite(vd)) && material.kind === "CATALOG" && material.name) {
    const found = lookupGlass(material.name);
    if (found) {
      if (!Number.isFinite(nd)) nd = found.nd;
      if (!Number.isFinite(vd)) vd = found.vd;
    }
  }
  if (!Number.isFinite(nd) || nd <= 0) return 1;
  if (band === "d" || !Number.isFinite(vd) || vd <= 0) return nd;
  const disp = (nd - 1) / vd;
  if (band === "F") return nd + 0.706 * disp;
  if (band === "C") return nd - 0.294 * disp;
  return nd;
}

/**
 * 追迹单条近轴光线
 * @param {Array} surfaces
 * @param {number} y1 第 1 面入射高度
 * @param {number} u0 入射斜率（物在无穷远时为 0）
 * @param {"d"|"F"|"C"} band
 * @returns {{ rays: Array, yLast: number, uLast: number, nLast: number, petzvalSum: number, ttl: number }}
 */
export function traceParaxialRay(surfaces, y1, u0, band = "d") {
  let y = y1;
  let sign = 1;
  let nPrev = 1;
  let w = nPrev * u0; // 约化角度 n * u
  let petzvalSum = 0;
  let ttl = 0;
  const rays = [];

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    const r = s.radius;
    const baseC = !Number.isFinite(r) || Math.abs(r) < EPS ? 0 : 1 / r;
    const a2 = s.type !== "STANDARD" && Number.isFinite(s.coeffs?.["2"]) ? s.coeffs["2"] : 0;
    const c = baseC + 2 * a2;

    let nNext;
    if (s.material?.kind === "MIRROR") {
      sign = -sign;
      nNext = sign * Math.abs(nPrev);
    } else {
      nNext = sign * refractiveIndexAt(s.material, band);
    }

    const power = (nNext - nPrev) * c;
    const wNext = w - y * power;
    const uNext = wNext / nNext;

    if (Math.abs(c) > EPS && Math.abs(nPrev) > EPS && Math.abs(nNext) > EPS) {
      petzvalSum += ((nNext - nPrev) / (nPrev * nNext)) * c;
    }

    const d = Number.isFinite(s.thickness) ? s.thickness : 0;
    ttl += Math.abs(d);

    rays.push({
      index: i,
      id: s.id,
      y,
      uIn: w / nPrev,
      uOut: uNext,
      nIn: nPrev,
      nOut: nNext,
      power,
      d,
    });

    y = y + d * uNext;
    w = wNext;
    nPrev = nNext;
  }

  const lastRay = rays[rays.length - 1];
  return {
    rays,
    yAtLastSurface: lastRay ? lastRay.y : y1,
    yAtImage: y,
    uLast: lastRay ? lastRay.uOut : u0,
    nLast: nPrev,
    petzvalSum,
    ttl,
  };
}

/**
 * 完整近轴分析：计算 EFL / BFL / TTL / 入瞳 / 出瞳 / 像高 / 轴向色差 / 逐面边缘与主光线高度
 */
export function analyzeParaxial(sys) {
  const surfaces = sys?.surfaces || [];
  if (!surfaces.length) {
    return { valid: false, error: "empty_surfaces", comparisons: [], surfaces: [] };
  }

  // 光线 A：平行光入射 y1=1, u0=0
  const traceA = traceParaxialRay(surfaces, 1, 0, "d");
  // 光线 B：通过第 1 面光轴交点 y1=0, u0=1
  const traceB = traceParaxialRay(surfaces, 0, 1, "d");

  const uLastA = traceA.uLast;
  const isAfocal = Math.abs(uLastA) < 1e-9;
  const imgSign = Math.sign(traceA.nLast) || 1;

  // 若像空间在折射方向 (imgSign=+1)，EFL = -y1 / u'_N；反射奇数次后 (imgSign=-1)，光束反向传播，EFL = +y1 / u'_N
  const efl = isAfocal ? Infinity : -imgSign / uLastA;
  const bfl = isAfocal ? Infinity : -traceA.yAtLastSurface / uLastA;
  const lastD = Number.isFinite(surfaces[surfaces.length - 1].thickness)
    ? surfaces[surfaces.length - 1].thickness
    : 0;
  const defocus = Number.isFinite(bfl) ? lastD - bfl : 0;
  const vertexZ = [0];
  for (const s of surfaces) vertexZ.push(vertexZ.at(-1) + (Number.isFinite(s.thickness) ? s.thickness : 0));
  const physicalZ = surfaces.flatMap((s, i) => isVirtualSurface(surfaces, i) ? [] : [vertexZ[i]]);
  const hasMirrors = surfaces.some(s => s.material?.kind === "MIRROR");
  const ttl = hasMirrors
    ? Math.max(...physicalZ, vertexZ.at(-1)) - Math.min(...physicalZ, vertexZ.at(-1))
    : vertexZ.at(-1) - (physicalZ[0] ?? 0);

  // 停光阑索引
  let stopIdx = surfaces.findIndex((s) => s.isStop);
  if (stopIdx < 0) stopIdx = 0;

  const yAStop = traceA.rays[stopIdx]?.y ?? 1;
  const yBStop = traceB.rays[stopIdx]?.y ?? 0;
  const alpha = Math.abs(yAStop) > EPS ? -yBStop / yAStop : 0;

  // 入瞳位置（相对第 1 面顶点，正值表示在第 1 面之后）
  const enpPos = -alpha;

  const objectDistance = sys.object?.distance;
  const finiteObject = Number.isFinite(objectDistance) && objectDistance > 0;
  const objectSlope = finiteObject ? 1 / objectDistance : 0;
  const traceMarginal = finiteObject ? traceParaxialRay(surfaces, 1, objectSlope) : traceA;
  const chiefAlpha = Math.abs(traceMarginal.rays[stopIdx].y) > EPS
    ? -yBStop / traceMarginal.rays[stopIdx].y : 0;
  const pupilScale = finiteObject && Math.abs(objectDistance + enpPos) > EPS
    ? objectDistance / (objectDistance + enpPos) : 1;

  // 出瞳位置（相对最后一面顶点）
  const yChiefLast = alpha * traceA.yAtLastSurface + traceB.yAtLastSurface;
  const uChiefLast = alpha * traceA.uLast + traceB.uLast;
  const expPos = Math.abs(uChiefLast) > EPS ? -yChiefLast / uChiefLast : Infinity;

  // 入瞳直径 EPD
  let epd = null;
  let epdEstimated = false;
  let fno = null;
  if (sys.aperture?.type === "EPD" && Number.isFinite(sys.aperture.value) && sys.aperture.value > 0) {
    epd = sys.aperture.value;
    fno = Number.isFinite(efl) ? Math.abs(efl) / epd : null;
  } else {
    const specFno =
      (sys.aperture?.type === "FNO" && Number.isFinite(sys.aperture.value) && sys.aperture.value > 0
        ? sys.aperture.value
        : null) ??
      (Number.isFinite(sys.patentSpec?.fno) && sys.patentSpec.fno > 0 ? sys.patentSpec.fno : null);
    if (specFno && Number.isFinite(efl)) {
      fno = specFno;
      epd = Math.abs(efl) / specFno;
    } else if (Number.isFinite(efl)) {
      fno = 4.0;
      epd = Math.abs(efl) / fno;
      epdEstimated = true;
    } else {
      epd = 10;
      epdEstimated = true;
    }
  }

  // 主光线缩放（按最大视场角或像高）
  const maxFieldVal = Math.max(0, ...(sys.fields?.values || [0]).map((v) => Math.abs(Number(v) || 0)));
  let chiefScale = 0;
  let halfFovDeg = sys.patentSpec?.halfFov ?? null;
  let paraxialImageHeight = null;

  const yChiefImg = chiefAlpha * traceMarginal.yAtImage + traceB.yAtImage;

  if (sys.fields?.type === "IMAGE_HEIGHT" && maxFieldVal > 0) {
    chiefScale = Math.abs(yChiefImg) > EPS ? maxFieldVal / Math.abs(yChiefImg) : 0;
    halfFovDeg = (Math.atan(chiefScale) * 180) / Math.PI;
    paraxialImageHeight = maxFieldVal;
  } else {
    const angleDeg = maxFieldVal > 0 ? maxFieldVal : (halfFovDeg ?? 0);
    if (angleDeg > 0 && angleDeg < 89) {
      chiefScale = Math.tan((angleDeg * Math.PI) / 180);
      halfFovDeg = angleDeg;
      paraxialImageHeight = Math.abs(yChiefImg * chiefScale);
    }
  }

  // 逐面光线高度（用于 2D 截面半口径估计与光路绘制）
  const semiEpd = epd / 2;
  const surfaceData = surfaces.map((s, i) => {
    const ym = traceMarginal.rays[i].y * semiEpd * pupilScale;
    const yc = (chiefAlpha * traceMarginal.rays[i].y + traceB.rays[i].y) * chiefScale;
    const raySemiDia = Math.abs(ym) + Math.abs(yc);
    return {
      id: s.id,
      ym,
      yc,
      raySemiDia,
      effectiveSemiDia: s.semiDiameter && s.semiDiameter > 0 ? s.semiDiameter : Math.max(raySemiDia * 1.08, 0.2),
    };
  });

  // 轴向色差 (C - F)
  const traceF = traceParaxialRay(surfaces, 1, 0, "F");
  const traceC = traceParaxialRay(surfaces, 1, 0, "C");
  const bflF = Math.abs(traceF.uLast) > 1e-9 ? -traceF.yAtLastSurface / traceF.uLast : Infinity;
  const bflC = Math.abs(traceC.uLast) > 1e-9 ? -traceC.yAtLastSurface / traceC.uLast : Infinity;
  const axialColor = Number.isFinite(bflF) && Number.isFinite(bflC) ? bflC - bflF : null;

  const petzvalSum = traceA.petzvalSum;
  const petzvalRadius = Math.abs(petzvalSum) > 1e-9 ? -1 / petzvalSum : Infinity;

  // 与专利规格对比
  const comparisons = compareWithSpec(sys.patentSpec, {
    efl,
    bfl,
    ttl,
    fno,
    halfFov: halfFovDeg,
    imageHeight: paraxialImageHeight,
  });

  const conjugateDistance = Math.abs(traceMarginal.uLast) > EPS
    ? -traceMarginal.yAtLastSurface / traceMarginal.uLast : Infinity;
  const magnification = finiteObject && Number.isFinite(conjugateDistance)
    ? -(traceB.yAtLastSurface + conjugateDistance * traceB.uLast) / objectDistance : null;
  const workingFno = finiteObject && Math.abs(traceMarginal.uLast * semiEpd * pupilScale) > EPS
    ? 1 / (2 * Math.abs(traceMarginal.uLast * semiEpd * pupilScale)) : null;
  const lastElement = identifyElements(surfaces).filter(e => e.kind !== "mirror").at(-1);
  let coverGlass = null;
  if (lastElement?.indices.length === 2 && lastElement.indices.every(i =>
    !Number.isFinite(surfaces[i].radius) && !Object.values(surfaces[i].coeffs || {}).some(Boolean))) {
    const [front, back] = lastElement.indices;
    const previous = surfaces.findLastIndex((s, i) => i < front && !isVirtualSurface(surfaces, i));
    coverGlass = { airGap: vertexZ.at(-1) - vertexZ[back],
      lensToImage: previous >= 0 ? vertexZ.at(-1) - vertexZ[previous] : null };
    comparisons.hints.push("cover_glass_bfl");
  }

  return {
    valid: true,
    isAfocal,
    efl,
    bfl,
    lastThickness: lastD,
    defocus,
    ttl,
    pathLength: traceA.ttl,
    ttlDefinition: hasMirrors ? "mechanical_span" : "first_lens_to_image",
    vertexZ,
    finiteObject,
    objectSlope,
    pupilScale,
    chiefAlpha,
    traceMarginal,
    conjugateDistance,
    conjugateImageZ: vertexZ.at(-2) + conjugateDistance,
    conjugateDefocus: lastD - conjugateDistance,
    magnification,
    workingFno,
    coverGlass,
    fno,
    epd,
    epdEstimated,
    enpPos,
    expPos,
    halfFovDeg,
    paraxialImageHeight,
    petzvalSum,
    petzvalRadius,
    axialColor,
    alpha,
    chiefScale,
    traceA,
    traceB,
    surfaces: surfaceData,
    comparisons,
  };
}

export function compareWithSpec(spec = {}, calc = {}) {
  const rows = [];
  const check = (key, label, patentVal, calcVal, unit) => {
    if (!Number.isFinite(patentVal) || patentVal === 0 || !Number.isFinite(calcVal)) return;
    const relErr = ((calcVal - patentVal) / Math.abs(patentVal)) * 100;
    const absRel = Math.abs(relErr);
    let status = "pass";
    if (absRel > 2.0) status = "fail";
    else if (absRel > 0.5) status = "warn";
    rows.push({
      key,
      label,
      patent: patentVal,
      calculated: calcVal,
      relErrPct: relErr,
      status,
      unit,
    });
  };

  check("efl", "EFL (f')", spec.efl, calc.efl, "mm");
  check("bfl", "BFL", spec.bfl, calc.bfl, "mm");
  check("ttl", "TTL", spec.ttl, calc.ttl, "mm");
  check("imageHeight", "Image Height", spec.imageHeight, calc.imageHeight, "mm");

  // 提示常见录入错误原因
  const hints = [];
  if (spec.imageHeight > 0 && Math.abs(calc.imageHeight / spec.imageHeight - 2) < 0.2) {
    hints.push("full_vs_half_fov");
  }
  const eflRow = rows.find((r) => r.key === "efl");
  if (eflRow && eflRow.status !== "pass") {
    if (eflRow.calculated < 0 && eflRow.patent > 0) {
      hints.push("negative_efl");
    } else if (Math.abs(Math.abs(eflRow.calculated / eflRow.patent) - 10) < 1 || Math.abs(Math.abs(eflRow.patent / eflRow.calculated) - 10) < 1) {
      hints.push("unit_scale");
    } else {
      hints.push("radius_or_thickness_mismatch");
    }
  }
  const ttlRow = rows.find((r) => r.key === "ttl");
  if (ttlRow && ttlRow.status !== "pass") {
    hints.push("ttl_mismatch");
  }

  return { rows, hints };
}

/**
 * 整体缩放光学系统到目标焦距（或按给定倍率缩放）
 * 缩放所有 R、d、半口径、像高，以及非球面高次项系数 A_k -> A_k / scale^(k-1)
 */
export function scaleLensSystem(sys, factor) {
  if (!Number.isFinite(factor) || factor <= 0) return sys;
  const surfaces = sys.surfaces.map((s) => {
    const nextCoeffs = {};
    for (const [powStr, val] of Object.entries(s.coeffs || {})) {
      const k = Number(powStr);
      nextCoeffs[powStr] = Number.isFinite(k) && Number.isFinite(val)
        ? val / Math.pow(factor, k - 1)
        : val;
    }
    return {
      ...s,
      radius: Number.isFinite(s.radius) ? s.radius * factor : s.radius,
      thickness: Number.isFinite(s.thickness) ? s.thickness * factor : s.thickness,
      semiDiameter: Number.isFinite(s.semiDiameter) ? s.semiDiameter * factor : s.semiDiameter,
      coeffs: nextCoeffs,
    };
  });

  const nextZoom = sys.zoom
    ? {
        ...sys.zoom,
        variables: Object.fromEntries(
          Object.entries(sys.zoom.variables || {}).map(([k, arr]) => [
            k,
            arr.map((v) => (Number.isFinite(v) ? v * factor : v)),
          ]),
        ),
      }
    : null;

  return {
    ...sys,
    aperture:
      sys.aperture?.type === "EPD" && Number.isFinite(sys.aperture.value)
        ? { ...sys.aperture, value: sys.aperture.value * factor }
        : sys.aperture,
    fields:
      sys.fields?.type === "IMAGE_HEIGHT"
        ? { ...sys.fields, values: sys.fields.values.map((v) => v * factor) }
        : sys.fields,
    object: {
      ...sys.object,
      distance: Number.isFinite(sys.object?.distance) ? sys.object.distance * factor : sys.object?.distance,
    },
    surfaces,
    zoom: nextZoom,
  };
}

/**
 * 反推空气/玻璃辅助检查：统计系统中的玻璃元件数与总长
 */
export function summarizeSystem(sys) {
  const surfaces = sys?.surfaces || [];
  let elements = 0;
  for (const s of surfaces) {
    if (isGlass(s.material)) elements += 1;
  }
  return {
    surfaceCount: surfaces.length,
    glassCount: elements,
    asphereCount: surfaces.filter((s) => s.type !== "STANDARD" || (s.conic && s.conic !== 0)).length,
  };
}
