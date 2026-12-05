import { uniqueDesigns } from "./schema.mjs";
/**
 * PAL Research Evolution Analytics Engine (Section E: E1-E8)
 * Pure JS, zero Vue/DOM dependencies.
 */
import { getMetricDirection, getMetricValue, isBetter, round2 } from "./schema.mjs";
import { jensenShannonDivergence, quantile, rollingMedianIqr } from "./stats.mjs";

function stablePaperSort(a, b) {
  if (a.year !== b.year) return a.year - b.year;
  const da = a.onlineDate || "";
  const db = b.onlineDate || "";
  if (da !== db) return da < db ? -1 : 1;
  return String(a.id).localeCompare(String(b.id));
}

function evalThreshold(val, op, target) {
  if (val == null) return false;
  switch (op) {
    case ">":
      return val > target;
    case ">=":
      return val >= target;
    case "<":
      return val < target;
    case "<=":
      return val <= target;
    case "==":
      return val === target;
    default:
      return false;
  }
}

/**
 * E1 / E3: First Appearance Events (§5.3)
 * Finds earliest paper for each architecture, thread, spectrum, and recordThreshold.
 */
export function computeFirstAppearances(papers, vocab, recordThresholds = null) {
  const sorted = [...papers].sort(stablePaperSort);
  const events = [];
  const seenArch = new Set();
  const seenBlock = new Set();
  const seenThread = new Set();
  const seenSpec = new Set();

  for (const p of sorted) {
    if (
      p.blockType &&
      !["unknown", "n/a"].includes(p.blockType) &&
      p.blockType !== p.architecture &&
      !seenBlock.has(p.blockType)
    ) {
      seenBlock.add(p.blockType);
      const item = vocab?.blockTypes?.find((b) => b.id === p.blockType);
      events.push({
        kind: "blockType",
        key: p.blockType,
        label: item?.label || { zh: p.blockType, en: p.blockType },
        year: p.year,
        paperId: p.id,
        paperTitle: p.title,
      });
    }
    if (
      p.architecture &&
      !["n/a", "unverified"].includes(p.architecture) &&
      !seenArch.has(p.architecture)
    ) {
      seenArch.add(p.architecture);
      const item = vocab?.architectures?.find((a) => a.id === p.architecture);
      events.push({
        kind: "architecture",
        key: p.architecture,
        label: item?.label || { zh: p.architecture, en: p.architecture },
        year: p.year,
        paperId: p.id,
        paperTitle: p.title,
      });
    }
    for (const tid of p.threads || []) {
      if (!seenThread.has(tid)) {
        seenThread.add(tid);
        const item = vocab?.threads?.find((t) => t.id === tid);
        events.push({
          kind: "thread",
          key: tid,
          label: item?.label || { zh: tid, en: tid },
          year: p.year,
          paperId: p.id,
          paperTitle: p.title,
        });
      }
    }
    for (const sid of p.spectrum || []) {
      if (!seenSpec.has(sid)) {
        seenSpec.add(sid);
        const item = vocab?.spectrum?.find((s) => s.id === sid);
        events.push({
          kind: "spectrum",
          key: sid,
          label: item?.label || { zh: sid, en: sid },
          year: p.year,
          paperId: p.id,
          paperTitle: p.title,
        });
      }
    }
  }

  const thresholds = recordThresholds || vocab?.recordThresholds || [];
  for (const th of thresholds) {
    const match = sorted.find((p) => {
      if (th.metric === "blindZone" && th.value === 0 && p.specs?.blindZoneFree === false)
        return false;
      const val = getMetricValue(p, th.metric, false);
      return evalThreshold(val, th.op, th.value);
    });
    if (match) {
      events.push({
        kind: "record",
        key: `${th.metric}:${th.op}${th.value}`,
        label: th.label,
        year: match.year,
        paperId: match.id,
        paperTitle: match.title,
        value: getMetricValue(match, th.metric, false),
      });
    }
  }

  return events.sort(
    (a, b) => a.year - b.year || a.kind.localeCompare(b.kind) || a.key.localeCompare(b.key),
  );
}

/**
 * E2: Era Generational Snapshot
 */
export function computeEraSnapshots(papers, eras, vocab, includeLowConfidence = false) {
  const keyMetrics = ["fullFov", "blindZone", "fno", "compactness", "elementCount", "tempRange"];

  const snapshots = eras.map((era) => {
    const ep = papers.filter((p) => p.year >= era.start && p.year <= era.end);
    const n = ep.length;
    const span = Math.max(1, era.end - era.start + 1);

    const countBy = (fn) => {
      const m = new Map();
      for (const p of ep) {
        const vals = fn(p);
        for (const v of vals) {
          if (v) m.set(v, (m.get(v) || 0) + 1);
        }
      }
      return [...m.entries()]
        .map(([id, count]) => ({ id, count, share: n ? round2((count / n) * 100) : 0 }))
        .sort((a, b) => b.count - a.count);
    };

    const metrics = {};
    for (const mKey of keyMetrics) {
      const dir = getMetricDirection(mKey, vocab);
      const vals = uniqueDesigns(ep)
        .map((p) => getMetricValue(p, mKey, includeLowConfidence))
        .filter((v) => v != null)
        .sort((a, b) => a - b);
      if (!vals.length) {
        metrics[mKey] = { n: 0, median: null, best: null, deltaPct: null };
      } else {
        const med = round2(quantile(vals, 0.5));
        const best = dir === "min" ? vals[0] : vals[vals.length - 1];
        metrics[mKey] = { n: vals.length, median: med, best, deltaPct: null };
      }
    }

    return {
      era,
      count: n,
      annualAvg: round2(n / span),
      topArchitectures: countBy((p) => (p.architecture === "n/a" ? [] : [p.architecture])).slice(
        0,
        3,
      ),
      topSpectrum: countBy((p) => p.spectrum || []).slice(0, 3),
      topApplications: countBy((p) => p.applications || []).slice(0, 3),
      topAffiliations: countBy((p) => (p.affiliations || []).map((a) => a.name)).slice(0, 3),
      topPainPoints: countBy((p) => p.painPoints || []).slice(0, 3),
      metrics,
    };
  });

  // Compute era-over-era delta % for metrics when both eras have n >= 3
  for (let i = 1; i < snapshots.length; i++) {
    const prev = snapshots[i - 1];
    const cur = snapshots[i];
    for (const mKey of keyMetrics) {
      const a = prev.metrics[mKey];
      const b = cur.metrics[mKey];
      if (a.n >= 5 && b.n >= 5 && a.median != null && b.median != null && a.median !== 0) {
        b.deltaPct = round2(((b.median - a.median) / Math.abs(a.median)) * 100);
      }
    }
  }

  return snapshots;
}

/**
 * E3: Technology Adoption Curve (annual share with 3-year moving average & cumulative).
 * Years with total papers < minYearTotal (default 3) produce null share.
 */
export function computeAdoptionCurves(papers, threadIds, minYearTotal = 3) {
  if (!papers.length) return { years: [], series: [] };
  const minY = Math.min(...papers.map((p) => p.year));
  const maxY = Math.max(...papers.map((p) => p.year));
  const years = [];
  for (let y = minY; y <= maxY; y++) years.push(y);

  const totalByYear = new Map();
  for (const p of papers) {
    totalByYear.set(p.year, (totalByYear.get(p.year) || 0) + 1);
  }

  const series = threadIds.map((tid) => {
    const rawShare = [];
    const counts = [];
    const cumulative = [];
    let cum = 0;

    for (const y of years) {
      const tot = totalByYear.get(y) || 0;
      const hit = papers.filter((p) => p.year === y && p.threads?.includes(tid)).length;
      cum += hit;
      counts.push(hit);
      cumulative.push(cum);
      rawShare.push(tot >= minYearTotal ? round2((hit / tot) * 100) : null);
    }

    const ma3 = years.map((year, i) => {
      const total = [year - 1, year, year + 1].reduce((n, y) => n + (totalByYear.get(y) || 0), 0);
      const hits = (counts[i - 1] || 0) + counts[i] + (counts[i + 1] || 0);
      return total >= 10 ? round2((100 * hits) / total) : null;
    });

    return { id: tid, counts, cumulative, rawShare, ma3 };
  });

  return { years, series };
}

/**
 * E4: Architecture Phylogeny Graph
 */
export function computeArchitecturePhylogeny(papers, vocab) {
  const byId = new Map(papers.map((p) => [p.id, p]));
  const archStats = new Map();
  for (const a of vocab?.architectures || []) {
    archStats.set(a.id, {
      id: a.id,
      label: a.label,
      color: a.color,
      count: 0,
      firstYear: null,
      papers: [],
    });
  }
  for (const p of papers) {
    const st = archStats.get(p.architecture);
    if (!st) continue;
    st.count++;
    st.papers.push(p.id);
    if (st.firstYear == null || p.year < st.firstYear) st.firstYear = p.year;
  }

  const edgeMap = new Map();
  for (const p of papers) {
    for (const rel of p.relations || []) {
      if (rel.type !== "extends") continue;
      const target = byId.get(rel.targetId);
      if (!target || target.architecture === p.architecture) continue;
      const key = `${target.architecture}->${p.architecture}`;
      if (!edgeMap.has(key)) {
        edgeMap.set(key, {
          source: target.architecture,
          target: p.architecture,
          weight: 0,
          notes: [],
        });
      }
      const e = edgeMap.get(key);
      e.weight++;
      if (rel.note) e.notes.push(rel.note);
    }
  }

  return {
    nodes: [...archStats.values()].filter((n) => n.count > 0),
    links: [...edgeMap.values()],
  };
}

/**
 * E5: Problem-Driven Evolution (Era -> PainPoint -> Thread)
 * Equal weight per paper: 1 / (|painPoints| * |threads|)
 */
export function computePainPointFlow(papers, eras) {
  const eraToPain = new Map();
  const painToThread = new Map();
  const matrix = new Map(); // eraId:painId -> count

  for (const p of papers) {
    const era = eras.find((e) => p.year >= e.start && p.year <= e.end);
    if (!era) continue;
    const pains = p.painPoints?.length ? p.painPoints : [];
    const threads = p.threads?.length ? p.threads : [];
    if (!pains.length || !threads.length) continue;

    const wPain = 1 / pains.length;
    const wPair = 1 / (pains.length * threads.length);

    for (const pid of pains) {
      const k1 = `${era.id}||${pid}`;
      eraToPain.set(k1, (eraToPain.get(k1) || 0) + wPain);
      const km = `${era.id}||${pid}`;
      matrix.set(km, (matrix.get(km) || 0) + wPain);

      for (const tid of threads) {
        const k2 = `${pid}||${tid}`;
        painToThread.set(k2, (painToThread.get(k2) || 0) + wPair);
      }
    }
  }

  const links = [];
  for (const [k, v] of eraToPain.entries()) {
    const [source, target] = k.split("||");
    links.push({ source: `era:${source}`, target: `pain:${target}`, value: round2(v) });
  }
  for (const [k, v] of painToThread.entries()) {
    const [source, target] = k.split("||");
    links.push({ source: `pain:${source}`, target: `thread:${target}`, value: round2(v) });
  }

  return { links, matrix: Object.fromEntries(matrix) };
}

/**
 * E6: Metric Record-Breaking Step Frontier + Rolling Median & IQR Band
 */
export function computeMetricRecordEvolution(papers, metric, vocab, includeLowConfidence = false) {
  const better = getMetricDirection(metric, vocab);
  const points = [];
  for (const p of papers) {
    const val = getMetricValue(p, metric, includeLowConfidence);
    if (val == null) continue;
    points.push({
      paperId: p.id,
      title: p.title,
      year: p.year,
      value: val,
      architecture: p.architecture,
      isOwnWork: p.isOwnWork,
      confidence: p.specsConfidence?.[metric] || "high",
    });
  }

  points.sort((a, b) => a.year - b.year || a.paperId.localeCompare(b.paperId));
  if (!points.length) return { points: [], records: [], rolling: [], better };

  // Group by year to pick best paper per year when tied
  const byYear = new Map();
  for (const pt of points) {
    if (!byYear.has(pt.year)) byYear.set(pt.year, []);
    byYear.get(pt.year).push(pt);
  }
  const yearsSorted = [...byYear.keys()].sort((a, b) => a - b);

  const records = [];
  let bestVal = null;
  for (const yr of yearsSorted) {
    const candidates = byYear.get(yr);
    let yearBest = candidates[0];
    for (let i = 1; i < candidates.length; i++) {
      if (isBetter(candidates[i].value, yearBest.value, better)) {
        yearBest = candidates[i];
      }
    }
    if (bestVal == null || isBetter(yearBest.value, bestVal, better)) {
      records.push({
        year: yr,
        oldValue: bestVal,
        newValue: yearBest.value,
        paperId: yearBest.paperId,
        title: yearBest.title,
      });
      bestVal = yearBest.value;
    }
  }

  const allYears = [];
  for (let y = yearsSorted[0]; y <= yearsSorted[yearsSorted.length - 1]; y++) allYears.push(y);
  const rolling = rollingMedianIqr(points, allYears, 5, 5);

  return { points, records, rolling, better };
}

/**
 * E7: Multi-Facet Share Shift (3-year binning when annual n < 3)
 */
export function computeFacetShifts(papers, field, vocabItems = []) {
  if (!papers.length) return { bins: [], categories: [] };
  const minY = Math.min(...papers.map((p) => p.year));
  const maxY = Math.max(...papers.map((p) => p.year));

  // Group into 3-year bins for smooth, statistically meaningful share curves
  const binSize = maxY - minY > 12 ? 3 : 1;
  const bins = [];
  for (let y = minY; y <= maxY; y += binSize) {
    const end = Math.min(maxY, y + binSize - 1);
    const label = binSize === 1 ? `${y}` : `${y}–${end}`;
    const bp = papers.filter((p) => p.year >= y && p.year <= end);
    bins.push({ start: y, end, label, papers: bp, total: bp.length });
  }

  const catIds = vocabItems.length
    ? vocabItems.map((v) => v.id)
    : [
        ...new Set(
          papers.flatMap((p) => {
            const v = p[field];
            if (field === "country") return (p.affiliations || []).map((a) => a.country);
            if (field === "materialClass") return (p.specs?.materials || []).map((m) => m.class);
            return Array.isArray(v) ? v : v ? [v] : [];
          }),
        ),
      ];

  const categories = catIds
    .map((cid) => {
      const counts = [];
      const shares = [];
      for (const b of bins) {
        let c = 0;
        for (const p of b.papers) {
          let vals = [];
          if (field === "country") vals = (p.affiliations || []).map((a) => a.country);
          else if (field === "materialClass") vals = (p.specs?.materials || []).map((m) => m.class);
          else vals = Array.isArray(p[field]) ? p[field] : p[field] ? [p[field]] : [];
          if (vals.includes(cid)) c += 1 / Math.max(1, vals.length);
        }
        counts.push(round2(c));
        shares.push(b.total ? round2((c / b.total) * 100) : 0);
      }
      return { id: cid, counts, shares, total: round2(counts.reduce((s, v) => s + v, 0)) };
    })
    .filter((c) => c.total > 0);

  return {
    bins: bins.map((b) => ({ label: b.label, start: b.start, end: b.end, total: b.total })),
    categories,
  };
}

/**
 * §5.1 Periodization Evidence: 3-year sliding window Jensen-Shannon divergence of thread distributions.
 */
export function computePeriodizationJsCurve(papers, windowSize = 3) {
  if (!papers.length) return [];
  const minY = Math.min(...papers.map((p) => p.year));
  const maxY = Math.max(...papers.map((p) => p.year));
  const out = [];

  const threadDist = (yStart, yEnd) => {
    const dist = {};
    for (const p of papers) {
      if (p.year >= yStart && p.year <= yEnd) {
        for (const t of p.threads || []) dist[t] = (dist[t] || 0) + 1;
      }
    }
    return dist;
  };

  for (let y = minY + windowSize; y <= maxY - windowSize + 1; y++) {
    const prev = threadDist(y - windowSize, y - 1);
    const next = threadDist(y, y + windowSize - 1);
    const nPrev = Object.values(prev).reduce((s, v) => s + v, 0);
    const nNext = Object.values(next).reduce((s, v) => s + v, 0);
    if (nPrev >= 2 && nNext >= 2) {
      out.push({ year: y, jsd: round2(jensenShannonDivergence(prev, next, 2)) });
    }
  }
  return out;
}

/**
 * E8: Main Path Analysis using Search Path Count (SPC) on Citation DAG (§5.4).
 * Edges are [citingId, citedId]; knowledge flows forward: citedId -> citingId.
 * Falls back if edges.length < minEdges (default 30 unless overridden for unit tests).
 */
export function computeMainPathSpc(nodes, citationEdges, { minEdges = 30 } = {}) {
  const nodeSet = new Set(nodes.map((n) => (typeof n === "string" ? n : n.id)));
  const fwd = new Map(); // source(cited) -> [target(citing)]
  const rev = new Map(); // target(citing) -> [source(cited)]
  const inDeg = new Map();
  const outDeg = new Map();

  for (const id of nodeSet) {
    fwd.set(id, []);
    rev.set(id, []);
    inDeg.set(id, 0);
    outDeg.set(id, 0);
  }

  // Deduplicate edges and orient forward: cited -> citing
  const edgeKeys = new Set();
  const validEdges = [];
  for (const [citing, cited] of citationEdges) {
    if (!nodeSet.has(citing) || !nodeSet.has(cited) || citing === cited) continue;
    const key = `${cited}->${citing}`;
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    validEdges.push([cited, citing]);
    fwd.get(cited).push(citing);
    rev.get(citing).push(cited);
    outDeg.set(cited, outDeg.get(cited) + 1);
    inDeg.set(citing, inDeg.get(citing) + 1);
  }

  if (validEdges.length < minEdges) {
    return {
      degraded: true,
      edgeCount: validEdges.length,
      minEdges,
      spcEdges: [],
      mainPath: [],
    };
  }

  // Kahn's topological sort (guards against any accidental same-year cycles)
  const queue = [];
  const inDegCopy = new Map(inDeg);
  for (const [id, d] of inDegCopy.entries()) {
    if (d === 0) queue.push(id);
  }
  const topo = [];
  while (queue.length) {
    const u = queue.shift();
    topo.push(u);
    for (const v of fwd.get(u)) {
      inDegCopy.set(v, inDegCopy.get(v) - 1);
      if (inDegCopy.get(v) === 0) queue.push(v);
    }
  }
  const topoRank = new Map(topo.map((id, i) => [id, i]));

  // Keep only DAG-consistent edges
  const dagFwd = new Map();
  const dagRev = new Map();
  for (const id of topo) {
    dagFwd.set(id, []);
    dagRev.set(id, []);
  }
  for (const [u, v] of validEdges) {
    if (topoRank.has(u) && topoRank.has(v) && topoRank.get(u) < topoRank.get(v)) {
      dagFwd.get(u).push(v);
      dagRev.get(v).push(u);
    }
  }

  // Count paths from sources (N_minus) and to sinks (N_plus)
  const nMinus = new Map();
  for (const u of topo) {
    const preds = dagRev.get(u);
    if (!preds.length) nMinus.set(u, 1);
    else
      nMinus.set(
        u,
        preds.reduce((s, p) => s + (nMinus.get(p) || 0), 0),
      );
  }

  const nPlus = new Map();
  for (let i = topo.length - 1; i >= 0; i--) {
    const u = topo[i];
    const succs = dagFwd.get(u);
    if (!succs.length) nPlus.set(u, 1);
    else
      nPlus.set(
        u,
        succs.reduce((s, v) => s + (nPlus.get(v) || 0), 0),
      );
  }

  const spcEdges = [];
  const spcLookup = new Map();
  for (const u of topo) {
    for (const v of dagFwd.get(u)) {
      const spc = (nMinus.get(u) || 0) * (nPlus.get(v) || 0);
      spcEdges.push({ source: u, target: v, spc });
      spcLookup.set(`${u}->${v}`, spc);
    }
  }
  spcEdges.sort((a, b) => b.spc - a.spc);

  // Global Main Path via DP maximizing sum of SPC weights along a source-to-sink path
  const dp = new Map();
  const nextChoice = new Map();
  for (let i = topo.length - 1; i >= 0; i--) {
    const u = topo[i];
    const succs = dagFwd.get(u);
    if (!succs.length) {
      dp.set(u, 0);
    } else {
      let bestScore = -1;
      let bestV = null;
      for (const v of succs) {
        const w = (spcLookup.get(`${u}->${v}`) || 0) + (dp.get(v) || 0);
        if (w > bestScore) {
          bestScore = w;
          bestV = v;
        }
      }
      dp.set(u, bestScore);
      nextChoice.set(u, bestV);
    }
  }

  // Start at source with highest dp score
  let startNode = null;
  let bestStart = -1;
  for (const u of topo) {
    if (dagRev.get(u).length === 0 && (dp.get(u) || 0) > bestStart) {
      bestStart = dp.get(u) || 0;
      startNode = u;
    }
  }

  const mainPath = [];
  let curr = startNode;
  while (curr != null) {
    mainPath.push(curr);
    curr = nextChoice.get(curr) || null;
  }

  return {
    degraded: false,
    edgeCount: spcEdges.length,
    minEdges,
    spcEdges,
    mainPath,
  };
}
