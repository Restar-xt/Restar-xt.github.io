import test from "node:test";
import assert from "node:assert/strict";
import {
  computeBradfordZones,
  computeCallonStrategicDiagram,
  computeKleinbergBursts,
} from "../literature/bibliometrics.mjs";

test("Bradford 3-zone partitioning by equal 1/3 cumulative papers", () => {
  // 9 journal papers: V1=3 (core), V2=2, V3=1 (related), V4=1, V5=1, V6=1 (peripheral)
  const mk = (venue, n) =>
    Array.from({ length: n }, (_, i) => ({ id: `${venue}-${i}`, venue, venueNorm: venue, venueType: "journal", year: 2020 }));
  const papers = [
    ...mk("Optics Express", 3),
    ...mk("Applied Optics", 2),
    ...mk("Optical Engineering", 1),
    ...mk("Optics Letters", 1),
    ...mk("Optics Comm.", 1),
    ...mk("Acta Optica", 1),
    { id: "th1", venue: "ZJU Thesis", venueNorm: "ZJU", venueType: "thesis", year: 2020 },
  ];
  const res = computeBradfordZones(papers);
  assert.equal(res.totalEligible, 9);
  assert.equal(res.venues[0].zone, "core");
  assert.equal(res.venues[1].zone, "related");
  assert.equal(res.venues[2].zone, "related");
  assert.equal(res.venues[3].zone, "peripheral");
  assert.equal(res.zones.core, 1);
  assert.equal(res.zones.related, 2);
  assert.equal(res.zones.peripheral, 3);
});

test("Kleinberg 2-state burst detection identifies burst start and end years", () => {
  const papers = [];
  // 2010-2019: 5 papers per year; keyword "freeform" bursts strongly in 2016-2018
  for (let y = 2010; y <= 2019; y++) {
    for (let i = 0; i < 5; i++) {
      const kws = ["classic"];
      if (y >= 2016 && y <= 2018 && i < 4) kws.push("freeform");
      papers.push({ id: `p-${y}-${i}`, year: y, keywordsNorm: kws });
    }
  }
  const res = computeKleinbergBursts(papers, { s: 2.0, gamma: 1.0, minFreq: 3 });
  const ff = res.bursts.find((b) => b.keyword === "freeform");
  assert.ok(ff, "Expected freeform burst to be detected");
  assert.equal(ff.startYear, 2016);
  assert.equal(ff.endYear, 2018);
  assert.ok(ff.strength > 0);
});

test("Callon strategic diagram computes centrality & density for 2 distinct clusters", () => {
  const papers = [
    // Cluster 1: a, b, c co-occur tightly (4 papers)
    { id: "c1", year: 2020, keywordsNorm: ["a", "b", "c"] },
    { id: "c2", year: 2020, keywordsNorm: ["a", "b", "c"] },
    { id: "c3", year: 2021, keywordsNorm: ["a", "b", "c"] },
    { id: "c4", year: 2021, keywordsNorm: ["a", "b", "c"] },
    // Cluster 2: x, y, z co-occur tightly (4 papers)
    { id: "d1", year: 2020, keywordsNorm: ["x", "y", "z"] },
    { id: "d2", year: 2020, keywordsNorm: ["x", "y", "z"] },
    { id: "d3", year: 2021, keywordsNorm: ["x", "y", "z"] },
    { id: "d4", year: 2021, keywordsNorm: ["x", "y", "z"] },
    // Weak bridge between a and x
    { id: "br", year: 2022, keywordsNorm: ["a", "x"] },
  ];
  const res = computeCallonStrategicDiagram(papers, { minFreq: 2, minClusterSize: 3 });
  assert.equal(res.clusters.length, 2);
  for (const cl of res.clusters) {
    assert.equal(cl.size, 3);
    assert.ok(cl.density > 50);
    assert.ok(cl.centrality > 0);
  }
});
