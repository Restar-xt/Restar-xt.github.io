// Markdown 表格与 CSV 导出（方便写博客/笔记或进 Excel）
import { isGlass } from "../lens/schema.mjs";

const fmtNum = (v) => {
  if (v === Infinity || v === -Infinity) return "∞";
  if (v == null || !Number.isFinite(v)) return "";
  return String(v);
};

export function toCsv(sys) {
  const header = ["Surface", "Stop", "Type", "Radius", "Thickness", "nd", "vd", "Glass", "SemiDia", "Conic"];
  const rows = [header.join(",")];
  for (const s of sys?.surfaces || []) {
    const mat = s.material || { kind: "AIR" };
    const row = [
      s.id,
      s.isStop ? "STO" : "",
      s.type,
      s.radius === Infinity ? "Infinity" : fmtNum(s.radius),
      fmtNum(s.thickness),
      isGlass(mat) ? fmtNum(mat.nd) : "",
      isGlass(mat) ? fmtNum(mat.vd) : "",
      mat.kind === "MIRROR" ? "MIRROR" : (mat.name || ""),
      fmtNum(s.semiDiameter),
      s.conic ? fmtNum(s.conic) : "",
    ];
    rows.push(row.map((c) => (String(c).includes(",") ? `"${c}"` : c)).join(","));
  }
  return `${rows.join("\n")}\n`;
}

export function toMarkdownTable(sys) {
  const lines = [
    "| Surf | Type | R (mm) | d (mm) | nd | νd | Glass / Note |",
    "| --- | --- | ---: | ---: | ---: | ---: | --- |",
  ];
  for (const s of sys?.surfaces || []) {
    const mat = s.material || { kind: "AIR" };
    const idLabel = `${s.id}${s.isStop ? " (STO)" : ""}${s.type !== "STANDARD" ? "*" : ""}`;
    const note = mat.kind === "MIRROR" ? "MIRROR" : (mat.name || (isGlass(mat) ? "Model" : "Air"));
    lines.push(
      `| ${idLabel} | ${s.type} | ${fmtNum(s.radius)} | ${fmtNum(s.thickness)} | ${isGlass(mat) ? fmtNum(mat.nd) : "—"} | ${isGlass(mat) ? fmtNum(mat.vd) : "—"} | ${note} |`,
    );
  }
  return `${lines.join("\n")}\n`;
}
