// 专利镜头数据文本解析器
// 输入：从专利复制/提取/OCR 得到的一个实施例的文本
// 输出：{ system: LensSystem, warnings: [{ level, msg, line }], sourceLines: string[] }
//
// 支持的表格形式：
//  1. 列表格：   面号  R  d  nd  νd  [有效径/玻璃名]   （CN / US / JP 最常见）
//  2. 键值格式： r1 = 45.23  d1 = 3.20  n1 = 1.804  ν1 = 46.6  （老式 JP / US）
// 支持的非球面写法：
//  a. 键值：     第4面 K=0 A4=-1.2e-5 A6=…
//  b. 行表：     面号 K A4 A6 …  /  4 0 -1.2e-5 …
//  c. 转置表：   面号 S4 S5 … /  K 0 0 … / A4 … …  （CN 专利常见）

import { normalizeText, parseNumber, isNumberToken } from "./normalize.mjs";
import { createLensSystem, createSurface } from "./schema.mjs";
import { lookupGlass } from "../glass/match.mjs";
import { detectAsphereConvention } from "./llm.mjs";

// ---------- 词法 ----------

const STOP_WORD_RE = /^(STO|STOP|ST|AS|絞り|绞り|光阑|孔径光阑|光圈|Stop|stop|STOP面)$/;
const STOP_ANYWHERE_RE = /(STO\b|STOP\b|絞り|光阑|光圈|aperture stop)/i;
const OBJ_WORD_RE = /^(OBJ|OBJECT|Object|物面|物体|物体面|物)$/;
const IMG_WORD_RE = /^(IMG|IMA|IMAGE|Image|像面|像|结像面|結像面|成像面|IP)$/;
const SURF_ID_RE = /^(?:S|s|R|面|No\.?|#)?(\d{1,3})(\*|\(ASP\)|ASP|\(A\)|\(非球面\))?(?:面)?$/;
const MIRROR_RE = /(MIRROR|mirror|反射面|反射镜|反射)/;
const VAR_RE = /^(?:[dD]\s*\(?\d{1,3}\)?|D[A-Z]{1,2}|可变|可変|variable|var|VAR|BF|Bf)$/;
const GLASS_NAME_RE = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z][A-Za-z0-9-]{1,15}$/;
const GLASS_CODE_RE = /^(\d{3})(\d{3})$/;

const COEF_LABEL_RE = /^(K|k|κ|CONIC|Conic|conic|CC|A\d{1,2}|a\d{1,2}|B|C|D|E|F|G|H)$/;
const ASPH_SECTION_RE = /(非球面|aspheric|aspherical|asphere|ASPH|非球面係数|非球面系数)/i;

const HEADER_ROLES = [
  { role: "id", re: /^(面号|面番号|面編号|面序号|Surf|Surface|SURF|No\.?|i|序号|面|Si|S)$/ },
  { role: "R", re: /^(R|r|Ri|ri|曲率半径|半径|Radius|RADIUS|RDY|曲率半径R)$/ },
  { role: "d", re: /^(d|D|di|Di|间隔|間隔|厚度|面间隔|面間隔|厚度或间隔|Thickness|THICKNESS|THI|距离|Distance)$/ },
  { role: "nd", re: /^(nd|Nd|ND|n|N|n_d|Ndi|nd\d?|折射率|屈折率|Index)$/ },
  { role: "vd", re: /^(νd|vd|Vd|VD|ν|v|υd|υ|νdi|vdi|阿贝数|阿贝|色散系数|アッベ数|Abbe)$/ },
  { role: "fullDia", re: /^(有效径|有効径|有效口径|EA|ED|口径|φ|Φ|直径|有効直径)$/ },
  { role: "semiDia", re: /^(半口径|有效半径|SD|Semi|SemiDia|h|有効半径|半径口径)$/ },
  { role: "glass", re: /^(玻璃|硝材|Glass|GLASS|材料|Material|硝子|材质|玻璃牌号)$/ },
];

const tokenize = (line) => line.split(" ").filter(Boolean);

const headerRoleOf = (tok) => HEADER_ROLES.find((h) => h.re.test(tok))?.role ?? null;

/** 某行是否为列表格表头，返回角色数组或 null */
function detectHeader(tokens) {
  const roles = tokens.map(headerRoleOf);
  const known = roles.filter(Boolean);
  if (!known.includes("R") || !known.includes("d")) return null;
  if (known.length < Math.max(2, tokens.length * 0.6)) return null;
  return roles.filter((r) => r && r !== "id");
}

function parseSurfaceIdToken(tok) {
  if (STOP_WORD_RE.test(tok)) return { kind: "stop", id: "STO" };
  if (OBJ_WORD_RE.test(tok)) return { kind: "obj" };
  if (IMG_WORD_RE.test(tok)) return { kind: "img" };
  const m = tok.match(SURF_ID_RE);
  if (m) return { kind: "surf", id: m[1], asph: Boolean(m[2]) };
  return null;
}

const plausible = {
  nd: (v) => v >= 1.3 && v <= 2.4,
  vd: (v) => v >= 10 && v <= 110,
  fullDia: (v) => v > 0 && v < 5000,
  semiDia: (v) => v > 0 && v < 2500,
};

// ---------- 主入口 ----------

export function parseLensText(raw, options = {}) {
  const text = normalizeText(raw);
  const lines = text.split("\n");
  const warnings = [];
  const warn = (msg, line = null, level = "warn") => warnings.push({ level, msg, line });

  const sys = createLensSystem();
  if (options.asphereConvention) {
    sys.asphereConvention = options.asphereConvention;
  } else if (detectAsphereConvention(text) === "K_IS_KAPPA") {
    sys.asphereConvention = "K_IS_KAPPA";
    warn("检测到文本中的非球面公式符合 1 - K·c²r² 形式，已自动设为 K_IS_KAPPA 约定。", null, "info");
  }

  const pn = text.match(/\b(CN|US|JP|EP|WO|KR|DE|TW)\s?(\d{4,}[A-Z]?\d?)\b/);
  if (pn) sys.meta.source = `${pn[1]}${pn[2]}`;

  // 1. 镜头表
  const keyedCount = (text.match(/\br\s*\d{1,3}\s*(?:\*|\([^)]*\))?\s*=/g) || []).length;
  const tableResult =
    keyedCount >= 3 ? parseKeyedTable(lines, warn) : parseColumnTable(lines, warn);
  sys.surfaces = tableResult.surfaces;
  if (tableResult.objectDistance != null) sys.object.distance = tableResult.objectDistance;

  if (!sys.surfaces.length) {
    warn("没有识别到镜头数据表。请确认粘贴的是“面号 R d nd νd”形式的表格。", null, "error");
    return { system: sys, warnings, sourceLines: lines, surfaceLines: [] };
  }

  // 2. 非球面系数（从最后一个面表行之后开始扫描，即使没有“像面”或“非球面系数”标题也能识别独立非球面表）
  const asphStart = tableResult.surfaceLines.length
    ? Math.min(tableResult.endLine, tableResult.surfaceLines[tableResult.surfaceLines.length - 1] + 2)
    : tableResult.endLine;
  const asph = parseAspherics(lines, asphStart, warn);
  for (const [id, data] of Object.entries(asph)) {
    const s = sys.surfaces.find((x) => x.id === id);
    if (!s) {
      warn(`非球面系数指向第 ${id} 面，但镜头表里没有这一面。`);
      continue;
    }
    applyAsphere(s, data);
  }
  for (const s of sys.surfaces) {
    if (s.asphMarked && s.type === "STANDARD") {
      warn(`第 ${s.id} 面标记为非球面，但没有找到对应的非球面系数。`);
    }
    delete s.asphMarked;
  }

  // 3. 可变间隔（变焦/对焦）
  parseVariables(lines, sys, warn);

  // 4. 规格参数
  parseSpecs(text, sys);
  if (sys.patentSpec.fno) sys.aperture = { type: "FNO", value: sys.patentSpec.fno };
  if (sys.patentSpec.halfFov) {
    const w = sys.patentSpec.halfFov;
    sys.fields = { type: "ANGLE", values: [0, round(w * 0.7, 4), w] };
  } else if (sys.patentSpec.imageHeight) {
    const y = sys.patentSpec.imageHeight;
    sys.fields = { type: "IMAGE_HEIGHT", values: [0, round(y * 0.7, 4), y] };
  }

  // 5. 光阑
  if (!sys.surfaces.some((s) => s.isStop)) {
    warn("没有找到光阑面（STO / 絞り / 光阑），暂时把第 1 面设为光阑，请在表格中修改。");
    sys.surfaces[0].isStop = true;
  }

  // 6. 多实施例检测
  if (tableResult.truncated) {
    warn("检测到面号重新从 1 开始，疑似包含多个实施例，只解析了第一个。", tableResult.truncated);
  }

  return { system: sys, warnings, sourceLines: lines, surfaceLines: tableResult.surfaceLines };
}

const round = (v, n) => Number(v.toFixed(n));

// ---------- 列表格 ----------

function parseColumnTable(lines, warn) {
  const surfaces = [];
  const implicitStops = [];
  const surfaceLines = [];
  let roles = null;
  let started = false;
  let endLine = lines.length;
  let objectDistance = null;
  let truncated = null;
  let lastNumericId = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tokens = tokenize(line);
    if (!tokens.length) continue;

    const header = detectHeader(tokens);
    if (header) {
      if (started) {
        endLine = i;
        truncated = i;
        break;
      }
      roles = header;
      continue;
    }

    // 进入非球面段后结束镜头表
    if (started && ASPH_SECTION_RE.test(line) && !parseSurfaceIdToken(tokens[0])) {
      endLine = i;
      break;
    }

    // 面号可能被拆成 "4" "*"
    if (tokens[1] === "*") {
      tokens.splice(0, 2, `${tokens[0]}*`);
    }
    // 光阑写在面号后，如 "5 (STO)" / "5(絞り)"
    let stopInLine = false;
    const t0 = tokens[0].replace(/[(（](STO|絞り|光阑|stop|STOP|ST)[)）]$/, () => {
      stopInLine = true;
      return "";
    });
    const idInfo = parseSurfaceIdToken(t0);
    if (!idInfo) continue;

    const rest = tokens.slice(1).filter((t) => !/^[(（]?(STO|絞り|光阑|光圈|STOP|stop|ST)[)）]?$/.test(t) || ((stopInLine = true), false));
    const values = rest.filter((t) => isNumberToken(t) || VAR_RE.test(t) || GLASS_NAME_RE.test(t) || GLASS_CODE_RE.test(t));
    if (idInfo.kind === "img") {
      if (started) {
        endLine = i + 1;
        break;
      }
      continue;
    }
    if (idInfo.kind === "obj") {
      const nums = values.filter(isNumberToken).map(parseNumber);
      if (nums.length >= 2) objectDistance = nums[1];
      continue;
    }

    // 至少要有 R 和 d 两个值（d 可以是可变符号）
    const numeric = values.filter((t) => isNumberToken(t) || VAR_RE.test(t));
    if (numeric.length < 2 && !(numeric.length === 1 && surfaces.length)) continue;
    if (numeric.length < 1) continue;
    // 第一个值必须是 R（数字或 Infinity）
    if (!isNumberToken(values[0])) continue;

    if (idInfo.kind === "surf") {
      const n = Number(idInfo.id);
      if (started && n === 1 && lastNumericId > 1) {
        truncated = i;
        endLine = i;
        break;
      }
      // 第一行不是 1 号面也允许（有的专利从 2 开始，1 为物面）
      lastNumericId = n;
    }

    started = true;
    const s = createSurface({
      id: idInfo.kind === "stop" ? String(lastNumericId + 1) : idInfo.id,
      isStop: idInfo.kind === "stop" || stopInLine || STOP_ANYWHERE_RE.test(rest.join(" ")),
    });
    if (idInfo.kind === "stop") {
      lastNumericId += 1;
      implicitStops.push(s);
    }
    s.asphMarked = idInfo.asph || /非球面|\bASP\b/i.test(rest.join(" "));
    if (MIRROR_RE.test(line)) s.material = { kind: "MIRROR" };

    assignRowValues(s, values, roles, warn, i);
    surfaces.push(s);
    surfaceLines.push(i);
  }

  // An unnumbered STO may precede an explicitly numbered S1. Keep the optical
  // surface's patent ID so its aspheric coefficients cannot attach to the stop.
  for (const [index, stop] of implicitStops.entries()) {
    if (surfaces.some(s => s !== stop && s.id === stop.id)) stop.id = index ? `STO${index + 1}` : "STO";
  }
  if (!roles && surfaces.length) {
    warn("没有找到表头，按“R d nd νd”的默认列顺序解析。", null, "info");
  }
  return { surfaces, surfaceLines, endLine, objectDistance, truncated };
}

function assignRowValues(s, values, roles, warn, lineNo) {
  const effectiveRoles = roles ?? ["R", "d", "nd", "vd"];
  const queue = [...values];
  // R
  s.radius = parseNumber(queue.shift());
  // d
  const dTok = queue.shift();
  if (dTok == null) {
    s.thickness = 0;
    warn(`第 ${s.id} 面缺少间隔 d，暂记为 0。`, lineNo);
  } else if (isNumberToken(dTok)) {
    s.thickness = parseNumber(dTok);
  } else {
    s.thickness = 0;
    s.thicknessVar = dTok.replace(/\s|\(|\)/g, "");
  }

  const restRoles = effectiveRoles.filter((r) => r !== "R" && r !== "d");
  let ndAccepted = false;
  let glassName = null;
  let nd = null;
  let vd = null;

  for (const tok of queue) {
    if (!isNumberToken(tok)) {
      const code = tok.match(GLASS_CODE_RE);
      if (GLASS_NAME_RE.test(tok) && !VAR_RE.test(tok)) glassName = tok;
      else if (code && nd == null) {
        nd = 1 + Number(code[1]) / 1000;
        vd = Number(code[2]) / 10;
        ndAccepted = true;
      }
      continue;
    }
    const v = parseNumber(tok);
    // 6 位玻璃代码（如 804466）
    const code = tok.match(GLASS_CODE_RE);
    if (code && nd == null && !(v >= 1.3 && v <= 2.4)) {
      nd = 1 + Number(code[1]) / 1000;
      vd = Number(code[2]) / 10;
      ndAccepted = true;
      continue;
    }
    while (restRoles.length) {
      const role = restRoles.shift();
      if (role === "glass") continue;
      if (role === "nd") {
        if (plausible.nd(v)) {
          nd = v;
          ndAccepted = true;
          break;
        }
        continue;
      }
      if (role === "vd") {
        if (ndAccepted && plausible.vd(v)) {
          vd = v;
          break;
        }
        continue;
      }
      if (role === "fullDia" && plausible.fullDia(v)) {
        if (roles) s.semiDiameter = v / 2;
        break;
      }
      if (role === "semiDia" && plausible.semiDia(v)) {
        if (roles) s.semiDiameter = v;
        break;
      }
    }
  }

  if (s.material.kind === "MIRROR") return;
  if (nd != null) {
    s.material = glassName
      ? { kind: "CATALOG", name: glassName.toUpperCase(), nd, vd }
      : { kind: "MODEL", nd, vd };
    if (vd == null) warn(`第 ${s.id} 面有折射率 ${nd} 但没有阿贝数，按 νd=50 处理。`, lineNo);
    if (vd == null) s.material.vd = 50;
  } else if (glassName) {
    const found = lookupGlass(glassName);
    if (found) {
      s.material = { kind: "CATALOG", name: found.name, nd: found.nd, vd: found.vd };
      warn(`第 ${s.id} 面仅有玻璃牌号 ${glassName}，已自动从内置库补全 nd=${found.nd}、νd=${found.vd}。`, lineNo, "info");
    } else {
      s.material = { kind: "CATALOG", name: glassName.toUpperCase(), nd: null, vd: null };
      warn(`第 ${s.id} 面只有玻璃牌号 ${glassName}，没有 nd/νd，近轴校验会把它当成空气。`, lineNo);
    }
  }
}

// ---------- 键值格式：r1 = 45.2  d1 = 3.2  n1 = 1.804  ν1 = 46.6 ----------

function parseKeyedTable(lines, warn) {
  const surfaces = [];
  const surfaceLines = [];
  let endLine = lines.length;
  const num = "([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?|Infinity)";
  const rRe = new RegExp(`\\br\\s*(\\d{1,3})\\s*(?:\\((?:STO|STOP|stop|絞り|光阑)\\)\\s*)?(\\*|\\(ASP\\)|ASP)?\\s*(?:\\((?:STO|STOP|stop|絞り|光阑)\\)\\s*)?=\\s*${num}`);
  const dRe = new RegExp(`\\bd\\s*(\\d{1,3})\\s*=\\s*(${num.slice(1, -1)}|[A-Za-z]\\w*)`);
  const nRe = new RegExp(`\\b(?:n|N|nd|Nd)\\s*\\d{0,3}\\s*=\\s*${num}`);
  const vRe = new RegExp(`(?:ν|υ|\\bv|\\bvd|\\bVd)\\s*\\d{0,3}\\s*=\\s*${num}`);
  let started = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const rm = line.match(rRe);
    if (!rm) {
      if (started && ASPH_SECTION_RE.test(line)) {
        endLine = i;
        break;
      }
      // d 单独占一行的情况（r 与 d 交错排版）
      const dm = line.match(dRe);
      if (dm && surfaces.length && surfaces.at(-1).id === dm[1]) {
        setThickness(surfaces.at(-1), dm[2]);
        const nm = line.match(nRe);
        const vm = line.match(vRe);
        if (nm) surfaces.at(-1).material = { kind: "MODEL", nd: Number(nm[1]), vd: vm ? Number(vm[1]) : 50 };
      }
      continue;
    }
    if (started && rm[1] === "1" && surfaces.length > 1) {
      endLine = i;
      break;
    }
    started = true;
    const s = createSurface({ id: rm[1], radius: parseNumber(rm[3]) });
    s.asphMarked = Boolean(rm[2]) || /非球面|\bASP\b/i.test(line);
    s.isStop = STOP_ANYWHERE_RE.test(line);
    const dm = line.match(dRe);
    if (dm) setThickness(s, dm[2]);
    const nm = line.match(nRe);
    const vm = line.match(vRe);
    if (nm) s.material = { kind: "MODEL", nd: Number(nm[1]), vd: vm ? Number(vm[1]) : 50 };
    surfaces.push(s);
    surfaceLines.push(i);
  }
  for (const s of surfaces) {
    if (s.thickness == null) {
      s.thickness = 0;
      warn(`第 ${s.id} 面缺少间隔 d，暂记为 0。`);
    }
  }
  return { surfaces, surfaceLines, endLine, objectDistance: null, truncated: null };
}

function setThickness(s, tok) {
  const v = parseNumber(tok);
  if (v != null) s.thickness = v;
  else {
    s.thickness = 0;
    s.thicknessVar = tok;
  }
}

// ---------- 非球面 ----------

const coefPower = (label, oldStyle) => {
  if (/^(K|k|κ|CONIC|Conic|conic|CC)$/.test(label)) return "K";
  const m = label.match(/^[Aa](\d{1,2})$/);
  if (m) return m[1];
  if (oldStyle) {
    const map = { A: "4", B: "6", C: "8", D: "10", E: "12", F: "14", G: "16", H: "18" };
    return map[label] ?? null;
  }
  return null;
};

const ASPH_HDR_WORD_RE = /^(面号|面番号|面編号|面序号|面|Surface|Surf\.?|S\.?No\.?|No\.?|系数|係数|非球面系数|Asph\.?)$/i;
const ASPH_SURF_CELL_RE = /^(?:第)?(?:S|s|R)?(\d{1,3})(?:\*|\(ASP\)|ASP|面)?$/;

function parseAspherics(lines, fromLine, warn) {
  const result = {};
  const put = (id, key, v) => {
    if (key == null || v == null) return;
    result[id] ??= {};
    result[id][key] = v;
  };

  // 是否为老式 A B C D 写法（没有出现 A4/A6 之类）
  const region = lines.slice(Math.max(0, fromLine - 1));
  const hasNumbered = region.some((l) => /\bA\s?\d{1,2}\b/.test(l));
  const oldStyle = !hasNumbered;

  let currentId = null;
  let rowHeader = null; // b 形式：["K","4","6",…]
  let transHeader = null; // c 形式：["4","5",…]

  for (let i = 0; i < region.length; i++) {
    const line = region[i];
    const tokens = tokenize(line);
    if (!tokens.length) continue;

    // (c) 转置表表头：面号 S4 S5 … / 面号 1 2 3 / 1* 2* 3* …
    const nonHdrTokens = tokens.filter((t) => !ASPH_HDR_WORD_RE.test(t));
    const ids = nonHdrTokens.map((t) => t.match(ASPH_SURF_CELL_RE));
    const hasHdrOrMarked =
      tokens.some((t) => ASPH_HDR_WORD_RE.test(t)) ||
      nonHdrTokens.some((t) => /^(?:S|第)\d|\*$|面$/i.test(t));
    if (nonHdrTokens.length >= 1 && ids.every(Boolean) && hasHdrOrMarked) {
      transHeader = ids.map((m) => m[1]);
      rowHeader = null;
      continue;
    }

    // (c) 转置表数据行：K 0 0 … / A4: 1e-5 2e-5 …（优先于键值形式，防止 A4: 后面多个数字被键值正则跳过）
    const leadCoef = tokens[0].replace(/[:=]$/, "");
    if (transHeader && COEF_LABEL_RE.test(leadCoef) && !tokens.slice(1).some((t) => /=/.test(t))) {
      const key = coefPower(leadCoef, oldStyle);
      const nums = tokens.slice(1).filter(isNumberToken).map(parseNumber);
      if (nums.length >= 1) {
        nums.forEach((v, j) => transHeader[j] && put(transHeader[j], key, v));
        continue;
      }
    }

    // (a) 键值形式
    const surfRef =
      line.match(/第\s*(\d{1,3})\s*面/) ||
      line.match(/\b(?:Surface|SURFACE|surface|面|S)\s*(?:No\.?)?\s*(\d{1,3})\b/) ||
      line.match(/^(\d{1,3})\s*\*?\s*(?:面)?\s*(?::|$|(?=\s+[Kk]\s*=))/);
    const kv = [...line.matchAll(/(?:^|\s)(K|k|κ|CONIC|Conic|CC|A\s?\d{1,2}|[A-H])\s*[:=]\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/g)];
    if (surfRef && !kv.length && !rowHeader && !transHeader) {
      currentId = surfRef[1];
      continue;
    }
    if (kv.length) {
      if (surfRef) currentId = surfRef[1];
      if (!currentId) continue;
      for (const m of kv) put(currentId, coefPower(m[1].replace(/\s/g, ""), oldStyle), parseNumber(m[2]));
      continue;
    }

    // (b) 行表表头：K A4 A6 …
    const labels = tokens.filter((t) => COEF_LABEL_RE.test(t));
    const nonLabel = tokens.filter((t) => !COEF_LABEL_RE.test(t) && !headerRoleOf(t) && !ASPH_HDR_WORD_RE.test(t));
    if (labels.length >= 2 && nonLabel.length === 0) {
      rowHeader = labels.map((l) => coefPower(l, oldStyle));
      transHeader = null;
      continue;
    }

    // (b) 行表数据行：4 0 -1.2e-5 … / 4面 / 第4面 / S4*
    if (rowHeader) {
      const idm = tokens[0].match(ASPH_SURF_CELL_RE);
      const nums = tokens.slice(1).filter(isNumberToken).map(parseNumber);
      if (idm && nums.length >= 1) {
        nums.forEach((v, j) => rowHeader[j] && put(idm[1], rowHeader[j], v));
        continue;
      }
    }
  }
  if (oldStyle && Object.keys(result).length) {
    warn("非球面系数使用 A/B/C/D 字母记法，已按 A=r⁴、B=r⁶、C=r⁸… 解释，请对照原文公式确认。", null, "info");
  }
  return result;
}

function applyAsphere(s, data) {
  const { K, ...rest } = data;
  if (K != null) s.conic = K;
  const powers = Object.keys(rest).map(Number);
  s.coeffs = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== 0 || true));
  s.type = powers.some((p) => p % 2 === 1) ? "ODDASPH" : "EVENASPH";
  if (!powers.length && K != null) s.type = "STANDARD";
}

// ---------- 可变间隔 ----------

function parseVariables(lines, sys, warn) {
  const vars = [...new Set(sys.surfaces.map((s) => s.thicknessVar).filter(Boolean))];
  if (!vars.length) return;
  const table = {};
  let positions = null;
  for (const line of lines) {
    const tokens = tokenize(line);
    if (!tokens.length) continue;
    if (/^(广角|廣角|広角|Wide|WIDE|W)$/.test(tokens[0]) || tokens.some((t) => /^(广角端|広角端|Wide|W)$/.test(t))) {
      const pos = tokens.filter((t) => /^(广角端?|中间焦距?|中間|长焦端?|望遠端?|広角端?|Wide|Middle|Mid|Tele|W|M|T|无限远|近距离|∞|INF)$/.test(t));
      if (pos.length >= 2) positions = pos;
    }
    for (const v of vars) {
      const key = v.replace(/\s|\(|\)/g, "");
      const lead = tokens[0].replace(/\s|\(|\)/g, "");
      if (lead.toLowerCase() === key.toLowerCase()) {
        const nums = tokens.slice(1).filter(isNumberToken).map(parseNumber);
        if (nums.length) table[v] = nums;
      }
    }
  }
  for (const s of sys.surfaces) {
    if (!s.thicknessVar) continue;
    const vals = table[s.thicknessVar];
    if (vals) s.thickness = vals[0];
    else warn(`第 ${s.id} 面的间隔是可变量 ${s.thicknessVar}，但没有找到它的取值，暂记为 0。`);
  }
  const n = Math.max(0, ...Object.values(table).map((a) => a.length));
  if (n > 1) {
    sys.zoom = {
      positions: positions && positions.length === n ? positions : Array.from({ length: n }, (_, i) => `Pos ${i + 1}`),
      variables: table,
    };
    warn(`检测到 ${n} 组可变间隔，当前使用第 1 组；导出 ZMX 时会生成多重结构。`, null, "info");
  }
}

// ---------- 规格 ----------

const NUM = "([+-]?\\d+(?:\\.\\d+)?)";
const SPEC_PATTERNS = {
  efl: [
    new RegExp(`(?:有效焦距|焦距|EFL|EFFL|Focal\\s*length|focal\\s*length|焦点距離)\\s*(?:f)?\\s*[=:为]?\\s*${NUM}`),
    new RegExp(`(?:^|[\\s(])f\\s*[=:]\\s*${NUM}`, "m"),
  ],
  fno: [new RegExp(`(?:Fno\\.?|FNO|F\\s*no\\.?|FNo|F/#|F数|F值|F-number|Fナンバー|F\\s*number)\\s*[=:]?\\s*${NUM}`, "i")],
  fov2: [new RegExp(`(?:2\\s*ω|2\\s*w|全视场角|全画角|FOV|视场角2ω)\\s*(?:\\(°\\)|\\(deg\\)|°)?\\s*[=:]?\\s*${NUM}`)],
  halfFov: [new RegExp(`(?<![2])\\s*(?:ω|半视场角|半画角|HFOV|half\\s*field\\s*angle)\\s*(?:\\(°\\)|\\(deg\\)|°)?\\s*[=:]?\\s*${NUM}`, "i")],
  imageHeight: [new RegExp(`(?:最大像高|像高|IH|Image\\s*height|Y'|Ymax|Y)\\s*[=:]\\s*${NUM}`)],
  bfl: [new RegExp(`(?:BFL|Bf|BF|后焦距?|バックフォーカス|back\\s*focal\\s*length)\\s*[=:]?\\s*${NUM}`, "i")],
  ttl: [new RegExp(`(?:TTL|TL|光学总长|系统总长|总长|全長|レンズ全長|total\\s*track)\\s*[=:]?\\s*${NUM}`, "i")],
};

function parseSpecs(text, sys) {
  const find = (pats) => {
    for (const re of pats) {
      const m = text.match(re);
      if (m) return Number(m[1]);
    }
    return null;
  };
  const spec = sys.patentSpec;
  spec.efl = find(SPEC_PATTERNS.efl);
  spec.fno = find(SPEC_PATTERNS.fno);
  const fov2 = find(SPEC_PATTERNS.fov2);
  spec.halfFov = fov2 != null ? fov2 / 2 : find(SPEC_PATTERNS.halfFov);
  spec.imageHeight = find(SPEC_PATTERNS.imageHeight);
  spec.bfl = find(SPEC_PATTERNS.bfl);
  spec.ttl = find(SPEC_PATTERNS.ttl);
}
