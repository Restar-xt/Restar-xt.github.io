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

  return { sag: z, valid: valid && Number.isFinite(z) };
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

  let effectiveMaxY = Math.max(0, Number.isFinite(semiDia) ? semiDia : 1);
  let clipped = false;
  if (c !== 0 && 1 + k > 0) {
    const maxPhysR = (1 - 1e-9) / (Math.abs(c) * Math.sqrt(1 + k));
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

// Compatibility export for existing consumers.
export { checkGeometry } from "./aperture.mjs";

/** Analytic derivative using the same conic/radial polynomial convention as sag. */
export function surfaceSlope(surface, y, convention = "STANDARD") {
  const c = Number.isFinite(surface.radius) && surface.radius !== 0 ? 1 / surface.radius : 0;
  const k = convertConic(surface.conic, convention);
  const rad = 1 - (1 + k) * c * c * y * y;
  if (rad <= 0) return NaN;
  let slope = c * y / Math.sqrt(rad);
  if (surface.type !== "STANDARD") {
    for (const [power, coefficient] of Object.entries(surface.coeffs || {})) {
      const p = Number(power);
      if (p > 0 && Number.isFinite(p) && Number.isFinite(coefficient)) {
        slope += p * coefficient * Math.sign(y) * Math.abs(y) ** (p - 1);
      }
    }
  }
  return slope;
}
