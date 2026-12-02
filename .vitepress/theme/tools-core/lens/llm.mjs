// 多模态大模型提示词模板（附录 B）与 JSON Schema 校验/导入
import { createLensSystem, createSurface, deserializeLens } from "./schema.mjs";
import { lookupGlass } from "../glass/match.mjs";

export const LLM_PROMPT_ZH = `你是光学专利数据提取助手。请从我提供的专利页面截图/文本中，提取【实施例 1】的镜头数据，严格输出符合以下 JSON 结构的内容，不要输出任何解释：

{
  "surfaces": [
    {
      "id": "1",
      "radius": 45.23,
      "thickness": 3.2,
      "nd": 1.804,
      "vd": 46.58,
      "glass": null,
      "aspheric": false,
      "stop": false
    }
  ],
  "aspheric": {
    "4": { "K": 0, "A4": -1.2345e-5, "A6": 3.21e-8 }
  },
  "asphereFormula": "原文中非球面公式的文字表述",
  "spec": { "efl": 50.0, "fno": 1.8, "halfFov": 23.4, "imageHeight": 21.63 },
  "zoom": null
}

规则：
1. 数值保持原文精度，不要四舍五入；科学计数法统一用 e 表示。
2. 无穷大（∞/平面）写 "Infinity"；空气间隔的 nd、vd 写 null；反射面 glass 写 "MIRROR"。
3. 光阑面 stop 为 true；非球面 aspheric 为 true。
4. 看不清的数字写 null，不要猜测。`;

export const LLM_PROMPT_EN = `You are an optical patent data extraction assistant. Extract the lens data for [Embodiment 1] from the provided patent screenshot/text and output strictly valid JSON matching this schema (no commentary):

{
  "surfaces": [
    {
      "id": "1",
      "radius": 45.23,
      "thickness": 3.2,
      "nd": 1.804,
      "vd": 46.58,
      "glass": null,
      "aspheric": false,
      "stop": false
    }
  ],
  "aspheric": {
    "4": { "K": 0, "A4": -1.2345e-5, "A6": 3.21e-8 }
  },
  "asphereFormula": "Verbatim asphere sag formula from the patent",
  "spec": { "efl": 50.0, "fno": 1.8, "halfFov": 23.4, "imageHeight": 21.63 },
  "zoom": null
}

Rules:
1. Keep exact precision from the source; use standard e-notation for scientific numbers.
2. Write "Infinity" for flat surfaces (∞); write null for nd/vd on air gaps; write "MIRROR" for reflective surfaces.
3. Set stop=true for the aperture stop; set aspheric=true for aspheric surfaces.
4. Write null for any illegible digit—do not guess.`;

/** 从自由文本中提取 JSON 块（剥离 ```json ... ``` 围栏） */
export function extractJsonString(raw) {
  const s = String(raw || "").trim();
  const fenced = s.match(/```(?:json|jsonc)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = s.indexOf("{");
  const lastBrace = s.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return s.slice(firstBrace, lastBrace + 1);
  }
  return s;
}

/** 识别非球面公式文本是否使用日本 K 约定 (1 - K*c^2*r^2) */
export function detectAsphereConvention(formulaText) {
  if (!formulaText) return "STANDARD";
  const cleaned = String(formulaText).replace(/\s+/g, "");
  // 若出现 (1+K) 或 (1+k) 或 (1+κ) 则为标准 Zemax 约定
  if (/\(1\+[Kkκ]\)/.test(cleaned)) return "STANDARD";
  // 若出现 1-Kc 或 1-kc^2 或 1-κc^2 则为 K_IS_KAPPA
  if (/1-[Kkκ]\*?c/.test(cleaned) || /1-[Kkκ]\*?r/.test(cleaned)) return "K_IS_KAPPA";
  return "STANDARD";
}

function parseRadiusVal(v) {
  if (v === Infinity || v === "Infinity" || v === "INF" || v === "inf" || v === "∞") return Infinity;
  if (v === -Infinity || v === "-Infinity") return -Infinity;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * 解析并校验 LLM 输出 JSON 或导出的 LensSystem JSON
 * @returns {{ system: object, warnings: Array<{ level: string, msg: string }> }}
 */
export function parseLlmOrLensJson(raw) {
  const warnings = [];
  const jsonStr = extractJsonString(raw);
  let data;
  try {
    data = JSON.parse(jsonStr);
  } catch (err) {
    throw new Error(`JSON 解析失败: ${err.message}`);
  }

  if (!data || typeof data !== "object") {
    throw new Error("JSON 顶层必须是对象。");
  }

  // 若本身就是 LensSystem JSON
  if (data.version === 1 && Array.isArray(data.surfaces) && data.surfaces[0]?.material) {
    const sys = deserializeLens(data);
    return { system: sys, warnings };
  }

  if (!Array.isArray(data.surfaces) || !data.surfaces.length) {
    throw new Error("JSON 中缺少非空的 surfaces 数组。");
  }

  const sys = createLensSystem();
  if (data.asphereFormula) {
    sys.asphereConvention = detectAsphereConvention(data.asphereFormula);
    sys.meta.notes = data.asphereFormula;
    if (sys.asphereConvention === "K_IS_KAPPA") {
      warnings.push({
        level: "info",
        msg: "检测到非球面公式为 1 - K·c²r² 形式，已自动切换为 K_IS_KAPPA（导出 Zemax 时 conic = K - 1）。",
      });
    }
  }

  sys.surfaces = data.surfaces.map((item, idx) => {
    const id = String(item.id ?? idx + 1);
    const radius = parseRadiusVal(item.radius);
    if (radius === null) {
      warnings.push({ level: "warn", msg: `第 ${id} 面半径为 null 或无效，暂设为 Infinity。` });
    }
    const thickness = Number(item.thickness);
    if (item.thickness == null || !Number.isFinite(thickness)) {
      warnings.push({ level: "warn", msg: `第 ${id} 面厚度缺失或无效，暂设为 0。` });
    }

    let material = { kind: "AIR" };
    const glassName = item.glass ? String(item.glass).trim() : "";
    const nd = item.nd != null && Number.isFinite(Number(item.nd)) ? Number(item.nd) : null;
    const vd = item.vd != null && Number.isFinite(Number(item.vd)) ? Number(item.vd) : null;

    if (glassName.toUpperCase() === "MIRROR" || item.mirror) {
      material = { kind: "MIRROR" };
    } else if (nd != null) {
      material = glassName
        ? { kind: "CATALOG", name: glassName.toUpperCase(), nd, vd: vd ?? 50 }
        : { kind: "MODEL", nd, vd: vd ?? 50 };
      if (vd == null) {
        warnings.push({ level: "warn", msg: `第 ${id} 面有 nd=${nd} 但缺少 νd，暂按 50 处理。` });
      }
    } else if (glassName) {
      const found = lookupGlass(glassName);
      if (found) {
        material = { kind: "CATALOG", name: found.name, nd: found.nd, vd: found.vd };
      } else {
        material = { kind: "CATALOG", name: glassName.toUpperCase(), nd: null, vd: null };
        warnings.push({ level: "warn", msg: `第 ${id} 面牌号 ${glassName} 未在内置库找到，请补充 nd/νd。` });
      }
    }

    const s = createSurface({
      id,
      radius: radius ?? Infinity,
      thickness: Number.isFinite(thickness) ? thickness : 0,
      material,
      isStop: Boolean(item.stop),
      semiDiameter: Number.isFinite(Number(item.semiDiameter)) ? Number(item.semiDiameter) : null,
    });

    // 非球面映射
    const asphEntry = data.aspheric?.[id] ?? data.aspheric?.[String(idx + 1)] ?? null;
    if (asphEntry && typeof asphEntry === "object") {
      const coeffs = {};
      let conic = 0;
      for (const [k, v] of Object.entries(asphEntry)) {
        const num = Number(v);
        if (!Number.isFinite(num)) continue;
        if (/^(K|k|κ|conic)$/i.test(k)) {
          conic = num;
        } else {
          const pm = k.match(/^[Aa]?(\d{1,2})$/);
          if (pm) coeffs[pm[1]] = num;
        }
      }
      s.conic = conic;
      s.coeffs = coeffs;
      const powers = Object.keys(coeffs).map(Number);
      if (powers.some((p) => p % 2 === 1)) s.type = "ODDASPH";
      else if (powers.length > 0) s.type = "EVENASPH";
    } else if (item.aspheric) {
      warnings.push({ level: "warn", msg: `第 ${id} 面标记为非球面，但 aspheric 对象中缺少对应系数。` });
    }

    return s;
  });

  if (!sys.surfaces.some((s) => s.isStop)) {
    sys.surfaces[0].isStop = true;
    warnings.push({ level: "info", msg: "JSON 中未标记光阑面，已默认设第 1 面为光阑。" });
  }

  // 规格字段
  if (data.spec && typeof data.spec === "object") {
    const sp = data.spec;
    sys.patentSpec = {
      efl: Number.isFinite(Number(sp.efl)) ? Number(sp.efl) : null,
      fno: Number.isFinite(Number(sp.fno)) ? Number(sp.fno) : null,
      halfFov: Number.isFinite(Number(sp.halfFov)) ? Number(sp.halfFov) : null,
      imageHeight: Number.isFinite(Number(sp.imageHeight)) ? Number(sp.imageHeight) : null,
      bfl: Number.isFinite(Number(sp.bfl)) ? Number(sp.bfl) : null,
      ttl: Number.isFinite(Number(sp.ttl)) ? Number(sp.ttl) : null,
    };
    if (sys.patentSpec.fno) sys.aperture = { type: "FNO", value: sys.patentSpec.fno };
    if (sys.patentSpec.halfFov) {
      const w = sys.patentSpec.halfFov;
      sys.fields = { type: "ANGLE", values: [0, Number((w * 0.7).toFixed(4)), w] };
    } else if (sys.patentSpec.imageHeight) {
      const y = sys.patentSpec.imageHeight;
      sys.fields = { type: "IMAGE_HEIGHT", values: [0, Number((y * 0.7).toFixed(4)), y] };
    }
  }

  if (data.zoom && typeof data.zoom === "object") {
    sys.zoom = data.zoom;
  }

  return { system: sys, warnings };
}
