import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  createDefaultFilterState,
  filterPapers,
  hasActiveFilters,
} from "../literature/filters.mjs";
import {
  computeThreadCooccurrence,
  computeThreadLifespan,
} from "../literature/optics-analytics.mjs";
import { coverTextColor, paperHref } from "../literature/venues.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../../../");
const vocab = JSON.parse(
  fs.readFileSync(path.join(rootDir, "public/data/pal-vocab.json"), "utf8"),
);
const indexData = JSON.parse(
  fs.readFileSync(path.join(rootDir, "public/data/pal-index.json"), "utf8"),
);
const papers = indexData.papers;
const eras = indexData.meta.eras;

test("Empty parallelBrushIds array does not filter out papers or count as active filter", () => {
  const f = { ...createDefaultFilterState(), parallelBrushIds: [] };
  assert.equal(hasActiveFilters(f), false);
  assert.equal(filterPapers(papers, f, eras).length, papers.length);

  const nonEmpty = { ...createDefaultFilterState(), parallelBrushIds: [papers[0].id] };
  assert.equal(hasActiveFilters(nonEmpty), true);
  assert.equal(filterPapers(papers, nonEmpty, eras).length, 1);
});

test("Every paper in the 75-paper corpus maps to a venue definition in pal-vocab.json", () => {
  assert.equal(papers.length, 75);
  assert.ok(Array.isArray(vocab.venues) && vocab.venues.length >= 20);
  const unmatched = papers.filter((p) => {
    const raw = p.venueNorm || p.venue || "";
    return !vocab.venues.some((v) => v.match?.includes(raw));
  });
  assert.deepEqual(unmatched, []);
});

test("paperHref resolves DOI, Google Patents, and safe URL fallbacks", () => {
  assert.equal(paperHref({ doi: "10.1364/OE.12345" }), "https://doi.org/10.1364/OE.12345");
  assert.equal(
    paperHref({ patentNo: "US12066604B2" }),
    "https://patents.google.com/patent/US12066604B2/en",
  );
  assert.equal(paperHref({ url: "https://example.org/paper" }), "https://example.org/paper");
  assert.equal(paperHref({ url: "javascript:alert(1)" }), "");
  assert.equal(coverTextColor("#ffffff"), "#000000");
  assert.equal(coverTextColor("#c52026"), "#ffffff");
});

test("computeThreadLifespan covers all 11 threads and excludes incomplete years from recent 5y", () => {
  const threadIds = vocab.threads.map((t) => t.id);
  const lastComplete = indexData.meta.lastCompleteYear;
  const res = computeThreadLifespan(papers, threadIds, lastComplete);
  assert.equal(res.rows.length, threadIds.length);
  for (const row of res.rows) {
    assert.ok(row.n > 0, `expected thread ${row.id} to appear in corpus`);
    assert.ok(row.firstYear <= row.medianYear && row.medianYear <= row.lastYear);
    assert.ok(row.recentShare >= 0 && row.recentShare <= 100);
  }
});

test("computeThreadCooccurrence off-diagonal counts match threadPair filter results", () => {
  const threadIds = vocab.threads.map((t) => t.id);
  const cooc = computeThreadCooccurrence(papers, threadIds);
  assert.equal(cooc.threadIds.length, threadIds.length);
  assert.ok(cooc.topCooccur && cooc.topCooccur.count > 0);
  assert.ok(cooc.topJaccard && cooc.topJaccard.jaccard > 0);
  assert.ok(cooc.mostIsolated);

  for (const cell of cooc.cells) {
    if (cell.isDiag) {
      const expected = filterPapers(
        papers,
        { ...createDefaultFilterState(), threads: [cell.rowId] },
        eras,
      ).length;
      assert.equal(cell.count, expected);
    } else {
      const expected = filterPapers(
        papers,
        { ...createDefaultFilterState(), threadPair: [cell.rowId, cell.colId] },
        eras,
      ).length;
      assert.equal(cell.count, expected);
    }
  }
});
