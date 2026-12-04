/**
 * Unified Global Filter Engine (G1 / G2 / E9)
 * All views derive read-only subsets from this single filter state.
 */

export function createDefaultFilterState() {
  return {
    yearRange: null, // [minYear, maxYear] or null
    eraId: null,
    architectures: [],
    surfaces: [],
    threads: [],
    threadPair: null, // [threadIdA, threadIdB] from C3 co-occurrence matrix
    spectrum: [],
    athermalMethods: [],
    applications: [],
    venueTypes: [],
    painPoints: [],
    keyword: "",
    keywordNorm: null,
    onlyReviewed: false,
    onlyOwnWork: false,
    parallelBrushIds: null, // Array of paper IDs when parallel brush is applied globally
  };
}

export function hasActiveFilters(f) {
  if (!f) return false;
  return Boolean(
    f.yearRange ||
    f.eraId ||
    f.architectures?.length ||
    f.surfaces?.length ||
    f.threads?.length ||
    (Array.isArray(f.threadPair) && f.threadPair.length === 2) ||
    f.spectrum?.length ||
    f.athermalMethods?.length ||
    f.applications?.length ||
    f.venueTypes?.length ||
    f.painPoints?.length ||
    (f.keyword && f.keyword.trim()) ||
    f.keywordNorm ||
    f.onlyOwnWork ||
    f.onlyReviewed ||
    (Array.isArray(f.parallelBrushIds) && f.parallelBrushIds.length > 0),
  );
}

/**
 * Filter papers according to global state.
 * @param {Array} papers
 * @param {Object} filterState
 * @param {Array} eras
 * @param {Object} opts { allowBenchmark?: boolean }
 */
export function filterPapers(papers, filterState = {}, eras = [], opts = {}) {
  const f = filterState || {};
  const allowBenchmark = opts.allowBenchmark ?? false;
  const era = f.eraId ? eras.find((e) => e.id === f.eraId) : null;
  const kw = (f.keyword || "").trim().toLowerCase();
  const brushSet =
    Array.isArray(f.parallelBrushIds) && f.parallelBrushIds.length > 0
      ? new Set(f.parallelBrushIds)
      : null;

  return papers.filter((p) => {
    if (!allowBenchmark && p.scope === "benchmark") return false;
    if (f.yearRange && (p.year < f.yearRange[0] || p.year > f.yearRange[1])) return false;
    if (era && (p.year < era.start || p.year > era.end)) return false;
    if (f.onlyReviewed && !["human-checked", "human-verified"].includes(p.reviewStatus))
      return false;
    if (f.onlyOwnWork && !p.isOwnWork) return false;
    if (f.architectures?.length && !f.architectures.includes(p.architecture)) return false;
    if (f.surfaces?.length && !f.surfaces.some((s) => p.surfaces?.includes(s))) return false;
    if (f.threads?.length && !f.threads.some((t) => p.threads?.includes(t))) return false;
    if (
      Array.isArray(f.threadPair) &&
      f.threadPair.length === 2 &&
      !f.threadPair.every((t) => p.threads?.includes(t))
    )
      return false;
    if (f.spectrum?.length && !f.spectrum.some((s) => p.spectrum?.includes(s))) return false;
    if (f.athermalMethods?.length && !f.athermalMethods.includes(p.specs?.athermalMethod))
      return false;
    if (f.applications?.length && !f.applications.some((a) => p.applications?.includes(a)))
      return false;
    if (f.venueTypes?.length && !f.venueTypes.includes(p.venueType)) return false;
    if (f.painPoints?.length && !f.painPoints.some((pp) => p.painPoints?.includes(pp)))
      return false;
    if (f.keywordNorm && !p.keywordsNorm?.includes(f.keywordNorm)) return false;
    if (brushSet && !brushSet.has(p.id)) return false;

    if (kw) {
      const hay = [
        p.title,
        p.titleZh,
        p.venue,
        p.venueNorm,
        p.doi,
        ...(p.authors || []).map((a) => a.name),
        ...(p.affiliations || []).map((a) => a.name),
        ...(p.keywords || []),
        typeof p.digest === "string" ? p.digest : p.digest?.zh,
        p.digest?.en,
        p.innovation?.zh,
        p.innovation?.en,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(kw)) return false;
    }

    return true;
  });
}

/** Restore retired/unknown view links to supported, non-empty views. */
export function resolveSurveyTabs(tab, evolution) {
  return {
    workbench: ["evolution", "optics", "themes", "bibliometrics", "papers"].includes(tab)
      ? tab
      : "evolution",
    evolution: ["scroll", "snapshot", "records"].includes(evolution) ? evolution : "scroll",
  };
}
