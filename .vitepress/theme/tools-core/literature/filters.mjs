/**
 * Unified Global Filter Engine (G1 / G2 / E9)
 * All views derive read-only subsets from this single filter state.
 */

export function createDefaultFilterState() {
  return {
    yearRange: null, // [minYear, maxYear] or null
    timeReplayYear: null, // E9: upper bound year when replaying
    eraId: null,
    architectures: [],
    surfaces: [],
    threads: [],
    spectrum: [],
    athermalMethods: [],
    applications: [],
    venueTypes: [],
    painPoints: [],
    keyword: "",
    keywordNorm: null,
    onlyReviewed: false,
    onlyOwnWork: false,
    includeBenchmark: false,
    includeLowConfidence: false,
    parallelBrushIds: null, // Set or Array of paper IDs from B5 parallel coordinates
  };
}

export function hasActiveFilters(f) {
  if (!f) return false;
  return Boolean(
    f.yearRange ||
    f.timeReplayYear != null ||
    f.eraId ||
    f.architectures?.length ||
    f.surfaces?.length ||
    f.threads?.length ||
    f.spectrum?.length ||
    f.athermalMethods?.length ||
    f.applications?.length ||
    f.venueTypes?.length ||
    f.painPoints?.length ||
    (f.keyword && f.keyword.trim()) ||
    f.keywordNorm ||
    f.includeBenchmark ||
    f.includeLowConfidence ||
    f.onlyOwnWork ||
    f.onlyReviewed ||
    Array.isArray(f.parallelBrushIds),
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
  const allowBenchmark = opts.allowBenchmark ?? Boolean(f.includeBenchmark);
  const era = f.eraId ? eras.find((e) => e.id === f.eraId) : null;
  const kw = (f.keyword || "").trim().toLowerCase();
  const brushSet = Array.isArray(f.parallelBrushIds) ? new Set(f.parallelBrushIds) : null;

  return papers.filter((p) => {
    if (!allowBenchmark && p.scope === "benchmark") return false;
    if (f.timeReplayYear != null && p.year > f.timeReplayYear) return false;
    if (f.yearRange && (p.year < f.yearRange[0] || p.year > f.yearRange[1])) return false;
    if (era && (p.year < era.start || p.year > era.end)) return false;
    if (f.onlyReviewed && !["human-checked", "human-verified"].includes(p.reviewStatus))
      return false;
    if (f.onlyOwnWork && !p.isOwnWork) return false;
    if (f.architectures?.length && !f.architectures.includes(p.architecture)) return false;
    if (f.surfaces?.length && !f.surfaces.some((s) => p.surfaces?.includes(s))) return false;
    if (f.threads?.length && !f.threads.some((t) => p.threads?.includes(t))) return false;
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
    workbench:
      tab === "bibliometrics"
        ? "themes"
        : ["evolution", "optics", "themes", "papers"].includes(tab)
          ? tab
          : "evolution",
    evolution: ["scroll", "snapshot", "records"].includes(evolution) ? evolution : "scroll",
  };
}
