import test from "node:test";
import assert from "node:assert/strict";
import {
  computeAuthorEcosystem,
  computeBradfordZones,
  computeCallonStrategicDiagram,
  computeCorpusComposition,
  computeKleinbergBursts,
  computeLocalCitationMetrics,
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

test("Author ecosystem computes exact fractional sum, Price threshold, and modularity Q", () => {
  const papers = [
    { id: "p1", year: 2020, authors: [{ authorId: "a1", name: "A1" }, { authorId: "a2", name: "A2" }], affiliations: [{ normId: "u1", name: "U1", country: "CN" }] },
    { id: "p2", year: 2021, authors: [{ authorId: "a1", name: "A1" }, { authorId: "a2", name: "A2" }], affiliations: [{ normId: "u1", name: "U1", country: "CN" }, { normId: "u2", name: "U2", country: "US" }] },
    { id: "p3", year: 2022, authors: [{ authorId: "a1", name: "A1" }, { authorId: "a3", name: "A3" }], affiliations: [{ normId: "u1", name: "U1", country: "CN" }] },
    { id: "p4", year: 2023, authors: [{ authorId: "a1", name: "A1" }], affiliations: [{ normId: "u1", name: "U1", country: "CN" }] },
  ];
  const res = computeAuthorEcosystem(papers, "author", 10);
  assert.equal(res.totalFractional, 4);
  assert.equal(res.priceThreshold, 1.5); // 0.749 * sqrt(4) = 1.498 -> 1.5
  assert.equal(res.multiAuthorCount, 3);
  assert.equal(res.intlCollabCount, 1);
  assert.equal(res.countries.length, 2);
  assert.equal(typeof res.network.modularity, "number");
});

test("Local citation metrics compute LCS, lag histogram, half-life, and Price index", () => {
  const papers = [
    { id: "p1", year: 2010, title: "T1", authors: [{ name: "A" }] },
    { id: "p2", year: 2014, title: "T2", authors: [{ name: "B" }] },
    { id: "p3", year: 2018, title: "T3", authors: [{ name: "C" }] },
    { id: "p4", year: 2020, title: "T4", authors: [{ name: "D" }] },
  ];
  const edges = [
    ["p2", "p1"], // lag 4
    ["p3", "p1"], // lag 8
    ["p4", "p2"], // lag 6
    ["p4", "p3"], // lag 2
  ];
  const eras = [
    { id: "e1", name: { zh: "E1", en: "E1" }, start: 2005, end: 2015 },
    { id: "e2", name: { zh: "E2", en: "E2" }, start: 2016, end: 2025 },
  ];
  const res = computeLocalCitationMetrics(papers, edges, eras);
  assert.equal(res.totalEdges, 4);
  assert.equal(res.topCited[0].id, "p1");
  assert.equal(res.topCited[0].lcs, 2);
  assert.equal(res.halfLife, 5); // median of [2, 4, 6, 8]
  assert.equal(res.priceIndex, 50); // 2 of 4 <= 5 yr
  assert.ok(res.eraMatrix.length >= 2);
});

test("Corpus composition summarizes language × venueType and paperType × era", () => {
  const papers = [
    { id: "p1", year: 2010, language: "en", venueType: "journal", paperType: "design" },
    { id: "p2", year: 2012, language: "zh", venueType: "thesis", paperType: "design" },
    { id: "p3", year: 2022, language: "en", venueType: "conference", paperType: "algorithm" },
  ];
  const eras = [
    { id: "e1", name: { zh: "E1", en: "E1" }, start: 2006, end: 2015 },
    { id: "e2", name: { zh: "E2", en: "E2" }, start: 2016, end: 2026 },
  ];
  const res = computeCorpusComposition(papers, eras);
  assert.equal(res.langTotals.en, 2);
  assert.equal(res.langTotals.zh, 1);
  assert.equal(res.langByVenue.length, 3);
  assert.equal(res.paperTypeByEra[0].shares.design, 100);
  assert.equal(res.paperTypeByEra[1].shares.algorithm, 100);
});
