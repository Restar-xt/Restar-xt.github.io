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
 * - theta is measured from the forward axis (90° is horizontal).
 * - blindZone is the full central blind angle. blindRingWidth is a radial width.
 * - verticalFov = thetaMax - thetaMin
 * - fullFov = 2 * thetaMax
 * - compactness = ttl / imageHeight
 * - tempRange = tempMax - tempMin
 */
export function computeDerivedSpecs(raw = {}) {
  const s = { ...raw };

  const hasMin = typeof s.thetaMin === "number" && Number.isFinite(s.thetaMin);
  const hasMax = typeof s.thetaMax === "number" && Number.isFinite(s.thetaMax);

  if (hasMin && hasMax && s.thetaMax > s.thetaMin) {
    const frontMax = s.frontChannel?.thetaMax;
    const hasFront = Number.isFinite(frontMax) && frontMax > 0;
    s.coverage = hasFront ? [[0, frontMax], [s.thetaMin, s.thetaMax]] : [[s.thetaMin, s.thetaMax]];
    s.blindZone = hasFront ? 0 : round2(2 * s.thetaMin);
    s.blindRingWidth = hasFront ? round2(Math.max(0, s.thetaMin - frontMax)) : 0;
    s.blindZoneFree = s.blindZone === 0 && s.blindRingWidth === 0;
    s.verticalFov = round2(s.thetaMax - s.thetaMin);
    s.fullFov = round2(2 * s.thetaMax);
  } else if (hasMax && !hasMin) {
    s.fullFov = round2(2 * s.thetaMax);
  }

  delete s.compactness;
  delete s.compactnessFormula;
  if (Number.isFinite(s.ttl) && s.ttl > 0 && Number.isFinite(s.imageHeight) && s.imageHeight > 0) {
    s.compactness = round2(s.ttl / s.imageHeight);
    s.compactnessFormula = "ttl/imageHeight";
  }
  if (Number.isFinite(s.pixelPitchUm) && s.pixelPitchUm > 0) {
    s.nyquistLpMm = 500 / s.pixelPitchUm;
    if (Number.isFinite(s.mtf?.freq) && Math.abs(s.mtf.freq - s.nyquistLpMm) <= 0.5 && s.mtf.field === "all") {
      s.mtfAtNyquist = s.mtf.value;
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
  if (metric === "distortion" && sp.distortionModel !== "f-theta") return null;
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
    compactness: ["ttl", "imageHeight"],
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

export function uniqueDesigns(papers) {
  const seen = new Set();
  return papers.filter(p => {
    const key = p.designId || p.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function designsInBand(papers, band = "vis") {
  return uniqueDesigns(papers.filter(p => p.spectrum?.length === 1 && p.spectrum[0] === band));
}

export function getPaperEra(paper, eras = []) {
  return eras.find((e) => paper.year >= e.start && paper.year <= e.end) || null;
}
