/**
 * Optical Performance Boundary & Research Gap Analytics Engine (Sections B & C)
 * Pure JS, zero Vue/DOM dependencies.
 */
import { getMetricValue, round2 } from "./schema.mjs";
import { fiveNumberSummary, mannWhitneyU, spearman } from "./stats.mjs";

export const SCATTER_PRESETS = [
  {
    id: "fov-fno",
    x: "fullFov",
    y: "fno",
    label: { zh: "全视场角 vs F/#", en: "Full FOV vs F/#" },
  },
  {
    id: "vfov-blind",
    x: "verticalFov",
    y: "blindZone",
    label: { zh: "垂直视场 vs 盲区角", en: "Vertical FOV vs Blind Zone" },
  },
  {
    id: "fov-compact",
    x: "fullFov",
    y: "compactness",
    label: { zh: "全视场角 vs 紧凑度", en: "Full FOV vs Compactness" },
  },
  {
    id: "elem-invfno",
    x: "elementCount",
    y: "invFno",
    label: { zh: "镜片数 vs 相对孔径 (1/F#)", en: "Elements vs 1/F#" },
  },
  {
    id: "dist-fov",
    x: "distortion",
    y: "fullFov",
    label: { zh: "最大畸变 vs 全视场角", en: "Distortion vs Full FOV" },
  },
  {
    id: "temp-fno",
    x: "tempRange",
    y: "fno",
    label: { zh: "无热化温宽 ΔT vs F/#", en: "Temp. Range ΔT vs F/#" },
  },
];

/**
 * B3: Architecture metric boxplot + jitter + optional Mann-Whitney U comparison.
 */
export function computeArchitectureBoxplot(papers, metric, vocab, includeLowConfidence = false) {
  const groups = [];
  for (const arch of (vocab?.architectures || []).filter((a) => a.id !== "n/a")) {
    const pts = [];
    for (const p of papers) {
      if (p.architecture !== arch.id) continue;
      const v = getMetricValue(p, metric, includeLowConfidence);
      if (v != null) pts.push({ paperId: p.id, title: p.title, year: p.year, value: v });
    }
    if (!pts.length) continue;
    const summary = pts.length >= 5 ? fiveNumberSummary(pts.map((x) => x.value)) : null;
    groups.push({
      id: arch.id,
      label: arch.label,
      short: arch.short || arch.label,
      color: arch.color,
      n: pts.length,
      scatterOnly: pts.length < 5,
      summary,
      points: pts,
    });
  }
  return {
    metric,
    groups,
    compare: (idA, idB) => {
      const a = groups.find((g) => g.id === idA)?.points.map((x) => x.value) || [];
      const b = groups.find((g) => g.id === idB)?.points.map((x) => x.value) || [];
      return mannWhitneyU(a, b);
    },
  };
}

/**
 * B4: PAL Polar Annular FOV Coverage Sectors (max 12 tracks).
 */
export function computePolarFovSectors(papers, maxTracks = 12) {
  const valid = papers.filter(
    (p) => typeof p.specs?.thetaMin === "number" && typeof p.specs?.thetaMax === "number",
  );
  const truncated = valid.length > maxTracks;
  const tracks = valid.slice(0, maxTracks).map((p) => ({
    paperId: p.id,
    label: `${p.authors?.[0]?.name || "Anon."} (${p.year})`,
    title: p.title,
    year: p.year,
    architecture: p.architecture,
    azimuthFov: p.specs.azimuthFov,
    thetaMin: p.specs.thetaMin,
    thetaMax: p.specs.thetaMax,
    blindZone: p.specs.blindZone ?? round2(2 * p.specs.thetaMin),
    coverage: p.specs.coverage ?? [[p.specs.thetaMin, p.specs.thetaMax]],
    frontThetaMax: p.specs.frontChannel?.thetaMax ?? null,
    isOwnWork: p.isOwnWork,
  }));
  return { tracks, totalValid: valid.length, truncated };
}

/**
 * B5: Spearman correlation matrix (pairwise deletion, n < 20 dimmed).
 */
export function computeSpearmanMatrix(papers, metrics, includeLowConfidence = false) {
  const vectors = metrics.map((m) =>
    papers.map((p) => (m === "year" ? p.year : getMetricValue(p, m, includeLowConfidence))),
  );
  const cells = [];
  for (let i = 0; i < metrics.length; i++) {
    for (let j = 0; j < metrics.length; j++) {
      if (i === j) {
        const n = vectors[i].filter((v) => v != null).length;
        cells.push({
          x: i,
          y: j,
          metricX: metrics[i],
          metricY: metrics[j],
          r: 1,
          n,
          reliable: n >= 20,
        });
      } else {
        const { r, n } = spearman(vectors[i], vectors[j]);
        cells.push({
          x: i,
          y: j,
          metricX: metrics[i],
          metricY: metrics[j],
          r,
          n,
          reliable: n >= 20,
        });
      }
    }
  }
  return { metrics, cells };
}

/**
 * C1: 4-Stage Technology Route Sankey (Era -> Architecture -> Thread -> Application)
 * Equal weight per paper: 1 / (|threads| * |applications|)
 */
export function computeTechSankey(papers, eras) {
  const l12 = new Map();
  const l23 = new Map();
  const l34 = new Map();

  for (const p of papers) {
    const era = eras.find((e) => p.year >= e.start && p.year <= e.end);
    if (!era) continue;
    if (p.architecture === "n/a") continue;
    const arch = p.architecture;
    const threads = p.threads?.length ? p.threads : ["unspecified"];
    const apps = p.applications?.length ? p.applications : ["other"];

    const k12 = `era:${era.id}||arch:${arch}`;
    l12.set(k12, (l12.get(k12) || 0) + 1);

    const wT = 1 / threads.length;
    for (const t of threads) {
      const k23 = `arch:${arch}||thread:${t}`;
      l23.set(k23, (l23.get(k23) || 0) + wT);

      const wTA = 1 / (threads.length * apps.length);
      for (const a of apps) {
        const k34 = `thread:${t}||app:${a}`;
        l34.set(k34, (l34.get(k34) || 0) + wTA);
      }
    }
  }

  const links = [];
  const nodeSet = new Set();
  for (const map of [l12, l23, l34]) {
    for (const [k, v] of map.entries()) {
      const [source, target] = k.split("||");
      const val = round2(v);
      if (val > 0) {
        links.push({ source, target, value: val });
        nodeSet.add(source);
        nodeSet.add(target);
      }
    }
  }
  return { nodes: [...nodeSet], links };
}

/**
 * C3: Research Gap Matrix (Observed O vs Expected E = rowTotal * colTotal / grandTotal).
 * - O === 0 && E >= 5 and n >= 30 -> status = "gap"
 * - O === 0 && E < 5 or n < 30  -> status = "insufficient"
 * - infeasible pair   -> status = "infeasible"
 * - O > 0             -> status = "present", residual = (O - E) / sqrt(E)
 */
export function computeResearchGapMatrix(
  papers,
  rowField,
  colField,
  rowIds,
  colIds,
  infeasibleList = [],
) {
  const infeasibleSet = new Set(infeasibleList.map(([r, c]) => `${r}||${c}`));
  const counts = Array.from({ length: rowIds.length }, () => new Array(colIds.length).fill(0));
  const paperIds = Array.from({ length: rowIds.length }, () =>
    Array.from({ length: colIds.length }, () => []),
  );

  const getVals = (p, f) => {
    if (f === "athermalMethod") return p.specs?.athermalMethod ? [p.specs.athermalMethod] : [];
    const v = p[f];
    return Array.isArray(v) ? v : v ? [v] : [];
  };

  for (const p of papers) {
    const rVals = getVals(p, rowField).filter((v) => rowIds.includes(v));
    const cVals = getVals(p, colField).filter((v) => colIds.includes(v));
    for (const r of rVals) {
      const ri = rowIds.indexOf(r);
      for (const c of cVals) {
        const ci = colIds.indexOf(c);
        counts[ri][ci]++;
        paperIds[ri][ci].push(p.id);
      }
    }
  }

  const rowTotals = counts.map((row) => row.reduce((s, v) => s + v, 0));
  const colTotals = colIds.map((_, ci) => counts.reduce((s, row) => s + row[ci], 0));
  const grandTotal = rowTotals.reduce((s, v) => s + v, 0);

  const cells = [];
  for (let ri = 0; ri < rowIds.length; ri++) {
    for (let ci = 0; ci < colIds.length; ci++) {
      const rId = rowIds[ri];
      const cId = colIds[ci];
      const observed = counts[ri][ci];
      const expected = grandTotal > 0 ? (rowTotals[ri] * colTotals[ci]) / grandTotal : 0;
      let status = "present";
      let residual = null;

      if (infeasibleSet.has(`${rId}||${cId}`)) {
        status = "infeasible";
      } else if (observed === 0) {
        status = expected >= 5 && papers.length >= 30 ? "gap" : "insufficient";
        residual = expected > 0 ? round2(-Math.sqrt(expected)) : 0;
      } else {
        residual = expected > 0 ? round2((observed - expected) / Math.sqrt(expected)) : 0;
      }

      cells.push({
        rowIndex: ri,
        colIndex: ci,
        rowId: rId,
        colId: cId,
        observed,
        expected: round2(expected),
        residual,
        status,
        paperIds: paperIds[ri][ci],
      });
    }
  }

  return { rowIds, colIds, grandTotal, cells };
}

/**
 * C2: Thread active year span (first, median, last year & recent 5 complete years share).
 * Multi-label papers count once per thread; incomplete years (> lastCompleteYear) are excluded from recent 5y.
 */
export function computeThreadLifespan(papers, threadIds, lastCompleteYear) {
  const recentStart = lastCompleteYear - 4;
  const rows = [];

  for (const id of threadIds) {
    const years = papers
      .filter((p) => p.threads?.includes(id) && Number.isFinite(p.year))
      .map((p) => p.year)
      .sort((a, b) => a - b);
    const n = years.length;
    if (!n) {
      rows.push({
        id,
        n: 0,
        firstYear: null,
        medianYear: null,
        lastYear: null,
        recentCount: 0,
        recentShare: 0,
      });
      continue;
    }
    const mid = Math.floor(n / 2);
    const medianYear = n % 2 === 1 ? years[mid] : round2((years[mid - 1] + years[mid]) / 2);
    const recentCount = years.filter((y) => y >= recentStart && y <= lastCompleteYear).length;
    rows.push({
      id,
      n,
      firstYear: years[0],
      medianYear,
      lastYear: years[n - 1],
      recentCount,
      recentShare: round2((recentCount / n) * 100),
    });
  }

  // Sort by median year ascending (missing at end), then firstYear, then id
  rows.sort((a, b) => {
    if (a.medianYear == null && b.medianYear == null) return a.id.localeCompare(b.id);
    if (a.medianYear == null) return 1;
    if (b.medianYear == null) return -1;
    return a.medianYear - b.medianYear || a.firstYear - b.firstYear || a.id.localeCompare(b.id);
  });

  const allYears = papers.map((p) => p.year).filter(Number.isFinite);
  return {
    rows,
    minYear: allYears.length ? Math.min(...allYears) : 1985,
    maxYear: allYears.length ? Math.max(...allYears) : lastCompleteYear,
    recentWindow: [recentStart, lastCompleteYear],
  };
}

/**
 * C3: Thread co-occurrence matrix (lower triangle + diagonal, Jaccard & raw counts).
 */
export function computeThreadCooccurrence(papers, threadIds) {
  const n = threadIds.length;
  const paperSets = threadIds.map(
    (id) => new Set(papers.filter((p) => p.threads?.includes(id)).map((p) => p.id)),
  );
  const counts = paperSets.map((s) => s.size);
  const cells = [];
  let topCooccur = null;
  let topJaccard = null;
  const jaccardSums = new Array(n).fill(0);
  const jaccardPeers = new Array(n).fill(0);

  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= r; c++) {
      if (r === c) {
        cells.push({
          rowIndex: r,
          colIndex: c,
          rowId: threadIds[r],
          colId: threadIds[c],
          isDiag: true,
          count: counts[r],
          jaccard: counts[r] > 0 ? 1 : 0,
        });
      } else {
        let both = 0;
        for (const pid of paperSets[r]) {
          if (paperSets[c].has(pid)) both++;
        }
        const union = counts[r] + counts[c] - both;
        const jaccard = union > 0 ? round2(both / union) : 0;
        const cell = {
          rowIndex: r,
          colIndex: c,
          rowId: threadIds[r],
          colId: threadIds[c],
          isDiag: false,
          count: both,
          jaccard,
        };
        cells.push(cell);

        if (counts[r] > 0 && counts[c] > 0) {
          jaccardSums[r] += jaccard;
          jaccardPeers[r]++;
          jaccardSums[c] += jaccard;
          jaccardPeers[c]++;
        }
        if (both > 0 && (!topCooccur || both > topCooccur.count)) {
          topCooccur = cell;
        }
        if (both >= 2 && (!topJaccard || jaccard > topJaccard.jaccard)) {
          topJaccard = cell;
        }
      }
    }
  }

  let mostIsolated = null;
  for (let i = 0; i < n; i++) {
    if (counts[i] === 0 || jaccardPeers[i] === 0) continue;
    const avg = round2(jaccardSums[i] / jaccardPeers[i]);
    if (!mostIsolated || avg < mostIsolated.avgJaccard) {
      mostIsolated = { id: threadIds[i], count: counts[i], avgJaccard: avg };
    }
  }

  return { threadIds, counts, cells, topCooccur, topJaccard, mostIsolated };
}
