// 非球面矢高计算与 2D 几何合理性检查（边缘厚度、面相交）
// 纯 JS，无外部依赖

/**
 * 将专利里的 K 转换为 Zemax 标准圆锥系数 conic
 * STANDARD:   1 + sqrt(1 - (1 + K) c^2 r^2) -> conic = K
 * K_IS_KAPPA: 1 + sqrt(1 - K c^2 r^2)       -> conic = K - 1
 */
export function convertConic(conic = 0, convention = "STANDARD") {
  const k = Number.isFinite(conic) ? conic : 0;
  return convention === "K_IS_KAPPA" ? k - 1 : k;
}

/**
 * 计算单个面在径向高度 r (mm) 处的矢高 z(r)
 * @returns {{ sag: number, valid: boolean }}
 */
export function surfaceSag(surface, r, convention = "STANDARD") {
  const absR = Math.abs(r);
  const R = surface.radius;
  const c = R === Infinity || R === -Infinity || !Number.isFinite(R) || Math.abs(R) < 1e-12 ? 0 : 1 / R;
  const k = convertConic(surface.conic ?? 0, convention);

  let z = 0;
  let valid = true;

  if (c !== 0 && absR > 0) {
    const r2 = absR * absR;
    const rad = 1 - (1 + k) * c * c * r2;
    if (rad < 0) {
      valid = false;
      // 截断至最大物理有效半径，避免 NaN
      z = (c * r2) / 1;
    } else {
      z = (c * r2) / (1 + Math.sqrt(rad));
    }
  }

  if (surface.type !== "STANDARD" && surface.coeffs) {
    for (const [powStr, coef] of Object.entries(surface.coeffs)) {
      if (!Number.isFinite(coef) || coef === 0) continue;
      const p = Number(powStr);
      if (!Number.isFinite(p) || p <= 0) continue;
      z += coef * Math.pow(absR, p);
    }
  }

  return { sag: z, valid };
}

/**
 * 计算所有面的顶点光轴 z 坐标（面 1 顶点在 z = 0）
 * 返回长度为 surfaces.length + 1（最后一项为像面位置）
 */
export function computeVertexZ(surfaces) {
  const zs = [0];
  for (let i = 0; i < surfaces.length; i++) {
    const d = Number.isFinite(surfaces[i].thickness) ? surfaces[i].thickness : 0;
    zs.push(zs[i] + d);
  }
  return zs;
}

/**
 * 采样面的轮廓点，供 SVG 绘制使用
 * @returns {{ points: Array<{ z: number, y: number }>, semiDia: number, clipped: boolean }}
 */
export function sampleSurfaceProfile(surface, zVertex, semiDia, convention = "STANDARD", steps = 32) {
  const R = surface.radius;
  const c = R === Infinity || R === -Infinity || !Number.isFinite(R) || Math.abs(R) < 1e-12 ? 0 : 1 / R;
  const k = convertConic(surface.conic ?? 0, convention);

  let effectiveMaxY = Math.max(0.1, semiDia || 1);
  let clipped = false;
  if (c !== 0 && 1 + k > 0) {
    const maxPhysR = 0.995 / (Math.abs(c) * Math.sqrt(1 + k));
    if (effectiveMaxY > maxPhysR) {
      effectiveMaxY = maxPhysR;
      clipped = true;
    }
  }

  const points = [];
  for (let i = -steps; i <= steps; i++) {
    const y = (effectiveMaxY * i) / steps;
    const { sag } = surfaceSag(surface, y, convention);
    points.push({ z: zVertex + sag, y });
  }
  return { points, semiDia: effectiveMaxY, clipped };
}

/**
 * 检查边缘厚度与相邻面相交（包含玻璃块及空气间隔）
 */
export function checkGeometry(sys, paraxialResult = null) {
  const surfaces = sys?.surfaces || [];
  const convention = sys?.asphereConvention || "STANDARD";
  const issues = [];
  const gaps = [];

  let sign = 1;
  for (let i = 0; i < surfaces.length; i++) {
    const s1 = surfaces[i];
    if (s1.material?.kind === "MIRROR") sign = -sign;

    const d = Number.isFinite(s1.thickness) ? s1.thickness : 0;
    const s2 = i < surfaces.length - 1 ? surfaces[i + 1] : { radius: Infinity, type: "STANDARD", conic: 0, coeffs: {} };

    const sd1 = s1.semiDiameter || paraxialResult?.surfaces?.[i]?.effectiveSemiDia || 5;
    const sd2 = i < surfaces.length - 1
      ? (s2.semiDiameter || paraxialResult?.surfaces?.[i + 1]?.effectiveSemiDia || sd1)
      : sd1;
    const rMax = Math.max(0.2, Math.min(sd1, sd2));

    let minGap = Infinity;
    let maxGap = -Infinity;
    let minGapR = 0;
    let sagInvalid = false;

    const samples = 24;
    for (let k = 0; k <= samples; k++) {
      const r = (rMax * k) / samples;
      const g1 = surfaceSag(s1, r, convention);
      const g2 = surfaceSag(s2, r, convention);
      if (!g1.valid || !g2.valid) sagInvalid = true;
      // 沿传播方向的有效间隙（正方向为 +1，反射后为 -1）
      const axialSep = sign * (d + g2.sag - g1.sag);
      if (axialSep < minGap) {
        minGap = axialSep;
        minGapR = r;
      }
      if (axialSep > maxGap) maxGap = axialSep;
    }

    const isLastToImage = i === surfaces.length - 1;
    const gapInfo = {
      fromId: s1.id,
      toId: isLastToImage ? "IMG" : s2.id,
      centerThickness: sign * d,
      edgeThickness: minGap,
      kind: s1.material?.kind || "AIR",
      rMax,
      crossed: minGap < -1e-4,
      sagInvalid,
    };
    gaps.push(gapInfo);

    if (minGap < -1e-4 && !(isLastToImage && d === 0)) {
      issues.push({
        surfaceIndex: i,
        fromId: gapInfo.fromId,
        toId: gapInfo.toId,
        edgeThickness: minGap,
        atR: minGapR,
        kind: gapInfo.kind,
        type: gapInfo.kind === "AIR" ? "air_crossing" : "negative_edge_thickness",
      });
    }
    if (sagInvalid) {
      issues.push({
        surfaceIndex: i,
        fromId: gapInfo.fromId,
        toId: gapInfo.toId,
        type: "hemisphere_exceeded",
      });
    }
  }

  return { issues, gaps };
}
