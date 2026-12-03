import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createDefaultFilterState,
  filterPapers,
  hasActiveFilters,
  resolveSurveyTabs,
} from "../literature/filters.mjs";
import { computeFirstAppearances } from "../literature/evolution.mjs";
import {
  computeArchitectureBoxplot,
  computeSpearmanMatrix,
  computeTechSankey,
} from "../literature/optics-analytics.mjs";
import { validateCorpus } from "../../../../scripts/pal-validate.mjs";

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../../../../${name}`, import.meta.url), "utf8"));
const source = read("data-src/pal-literature.json");
const vocab = read("public/data/pal-vocab.json");
const index = read("public/data/pal-index.json");

test("Retired and unknown evolution URLs always resolve to a rendered view", () => {
  for (const value of [
    "phylogeny",
    "shifts",
    "adoption",
    "painpoints",
    "mainpath",
    "unknown",
    null,
  ]) {
    assert.equal(resolveSurveyTabs("evolution", value).evolution, "scroll");
  }
  assert.deepEqual(resolveSurveyTabs("bibliometrics", "records"), {
    workbench: "bibliometrics",
    evolution: "records",
  });
  assert.equal(resolveSurveyTabs("unknown", "snapshot").workbench, "evolution");
});

test("Review and surface filters compose and reset through global state", () => {
  const papers = [
    { id: "draft", reviewStatus: "ai-draft", surfaces: ["freeform"] },
    { id: "checked", reviewStatus: "human-checked", surfaces: ["freeform"] },
    { id: "verified", reviewStatus: "human-verified", surfaces: [] },
  ];
  const filters = { ...createDefaultFilterState(), onlyReviewed: true, surfaces: ["freeform"] };
  assert.equal(hasActiveFilters(filters), true);
  assert.deepEqual(
    filterPapers(papers, filters).map((p) => p.id),
    ["checked"],
  );
  assert.equal(hasActiveFilters(createDefaultFilterState()), false);
  assert.equal(filterPapers(papers, createDefaultFilterState()).length, 3);
});

test("First appearance retains early draft evidence and excludes review structure", () => {
  const events = computeFirstAppearances(
    [
      {
        id: "early",
        year: 1985,
        reviewStatus: "ai-draft",
        architecture: "single-monolithic",
        specs: {},
      },
      {
        id: "late",
        year: 2006,
        reviewStatus: "human-checked",
        architecture: "single-monolithic",
        specs: {},
      },
      { id: "book", year: 1980, architecture: "n/a", specs: {} },
    ],
    vocab,
  );
  assert.equal(events.find((e) => e.kind === "architecture").paperId, "early");
  assert.equal(
    events.some((e) => e.kind === "architecture" && e.key === "n/a"),
    false,
  );
});

test("Review/book structures do not enter boxplots or Sankey flows", () => {
  const papers = [
    {
      id: "book",
      year: 2022,
      architecture: "n/a",
      threads: [],
      applications: [],
      specs: { fno: 1 },
    },
  ];
  assert.deepEqual(computeArchitectureBoxplot(papers, "fno", vocab).groups, []);
  assert.deepEqual(computeTechSankey(papers, source.meta.eras).links, []);
});

test("Correlation reliability changes at twenty paired observations", () => {
  const papers = Array.from({ length: 20 }, (_, i) => ({
    id: String(i),
    specs: { fno: i + 1, ttl: 20 - i },
  }));
  const cell = (list) =>
    computeSpearmanMatrix(list, ["fno", "ttl"]).cells.find((c) => c.x === 0 && c.y === 1);
  assert.equal(cell(papers.slice(1)).reliable, false);
  assert.equal(cell(papers).reliable, true);
  assert.equal(cell(papers).r, -1);
});

test("Validation catches split SPIE channels and invalid structure combinations", () => {
  const corpus = structuredClone(source);
  const paper = corpus.papers.find((p) => p.venueNorm === "Proceedings of SPIE");
  paper.venueNorm = "Proc. of SPIE";
  assert.ok(validateCorpus(corpus, vocab).errors.some((e) => e.includes("SPIE proceedings")));
  paper.venueNorm = "Proceedings of SPIE";
  paper.architecture = "single-monolithic";
  paper.channel = "dual";
  paper.blockType = "multi-block";
  assert.ok(validateCorpus(corpus, vocab).errors.some((e) => e.includes("channel × blockType")));
  paper.paperType = "review";
  assert.ok(validateCorpus(corpus, vocab).errors.some((e) => e.includes("Review/book")));
});

test("Validation detects duplicate narrative phrases, author aliases and tag inflation", () => {
  const corpus = structuredClone(source);
  corpus.papers[0].digest = { zh: "重复的全景文献描述重复的全景文献描述" };
  corpus.papers[0].authors = [{ name: "Yun-han Huang", authorId: "first" }];
  corpus.papers[1].authors = [{ name: "YunHan Huang", authorId: "second" }];
  for (const p of corpus.papers) p.applications = ["space", "military", "robot"];
  const { warnings } = validateCorpus(corpus, vocab);
  assert.ok(warnings.some((w) => w.includes("Repeated consecutive phrase")));
  assert.ok(warnings.some((w) => w.includes("different authorIds")));
  assert.ok(warnings.some((w) => w.includes("label inflation")));
  assert.ok(warnings.some((w) => w.includes("no source provenance")));
});

test("Generated corpus preserves migration evidence and dynamic complete year", () => {
  assert.equal(index.meta.lastCompleteYear, new Date().getFullYear() - 1);
  assert.equal(vocab.threads.length, 11);
  const origin = computeFirstAppearances(index.papers, vocab).find(
    (e) => e.kind === "blockType" && e.key === "monolithic",
  );
  assert.equal(origin.year, 1985);
  assert.equal(origin.paperId, "greguss1985-the-tube-peeper");
  assert.equal(
    computeFirstAppearances(index.papers, vocab).some((e) => e.key === "unverified"),
    false,
  );
  assert.equal(
    vocab.paperTypes.some((t) => t.id === "patent"),
    false,
  );
  assert.deepEqual(validateCorpus(source, vocab), { errors: [], warnings: [] });
  assert.ok(
    source.papers.every((p) => p.classificationDraft && p.classificationStatus === "verified"),
  );
  assert.ok(source.papers.every((p) => p.review?.status === "human-checked"));
  for (const p of source.papers) {
    for (const app of p.applications.filter((a) => a !== "other")) {
      const evidence = p.tagsMeta.applications[app];
      assert.ok(evidence?.src && evidence.src.length > 0);
      assert.equal(evidence.status, "verified");
    }
    if (p.venueType === "book" || p.paperType === "review") assert.equal(p.architecture, "n/a");
  }
  assert.equal(source.papers.find((p) => p.id === "ian1994-panoramic-lens").paperType, "design");
});
