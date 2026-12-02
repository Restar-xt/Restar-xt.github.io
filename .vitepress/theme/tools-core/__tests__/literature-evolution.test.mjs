import test from "node:test";
import assert from "node:assert/strict";
import { computeDerivedSpecs } from "../literature/schema.mjs";
import {
  computeAdoptionCurves,
  computeFirstAppearances,
  computeMainPathSpc,
  computeMetricRecordEvolution,
} from "../literature/evolution.mjs";
import { jensenShannonDivergence } from "../literature/stats.mjs";

test("Derived optical specs: standard PAL & dual-channel blind-zone-free", () => {
  const std = computeDerivedSpecs({ thetaMin: 35, thetaMax: 110, ttl: 42, imageHeight: 4.8, tempMin: -40, tempMax: 80 });
  assert.equal(std.blindZone, 70);
  assert.equal(std.verticalFov, 75);
  assert.equal(std.fullFov, 220);
  assert.equal(std.tempRange, 120);
  assert.equal(std.compactness, 8.75);
  assert.equal(std.compactnessFormula, "ttl/imageHeight");

  const dual = computeDerivedSpecs({ thetaMin: 35, thetaMax: 110, frontChannel: { thetaMax: 38 } });
  assert.equal(dual.blindZone, 0);
  assert.equal(dual.fullFov, 220);
});

test("Record evolution: min (fno) and max (fullFov), same-year tie, missing values skipped", () => {
  const papers = [
    { id: "p1", year: 2000, specs: { fno: 3.5, fullFov: 180 } },
    { id: "p2", year: 2005, specs: { fno: 2.8, fullFov: 200 } },
    { id: "p3", year: 2005, specs: { fno: 2.2, fullFov: 190 } },
    { id: "p4", year: 2010, specs: {} },
    { id: "p5", year: 2015, specs: { fno: 2.5, fullFov: 240 } },
    { id: "p6", year: 2020, specs: { fno: 1.4, fullFov: 220 } },
  ];

  const fnoEvo = computeMetricRecordEvolution(papers, "fno");
  assert.deepEqual(
    fnoEvo.records.map((r) => [r.year, r.newValue, r.paperId]),
    [
      [2000, 3.5, "p1"],
      [2005, 2.2, "p3"],
      [2020, 1.4, "p6"],
    ],
  );

  const fovEvo = computeMetricRecordEvolution(papers, "fullFov");
  assert.deepEqual(
    fovEvo.records.map((r) => [r.year, r.newValue, r.paperId]),
    [
      [2000, 180, "p1"],
      [2005, 200, "p2"],
      [2015, 240, "p5"],
    ],
  );
});

test("Adoption curve: years with total < 3 are omitted (null), multi-label counted accurately", () => {
  const papers = [
    { id: "a", year: 2010, threads: ["athermal"] },
    { id: "b", year: 2010, threads: ["freeform"] },
    { id: "c", year: 2011, threads: ["athermal", "freeform"] },
    { id: "d", year: 2011, threads: ["athermal"] },
    { id: "e", year: 2011, threads: ["freeform"] },
  ];
  const res = computeAdoptionCurves(papers, ["athermal", "freeform"], 3);
  assert.deepEqual(res.years, [2010, 2011]);
  assert.equal(res.series[0].rawShare[0], null); // 2010 has n=2 < 3
  assert.equal(res.series[0].rawShare[1], 66.67); // 2/3 in 2011
  assert.equal(res.series[1].rawShare[1], 66.67); // 2/3 in 2011
});

test("First appearance: deterministic tie-breaking by onlineDate then id", () => {
  const papers = [
    { id: "b-2010", year: 2010, onlineDate: "2010-05-01", architecture: "pal-freeform", threads: ["freeform"], spectrum: ["vis"], specs: {} },
    { id: "a-2010", year: 2010, onlineDate: "2010-03-01", architecture: "pal-freeform", threads: ["freeform"], spectrum: ["vis"], specs: {} },
  ];
  const evs = computeFirstAppearances(papers, { architectures: [], threads: [], spectrum: [], recordThresholds: [] });
  const archEv = evs.find((e) => e.kind === "architecture" && e.key === "pal-freeform");
  assert.equal(archEv.paperId, "a-2010");
});

test("Jensen-Shannon divergence: identical = 0, disjoint = 1 (base 2)", () => {
  assert.equal(jensenShannonDivergence({ a: 2, b: 3 }, { a: 4, b: 6 }, 2), 0);
  assert.ok(Math.abs(jensenShannonDivergence({ a: 1 }, { b: 1 }, 2) - 1) < 1e-9);
});

test("Main Path SPC on 5-node hand-calculated DAG", () => {
  // DAG (forward knowledge flow cited -> citing):
  // A -> B, A -> C, B -> D, C -> D, D -> E, B -> E
  // Paths from A to E: A-B-D-E, A-C-D-E, A-B-E (total 3 paths)
  // SPC(A->B) = 1*2 = 2, SPC(A->C) = 1*1 = 1, SPC(B->D) = 1*1 = 1, SPC(C->D) = 1*1 = 1, SPC(D->E) = 2*1 = 2, SPC(B->E) = 1*1 = 1
  // Highest-weight path: A -> B -> D -> E (2 + 1 + 2 = 5)
  const nodes = ["A", "B", "C", "D", "E"];
  const citationEdges = [
    ["B", "A"],
    ["C", "A"],
    ["D", "B"],
    ["D", "C"],
    ["E", "D"],
    ["E", "B"],
  ];
  const res = computeMainPathSpc(nodes, citationEdges, { minEdges: 3 });
  assert.equal(res.degraded, false);
  assert.deepEqual(res.mainPath, ["A", "B", "D", "E"]);
  const spcAB = res.spcEdges.find((e) => e.source === "A" && e.target === "B").spc;
  const spcDE = res.spcEdges.find((e) => e.source === "D" && e.target === "E").spc;
  assert.equal(spcAB, 2);
  assert.equal(spcDE, 2);
});
