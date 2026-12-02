// LensSystem 中间数据格式：所有输入方式都先转成它，所有导出都从它生成

export const LENS_SCHEMA_VERSION = 1;

export const SURFACE_TYPES = ["STANDARD", "EVENASPH", "ODDASPH"];
export const MATERIAL_KINDS = ["AIR", "MODEL", "CATALOG", "MIRROR"];

/**
 * 非球面公式约定
 * STANDARD:     z = c r² / (1 + √(1 − (1+K) c² r²)) + Σ A_i r^i    （与 Zemax 相同）
 * K_IS_KAPPA:   z = c r² / (1 + √(1 − K c² r²)) + …                  （部分日本专利，Zemax conic = K − 1）
 */
export const ASPHERE_CONVENTIONS = ["STANDARD", "K_IS_KAPPA"];

export const D_LINE = 0.5875618;
export const F_LINE = 0.4861327;
export const C_LINE = 0.6562725;

export function createSurface(partial = {}) {
  return {
    id: "",
    type: "STANDARD",
    radius: Infinity,
    thickness: 0,
    material: { kind: "AIR" },
    semiDiameter: null,
    isStop: false,
    conic: 0,
    coeffs: {}, // { "4": A4, "6": A6, ... } 键为 r 的幂次
    thicknessVar: null, // 变焦等可变间隔的符号，如 "d6"
    ...partial,
  };
}

export function createLensSystem(partial = {}) {
  return {
    version: LENS_SCHEMA_VERSION,
    meta: { source: "", embodiment: "", title: "", notes: "" },
    units: "mm",
    aperture: { type: "FNO", value: null }, // FNO | EPD
    fields: { type: "ANGLE", values: [0] }, // ANGLE(半视场角, °) | IMAGE_HEIGHT
    wavelengths: { values: [D_LINE, F_LINE, C_LINE], primary: 0 },
    object: { distance: Infinity },
    asphereConvention: "STANDARD",
    surfaces: [],
    zoom: null, // { positions: ["W","M","T"], variables: { d6: [..] } }
    patentSpec: { efl: null, fno: null, halfFov: null, imageHeight: null, bfl: null, ttl: null },
    ...partial,
  };
}

/** 深拷贝（JSON 不支持 Infinity，这里单独处理） */
export function cloneLens(sys) {
  return deserializeLens(serializeLens(sys));
}

export function serializeLens(sys) {
  return JSON.stringify(
    sys,
    (_, v) => (v === Infinity ? "Infinity" : v === -Infinity ? "-Infinity" : v),
    2,
  );
}

export function deserializeLens(json) {
  const obj = typeof json === "string" ? JSON.parse(json) : json;
  const revive = (v) => {
    if (v === "Infinity" || v === "inf" || v === "INF") return Infinity;
    if (v === "-Infinity") return -Infinity;
    if (Array.isArray(v)) return v.map(revive);
    if (v && typeof v === "object") {
      for (const k of Object.keys(v)) v[k] = revive(v[k]);
    }
    return v;
  };
  const sys = createLensSystem(revive(obj));
  sys.surfaces = (sys.surfaces || []).map((s) => createSurface(s));
  return sys;
}

/** 材料是否为“玻璃”（折射率 ≠ 1 的介质） */
export const isGlass = (m) => m && (m.kind === "MODEL" || m.kind === "CATALOG");

/** 取材料在 d 线的折射率（空气 1，反射镜沿用前一介质，由调用方处理） */
export const indexD = (m) => (isGlass(m) && m.nd ? m.nd : 1);
