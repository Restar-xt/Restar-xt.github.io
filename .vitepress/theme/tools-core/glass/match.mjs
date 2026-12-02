// 光学玻璃匹配、牌号反查与合理性检查
import { GLASS_CATALOG } from "./catalog.mjs";

const ALIAS_MAP = {
  BK7: "N-BK7",
  NBK7: "N-BK7",
  SF11: "N-SF11",
  NSF11: "N-SF11",
  NSF6: "N-SF6",
  SF57: "N-SF57",
  NSF57: "N-SF57",
  SILICA: "F_SILICA",
  FUSEDSILICA: "F_SILICA",
  SIO2: "F_SILICA",
  QUARTZ: "F_SILICA",
  E48R: "ZEONEX-E48R",
  ZEONEXE48R: "ZEONEX-E48R",
  APL5014: "APL5014DP",
  POLYCARBONATE: "PC",
  HK9L: "H-K9L",
  SBSL7: "S-BSL7",
  SLAH66: "S-LAH66",
  SLAH64: "S-LAH64",
  SLAH58: "S-LAH58",
  SFPL51: "S-FPL51",
  SFPL53: "S-FPL53",
  STIH53: "S-TIH53W",
  STIH53W: "S-TIH53W",
};

const normName = (s) => String(s || "").trim().toUpperCase().replace(/[\s_-]+/g, "");

const NAME_INDEX = new Map();
for (const g of GLASS_CATALOG) {
  NAME_INDEX.set(g.name.toUpperCase(), g);
  NAME_INDEX.set(normName(g.name), g);
}

/**
 * 按牌号反查玻璃参数（支持常见省略连字符与别名）
 * @param {string} name
 * @returns {{ name: string, maker: string, nd: number, vd: number } | null}
 */
export function lookupGlass(name) {
  if (!name) return null;
  const upper = String(name).trim().toUpperCase();
  if (NAME_INDEX.has(upper)) return NAME_INDEX.get(upper);
  const compact = normName(upper);
  if (NAME_INDEX.has(compact)) return NAME_INDEX.get(compact);
  const aliased = ALIAS_MAP[compact];
  if (aliased && NAME_INDEX.has(aliased)) return NAME_INDEX.get(aliased);
  return null;
}

/**
 * 在 (nd, νd) 平面按加权欧氏距离寻找最接近的真实牌号
 * 默认权重：Δnd=0.001 与 Δνd=0.5 等价
 */
export function matchGlass(nd, vd, options = {}) {
  if (!Number.isFinite(nd) || !Number.isFinite(vd)) return [];
  const {
    topK = 3,
    makers = null,
    includePlastic = true,
    weightNd = 0.001,
    weightVd = 0.5,
  } = options;

  const makerSet = Array.isArray(makers) && makers.length
    ? new Set(makers.map((m) => m.toUpperCase()))
    : null;

  const scored = [];
  for (const g of GLASS_CATALOG) {
    if (!includePlastic && g.maker === "PLASTIC") continue;
    if (makerSet && !makerSet.has(g.maker.toUpperCase())) continue;
    const deltaNd = g.nd - nd;
    const deltaVd = g.vd - vd;
    const distance = Math.hypot(deltaNd / weightNd, deltaVd / weightVd);
    scored.push({
      ...g,
      deltaNd,
      deltaVd,
      distance,
    });
  }

  scored.sort((a, b) => a.distance - b.distance);
  return scored.slice(0, topK);
}

/**
 * 检查 (nd, νd) 在阿贝图上是否接近真实光学材料（用于发现 OCR 误识）
 * 返回 { plausible, nearest, distance, reason }
 */
export function checkGlassPlausibility(nd, vd) {
  if (!Number.isFinite(nd)) {
    return { plausible: false, nearest: null, distance: Infinity, reason: "missing_nd" };
  }
  if (nd < 1.3 || nd > 2.4) {
    return { plausible: false, nearest: null, distance: Infinity, reason: "nd_out_of_range" };
  }
  const effectiveVd = Number.isFinite(vd) ? vd : 50;
  if (effectiveVd < 10 || effectiveVd > 110) {
    return { plausible: false, nearest: null, distance: Infinity, reason: "vd_out_of_range" };
  }
  const [nearest] = matchGlass(nd, effectiveVd, { topK: 1 });
  if (!nearest) {
    return { plausible: true, nearest: null, distance: 0, reason: "ok" };
  }
  // 距离 > 35（例如 Δnd > 0.035 或 Δνd > 17.5）往往意味着数字识别错位或非标准介质
  if (nearest.distance > 35) {
    return {
      plausible: false,
      nearest,
      distance: nearest.distance,
      reason: "far_from_glass_line",
    };
  }
  return { plausible: true, nearest, distance: nearest.distance, reason: "ok" };
}

/** 返回系统里实际用到的官方玻璃库列表（供 ZMX GCAT 行使用） */
export function getUsedCatalogs(surfaces) {
  const stdMakers = new Set(["SCHOTT", "OHARA", "HOYA", "CDGM"]);
  const used = new Set();
  for (const s of surfaces || []) {
    if (s.material?.kind === "CATALOG") {
      const info = lookupGlass(s.material.name);
      if (info && stdMakers.has(info.maker)) used.add(info.maker);
    }
  }
  if (!used.size) return ["SCHOTT", "OHARA", "HOYA", "CDGM"];
  return [...used];
}
