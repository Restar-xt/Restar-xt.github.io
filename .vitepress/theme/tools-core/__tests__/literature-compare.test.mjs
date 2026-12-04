import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createPinia, setActivePinia } from "pinia";
import {
  createDefaultFilterState,
  filterPapers,
  hasActiveFilters,
} from "../literature/filters.mjs";
import { coverTextColor, paperHref } from "../literature/venues.mjs";

const root = new URL("../../../../", import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL("public/data/pal-index.json", root), "utf8"));
const vocab = JSON.parse(fs.readFileSync(new URL("public/data/pal-vocab.json", root), "utf8"));
// Exercise the real Pinia store outside Vite; replace only Vite's alias/base adapter.
const source = fs
  .readFileSync(new URL("../../store/palSurvey.mjs", import.meta.url), "utf8")
  .replace('from "pinia"', `from ${JSON.stringify(import.meta.resolve("pinia"))}`)
  .replace('import { withBase } from "vitepress";', "const withBase = value => value;")
  .replace(
    '"@/tools-core/literature/filters.mjs"',
    JSON.stringify(new URL("../literature/filters.mjs", import.meta.url).href),
  );
const { usePalSurveyStore, MAX_SELECTED, paperTitle } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);

function setup(t, query = "") {
  setActivePinia(createPinia());
  const store = usePalSurveyStore();
  store.papers = structuredClone(index.papers);
  store.meta = structuredClone(index.meta);
  store.vocab = vocab;
  const calls = [];
  const location = new URL(`https://example.test/pal-survey${query}`);
  const apply = (kind, state, title, url) => {
    location.href = String(url);
    calls.push(kind);
  };
  globalThis.window = {
    location,
    history: {
      state: {},
      replaceState: (...args) => apply("replace", ...args),
      pushState: (...args) => apply("push", ...args),
    },
  };
  t.after(() => {
    delete globalThis.window;
  });
  return { store, calls, location };
}

test("All 75 papers including reviews/books remain comparable under global filters", (t) => {
  const { store } = setup(t);
  assert.equal(store.comparablePapers.length, 75);
  const selected = store.papers.find((p) => p.paperType === "review");
  store.toggleSelected(selected.id);
  store.changeFilters({ keyword: "no-such-paper-unique-token" });
  assert.equal(store.filteredPapers.length, 0);
  assert.equal(store.comparablePapers.length, 75);
  assert.deepEqual(
    store.selectedOpticsPapers.map((p) => p.id),
    [selected.id],
  );
  assert.equal(paperTitle({ title: "Original title" }, false), "Original title");
});

test("Empty and legacy brush URLs never erase the corpus; reset removes brush state", (t) => {
  const { store, location } = setup(t, "?brush=[]&replay=1990&low=true&keep=value");
  store.restoreFromUrl();
  assert.equal(store.filters.parallelBrushIds, null);
  assert.equal(store.filteredPapers.length, 75);
  store.syncToUrl();
  for (const key of ["brush", "replay", "low", "tab", "evo", "sort"])
    assert.equal(location.searchParams.has(key), false);
  assert.equal(location.searchParams.get("keep"), "value");
  const emptyBrush = { ...createDefaultFilterState(), parallelBrushIds: [] };
  assert.equal(filterPapers(index.papers, emptyBrush).length, 75);
  assert.equal(hasActiveFilters(emptyBrush), false);
  store.changeFilters({ parallelBrushIds: [store.papers[0].id] });
  assert.equal(store.filteredPapers.length, 1);
  store.changeFilters({ parallelBrushIds: [] });
  assert.equal(store.filters.parallelBrushIds, null);
  assert.equal(location.searchParams.has("brush"), false);
});

test("Optics brush stays local until explicitly applied and reset clears it", (t) => {
  const { store } = setup(t);
  store.localBrushIds = [store.papers[0].id];
  assert.equal(store.opticsPapers.length, 1);
  assert.equal(store.filteredPapers.length, 75);
  store.changeFilters({ parallelBrushIds: store.localBrushIds });
  assert.equal(store.filteredPapers.length, 1);
  store.resetFilters();
  assert.equal(store.localBrushIds, null);
  assert.equal(store.filteredPapers.length, 75);
});

test("Selection limit gives feedback, accepts removal, and preset replacement is undoable", (t) => {
  const { store } = setup(t);
  const ids = store.papers.slice(0, MAX_SELECTED).map((p) => p.id);
  store.setSelected(ids);
  store.toggleSelected(store.papers[MAX_SELECTED].id);
  assert.equal(store.selectedIds.length, MAX_SELECTED);
  assert.match(store.notice, /full/);
  store.fillTopFovSelection();
  assert.ok(store.selectedIds.length <= 5);
  store.undoSelection();
  assert.deepEqual([...store.selectedIds], ids);
  store.toggleSelected(ids[0]);
  assert.equal(store.selectedIds.length, MAX_SELECTED - 1);
});

test("Tab history pushes while filters replace, and restoration resets default sort", (t) => {
  const { store, calls, location } = setup(t);
  store.activeWorkbenchTab = "papers";
  store.sortBy = "venue";
  store.syncToUrl(true);
  store.changeFilters({ keyword: "Optics" });
  assert.deepEqual(calls, ["push", "replace"]);
  location.href = "https://example.test/pal-survey";
  store.restoreFromUrl();
  assert.equal(store.sortBy, "year-desc");
  assert.equal(store.activeWorkbenchTab, "evolution");
});

test("All papers map to a source; local artwork stays within the request budget", (t) => {
  const { store } = setup(t);
  let bytes = 0;
  for (const venue of vocab.venues) {
    assert.ok(venue.abbr && venue.bg);
    if (!venue.image) continue;
    const size = fs.statSync(new URL(`public${venue.image}`, root)).size;
    assert.ok(size <= 30 * 1024);
    bytes += size;
  }
  assert.ok(bytes <= 300 * 1024);
  for (const paper of store.papers) assert.ok(store.venueOf(paper).id);
  assert.equal(
    paperHref({ patentNo: "US12066604B2" }),
    "https://patents.google.com/patent/US12066604B2/en",
  );
  assert.equal(paperHref({ url: "javascript:alert(1)" }), "");
  assert.equal(coverTextColor("#ffffff"), "#000000");
  assert.equal(coverTextColor("#000000"), "#ffffff");
});
