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

export function paperTitle(paper, isEn) {
  if (!paper) return "";
  if (isEn) return paper.title || paper.titleZh || "";
  return paper.titleZh || paper.title || "";
}

export function hasChineseTitle(paper) {
  if (!paper) return false;
  return Boolean(paper.titleZh || /[\u3400-\u9fff]/u.test(paper.title || ""));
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
  threads: ["threads", "技术脉络", "Thread"],
  threadPair: ["tp", "技术脉络组合", "Thread pair"],
  applications: ["app", "应用场景", "Application"],
  venueTypes: ["type", "载体类型", "Venue type"],
  painPoints: ["pain", "设计难点", "Pain point"],
  keyword: ["q", "搜索", "Search"],
  keywordNorm: ["kw", "关键词", "Keyword"],
  onlyReviewed: ["reviewed", "仅已核对", "Reviewed only"],
  onlyOwnWork: ["own", "本人工作", "Own work"],
  parallelBrushIds: ["brush", "平行坐标框选", "Parallel brush"],
  yearRange: ["range", "年份", "Years"],
};

export const FILTER_SOURCE_LABELS = {
  parallel: { zh: "平行坐标", en: "Parallel Coords" },
  C1: { zh: "技术脉络年度图", en: "Thread Timeline" },
  C2: { zh: "活跃年份区间", en: "Thread Lifespan" },
  C3: { zh: "脉络共现矩阵", en: "Thread Co-occurrence" },
  C4: { zh: "交叉组合矩阵", en: "Gap Matrix" },
  C5: { zh: "技术路线桑基图", en: "Tech Sankey" },
  sankey: { zh: "技术路线桑基图", en: "Tech Sankey" },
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

    // Local optics brush (scoped to Optics tab unless explicitly applied globally)
    opticsBrushIds: null,

    // Global UI state
    filterSources: {},
    lastFilterChange: null,
    notice: "",
    academicWhite: false, // G4
    activeWorkbenchTab: "evolution", // "evolution" | "optics" | "themes" | "bibliometrics" | "papers"
    activeEvolutionTab: "scroll", // "scroll" | "snapshot" | "records"
    sortBy: "year-desc", // "year-desc" | "year-asc" | "fov-desc" | "fno-asc" | "venue"
    selectedIds: [], // Selection order is also the comparison order.
    previousSelectedIds: null,
    selectionNotice: "",
    pickerOpen: false,
    compareOpen: false,
    drawerPaperId: null, // D3
  }),

  getters: {
    eras: (state) => state.meta?.eras || [],
    hasFilters: (state) => hasActiveFilters(state.filters),
    allReviewed: (state) => state.papers.length > 0 && state.papers.every(isReviewed),

    // Decoupled full corpus for compare basket selection (all 75 papers, including reviews/books)
    comparablePapers(state) {
      return [...state.papers].sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
    },

    // Core papers matching global filters
    filteredPapers(state) {
      return filterPapers(state.papers, state.filters, state.meta?.eras || []);
    },

    // Optics tab subset: applies local parallel-coord brush on top of global filters
    opticsFilteredPapers() {
      const list = this.filteredPapers;
      if (!Array.isArray(this.opticsBrushIds) || !this.opticsBrushIds.length) return list;
      const set = new Set(this.opticsBrushIds);
      return list.filter((p) => set.has(p.id));
    },

    // Pure PAL corpus aliases
    filteredCorePapers() {
      return this.filteredPapers;
    },

    filteredBenchmarkablePapers() {
      return this.filteredPapers;
    },

    venueOf(state) {
      return (paper) => {
        const raw = paper?.venueNorm || paper?.venue || "";
        const list = state.vocab?.venues || [];
        const hit = list.find((v) => v.match?.includes(raw));
        if (hit) return hit;
        return {
          id: "other",
          abbr: raw || "—",
          bg: "#475569",
          image: null,
        };
      };
    },

    sortedPapers() {
      const arr = [...this.filteredPapers];
      switch (this.sortBy) {
        case "year-asc":
          return arr.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
        case "fov-desc":
          return arr.sort((a, b) => (b.specs?.fullFov ?? -1) - (a.specs?.fullFov ?? -1));
        case "fno-asc":
          return arr.sort((a, b) => (a.specs?.fno ?? 99) - (b.specs?.fno ?? 99));
        case "venue":
          return arr.sort((a, b) => {
            const va = this.venueOf(a).abbr || "";
            const vb = this.venueOf(b).abbr || "";
            return va.localeCompare(vb, "zh-Hans-CN") || b.year - a.year || a.id.localeCompare(b.id);
          });
        case "year-desc":
        default:
          return arr.sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
      }
    },

    // All selected papers remain visible in Optics charts (out-of-filter ones rendered with dashed style)
    selectedOpticsPapers() {
      return this.selectedPapers;
    },

    previewOpticsPapers() {
      const list = this.opticsFilteredPapers;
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
      this.opticsBrushIds = null;
      this.changeFilters(createDefaultFilterState());
    },
    clearFilter(field) {
      if (field === "parallelBrushIds") this.opticsBrushIds = null;
      this.changeFilters({ [field]: createDefaultFilterState()[field] });
    },
    toggleArrayFilter(field, value, source = "") {
      this.changeFilters({ [field]: this.filters[field].includes(value) ? [] : [value] }, source);
    },
    setSingleThread(id, source = "") {
      this.changeFilters(
        { threads: this.filters.threads.includes(id) ? [] : [id], threadPair: null },
        source,
      );
    },
    setThreadPair(a, b, source = "C3") {
      if (!a || !b) return;
      if (a === b) {
        this.setSingleThread(a, source);
        return;
      }
      const cur = this.filters.threadPair;
      const same =
        Array.isArray(cur) &&
        cur.length === 2 &&
        ((cur[0] === a && cur[1] === b) || (cur[0] === b && cur[1] === a));
      this.changeFilters({ threadPair: same ? null : [a, b], threads: [] }, source);
    },
    setEra(id, source = "") {
      this.changeFilters({ eraId: this.filters.eraId === id ? null : id }, source);
    },
    toggleKeyword(word) {
      this.changeFilters({ keywordNorm: this.filters.keywordNorm === word ? null : word });
    },
    setOpticsBrush(ids) {
      this.opticsBrushIds = Array.isArray(ids) && ids.length ? [...new Set(ids)] : null;
    },
    applyOpticsBrushToGlobal() {
      if (!this.opticsBrushIds?.length) return;
      const ids = [...this.opticsBrushIds];
      this.opticsBrushIds = null;
      this.changeFilters({ parallelBrushIds: ids }, "parallel");
    },
    clearOpticsBrush() {
      this.opticsBrushIds = null;
      if (this.filters.parallelBrushIds != null) {
        this.clearFilter("parallelBrushIds");
      }
    },

    toggleSelected(paperId) {
      const idx = this.selectedIds.indexOf(paperId);
      if (idx >= 0) {
        this.selectedIds.splice(idx, 1);
        this.selectionNotice = "";
      } else if (this.selectedIds.length < MAX_SELECTED) {
        this.selectedIds.push(paperId);
        this.selectionNotice = "";
      } else {
        this.notice = `对比篮已满（${MAX_SELECTED}/${MAX_SELECTED}），请先移除一篇 / Compare basket full (${MAX_SELECTED}/${MAX_SELECTED})`;
        return false;
      }
      this.syncToUrl();
      return true;
    },

    setSelected(ids, { recordUndo = false, notice = "" } = {}) {
      if (recordUndo) {
        this.previousSelectedIds = [...this.selectedIds];
        this.selectionNotice = notice;
      } else {
        this.previousSelectedIds = null;
        this.selectionNotice = "";
      }
      this.selectedIds = this.validSelection(ids);
      this.syncToUrl();
    },

    appendSelected(ids) {
      this.previousSelectedIds = [...this.selectedIds];
      this.selectedIds = this.validSelection([...this.selectedIds, ...ids]);
      this.selectionNotice = "appended";
      this.syncToUrl();
    },

    undoSelected() {
      if (!this.previousSelectedIds) return;
      this.selectedIds = this.validSelection(this.previousSelectedIds);
      this.previousSelectedIds = null;
      this.selectionNotice = "";
      this.syncToUrl();
    },

    validSelection(ids) {
      const known = new Set(this.papers.map((p) => p.id));
      return [...new Set(ids)].filter((id) => known.has(id)).slice(0, MAX_SELECTED);
    },
    fillRepresentativeSelection(mode = "replace") {
      const ids = this.previewOpticsPapers.map((p) => p.id);
      if (mode === "append") this.appendSelected(ids);
      else this.setSelected(ids, { recordUndo: this.selectedIds.length > 0, notice: "replaced" });
    },
    fillTopFovSelection(mode = "replace") {
      const top = [...this.opticsFilteredPapers]
        .filter((p) => p.specs?.fullFov != null)
        .sort((a, b) => (b.specs.fullFov ?? 0) - (a.specs.fullFov ?? 0))
        .slice(0, 5)
        .map((p) => p.id);
      if (mode === "append") this.appendSelected(top);
      else this.setSelected(top, { recordUndo: this.selectedIds.length > 0, notice: "replaced" });
    },
    clearSelected() {
      this.setSelected([], { recordUndo: this.selectedIds.length > 0, notice: "cleared" });
    },
    async openDrawer(paperId) {
      this.drawerPaperId = paperId;
      await this.ensureDetails();
    },

    closeDrawer() {
      this.drawerPaperId = null;
    },

    // G3: URL state synchronization
    syncToUrl({ push = false } = {}) {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const params = url.searchParams;
      for (const [field, [key]] of Object.entries(filterFields)) {
        const value = this.filters[field];
        if (field === "parallelBrushIds") {
          if (Array.isArray(value) && value.length) params.set(key, value.join(","));
          else params.delete(key);
          continue;
        }
        if (field === "threadPair") {
          if (Array.isArray(value) && value.length === 2) params.set(key, value.join(","));
          else params.delete(key);
          continue;
        }
        if (value == null || value === false || value === "" || value.length === 0)
          params.delete(key);
        else params.set(key, Array.isArray(value) ? value.join(",") : String(value));
      }
      // Clean up retired URL params
      params.delete("replay");
      params.delete("low");
      params.delete("cmp");
      // Omit defaults to keep shared URLs concise
      if (this.activeWorkbenchTab && this.activeWorkbenchTab !== "evolution")
        params.set("tab", this.activeWorkbenchTab);
      else params.delete("tab");
      if (this.activeEvolutionTab && this.activeEvolutionTab !== "scroll")
        params.set("evo", this.activeEvolutionTab);
      else params.delete("evo");
      if (this.sortBy && this.sortBy !== "year-desc") params.set("sort", this.sortBy);
      else params.delete("sort");
      if (this.selectedIds.length) params.set("sel", this.selectedIds.join(","));
      else params.delete("sel");
      if (push) window.history.pushState(window.history.state, "", url);
      else window.history.replaceState(window.history.state, "", url);
    },

    restoreFromUrl() {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const next = createDefaultFilterState();
      for (const [field, [key]] of Object.entries(filterFields)) {
        const raw = params.get(key);
        if (!raw) continue;
        // Single-select array fields intentionally take only the first value,
        // matching toggleArrayFilter's single-selection behavior.
        if (Array.isArray(next[field])) next[field] = [raw.split(",")[0]];
        else if (typeof next[field] === "boolean") next[field] = raw === "true";
        else if (field === "parallelBrushIds") {
          if (raw === "[]") next[field] = null;
          else {
            const ids = raw.split(",").filter(Boolean);
            next[field] = ids.length ? ids : null;
          }
        } else if (field === "threadPair") {
          const pair = raw.split(",").filter(Boolean);
          if (pair.length === 2) next[field] = pair;
        } else if (field === "yearRange") {
          const years = raw.split(",").map(Number);
          if (years.length === 2 && years.every(Number.isInteger)) next[field] = years;
        } else next[field] = raw;
      }
      this.filters = next;
      const restoreChoice = (key, field, choices, fallback) => {
        const v = params.get(key);
        this[field] = choices.includes(v) ? v : fallback;
      };
      const tabs = resolveSurveyTabs(params.get("tab"), params.get("evo"));
      this.activeWorkbenchTab = tabs.workbench;
      this.activeEvolutionTab = tabs.evolution;
      restoreChoice(
        "sort",
        "sortBy",
        ["year-desc", "year-asc", "fov-desc", "fno-asc", "venue"],
        "year-desc",
      );
      this.selectedIds = this.validSelection(
        (params.get("sel") ?? params.get("cmp") ?? "").split(","),
      );
    },
  },
});
