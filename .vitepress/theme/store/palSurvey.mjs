/**
 * Pinia Store for PAL Survey (G2 / G3 / G4 / E9 / D1 / D3)
 * Single source of truth for filters, lazy-loaded data, compare list, and drawer.
 */
import { defineStore } from "pinia";
import { withBase } from "vitepress";
import {
  createDefaultFilterState,
  resolveSurveyTabs,
  filterPapers,
  hasActiveFilters,
} from "@/tools-core/literature/filters.mjs";

// URL aliases retain compatibility with previously shared survey links.
export function paperLabel(paper) {
  return [paper.authors?.[0]?.name || paper.id, paper.year].join(" ");
}

export function paperTitle(paper, isEn, vocab) {
  if (!paper) return "";
  return (!isEn && paper.titleZh) || paper.title || "";
}

export function isReviewed(paper) {
  return ["human-checked", "human-verified"].includes(paper.reviewStatus);
}

export function isReviewedDesign(paper) {
  return isReviewed(paper) && paper.paperType !== "review" && paper.venueType !== "book";
}

export const MAX_SELECTED = 8;

export const filterFields = {
  eraId: ["era", "阶段", "Era"],
  architectures: ["arch", "结构类型", "Architecture"],
  athermalMethods: ["athermal", "无热化方法", "Athermal method"],
  spectrum: ["spec", "波段", "Band"],
  surfaces: ["surface", "关键面型", "Surface"],
  threads: ["threads", "脉络", "Thread"],
  applications: ["app", "应用场景", "Application"],
  venueTypes: ["type", "类型", "Type"],
  painPoints: ["pain", "问题", "Pain point"],
  keyword: ["q", "搜索", "Search"],
  keywordNorm: ["kw", "关键词", "Keyword"],
  onlyReviewed: ["reviewed", "仅已核对", "Reviewed only"],
  onlyOwnWork: ["own", "本人工作", "Own work"],
  parallelBrushIds: ["brush", "框选", "Brush"],
  yearRange: ["range", "年份", "Years"],
};

export const usePalSurveyStore = defineStore("palSurvey", {
  state: () => ({
    loading: false,
    loaded: false,
    error: null,
    vocab: null,
    meta: null,
    papers: [],
    details: null,
    detailsLoading: false,
    citations: null,
    citationsLoading: false,

    // Unified filter state (G2)
    filters: createDefaultFilterState(),

    // Global UI state
    filterSources: {},
    lastFilterChange: null,
    notice: "",
    selectionBeforePreset: null,
    pickerOpen: false,
    localBrushIds: null,
    academicWhite: false, // G4
    activeWorkbenchTab: "evolution", // "evolution" | "optics" | "themes" | "papers"
    activeEvolutionTab: "scroll", // "scroll" | "snapshot" | "records"
    sortBy: "year-desc", // "year-desc" | "year-asc" | "fov-desc" | "fno-asc"
    selectedIds: [], // Selection order is also the comparison order.
    compareOpen: false,
    drawerPaperId: null, // D3
  }),

  getters: {
    eras: (state) => state.meta?.eras || [],
    hasFilters: (state) => hasActiveFilters(state.filters),

    // Core + optional benchmark papers matching current filters
    filteredPapers(state) {
      return filterPapers(state.papers, state.filters, state.meta?.eras || []);
    },

    // Pure PAL corpus: filteredCorePapers & filteredBenchmarkablePapers alias filteredPapers
    filteredCorePapers() {
      return this.filteredPapers;
    },

    filteredBenchmarkablePapers() {
      return this.filteredPapers;
    },
    comparablePapers(state) {
      return [...state.papers].sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
    },
    opticsPapers() {
      const ids = this.localBrushIds;
      return ids === null
        ? this.filteredPapers
        : this.filteredPapers.filter((p) => ids.includes(p.id));
    },
    venueOf: (state) => (paper) =>
      state.vocab?.venues?.find((v) => v.match.includes(paper.venueNorm || paper.venue)) || {
        abbr: paper.venueNorm || paper.venue || "—",
        bg: "#475569",
      },

    sortedPapers() {
      const arr = [...this.filteredPapers];
      switch (this.sortBy) {
        case "venue":
          return arr.sort(
            (a, b) => (a.venueNorm || "").localeCompare(b.venueNorm || "") || b.year - a.year,
          );
        case "year-asc":
          return arr.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
        case "fov-desc":
          return arr.sort((a, b) => (b.specs?.fullFov ?? -1) - (a.specs?.fullFov ?? -1));
        case "fno-asc":
          return arr.sort((a, b) => (a.specs?.fno ?? 99) - (b.specs?.fno ?? 99));
        case "year-desc":
        default:
          return arr.sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
      }
    },
    selectedOpticsPapers() {
      return this.selectedPapers;
    },
    previewOpticsPapers() {
      const list = this.opticsPapers;
      const eligible = list
        .filter((p) => p.specs?.thetaMin != null && p.specs?.thetaMax != null)
        .sort((a, b) => b.year - a.year);
      const groups = [...this.eras]
        .reverse()
        .map((era) => eligible.filter((p) => era.representativePapers?.includes(p.id)));
      const picks = [0, 1].flatMap((rank) => groups.map((group) => group[rank]).filter(Boolean));
      return [...new Set([...picks, ...eligible])].slice(0, 6);
    },
    comparePapers() {
      return this.selectedPapers.slice(0, MAX_SELECTED);
    },
    yearBounds(state) {
      if (!state.papers.length) return [1985, 2026];
      const ys = state.papers.map((p) => p.year);
      return [Math.min(...ys), Math.max(...ys)];
    },

    selectedPapers(state) {
      const map = new Map(state.papers.map((p) => [p.id, p]));
      return state.selectedIds.map((id) => map.get(id)).filter(Boolean);
    },

    drawerPaper(state) {
      if (!state.drawerPaperId) return null;
      return state.papers.find((p) => p.id === state.drawerPaperId) || null;
    },

    drawerDetail(state) {
      if (!state.drawerPaperId || !state.details) return null;
      return state.details[state.drawerPaperId] || null;
    },
  },

  actions: {
    async init() {
      if (this.loaded || this.loading) return;
      this.loading = true;
      this.error = null;
      try {
        const [vocabRes, idxRes] = await Promise.all([
          fetch(withBase("/data/pal-vocab.json"), { cache: "no-cache" }),
          fetch(withBase("/data/pal-index.json"), { cache: "no-cache" }),
        ]);
        if (!vocabRes.ok || !idxRes.ok) throw new Error("Failed to load PAL survey datasets");
        this.vocab = await vocabRes.json();
        const idx = await idxRes.json();
        this.meta = idx.meta;
        this.papers = idx.papers || [];
        this.loaded = true;
        this.restoreFromUrl();
      } catch (err) {
        this.error = err?.message || String(err);
      } finally {
        this.loading = false;
      }
    },

    async ensureDetails() {
      if (this.details || this.detailsLoading) return;
      this.detailsLoading = true;
      try {
        const res = await fetch(withBase("/data/pal-details.json"), { cache: "no-cache" });
        if (res.ok) this.details = await res.json();
      } finally {
        this.detailsLoading = false;
      }
    },

    async ensureCitations() {
      if (this.citations || this.citationsLoading) return;
      this.citationsLoading = true;
      try {
        const res = await fetch(withBase("/data/pal-citations.json"), { cache: "no-cache" });
        if (res.ok) this.citations = await res.json();
      } finally {
        this.citationsLoading = false;
      }
    },

    changeFilters(patch, source = "") {
      if (Array.isArray(patch.parallelBrushIds) && !patch.parallelBrushIds.length)
        patch = { ...patch, parallelBrushIds: null };
      const previous = this.filters;
      const next = { ...previous, ...patch };
      if (JSON.stringify(previous) === JSON.stringify(next)) return;
      this.notice = "";
      this.filters = next;
      this.lastFilterChange = {
        previous,
        sources: { ...this.filterSources },
        fields: Object.keys(patch),
      };
      for (const key of Object.keys(patch)) this.filterSources[key] = source;
      this.syncToUrl();
    },
    undoFilter() {
      if (!this.lastFilterChange) return;
      this.filters = this.lastFilterChange.previous;
      this.filterSources = this.lastFilterChange.sources;
      this.lastFilterChange = null;
      this.syncToUrl();
    },
    resetFilters() {
      this.localBrushIds = null;
      this.changeFilters(createDefaultFilterState());
    },
    clearFilter(field) {
      this.changeFilters({ [field]: createDefaultFilterState()[field] });
    },
    toggleArrayFilter(field, value) {
      this.changeFilters({ [field]: this.filters[field].includes(value) ? [] : [value] });
    },
    setSingleThread(id, source = "") {
      this.changeFilters({ threads: this.filters.threads.includes(id) ? [] : [id] }, source);
    },
    setEra(id) {
      this.changeFilters({ eraId: this.filters.eraId === id ? null : id });
    },
    setTimeReplayYear(year) {
      this.changeFilters({ timeReplayYear: year });
    },
    toggleKeyword(word) {
      this.changeFilters({ keywordNorm: this.filters.keywordNorm === word ? null : word });
    },

    toggleSelected(paperId) {
      const idx = this.selectedIds.indexOf(paperId);
      if (idx >= 0) {
        this.selectedIds.splice(idx, 1);
      } else if (this.selectedIds.length < MAX_SELECTED) {
        this.selectedIds.push(paperId);
      } else {
        this.notice = `对比篮已满（${MAX_SELECTED}/${MAX_SELECTED}） · Compare basket full`;
      }
      this.syncToUrl();
    },

    setSelected(ids) {
      this.selectedIds = this.validSelection(ids);
      this.syncToUrl();
    },

    validSelection(ids) {
      const known = new Set(this.papers.map((p) => p.id));
      return [...new Set(ids)].filter((id) => known.has(id)).slice(0, MAX_SELECTED);
    },
    fillRepresentativeSelection() {
      this.replaceSelection(this.previewOpticsPapers.map((p) => p.id));
    },
    replaceSelection(ids) {
      this.selectionBeforePreset = [...this.selectedIds];
      this.setSelected(ids);
    },
    undoSelection() {
      if (this.selectionBeforePreset === null) return;
      this.setSelected(this.selectionBeforePreset);
      this.selectionBeforePreset = null;
    },
    fillTopFovSelection() {
      const top = [...this.filteredPapers]
        .filter((p) => p.specs?.fullFov != null)
        .sort((a, b) => (b.specs.fullFov ?? 0) - (a.specs.fullFov ?? 0))
        .slice(0, 5)
        .map((p) => p.id);
      this.replaceSelection(top);
    },
    clearSelected() {
      this.setSelected([]);
    },
    async openDrawer(paperId) {
      this.drawerPaperId = paperId;
      await this.ensureDetails();
    },

    closeDrawer() {
      this.drawerPaperId = null;
    },

    // G3: URL state synchronization
    syncToUrl(push = false) {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const params = url.searchParams;
      for (const [field, [key]] of Object.entries(filterFields)) {
        const value = this.filters[field];
        if (value == null || value === false || value === "" || value.length === 0)
          params.delete(key);
        else params.set(key, Array.isArray(value) ? value.join(",") : String(value));
      }
      for (const [key, value, fallback] of [
        ["tab", this.activeWorkbenchTab, "evolution"],
        ["evo", this.activeEvolutionTab, "scroll"],
        ["sort", this.sortBy, "year-desc"],
      ]) {
        if (value === fallback) params.delete(key);
        else params.set(key, value);
      }
      params.delete("replay");
      params.delete("low");
      params.delete("cmp");
      if (this.selectedIds.length) params.set("sel", this.selectedIds.join(","));
      else params.delete("sel");
      if (url.href !== window.location.href)
        window.history[push ? "pushState" : "replaceState"](window.history.state, "", url);
    },

    restoreFromUrl() {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const next = createDefaultFilterState();
      for (const [field, [key]] of Object.entries(filterFields)) {
        const raw = params.get(key);
        if (!raw) continue;
        // Category controls are intentionally single-select; ranges and brush IDs are handled below.
        if (Array.isArray(next[field])) next[field] = [raw.split(",")[0]];
        else if (typeof next[field] === "boolean") next[field] = raw === "true";
        else if (field === "parallelBrushIds")
          next[field] = raw === "[]" ? null : raw.split(",").filter(Boolean);
        else if (field === "yearRange") {
          const years = raw.split(",").map(Number);
          if (years.length === 2 && years.every(Number.isInteger)) next[field] = years;
        } else if (field === "timeReplayYear") {
          if (Number.isInteger(Number(raw))) next[field] = Number(raw);
        } else next[field] = raw;
      }
      this.filters = next;
      const restoreChoice = (key, field, choices) => {
        if (choices.includes(params.get(key))) this[field] = params.get(key);
      };
      const tabs = resolveSurveyTabs(params.get("tab"), params.get("evo"));
      this.activeWorkbenchTab = tabs.workbench;
      this.activeEvolutionTab = tabs.evolution;
      this.sortBy = "year-desc";
      restoreChoice("sort", "sortBy", ["year-desc", "year-asc", "fov-desc", "fno-asc", "venue"]);
      this.selectedIds = this.validSelection(
        (params.get("sel") ?? params.get("cmp") ?? "").split(","),
      );
    },
  },
});
