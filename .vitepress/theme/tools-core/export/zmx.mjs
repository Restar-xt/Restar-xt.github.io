// ZMX 文件生成器（对应 OpticStudio 序列模式文本格式）
import { convertConic } from "../optics/sag.mjs";
import { getUsedCatalogs, lookupGlass } from "../glass/match.mjs";

const toAscii = (str, fallback = "Patent Lens") => {
  const cleaned = String(str || "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
};

const fmtExp = (x) => {
  if (x === Infinity || x === -Infinity) return "INFINITY";
  if (!Number.isFinite(x) || x === 0) return "0.0";
  return x.toExponential(12).toUpperCase();
};

const fmtNum = (x) => {
  if (x === Infinity || x === -Infinity) return "INFINITY";
  if (!Number.isFinite(x)) return "0.0";
  if (Math.abs(x) < 1e-15) return "0.0";
  // 对常规尺寸（厚度、波长等）保留清晰精度
  return Number(x.toPrecision(12)).toString();
};

/**
 * 生成 Zemax OpticStudio `.zmx` 文本内容
 * @param {object} sys LensSystem
 * @param {object} options { zoomPositionIndex?: number, encoding?: "utf8"|"utf16le", includeZoomNote?: boolean }
 */
export function toZmx(sys, options = {}) {
  const zoomIdx = options.zoomPositionIndex ?? 0;
  const surfaces = resolveZoomSurfaces(sys, zoomIdx);

  const lines = [];
  const titleParts = [sys.meta?.title, sys.meta?.source, sys.meta?.embodiment].filter(Boolean);
  const posLabel = sys.zoom?.positions?.[zoomIdx];
  if (posLabel && sys.zoom?.positions?.length > 1) titleParts.push(posLabel);

  lines.push("VERS 190513 80 123457 L123457");
  lines.push("MODE SEQ");
  lines.push(`NAME ${toAscii(titleParts.join(" "), "Patent Lens")}`);
  lines.push("UNIT MM X W X CM MR CPMM");

  // 孔径定义
  const apVal = sys.aperture?.value;
  if (sys.aperture?.type === "EPD" && Number.isFinite(apVal) && apVal > 0) {
    lines.push(`ENPD ${fmtNum(apVal)}`);
  } else if (Number.isFinite(apVal) && apVal > 0) {
    lines.push(`FNUM ${fmtNum(apVal)} 0`);
  } else if (Number.isFinite(sys.patentSpec?.fno) && sys.patentSpec.fno > 0) {
    lines.push(`FNUM ${fmtNum(sys.patentSpec.fno)} 0`);
  } else {
    lines.push("ENPD 10");
  }

  // 玻璃库列表
  const cats = getUsedCatalogs(surfaces);
  lines.push(`GCAT ${cats.join(" ")}`);

  // 视场定义：0=Angle(°), 1=Object Height, 2=Paraxial Image Height
  const fTypeMap = { ANGLE: 0, OBJECT_HEIGHT: 1, IMAGE_HEIGHT: 2 };
  const fTypeCode = fTypeMap[sys.fields?.type] ?? 0;
  const rawFields = Array.isArray(sys.fields?.values) && sys.fields.values.length ? sys.fields.values : [0];
  const fields = rawFields.slice(0, 12);
  lines.push(`FTYP ${fTypeCode} 0 ${fields.length} 3 0 0 0`);
  lines.push(`XFLN ${fields.map(() => "0").join(" ")}`);
  lines.push(`YFLN ${fields.map((v) => fmtNum(Number(v) || 0)).join(" ")}`);
  lines.push(`FWGN ${fields.map(() => "1").join(" ")}`);

  // 波长定义 (μm)
  const waves = Array.isArray(sys.wavelengths?.values) && sys.wavelengths.values.length
    ? sys.wavelengths.values
    : [0.5875618, 0.4861327, 0.6562725];
  waves.forEach((w, idx) => {
    lines.push(`WAVM ${idx + 1} ${Number(w).toFixed(7)} 1`);
  });
  const pwav = Math.min(waves.length, Math.max(1, (sys.wavelengths?.primary ?? 0) + 1));
  lines.push(`PWAV ${pwav}`);

  // SURF 0: 物面
  const objDist = sys.object?.distance;
  lines.push("SURF 0");
  lines.push("  TYPE STANDARD");
  lines.push("  CURV 0.0");
  lines.push(`  DISZ ${objDist === Infinity || !Number.isFinite(objDist) ? "INFINITY" : fmtNum(objDist)}`);

  // SURF 1..N
  const convention = sys.asphereConvention || "STANDARD";
  surfaces.forEach((s, i) => {
    lines.push(`SURF ${i + 1}`);
    if (s.isStop) lines.push("  STOP");
    const rawSurfType = s.type === "EVENASPH" || s.type === "ODDASPH" ? s.type : "STANDARD";
    const nonZeroPowers = Object.entries(s.coeffs || {})
      .filter(([, v]) => Number.isFinite(v) && v !== 0)
      .map(([k]) => Number(k))
      .filter((k) => Number.isFinite(k) && k > 0);
    const maxNonZeroEven = Math.max(0, ...nonZeroPowers.filter((k) => k % 2 === 0));
    const maxNonZeroAll = Math.max(0, ...nonZeroPowers);

    // OpticStudio EVENASPH 仅支持 PARM 1..8（最高 r^16），ODDASPH 仅支持 PARM 1..8（最高 r^8）。
    // 若包含更高阶系数（如手机镜头常见的 A18/A20），必须升级为 XASPHERE / XOSPHERE 并通过 XDAT 写入，
    // 否则 OpticStudio 会静默忽略 PARM 9/10，导致边缘面型严重失真。
    let zmxSurfType = rawSurfType;
    if (rawSurfType === "EVENASPH" && maxNonZeroEven > 16) {
      zmxSurfType = "XASPHERE";
    } else if (rawSurfType === "ODDASPH" && maxNonZeroAll > 8) {
      zmxSurfType = "XOSPHERE";
    }
    lines.push(`  TYPE ${zmxSurfType}`);

    const curv = s.radius === Infinity || s.radius === -Infinity || !Number.isFinite(s.radius) || s.radius === 0
      ? 0
      : 1 / s.radius;
    lines.push(`  CURV ${curv === 0 ? "0.0" : fmtExp(curv)}`);

    const zemaxConic = convertConic(s.conic ?? 0, convention);
    const hasNonZeroConic = Math.abs(zemaxConic) > 1e-15;
    if (hasNonZeroConic) {
      lines.push(`  CONI ${fmtExp(zemaxConic)}`);
    }

    if (zmxSurfType === "EVENASPH") {
      for (let k = 1; k <= 8; k++) {
        const val = s.coeffs?.[String(2 * k)] ?? 0;
        lines.push(`  PARM ${k} ${val === 0 ? "0" : fmtExp(val)}`);
      }
    } else if (zmxSurfType === "XASPHERE") {
      const maxTerm = Math.min(240, Math.ceil(maxNonZeroEven / 2));
      lines.push(`  XDAT 1 ${maxTerm} 0 0 1 0`);
      lines.push("  XDAT 2 1.0 0 0 1 0");
      for (let k = 1; k <= maxTerm; k++) {
        const val = s.coeffs?.[String(2 * k)] ?? 0;
        lines.push(`  XDAT ${k + 2} ${val === 0 ? "0" : fmtExp(val)} 0 0 1 0`);
      }
    } else if (zmxSurfType === "ODDASPH") {
      for (let k = 1; k <= 8; k++) {
        const val = s.coeffs?.[String(k)] ?? 0;
        lines.push(`  PARM ${k} ${val === 0 ? "0" : fmtExp(val)}`);
      }
    } else if (zmxSurfType === "XOSPHERE") {
      const maxTerm = Math.min(240, maxNonZeroAll);
      lines.push(`  XDAT 1 ${maxTerm} 0 0 1 0`);
      lines.push("  XDAT 2 1.0 0 0 1 0");
      for (let k = 1; k <= maxTerm; k++) {
        const val = s.coeffs?.[String(k)] ?? 0;
        lines.push(`  XDAT ${k + 2} ${val === 0 ? "0" : fmtExp(val)} 0 0 1 0`);
      }
    }

    lines.push(`  DISZ ${fmtNum(s.thickness ?? 0)}`);
    writeZmxGlass(lines, s.material);

    if (Number.isFinite(s.semiDiameter) && s.semiDiameter > 0) {
      lines.push(`  DIAM ${fmtNum(s.semiDiameter)} 1 0 0 1 ""`);
    }
  });

  // SURF N+1: 像面
  lines.push(`SURF ${surfaces.length + 1}`);
  lines.push("  TYPE STANDARD");
  lines.push("  CURV 0.0");
  lines.push("  DISZ 0.0");

  return `${lines.join("\r\n")}\r\n`;
}

function writeZmxGlass(lines, mat) {
  if (!mat || mat.kind === "AIR") return;
  if (mat.kind === "MIRROR") {
    lines.push("  GLAS MIRROR 0 0 1.5 50 0 0 0 0 0 0");
    return;
  }
  const nd = Number.isFinite(mat.nd) ? mat.nd : 1.5;
  const vd = Number.isFinite(mat.vd) ? mat.vd : 50;
  if (mat.kind === "CATALOG" && mat.name) {
    const info = lookupGlass(mat.name);
    // 塑料等非标准目录材料写为模型玻璃，确保 OpticStudio 打开不报缺失玻璃库错误
    if (info && info.maker !== "PLASTIC") {
      lines.push(`  GLAS ${info.name} 0 0 ${fmtNum(info.nd)} ${fmtNum(info.vd)} 0 0 0 0 0 0`);
      return;
    }
    if (!info) {
      lines.push(`  GLAS ${toAscii(mat.name, "___BLANK")} 0 0 ${fmtNum(nd)} ${fmtNum(vd)} 0 0 0 0 0 0`);
      return;
    }
  }
  // MODEL glass (状态位 1 表示模型玻璃求解)
  lines.push(`  GLAS ___BLANK 1 0 ${fmtNum(nd)} ${fmtNum(vd)} 0 0 0 0 0 0`);
}

export function resolveZoomSurfaces(sys, zoomIdx = 0) {
  const surfaces = sys?.surfaces || [];
  if (!sys?.zoom || !sys.zoom.variables || zoomIdx < 0) return surfaces;
  return surfaces.map((s) => {
    if (!s.thicknessVar) return s;
    const arr = sys.zoom.variables[s.thicknessVar];
    if (Array.isArray(arr) && Number.isFinite(arr[zoomIdx])) {
      return { ...s, thickness: arr[zoomIdx] };
    }
    return s;
  });
}
