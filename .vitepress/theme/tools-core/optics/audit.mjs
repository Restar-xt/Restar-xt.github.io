// 镜头数据自动合理性审查（对应方案 §2 ③ 与 §12.5 / §12.7）
import { isGlass } from "../lens/schema.mjs";
import { checkGlassPlausibility } from "../glass/match.mjs";
import { isVirtualSurface } from "./topology.mjs";

/**
 * 对 LensSystem 执行逐面与逐列合理性审查
 * @returns {{ cellFlags: Record<string, { level: "warn"|"error", code: string, msg: string }>, warnings: Array<{ surfaceIndex: number, id: string, field: string, level: string, code: string, msg: string }> }}
 */
export function auditLensSystem(sys) {
  const surfaces = sys?.surfaces || [];
  const cellFlags = {};
  const warnings = [];

  const flag = (surfaceIndex, id, field, level, code, msg) => {
    const key = `${surfaceIndex}.${field}`;
    if (!cellFlags[key] || level === "error") {
      cellFlags[key] = { level, code, msg };
    }
    warnings.push({ surfaceIndex, id, field, level, code, msg });
  };

  let mirrorCount = 0;

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    const inBackPath = mirrorCount % 2 === 1;

    // 1. 曲率半径检查
    if (Number.isFinite(s.radius) && Math.abs(s.radius) > 0 && Math.abs(s.radius) < 0.5) {
      flag(i, s.id, "radius", "warn", "small_radius", `第 ${s.id} 面 |R| = ${Math.abs(s.radius)} mm < 0.5 mm，请确认是否为小数点错位。`);
    }
    if (s.radius === 0) {
      flag(i, s.id, "radius", "error", "zero_radius", `第 ${s.id} 面 R = 0，平面请填写 Infinity。`);
    }

    // 2. 厚度检查（反射面之后允许负厚度）
    if (Number.isFinite(s.thickness)) {
      const expectedSignOk = inBackPath ? s.thickness <= 0 : s.thickness >= 0;
      if (s.material?.kind === "MIRROR") {
        // 反射面本身起厚度反转，当前面 thickness 为反射后距离
        if ((mirrorCount + 1) % 2 === 1 && s.thickness > 0) {
          flag(i, s.id, "thickness", "warn", "mirror_thickness_sign", `第 ${s.id} 面为反射面，反射后的间隔 d 通常为负值。`);
        }
      } else if (!expectedSignOk && !isVirtualSurface(surfaces, i)) {
        flag(i, s.id, "thickness", "warn", "negative_thickness", `第 ${s.id} 面间隔 d = ${s.thickness} mm 符号异常，请核对。`);
      }
      if (isGlass(s.material) && Math.abs(s.thickness) > 50) {
        flag(i, s.id, "thickness", "warn", "thick_glass", `第 ${s.id} 面玻璃厚度 ${s.thickness} mm > 50 mm，请核对是否漏掉小数点。`);
      }
    }

    // 3. 折射率与阿贝数检查
    if (isGlass(s.material)) {
      const nd = s.material.nd;
      const vd = s.material.vd;
      if (!Number.isFinite(nd)) {
        flag(i, s.id, "nd", "error", "missing_nd", `第 ${s.id} 面为玻璃介质但缺少折射率 nd。`);
      } else {
        if (nd < 1.4 || nd > 2.1) {
          flag(i, s.id, "nd", "warn", "nd_range", `第 ${s.id} 面 nd = ${nd} 超出常见范围 [1.4, 2.1]。`);
        }
        if (Number.isFinite(vd) && (vd < 15 || vd > 100)) {
          flag(i, s.id, "vd", "warn", "vd_range", `第 ${s.id} 面 νd = ${vd} 超出常见范围 [15, 100]。`);
        }
        const glassCheck = checkGlassPlausibility(nd, vd);
        if (!glassCheck.plausible && glassCheck.reason === "far_from_glass_line") {
          const hint = glassCheck.nearest
            ? `（最接近牌号 ${glassCheck.nearest.name}: ${glassCheck.nearest.nd.toFixed(4)}/${glassCheck.nearest.vd.toFixed(1)}）`
            : "";
          flag(i, s.id, "nd", "warn", "implausible_glass", `第 ${s.id} 面 nd/νd 在阿贝图上偏离常见材料${hint}，疑似识别误读。`);
        }
      }
    }

    // 4. 非球面系数阶次跳跃检查（高次项一般逐项明显递减）
    if (s.type !== "STANDARD" && s.coeffs) {
      const entries = Object.entries(s.coeffs)
        .map(([k, v]) => [Number(k), v])
        .filter(([k, v]) => Number.isFinite(k) && k >= 4 && Number.isFinite(v) && v !== 0)
        .sort((a, b) => a[0] - b[0]);
      for (let j = 1; j < entries.length; j++) {
        const [pPrev, vPrev] = entries[j - 1];
        const [pCurr, vCurr] = entries[j];
        if (Math.abs(vCurr) > Math.abs(vPrev) * 100) {
          flag(
            i,
            s.id,
            "coeffs",
            "warn",
            "asphere_exponent_jump",
            `第 ${s.id} 面 A${pCurr} 绝对值远大于 A${pPrev}，请检查指数符号是否 OCR 误读。`,
          );
          break;
        }
      }
    }

    if (s.material?.kind === "MIRROR") mirrorCount += 1;
  }

  return { cellFlags, warnings };
}
