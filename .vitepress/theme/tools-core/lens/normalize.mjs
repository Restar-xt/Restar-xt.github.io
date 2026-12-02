// 文本归一化：把从专利 PDF / 网页 / OCR 复制出来的乱格式统一成便于解析的形式
// 纯函数，无依赖，可在 Node 与浏览器中运行

const FULLWIDTH_RE = /[！-～]/g;

/** 全角 ASCII → 半角 */
export const toHalfWidth = (s) =>
  s.replace(FULLWIDTH_RE, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)).replace(/　/g, " ");

const SUPERSCRIPT = { "⁻": "-", "⁺": "+", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };

/**
 * 归一化整段文本
 * - 各种减号/破折号 → "-"
 * - ∞ / INF / Infinity / 平面 / PLANO / FLAT → "Infinity"（仅作为独立 token 时）
 * - 科学计数法：×10^-5、×10⁻⁵、x10-5、E-05、e-5、D-05 → e-5
 * - 全角 → 半角，制表符/多空格保留为单空格分隔
 */
export function normalizeText(input) {
  if (!input) return "";
  let s = toHalfWidth(String(input));
  s = s.replace(/\r\n?/g, "\n");
  // 各种减号
  s = s.replace(/[−‒–—―﹣－]/g, "-");
  // 上标数字
  s = s.replace(/[⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => SUPERSCRIPT[ch]);
  // 乘号写法的科学计数法：1.23×10^-5 / 1.23 x 10-5 / 1.23*10^(-5)
  // （× / · 是明确的乘号；x、X、* 容易与面号“4*”等混淆，必须紧跟 10^ 或 10± 才认）
  const sci = (_, m, e) => `${m}e${e.replace(/[ \t]+/g, "")}`;
  s = s.replace(/(\d(?:[\d.]*\d)?)[ \t]*[×·][ \t]*10[ \t]*\^?[ \t]*(?:\([ \t]*([+-]?[ \t]*\d{1,3})[ \t]*\)|([+-]?[ \t]*\d{1,3}))/g, (_, m, e1, e2) => sci(_, m, e1 ?? e2));
  s = s.replace(/(\d(?:[\d.]*\d)?)[ \t]*[xX*][ \t]*10(?:\^[ \t]*\(?[ \t]*|\(?[ \t]*(?=[+-]))([+-]?\d{1,3})(?:[ \t]*\))?/g, sci);
  // Fortran 风格 D 指数：1.23D-05
  s = s.replace(/(\d)[dD]([+-]\d{1,3})\b/g, "$1e$2");
  // E 指数统一小写并去掉空格：1.23 E - 05
  s = s.replace(/(\d)[ \t]*[eE][ \t]*([+-])[ \t]*(\d{1,3})\b/g, "$1e$2$3");
  // 无穷大
  s = s.replace(/[∞]/g, " Infinity ");
  s = s.replace(/(^|[\s|,;])(INF|Inf|inf|INFINITY|infinity|PLANO|Plano|plano|FLAT|Flat|平面)(?=$|[\s|,;])/g, "$1Infinity");
  // 中文/日文逗号、竖线分隔符 → 空格
  s = s.replace(/[|｜,，;；\t]/g, " ");
  // 去掉千分位以外的多余空白
  s = s
    .split("\n")
    .map((line) => line.replace(/[  ]+/g, " ").trim())
    .join("\n");
  return s;
}

/** 解析单个数值 token，支持 Infinity，失败返回 null */
export function parseNumber(tok) {
  if (tok == null) return null;
  const t = String(tok).trim().replace(/^\(|\)$/g, "");
  if (/^[+-]?Infinity$/.test(t)) return t.startsWith("-") ? -Infinity : Infinity;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

export const isNumberToken = (tok) => parseNumber(tok) !== null;
