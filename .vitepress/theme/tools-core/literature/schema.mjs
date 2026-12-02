/**
 * PAL Literature Schema & Derived Optical Metrics (§4)
 * Pure JS, zero Vue/DOM dependencies.
 */

export const METRIC_DIRECTIONS = {
  fullFov: "max",
  blindZone: "min",
  verticalFov: "max",
  fno: "min",
  efl: "none",
  ttl: "min",
  palDiameter: "min",
  compactness: "min",
  elementCount: "min",
  distortion: "min",
  tempRange: "max",
  relIllumination: "max",
  coldShieldEff: "max",
};

/**
 * Compute derived optical metrics from raw specs (§4.1 & §4.2).
 * - blindZone = 2 * thetaMin (0 if dual-channel frontChannel covers >= thetaMin)
 * - verticalFov = thetaMax - thetaMin
 * - fullFov = 2 * thetaMax
 * - compactness = ttl / imageHeight (fallback ttl / efl)
 * - tempRange = tempMax - tempMin
 */
export function computeDerivedSpecs(raw = {}) {
  const s = { ...raw };

  const hasMin = typeof s.thetaMin === "number" && Number.isFinite(s.thetaMin);
  const hasMax = typeof s.thetaMax === "number" && Number.isFinite(s.thetaMax);

  if (hasMin && hasMax && s.thetaMax > s.thetaMin) {
    const frontMax = s.frontChannel?.thetaMax;
    const isDualOverlap = typeof frontMax === "number" && frontMax >= s.thetaMin;
    s.blindZone = isDualOverlap ? 0 : round2(2 * s.thetaMin);
    s.verticalFov = round2(s.thetaMax - s.thetaMin);
    s.fullFov = round2(2 * s.thetaMax);
  } else if (hasMax && !hasMin) {
    s.fullFov = round2(2 * s.thetaMax);
  }

  if (typeof s.ttl === "number" && Number.isFinite(s.ttl) && s.ttl > 0) {
    if (typeof s.imageHeight === "number" && s.imageHeight > 0) {
      s.compactness = round2(s.ttl / s.imageHeight);
      s.compactnessFormula = "ttl/imageHeight";
    } else if (typeof s.efl === "number" && s.efl > 0) {
      s.compactness = round2(s.ttl / s.efl);
      s.compactnessFormula = "ttl/efl";
    }
  }

  if (
    typeof s.tempMin === "number" &&
    typeof s.tempMax === "number" &&
    s.tempMax > s.tempMin
  ) {
    s.tempRange = round2(s.tempMax - s.tempMin);
  }

  return s;
}

/**
 * Read a numeric metric value from a paper, respecting confidence filter (§4.3).
 * Derived metrics inherit the minimum confidence of their source fields.
 */
export function getMetricValue(paper, metric, includeLowConfidence = false) {
  const sp = paper?.specs;
  if (!sp) return null;
  let val = sp[metric];
  if (metric === "invFno") {
    val = typeof sp.fno === "number" && sp.fno > 0 ? round2(1 / sp.fno) : null;
  }
  if (typeof val !== "number" || !Number.isFinite(val)) return null;

  if (!includeLowConfidence) {
    const conf = getMetricConfidence(paper, metric);
    if (conf === "low") return null;
  }
  return val;
}

export function getMetricConfidence(paper, metric) {
  const map = paper?.specsConfidence || {};
  const deps = {
    fullFov: ["thetaMax"],
    blindZone: ["thetaMin", "frontChannel"],
    verticalFov: ["thetaMin", "thetaMax"],
    compactness: ["ttl", "imageHeight", "efl"],
    tempRange: ["tempMin", "tempMax"],
    invFno: ["fno"],
  };
  const keys = deps[metric] || [metric];
  const rank = { low: 0, medium: 1, high: 2 };
  let minR = 2;
  let found = false;
  for (const k of keys) {
    if (map[k] && map[k] in rank) {
      found = true;
      if (rank[map[k]] < minR) minR = rank[map[k]];
    }
  }
  if (!found) return "high";
  return minR === 0 ? "low" : minR === 1 ? "medium" : "high";
}

export function getMetricDirection(metric, vocab = null) {
  if (metric === "invFno") return "max";
  return vocab?.metrics?.[metric]?.better || METRIC_DIRECTIONS[metric] || "none";
}

export function isBetter(a, b, better) {
  if (better === "max") return a > b;
  if (better === "min") return a < b;
  return false;
}

export function round2(v) {
  return Math.round(v * 100) / 100;
}

export function getPaperEra(paper, eras = []) {
  return eras.find((e) => paper.year >= e.start && paper.year <= e.end) || null;
}
