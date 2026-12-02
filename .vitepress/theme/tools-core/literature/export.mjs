/**
 * Academic Export Utilities: LaTeX (booktabs), Markdown, CSV, BibTeX (D1 / E2 / G10)
 * Pure JS, zero DOM/Vue dependencies.
 */

export function escapeLatex(str) {
  if (str == null || str === "") return "—";
  return String(str)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([%&_#${}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

/**
 * Build a LaTeX booktabs table from headers and rows.
 */
export function toLatexTable({ headers, rows, caption = "", label = "tab:pal-survey", align = null }) {
  const colSpec = align || ("l" + "c".repeat(Math.max(0, headers.length - 1)));
  const lines = [
    "\\begin{table}[htbp]",
    "\\centering",
    ...(caption ? [`\\caption{${escapeLatex(caption)}}`] : []),
    ...(label ? [`\\label{${label}}`] : []),
    `\\begin{tabular}{${colSpec}}`,
    "\\toprule",
    headers.map((h) => `\\textbf{${escapeLatex(h)}}`).join(" & ") + " \\\\",
    "\\midrule",
    ...rows.map((r) => r.map((cell) => escapeLatex(cell)).join(" & ") + " \\\\"),
    "\\bottomrule",
    "\\end{tabular}",
    "\\end{table}",
  ];
  return lines.join("\n");
}

/**
 * Build a GitHub-Flavored Markdown table.
 */
export function toMarkdownTable({ headers, rows }) {
  const esc = (v) => (v == null || v === "" ? "—" : String(v).replace(/\|/g, "\\|").replace(/\n/g, " "));
  const head = "| " + headers.map(esc).join(" | ") + " |";
  const sep = "| " + headers.map(() => "---").join(" | ") + " |";
  const body = rows.map((r) => "| " + r.map(esc).join(" | ") + " |");
  return [head, sep, ...body].join("\n");
}

/**
 * Build RFC-4180 CSV string (with UTF-8 BOM option for Excel).
 */
export function toCsv({ headers, rows, bom = false }) {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  return (bom ? "\uFEFF" : "") + lines.join("\n");
}

/**
 * Export one paper or an array of papers to BibTeX.
 */
export function paperToBibtex(p) {
  const typeMap = {
    journal: "article",
    conference: "inproceedings",
    thesis: "phdthesis",
    book: "book",
    patent: "misc",
    preprint: "misc",
  };
  const entryType = typeMap[p.venueType] || "article";
  const citeKey = (p.id || "pal_paper").replace(/[^a-zA-Z0-9_-]/g, "_");
  const authors = (p.authors || []).map((a) => a.name).join(" and ") || "Unknown";
  const venueField =
    entryType === "article"
      ? "journal"
      : entryType === "inproceedings"
        ? "booktitle"
        : entryType === "phdthesis"
          ? "school"
          : "howpublished";

  const fields = [
    `  title     = {${p.title || ""}}`,
    `  author    = {${authors}}`,
    `  ${venueField.padEnd(9)} = {${p.venue || p.venueNorm || ""}}`,
    `  year      = {${p.year || ""}}`,
  ];
  if (p.doi) fields.push(`  doi       = {${p.doi}}`);
  if (p.url && !p.doi) fields.push(`  url       = {${p.url}}`);
  if (p.patentNo) fields.push(`  note      = {Patent ${p.patentNo}}`);

  return `@${entryType}{${citeKey},\n${fields.join(",\n")}\n}`;
}

export function papersToBibtex(papers) {
  return papers.map(paperToBibtex).join("\n\n");
}

/**
 * Build comparison table rows/headers for selected papers (D1).
 */
export function buildCompareTableData(papers, lang = "zh") {
  const isEn = lang === "en";
  const headers = isEn
    ? ["Paper", "Year", "Architecture", "Full FOV (°)", "Blind Zone (°)", "F/#", "TTL (mm)", "Elements", "Distortion (%)", "ΔT (°C)"]
    : ["文献", "年份", "结构流派", "全视场 (°)", "盲区 (°)", "F/#", "总长 (mm)", "镜片数", "畸变 (%)", "温宽 (°C)"];

  const rows = papers.map((p) => {
    const sp = p.specs || {};
    const shortName = `${p.authors?.[0]?.name || "Anon."} (${p.year})`;
    return [
      shortName,
      p.year,
      p.architecture,
      sp.fullFov ?? "—",
      sp.blindZone ?? "—",
      sp.fno ?? "—",
      sp.ttl ?? "—",
      sp.elementCount ?? "—",
      sp.distortion ?? "—",
      sp.tempRange ?? "—",
    ];
  });
  return { headers, rows };
}
