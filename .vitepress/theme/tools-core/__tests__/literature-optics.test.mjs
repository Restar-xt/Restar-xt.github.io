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

test("Research Gap Matrix: O=0 & E>=2 -> gap; O=0 & E<2 -> insufficient", () => {
  const papers = [
    // Row R1: 6 papers in C1, 0 in C2
    ...Array.from({ length: 6 }, (_, i) => ({ id: `a${i}`, architecture: "R1", spectrum: ["C1"] })),
    // Row R2: 2 papers in C1, 4 in C2
    ...Array.from({ length: 2 }, (_, i) => ({ id: `b${i}`, architecture: "R2", spectrum: ["C1"] })),
    ...Array.from({ length: 4 }, (_, i) => ({ id: `c${i}`, architecture: "R2", spectrum: ["C2"] })),
    // Row R3: 1 paper in C1, 0 in C2 -> E(R3,C2) = 1*4/13 = 0.31 < 2 -> insufficient
    { id: "d0", architecture: "R3", spectrum: ["C1"] },
  ];
  // Grand total = 13. For (R1, C2): row=6, col=4, E = 24/13 = 1.85 -> add 1 more C2 to R2 so E >= 2
  papers.push({ id: "c4", architecture: "R2", spectrum: ["C2"] });
  // Now grand=14, row(R1)=6, col(C2)=5 => E(R1,C2)=30/14 = 2.14 >= 2 => gap!
  // row(R3)=1, col(C2)=5 => E(R3,C2)=5/14 = 0.36 < 2 => insufficient!
  const res = computeResearchGapMatrix(papers, "architecture", "spectrum", ["R1", "R2", "R3"], ["C1", "C2"]);
  const cellR1C2 = res.cells.find((c) => c.rowId === "R1" && c.colId === "C2");
  const cellR3C2 = res.cells.find((c) => c.rowId === "R3" && c.colId === "C2");
  assert.equal(cellR1C2.status, "gap");
  assert.equal(cellR3C2.status, "insufficient");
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
