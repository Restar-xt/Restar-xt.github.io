/**
 * Scientometrics & Bibliometrics Engine (Section A: A1-A4)
 * Pure JS, zero Vue/DOM dependencies.
 */
import { round2 } from "./schema.mjs";
import { fitGrowthModels, mean, quantile } from "./stats.mjs";

/**
 * A1: Annual publication growth + cumulative + Exponential/Logistic model fit.
 * Skips curve fitting if year span < 10 or total papers < 30.
 */
export function computeGrowthAnalysis(papers, groupBy = "architecture", lastCompleteYear = Infinity) {
  if (!papers.length) return { years: [], total: 0, annual: [], cumulative: [], stacks: {}, fit: null };
  const minY = Math.min(...papers.map((p) => p.year));
  const maxY = Math.max(...papers.map((p) => p.year));
  const years = [];
  for (let y = minY; y <= maxY; y++) years.push(y);

  const annual = years.map((y) => papers.filter((p) => p.year === y).length);
  const cumulative = [];
  let sum = 0;
  for (const c of annual) {
    sum += c;
    cumulative.push(sum);
  }

  // Build stacked series by groupBy
  const groupKeys = new Set();
  for (const p of papers) {
    const val = p[groupBy];
    if (Array.isArray(val)) val.forEach((v) => groupKeys.add(v));
    else if (val) groupKeys.add(val);
  }
  const stacks = {};
  for (const k of groupKeys) {
    stacks[k] = years.map((y) =>
      papers.filter((p) => {
        if (p.year !== y) return false;
        const v = p[groupBy];
        return Array.isArray(v) ? v.includes(k) : v === k;
      }).length,
    );
  }

  const fitYears = years.filter(year => year <= lastCompleteYear);
  const canFit = fitYears.at(-1) - minY >= 10 && cumulative[fitYears.length - 1] >= 30;
  const fit = canFit ? fitGrowthModels(fitYears, cumulative.slice(0, fitYears.length)) : null;

  return { years, total: papers.length, annual, cumulative, stacks, fit };
}

/**
 * A2: Venue distribution & Bradford's Law 3-zone partitioning (by equal 1/3 cumulative papers).
 * Only counts journal & conference papers (§11 Q3).
 */
export function computeBradfordZones(papers) {
  const venueTypeCounts = {};
  for (const p of papers) {
    const vt = p.venueType || "journal";
    venueTypeCounts[vt] = (venueTypeCounts[vt] || 0) + 1;
  }

  const eligible = papers.filter((p) => p.venueType === "journal" || p.venueType === "conference");
  const counts = new Map();
  for (const p of eligible) {
    const v = p.venueNorm || p.venue || "Unknown";
    counts.set(v, (counts.get(v) || 0) + 1);
  }

  const sorted = [...counts.entries()]
    .map(([venue, count]) => ({ venue, count }))
    .sort((a, b) => b.count - a.count || a.venue.localeCompare(b.venue));

  const total = eligible.length;
  const third1 = total / 3;
  const third2 = (2 * total) / 3;

  let cum = 0;
  const venues = sorted.map((item, idx) => {
    const prevCum = cum;
    cum += item.count;
    let zone = "peripheral";
    if (prevCum < third1) zone = "core";
    else if (prevCum < third2) zone = "related";
    return {
      rank: idx + 1,
      venue: item.venue,
      count: item.count,
      cumCount: cum,
      cumShare: total ? round2((cum / total) * 100) : 0,
      zone,
    };
  });

  return {
    totalEligible: total,
    venues,
    zones: {
      core: venues.filter((v) => v.zone === "core").length,
      related: venues.filter((v) => v.zone === "related").length,
      peripheral: venues.filter((v) => v.zone === "peripheral").length,
    },
    venueTypeCounts,
  };
}

/**
 * Simple deterministic Louvain-style modularity optimization on an undirected weighted graph.
 * Returns Map<nodeId, communityIndex>.
 */
export function detectLouvainCommunities(nodeIds, edges) {
  const adj = new Map(nodeIds.map((id) => [id, new Map()]));
  let m2 = 0;
  for (const { source, target, weight = 1 } of edges) {
    if (!adj.has(source) || !adj.has(target) || source === target) continue;
    adj.get(source).set(target, (adj.get(source).get(target) || 0) + weight);
    adj.get(target).set(source, (adj.get(target).get(source) || 0) + weight);
    m2 += 2 * weight;
  }

  const comm = new Map(nodeIds.map((id, idx) => [id, idx]));
  if (m2 === 0) return comm;

  const deg = new Map(
    nodeIds.map((id) => [id, [...adj.get(id).values()].reduce((s, w) => s + w, 0)]),
  );
  const commTot = new Map(nodeIds.map((id, idx) => [idx, deg.get(id)]));

  for (let pass = 0; pass < 15; pass++) {
    let moved = false;
    for (const u of nodeIds) {
      const curC = comm.get(u);
      const ki = deg.get(u);
      const neighComms = new Map();
      for (const [v, w] of adj.get(u).entries()) {
        const vc = comm.get(v);
        neighComms.set(vc, (neighComms.get(vc) || 0) + w);
      }

      // Remove u from curC temporarily
      commTot.set(curC, (commTot.get(curC) || 0) - ki);
      const kiInCur = neighComms.get(curC) || 0;
      let bestC = curC;
      let bestGain = kiInCur - (ki * (commTot.get(curC) || 0)) / m2;

      for (const [candC, kiIn] of neighComms.entries()) {
        const gain = kiIn - (ki * (commTot.get(candC) || 0)) / m2;
        if (gain > bestGain + 1e-9) {
          bestGain = gain;
          bestC = candC;
        }
      }

      comm.set(u, bestC);
      commTot.set(bestC, (commTot.get(bestC) || 0) + ki);
      if (bestC !== curC) moved = true;
    }
    if (!moved) break;
  }

  // Re-index communities 0..K-1 ordered by size desc
  const members = new Map();
  for (const [u, c] of comm.entries()) {
    if (!members.has(c)) members.set(c, []);
    members.get(c).push(u);
  }
  const sortedComms = [...members.entries()].sort((a, b) => b[1].length - a[1].length);
  const remapped = new Map();
  sortedComms.forEach(([, list], idx) => {
    for (const u of list) remapped.set(u, idx);
  });
  return remapped;
}

/**
 * Newman-Girvan weighted modularity Q for an undirected graph and community map.
 */
export function computeModularity(nodeIds, edges, comms) {
  let m2 = 0;
  const deg = new Map(nodeIds.map((id) => [id, 0]));
  for (const { source, target, weight = 1 } of edges) {
    if (!deg.has(source) || !deg.has(target) || source === target) continue;
    deg.set(source, deg.get(source) + weight);
    deg.set(target, deg.get(target) + weight);
    m2 += 2 * weight;
  }
  if (m2 === 0) return 0;

  const commInternal = new Map();
  const commDegree = new Map();
  for (const id of nodeIds) {
    const c = comms.get(id);
    commDegree.set(c, (commDegree.get(c) || 0) + (deg.get(id) || 0));
  }
  for (const { source, target, weight = 1 } of edges) {
    if (!deg.has(source) || !deg.has(target) || source === target) continue;
    if (comms.get(source) === comms.get(target)) {
      const c = comms.get(source);
      commInternal.set(c, (commInternal.get(c) || 0) + 2 * weight);
    }
  }
  let q = 0;
  for (const [c, totDeg] of commDegree.entries()) {
    const inW = commInternal.get(c) || 0;
    q += inW / m2 - (totDeg / m2) ** 2;
  }
  return round2(q);
}

/**
 * D3: Author or Institution Ecosystem (Full & Fractional Counts, Price's Law, Louvain Network, Countries)
 */
export function computeAuthorEcosystem(papers, mode = "author", topN = 15) {
  const entityMap = new Map(); // id -> { id, name, country, total, fractional, byYear: Map, paperIds: Set }
  const edgeMap = new Map();
  const countryMap = new Map();
  let multiAuthorCount = 0;
  let intlCollabCount = 0;

  for (const p of papers) {
    if ((p.authors || []).length >= 2) multiAuthorCount++;
    const pCountries = [...new Set((p.affiliations || []).map((a) => a.country).filter(Boolean))];
    if (pCountries.length >= 2) intlCollabCount++;
    for (const c of pCountries) {
      countryMap.set(c, (countryMap.get(c) || 0) + 1);
    }

    let entities = [];
    if (mode === "institution") {
      const seen = new Set();
      for (const a of p.affiliations || []) {
        const eid = a.normId || a.name;
        if (!seen.has(eid)) {
          seen.add(eid);
          entities.push({ id: eid, name: a.name, country: a.country });
        }
      }
    } else {
      const seen = new Set();
      for (const a of p.authors || []) {
        const eid = a.authorId || a.name.toLowerCase();
        if (!seen.has(eid)) {
          seen.add(eid);
          entities.push({ id: eid, name: a.name });
        }
      }
    }

    const frac = entities.length ? 1 / entities.length : 0;
    for (const e of entities) {
      if (!entityMap.has(e.id)) {
        entityMap.set(e.id, {
          id: e.id,
          name: e.name,
          country: e.country || "",
          total: 0,
          fractional: 0,
          byYear: new Map(),
          paperIds: new Set(),
        });
      }
      const rec = entityMap.get(e.id);
      rec.total++;
      rec.fractional += frac;
      rec.byYear.set(p.year, (rec.byYear.get(p.year) || 0) + 1);
      rec.paperIds.add(p.id);
    }

    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const [a, b] = [entities[i].id, entities[j].id].sort();
        const k = `${a}||${b}`;
        edgeMap.set(k, (edgeMap.get(k) || 0) + 1);
      }
    }
  }

  const allEntities = [...entityMap.values()].sort(
    (a, b) => b.total - a.total || b.fractional - a.fractional || a.name.localeCompare(b.name),
  );
  const maxTotal = allEntities[0]?.total || 0;
  const priceThreshold = maxTotal ? round2(0.749 * Math.sqrt(maxTotal)) : 0;
  const coreEntities = allEntities.filter((e) => e.total >= Math.ceil(priceThreshold));
  const corePaperIds = new Set();
  for (const ce of coreEntities) {
    for (const pid of ce.paperIds) corePaperIds.add(pid);
  }

  const toRow = (e) => {
    const years = [...e.byYear.keys()].sort((a, b) => a - b);
    return {
      id: e.id,
      name: e.name,
      country: e.country,
      total: e.total,
      fractional: round2(e.fractional),
      startYear: years[0],
      endYear: years[years.length - 1],
      points: years.map((y) => ({ year: y, count: e.byYear.get(y) })),
    };
  };

  const lifecycle = allEntities.slice(0, topN).map(toRow);
  const lifecycleFractional = [...allEntities]
    .sort((a, b) => b.fractional - a.fractional || b.total - a.total || a.name.localeCompare(b.name))
    .slice(0, topN)
    .map(toRow);

  // Co-authorship network (filter nodes with degree >= 2 or total >= 2)
  const rawEdges = [...edgeMap.entries()].map(([k, weight]) => {
    const [source, target] = k.split("||");
    return { source, target, weight };
  });
  const degree = new Map();
  for (const e of rawEdges) {
    degree.set(e.source, (degree.get(e.source) || 0) + 1);
    degree.set(e.target, (degree.get(e.target) || 0) + 1);
  }
  const activeNodeIds = [...entityMap.keys()].filter(
    (id) => (degree.get(id) || 0) >= 2 || (entityMap.get(id)?.total || 0) >= 2,
  );
  const activeSet = new Set(activeNodeIds);
  const edges = rawEdges.filter((e) => activeSet.has(e.source) && activeSet.has(e.target));
  const comms = detectLouvainCommunities(activeNodeIds, edges);
  const modularity = computeModularity(activeNodeIds, edges, comms);
  const communityCount = new Set(comms.values()).size;

  const nodes = activeNodeIds.map((id) => ({
    id,
    name: entityMap.get(id).name,
    value: entityMap.get(id).total,
    fractional: round2(entityMap.get(id).fractional),
    community: comms.get(id) || 0,
  }));

  const countries = [...countryMap.entries()]
    .map(([country, count]) => ({
      country,
      count,
      share: papers.length ? round2((count / papers.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));

  const totalFractional = round2(allEntities.reduce((s, e) => s + e.fractional, 0));

  return {
    totalEntities: allEntities.length,
    totalFractional,
    priceThreshold,
    coreCount: coreEntities.length,
    coreCoverage: papers.length ? round2((corePaperIds.size / papers.length) * 100) : 0,
    multiAuthorCount,
    multiAuthorRate: papers.length ? round2((multiAuthorCount / papers.length) * 100) : 0,
    intlCollabCount,
    intlCollabRate: papers.length ? round2((intlCollabCount / papers.length) * 100) : 0,
    countries,
    lifecycle,
    lifecycleFractional,
    network: { nodes, edges, modularity, communityCount },
  };
}

/**
 * A4 View 1: Callon Strategic Diagram (Centrality x Density on keyword co-occurrence network).
 * Clusters with < minClusterSize (default 3) keywords are omitted.
 */
export function computeCallonStrategicDiagram(papers, { minFreq = 2, minClusterSize = 3 } = {}) {
  const kwFreq = new Map();
  const coMap = new Map();

  for (const p of papers) {
    const kws = [...new Set((p.keywordsNorm || []).filter(k => !["done", "unread", "reading"].includes(k)))];
    for (const k of kws) kwFreq.set(k, (kwFreq.get(k) || 0) + 1);
    for (let i = 0; i < kws.length; i++) {
      for (let j = i + 1; j < kws.length; j++) {
        const [a, b] = [kws[i], kws[j]].sort();
        const key = `${a}||${b}`;
        coMap.set(key, (coMap.get(key) || 0) + 1);
      }
    }
  }

  const activeKws = [...kwFreq.entries()]
    .filter(([, c]) => c >= minFreq)
    .map(([k]) => k);
  const activeSet = new Set(activeKws);

  // Equivalence index e_ij = c_ij^2 / (c_i * c_j) (standard Callon et al., 1991)
  const edges = [];
  for (const [key, cij] of coMap.entries()) {
    const [a, b] = key.split("||");
    if (!activeSet.has(a) || !activeSet.has(b)) continue;
    const eq = (cij * cij) / (kwFreq.get(a) * kwFreq.get(b));
    edges.push({ source: a, target: b, weight: eq, coCount: cij });
  }

  const comms = detectLouvainCommunities(activeKws, edges);
  const clusterMembers = new Map();
  for (const k of activeKws) {
    const c = comms.get(k);
    if (!clusterMembers.has(c)) clusterMembers.set(c, []);
    clusterMembers.get(c).push(k);
  }

  const clusters = [];
  for (const [cid, members] of clusterMembers.entries()) {
    if (members.length < minClusterSize) continue;
    const mSet = new Set(members);
    let extSum = 0;
    let intSum = 0;
    let intCount = 0;

    for (const e of edges) {
      const inA = mSet.has(e.source);
      const inB = mSet.has(e.target);
      if (inA && inB) {
        intSum += e.weight;
        intCount++;
      } else if (inA || inB) {
        extSum += e.weight;
      }
    }

    const centrality = round2(extSum * 10);
    const density = intCount ? round2((intSum / intCount) * 100) : 0;
    const sortedMembers = [...members].sort((a, b) => (kwFreq.get(b) || 0) - (kwFreq.get(a) || 0));
    clusters.push({
      id: cid,
      label: sortedMembers[0],
      keywords: sortedMembers,
      size: members.length,
      totalFreq: sortedMembers.reduce((s, k) => s + (kwFreq.get(k) || 0), 0),
      centrality,
      density,
    });
  }

  const medC = clusters.length ? quantile(clusters.map((c) => c.centrality).sort((a, b) => a - b), 0.5) : 0;
  const medD = clusters.length ? quantile(clusters.map((c) => c.density).sort((a, b) => a - b), 0.5) : 0;

  for (const c of clusters) {
    if (c.centrality >= medC && c.density >= medD) c.quadrant = "motor";
    else if (c.centrality < medC && c.density >= medD) c.quadrant = "niche";
    else if (c.centrality < medC && c.density < medD) c.quadrant = "emerging";
    else c.quadrant = "basic";
  }

  return { clusters, medianCentrality: round2(medC), medianDensity: round2(medD) };
}

/**
 * A4 View 2: Kleinberg 2-State Burst Detection (Viterbi DP) on keyword time series.
 * Params: s (scaling factor, default 2), gamma (transition cost, default 1).
 * Keywords with total freq < minFreq (default 3) are excluded.
 */
export function computeKleinbergBursts(papers, { s = 2.0, gamma = 1.0, minFreq = 3, topN = 20 } = {}) {
  if (!papers.length) return { years: [], bursts: [], method: "kleinberg" };
  const minY = Math.min(...papers.map((p) => p.year));
  const maxY = Math.max(...papers.map((p) => p.year));
  const years = [];
  for (let y = minY; y <= maxY; y++) years.push(y);
  const T = years.length;
  if (T < 3) return { years, bursts: [], method: "insufficient" };

  const totalPerYear = years.map((y) => papers.filter((p) => p.year === y).length);
  const totalDocs = totalPerYear.reduce((a, b) => a + b, 0);
  if (totalDocs === 0) return { years, bursts: [], method: "insufficient" };

  // Collect keyword counts per year
  const kwCounts = new Map();
  for (const p of papers) {
    const yIdx = p.year - minY;
    for (const k of new Set((p.keywordsNorm || []).filter(k => !["done", "unread", "reading"].includes(k)))) {
      if (!kwCounts.has(k)) kwCounts.set(k, new Array(T).fill(0));
      kwCounts.get(k)[yIdx]++;
    }
  }

  const bursts = [];
  const logComb = (n, r) => {
    if (r <= 0 || r >= n) return 0;
    let res = 0;
    for (let i = 1; i <= r; i++) res += Math.log((n - r + i) / i);
    return res;
  };
  const binomNegLogLik = (d, r, p) => {
    const pc = Math.min(0.9999, Math.max(1e-6, p));
    return -(logComb(d, r) + r * Math.log(pc) + (d - r) * Math.log(1 - pc));
  };

  const tau = gamma * Math.log(Math.max(2, T));

  for (const [kw, series] of kwCounts.entries()) {
    const totalR = series.reduce((a, b) => a + b, 0);
    if (totalR < minFreq) continue;

    const p0 = totalR / totalDocs;
    const p1 = Math.min(0.99, p0 * s);
    if (p1 <= p0) continue;

    // 2-state Viterbi: state 0 = base, state 1 = burst
    const dp = Array.from({ length: T }, () => [0, 0]);
    const back = Array.from({ length: T }, () => [0, 0]);

    dp[0][0] = binomNegLogLik(totalPerYear[0], series[0], p0);
    dp[0][1] = tau + binomNegLogLik(totalPerYear[0], series[0], p1);

    for (let t = 1; t < T; t++) {
      const c0 = binomNegLogLik(totalPerYear[t], series[t], p0);
      const c1 = binomNegLogLik(totalPerYear[t], series[t], p1);

      // To state 0 (cost of 1->0 is 0)
      if (dp[t - 1][0] <= dp[t - 1][1]) {
        dp[t][0] = dp[t - 1][0] + c0;
        back[t][0] = 0;
      } else {
        dp[t][0] = dp[t - 1][1] + c0;
        back[t][0] = 1;
      }

      // To state 1 (cost of 0->1 is tau)
      const from0 = dp[t - 1][0] + tau;
      const from1 = dp[t - 1][1];
      if (from0 <= from1) {
        dp[t][1] = from0 + c1;
        back[t][1] = 0;
      } else {
        dp[t][1] = from1 + c1;
        back[t][1] = 1;
      }
    }

    const states = new Array(T).fill(0);
    states[T - 1] = dp[T - 1][1] < dp[T - 1][0] ? 1 : 0;
    for (let t = T - 2; t >= 0; t--) {
      states[t] = back[t + 1][states[t + 1]];
    }

    // Extract contiguous burst intervals and compute burst weight = sum(sigma(0,r,d) - sigma(1,r,d))
    let t = 0;
    while (t < T) {
      if (states[t] === 1) {
        const startIdx = t;
        let strength = 0;
        while (t < T && states[t] === 1) {
          strength +=
            binomNegLogLik(totalPerYear[t], series[t], p0) -
            binomNegLogLik(totalPerYear[t], series[t], p1);
          t++;
        }
        const endIdx = t - 1;
        if (strength > 0) {
          bursts.push({
            keyword: kw,
            startYear: years[startIdx],
            endYear: years[endIdx],
            strength: round2(strength),
            totalFreq: totalR,
          });
        }
      } else {
        t++;
      }
    }
  }

  bursts.sort((a, b) => b.strength - a.strength || a.startYear - b.startYear);
  return { years, bursts: bursts.slice(0, topN), method: "kleinberg" };
}

/**
 * D5: Local Citation Metrics (LCS Top N, Citation Lag Histogram, Half-Life, Price Index, Era Flow)
 */
export function computeLocalCitationMetrics(papers, citationEdges = [], eras = [], { topN = 12, refYear } = {}) {
  const byId = new Map(papers.map((p) => [p.id, p]));
  const maxYear = refYear || (papers.length ? Math.max(...papers.map((p) => p.year)) : new Date().getFullYear());
  const lcsCount = new Map();
  const lagValues = [];
  const eraFlowMap = new Map();

  const findEraId = (year) => eras.find((e) => year >= e.start && year <= e.end)?.id || null;

  let validEdges = 0;
  for (const edge of citationEdges || []) {
    const [citingId, citedId] = Array.isArray(edge) ? edge : [edge.source, edge.target];
    const citing = byId.get(citingId);
    const cited = byId.get(citedId);
    if (!citing || !cited || citingId === citedId) continue;
    validEdges++;
    lcsCount.set(citedId, (lcsCount.get(citedId) || 0) + 1);

    const lag = citing.year - cited.year;
    if (lag >= 0) lagValues.push(lag);

    const fromEra = findEraId(citing.year);
    const toEra = findEraId(cited.year);
    if (fromEra && toEra) {
      const k = `${fromEra}||${toEra}`;
      eraFlowMap.set(k, (eraFlowMap.get(k) || 0) + 1);
    }
  }

  const topCited = [...lcsCount.entries()]
    .map(([id, lcs]) => {
      const p = byId.get(id);
      const age = Math.max(1, maxYear - p.year + 1);
      return {
        id,
        title: p.title,
        titleZh: p.titleZh || null,
        author: p.authors?.[0]?.name || id,
        year: p.year,
        eraId: findEraId(p.year),
        lcs,
        lcsPerYear: round2(lcs / age),
      };
    })
    .sort((a, b) => b.lcs - a.lcs || a.year - b.year)
    .slice(0, topN);

  const sortedLags = [...lagValues].sort((a, b) => a - b);
  const halfLife = sortedLags.length ? round2(quantile(sortedLags, 0.5)) : null;
  const meanLag = sortedLags.length ? round2(mean(sortedLags)) : null;
  const within5 = sortedLags.filter((v) => v <= 5).length;
  const priceIndex = sortedLags.length ? round2((within5 / sortedLags.length) * 100) : null;

  const lagCounts = new Map();
  for (const l of sortedLags) lagCounts.set(l, (lagCounts.get(l) || 0) + 1);
  const maxLag = sortedLags.length ? sortedLags[sortedLags.length - 1] : 0;
  let cum = 0;
  const lags = [];
  for (let l = 0; l <= maxLag; l++) {
    const count = lagCounts.get(l) || 0;
    cum += count;
    lags.push({
      lag: l,
      count,
      cumShare: sortedLags.length ? round2((cum / sortedLags.length) * 100) : 0,
    });
  }

  const eraMatrix = [...eraFlowMap.entries()].map(([k, count]) => {
    const [fromEraId, toEraId] = k.split("||");
    return { fromEraId, toEraId, count };
  });

  return {
    totalEdges: validEdges,
    citedPaperCount: lcsCount.size,
    avgInternalRefs: papers.length ? round2(validEdges / papers.length) : 0,
    topCited,
    lags,
    halfLife,
    meanLag,
    priceIndex,
    eraMatrix,
  };
}

/**
 * D6: Corpus Composition (Language × VenueType, PaperType × Era)
 */
export function computeCorpusComposition(papers, eras = []) {
  const venueOrder = ["journal", "conference", "thesis", "book", "patent"];
  const langOrder = ["en", "zh"];

  const langByVenue = venueOrder
    .map((vt) => {
      const subset = papers.filter((p) => (p.venueType || "journal") === vt);
      const en = subset.filter((p) => p.language === "en").length;
      const zh = subset.filter((p) => p.language === "zh").length;
      const other = subset.length - en - zh;
      return { venueType: vt, total: subset.length, en, zh, other };
    })
    .filter((r) => r.total > 0);

  const langTotals = {
    en: papers.filter((p) => p.language === "en").length,
    zh: papers.filter((p) => p.language === "zh").length,
  };

  const paperTypeOrder = ["design", "system", "algorithm", "theory", "test", "fabrication", "review"];
  const activeTypes = paperTypeOrder.filter((pt) => papers.some((p) => p.paperType === pt));

  const paperTypeByEra = (eras || []).map((era) => {
    const inEra = papers.filter((p) => p.year >= era.start && p.year <= era.end);
    const counts = {};
    const shares = {};
    for (const pt of activeTypes) {
      const c = inEra.filter((p) => p.paperType === pt).length;
      counts[pt] = c;
      shares[pt] = inEra.length ? round2((c / inEra.length) * 100) : 0;
    }
    return {
      eraId: era.id,
      name: era.name,
      start: era.start,
      end: era.end,
      total: inEra.length,
      counts,
      shares,
    };
  });

  return { langOrder, langTotals, langByVenue, activeTypes, paperTypeByEra };
}
