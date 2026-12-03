import { readFileSync } from "node:fs";
import { filterPapers } from "../literature/filters.mjs";
import { computeDerivedSpecs } from "../literature/schema.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  computePolarFovSectors,
  computeResearchGapMatrix,
  computeSpearmanMatrix,
} from "../literature/optics-analytics.mjs";
import { spearman } from "../literature/stats.mjs";

test("Polar tracks preserve source order and cap valid papers at twelve", () => {
  const papers = Array.from({ length: 14 }, (_, i) => ({
    id: String(i), specs: { thetaMin: 60, thetaMax: 120 },
  })).reverse();
  const polar = computePolarFovSectors([{ id: "missing" }, ...papers]);
  assert.equal(polar.totalValid, 14);
  assert.deepEqual(polar.tracks.map(t => t.paperId), papers.slice(0, 12).map(p => p.id));
  assert.equal(computePolarFovSectors(papers.slice(0, 1)).tracks.length, 1);
});

test("Research gaps require an empty cell, at least 30 papers and expectation ≥ 5", () => {
  const papers = Array.from({ length: 30 }, (_, i) => ({
    id: String(i), architecture: i < 15 ? "R1" : "R2", spectrum: [i < 15 ? "C1" : "C2"],
  }));
  function emptyCell(sample) {
    return computeResearchGapMatrix(sample, "architecture", "spectrum", ["R1","R2"], ["C1","C2"]).cells[1];
  }
  assert.equal(emptyCell(papers).status, "gap");
  assert.equal(emptyCell(papers.slice(1)).status, "insufficient");
  assert.equal(emptyCell([...papers.slice(0, 2), ...papers.slice(15), ...papers.slice(15)]).status, "insufficient");
});

test("Spearman correlation with ties and pairwise deletion of nulls", () => {
  const x = [1, 2, 2, 4, null, 5];
  const y = [10, 20, 20, 40, 99, 50];
  const { r, n } = spearman(x, y);
  assert.equal(n, 5);
  assert.equal(r, 1);

  const papers = [
    { id: "1", year: 2010, specs: { fullFov: 180, fno: 4.0 } },
    { id: "2", year: 2015, specs: { fullFov: 200, fno: 3.0 } },
    { id: "3", year: 2020, specs: { fullFov: 240, fno: 2.0 } },
  ];
  const mat = computeSpearmanMatrix(papers, ["fullFov", "fno"]);
  const cell = mat.cells.find((c) => c.metricX === "fullFov" && c.metricY === "fno");
  assert.equal(cell.r, -1);
  assert.equal(cell.reliable, false); // n=3 < 10
});


test("Every PAL matrix cell matches the intersection used by the paper list", () => {
  const { papers, meta } = JSON.parse(readFileSync(new URL("../../../../public/data/pal-index.json", import.meta.url)));
  const vocab = JSON.parse(readFileSync(new URL("../../../../public/data/pal-vocab.json", import.meta.url)));
  for (const [row, rows, col, cols] of [
    ["architecture", "architectures", "spectrum", "spectrum"],
    ["threads", "threads", "applications", "applications"],
    ["athermalMethod", "athermalMethods", "spectrum", "spectrum"],
  ]) {
    const { cells } = computeResearchGapMatrix(papers, row, col, vocab[rows].map(r => r.id), vocab[cols].map(c => c.id));
    for (const cell of cells) {
      const matches = filterPapers(papers, { [rows]: [cell.rowId], [cols]: [cell.colId] }, meta.eras);
      assert.equal(cell.observed, matches.length);
    }
  }
});

test("A forward channel may remove the central blind zone while leaving a blind ring", () => {
  const specs = computeDerivedSpecs({ thetaMin: 30, thetaMax: 90, frontChannel: { thetaMax: 10 }, ttl: 50, efl: 1 });
  assert.deepEqual(specs.coverage, [[0, 10], [30, 90]]);
  assert.equal(specs.blindZone, 0);
  assert.equal(specs.blindRingWidth, 20);
  assert.equal(specs.blindZoneFree, false);
  assert.equal(specs.compactness, undefined);
});
