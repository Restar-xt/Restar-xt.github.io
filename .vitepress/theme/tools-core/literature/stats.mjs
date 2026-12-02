/**
 * General Statistical Primitives for PAL Literature Analytics
 * Pure JS, zero DOM/Vue dependencies.
 */

export function mean(arr) {
  if (!arr.length) return null;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

export function quantile(sortedArr, q) {
  if (!sortedArr.length) return null;
  const pos = (sortedArr.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedArr[base + 1] !== undefined) {
    return sortedArr[base] + rest * (sortedArr[base + 1] - sortedArr[base]);
  }
  return sortedArr[base];
}

export function fiveNumberSummary(values) {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  const n = valid.length;
  if (!n) return null;
  const q1 = quantile(valid, 0.25);
  const med = quantile(valid, 0.5);
  const q3 = quantile(valid, 0.75);
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  const inliers = valid.filter((v) => v >= lowFence && v <= highFence);
  const min = inliers.length ? inliers[0] : valid[0];
  const max = inliers.length ? inliers[inliers.length - 1] : valid[n - 1];
  const outliers = valid.filter((v) => v < lowFence || v > highFence);
  return { n, min, q1, median: med, q3, max, iqr, mean: mean(valid), outliers };
}

/**
 * Rolling median and IQR band across years (window = 5 years default, gap if n < minN).
 */
export function rollingMedianIqr(points, years, windowSize = 5, minN = 5) {
  const half = Math.floor(windowSize / 2);
  return years.map((yr) => {
    const vals = points
      .filter((p) => p.year >= yr - half && p.year <= yr + half)
      .map((p) => p.value)
      .sort((a, b) => a - b);
    if (vals.length < minN) {
      return { year: yr, n: vals.length, median: null, q1: null, q3: null };
    }
    return {
      year: yr,
      n: vals.length,
      median: quantile(vals, 0.5),
      q1: quantile(vals, 0.25),
      q3: quantile(vals, 0.75),
    };
  });
}

/**
 * Assign average ranks (1-based) with tie handling.
 */
export function averageRanks(values) {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = avgRank;
    i = j + 1;
  }
  return ranks;
}

/**
 * Pearson correlation on paired finite arrays.
 */
export function pearson(xs, ys) {
  const n = xs.length;
  if (n < 2) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

/**
 * Spearman rank correlation with tie handling and pairwise deletion of nulls/NaNs.
 */
export function spearman(xs, ys) {
  const px = [];
  const py = [];
  const len = Math.min(xs.length, ys.length);
  for (let i = 0; i < len; i++) {
    if (
      typeof xs[i] === "number" &&
      Number.isFinite(xs[i]) &&
      typeof ys[i] === "number" &&
      Number.isFinite(ys[i])
    ) {
      px.push(xs[i]);
      py.push(ys[i]);
    }
  }
  const n = px.length;
  if (n < 3) return { r: null, n };
  const rx = averageRanks(px);
  const ry = averageRanks(py);
  const r = pearson(rx, ry);
  return { r: Math.round(r * 1000) / 1000, n };
}

/**
 * Normal CDF approximation (Abramowitz & Stegun 7.1.26) for two-sided p-values.
 */
export function normalCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

/**
 * Two-sided Mann-Whitney U test (normal approximation with tie correction).
 */
export function mannWhitneyU(groupA, groupB) {
  const a = groupA.filter((v) => typeof v === "number" && Number.isFinite(v));
  const b = groupB.filter((v) => typeof v === "number" && Number.isFinite(v));
  const n1 = a.length;
  const n2 = b.length;
  if (n1 < 2 || n2 < 2) return { u: null, z: null, p: null, n1, n2 };

  const combined = [...a, ...b];
  const ranks = averageRanks(combined);
  const r1 = ranks.slice(0, n1).reduce((s, v) => s + v, 0);
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const u = Math.min(u1, u2);

  // Tie correction
  const counts = new Map();
  for (const v of combined) counts.set(v, (counts.get(v) || 0) + 1);
  let tieTerm = 0;
  for (const c of counts.values()) {
    if (c > 1) tieTerm += c * c * c - c;
  }
  const N = n1 + n2;
  const mu = (n1 * n2) / 2;
  const variance = ((n1 * n2) / 12) * (N + 1 - tieTerm / (N * (N - 1)));
  if (variance <= 0) return { u, z: 0, p: 1, n1, n2 };
  const z = (Math.abs(u - mu) - 0.5) / Math.sqrt(variance);
  const p = Math.min(1, Math.max(0, 2 * (1 - normalCdf(Math.max(0, z)))));
  return { u, z: Math.round(z * 1000) / 1000, p: Math.round(p * 10000) / 10000, n1, n2 };
}

/**
 * Jensen-Shannon Divergence between two discrete probability distributions (base 2 -> [0, 1]).
 */
export function jensenShannonDivergence(distP, distQ, base = 2) {
  const keys = new Set([...Object.keys(distP), ...Object.keys(distQ)]);
  let sumP = 0;
  let sumQ = 0;
  for (const k of keys) {
    sumP += Math.max(0, distP[k] || 0);
    sumQ += Math.max(0, distQ[k] || 0);
  }
  if (sumP === 0 || sumQ === 0) return 0;

  const logBase = Math.log(base);
  let klPM = 0;
  let klQM = 0;
  for (const k of keys) {
    const p = Math.max(0, distP[k] || 0) / sumP;
    const q = Math.max(0, distQ[k] || 0) / sumQ;
    const m = 0.5 * (p + q);
    if (p > 0 && m > 0) klPM += p * (Math.log(p / m) / logBase);
    if (q > 0 && m > 0) klQM += q * (Math.log(q / m) / logBase);
  }
  return 0.5 * (klPM + klQM);
}

/**
 * Fit Exponential y = a * exp(b * x) and Logistic y = K / (1 + exp(-r * (x - x0)))
 * to cumulative counts. Returns R², AIC, and predicted values.
 */
export function fitGrowthModels(xs, ys) {
  const n = xs.length;
  if (n < 5) return null;
  const x0Base = xs[0];
  const tx = xs.map((x) => x - x0Base);
  const yMean = mean(ys);
  const ssTot = ys.reduce((s, y) => s + (y - yMean) ** 2, 0) || 1;

  // 1. Exponential fit via log-linear OLS on positive y
  const posIdx = ys.map((y, i) => (y > 0 ? i : -1)).filter((i) => i >= 0);
  let expModel = null;
  if (posIdx.length >= 3) {
    const lx = posIdx.map((i) => tx[i]);
    const ly = posIdx.map((i) => Math.log(ys[i]));
    const mx = mean(lx);
    const my = mean(ly);
    let num = 0;
    let den = 0;
    for (let i = 0; i < lx.length; i++) {
      num += (lx[i] - mx) * (ly[i] - my);
      den += (lx[i] - mx) ** 2;
    }
    const b = den > 0 ? num / den : 0;
    const a = Math.exp(my - b * mx);
    const pred = tx.map((t) => a * Math.exp(b * t));
    const rss = ys.reduce((s, y, i) => s + (y - pred[i]) ** 2, 0);
    const r2 = Math.max(0, 1 - rss / ssTot);
    const aic = n * Math.log(Math.max(rss / n, 1e-9)) + 2 * 2;
    expModel = {
      type: "exponential",
      params: { a, b },
      r2: Math.round(r2 * 10000) / 10000,
      aic: Math.round(aic * 100) / 100,
      predicted: pred.map((v) => Math.round(v * 100) / 100),
    };
  }

  // 2. Logistic fit via grid search over carrying capacity K + log-linearized logit regression
  const maxY = Math.max(...ys);
  let bestLog = null;
  for (let mult = 1.05; mult <= 4.0; mult += 0.08) {
    const K = maxY * mult;
    const pts = [];
    for (let i = 0; i < n; i++) {
      if (ys[i] > 0 && ys[i] < K * 0.995) {
        pts.push({ t: tx[i], z: Math.log(K / ys[i] - 1) });
      }
    }
    if (pts.length < 3) continue;
    const mt = mean(pts.map((p) => p.t));
    const mz = mean(pts.map((p) => p.z));
    let num = 0;
    let den = 0;
    for (const p of pts) {
      num += (p.t - mt) * (p.z - mz);
      den += (p.t - mt) ** 2;
    }
    if (den <= 0) continue;
    const slope = num / den; // = -r
    const r = -slope;
    if (r <= 0.005 || r > 2.5) continue;
    const intercept = mz - slope * mt; // = r * t0
    const t0 = intercept / r;
    const pred = tx.map((t) => K / (1 + Math.exp(-r * (t - t0))));
    const rss = ys.reduce((s, y, i) => s + (y - pred[i]) ** 2, 0);
    if (!bestLog || rss < bestLog.rss) {
      const r2 = Math.max(0, 1 - rss / ssTot);
      const aic = n * Math.log(Math.max(rss / n, 1e-9)) + 2 * 3;
      bestLog = {
        type: "logistic",
        rss,
        params: { K: Math.round(K * 10) / 10, r: Math.round(r * 1000) / 1000, inflectionYear: Math.round(x0Base + t0) },
        r2: Math.round(r2 * 10000) / 10000,
        aic: Math.round(aic * 100) / 100,
        predicted: pred.map((v) => Math.round(v * 100) / 100),
      };
    }
  }
  if (bestLog) delete bestLog.rss;

  const preferred =
    bestLog && expModel
      ? bestLog.aic <= expModel.aic
        ? "logistic"
        : "exponential"
      : bestLog
        ? "logistic"
        : "exponential";

  return { exponential: expModel, logistic: bestLog, preferred };
}
