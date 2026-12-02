import test from "node:test";
import assert from "node:assert/strict";
import {
  escapeLatex,
  paperToBibtex,
  toCsv,
  toLatexTable,
  toMarkdownTable,
} from "../literature/export.mjs";

test("LaTeX special characters escaping & booktabs generation", () => {
  assert.equal(escapeLatex("100% F/# & a_b #1"), "100\\% F/\\# \\& a\\_b \\#1");
  const tex = toLatexTable({
    headers: ["Paper", "F/#", "Dist. (%)"],
    rows: [["Zhang_2026", "2.5", "1.8%"]],
    caption: "PAL Comparison & Summary",
  });
  assert.ok(tex.includes("\\toprule"));
  assert.ok(tex.includes("\\midrule"));
  assert.ok(tex.includes("\\bottomrule"));
  assert.ok(tex.includes("Zhang\\_2026"));
  assert.ok(tex.includes("1.8\\%"));
});

test("Markdown table alignment & null fallback", () => {
  const md = toMarkdownTable({
    headers: ["A", "B"],
    rows: [["x", null]],
  });
  assert.equal(md, "| A | B |\n| --- | --- |\n| x | — |");
});

test("CSV escaping and BibTeX generation", () => {
  const csv = toCsv({ headers: ["Title", "Year"], rows: [['PAL, "Wide"', 2026]] });
  assert.ok(csv.includes('"PAL, ""Wide""",2026'));

  const bib = paperToBibtex({
    id: "zhang2026-pal",
    title: "Broadband PAL",
    authors: [{ name: "Xiaotong Zhang" }, { name: "Jian Bai" }],
    venue: "SPIE Photonics Asia",
    venueType: "conference",
    year: 2026,
    doi: "10.1117/12.example",
  });
  assert.ok(bib.startsWith("@inproceedings{zhang2026-pal,"));
  assert.ok(bib.includes("author    = {Xiaotong Zhang and Jian Bai}"));
  assert.ok(bib.includes("doi       = {10.1117/12.example}"));
});
