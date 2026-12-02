import { isGlass } from "../lens/schema.mjs";
import { surfaceSag, surfaceSlope, convertConic, computeVertexZ, sampleSurfaceProfile } from "./sag.mjs";
import { analyzeParaxial } from "./paraxial.mjs";
import { traceMeridional } from "./realray.mjs";
import { identifyElements, isVirtualSurface } from "./topology.mjs";

/** Preview metadata only. Never writes semiDiameter into the prescription. */
export function checkGeometry(sys, paraxialResult = null, realResult = null) {
  const surfaces = sys?.surfaces || [];
  const convention = sys?.asphereConvention || "STANDARD";
  const paraxial = paraxialResult || analyzeParaxial(sys);
  const real = realResult || traceMeridional(sys, paraxial);
  const zs = computeVertexZ(surfaces);
  const elements = identifyElements(surfaces);
  const issues = [];
  const apertures = surfaces.map((s, i) => {
    const specified = Number.isFinite(s.semiDiameter) && s.semiDiameter > 0;
    const rayEnvelope = real.valid ? real.envelopes[i] : (paraxial.surfaces[i]?.raySemiDia || 0);
    const target = specified ? s.semiDiameter : Math.max(0.2, rayEnvelope * 1.05);
    return { surfaceIndex: i, id: s.id, source: specified ? "specified" : real.valid ? "real_ray" : "paraxial_fallback",
      specifiedSemiDia: specified ? s.semiDiameter : null, rayEnvelope, targetSemiDia: target,
      clearSemiDia: target, mechSemiDia: target, semiDia: target, estimated: !specified,
      limited: false, limitReason: "none", rayEnvelopeExceeded: false };
  });
  const limit = (i, value, reason) => {
    const a = apertures[i];
    if (a.estimated && value < a.clearSemiDia - 1e-10) {
      a.clearSemiDia = Math.max(0, value); a.limited = true; a.limitReason = reason;
    }
  };
  const bisect = (hi, safe) => {
    let lo = 0;
    if (!safe(0)) return 0;
    for (let j = 0; j < 24; j++) {
      const mid = (lo + hi) / 2;
      if (safe(mid)) lo = mid; else hi = mid;
    }
    return lo;
  };
  for (const [i, s] of surfaces.entries()) {
    const a = apertures[i];
    if (!a.estimated) continue;
    if (!real.valid) {
      const cap = Math.max(2.5 * (paraxial.epd || 2) / 2, Number.isFinite(s.radius) ? 0.8 * Math.abs(s.radius) : 0);
      limit(i, cap, "fallback_cap");
    }
    const k = convertConic(s.conic, convention);
    if (Number.isFinite(s.radius) && s.radius !== 0 && 1 + k > 0) {
      limit(i, 0.96 * Math.abs(s.radius) / Math.sqrt(1 + k), "hemisphere");
    }
    // Isolated high-order surfaces also need a bounded, finite preview domain.
    const sagCap = 3 * Math.max(Math.abs(s.thickness || 0), Math.abs(surfaces[i - 1]?.thickness || 0), 0.1);
    const safe = radius => {
      for (let j = 0; j <= 64; j++) {
        const r = radius * j / 64;
        const g = surfaceSag(s, r, convention);
        if (!g.valid || Math.abs(g.sag) > sagCap || !Number.isFinite(surfaceSlope(s, r, convention))) return false;
      }
      return true;
    };
    if (!safe(a.clearSemiDia)) limit(i, bisect(a.clearSemiDia, safe), "asphere_domain");
  }

  const groupOf = new Map();
  for (const e of elements) for (const i of e.indices) groupOf.set(i, e);
  const mechanical = () => {
    for (const a of apertures) a.mechSemiDia = a.clearSemiDia;
    for (const e of elements) {
      e.mechSemiDia = Math.max(...e.indices.map(i => apertures[i].clearSemiDia));
      for (const i of e.indices) apertures[i].mechSemiDia = e.mechSemiDia;
    }
  };
  const pairs = [];
  let sign = 1, previous = null;
  // Skip air dummies, but still check the physical air gap across them.
  for (let i = 0; i < surfaces.length; i++) {
    if (isVirtualSurface(surfaces, i)) continue;
    if (previous !== null) pairs.push({ i: previous, j: i, sign });
    previous = i;
    if (surfaces[i].material?.kind === "MIRROR") sign = -sign;
  }
  // A zero-distance image is often an unsolved placeholder, not a solid plane
  // that should force the last optical aperture to collapse to zero.
  if (previous !== null && zs.at(-1) !== zs[previous]) pairs.push({ i: previous, j: surfaces.length, sign });
  const plane = { radius: Infinity, type: "STANDARD" };
  // Flat extensions hold z fixed outside the clear aperture, matching the renderer.
  const measure = (pair, cap = Infinity, adjusted = new Set()) => {
    const { i, j, sign } = pair;
    const a = apertures[i], b = apertures[j];
    const r1 = adjusted.has(i) ? Math.min(a.clearSemiDia, cap) : a.clearSemiDia;
    const r2 = b ? (adjusted.has(j) ? Math.min(b.clearSemiDia, cap) : b.clearSemiDia) : r1;
    const groupRadius = index => {
      const e = groupOf.get(index);
      return e ? Math.max(...e.indices.map(k => adjusted.has(k) ? Math.min(apertures[k].clearSemiDia, cap) : apertures[k].clearSemiDia))
        : adjusted.has(index) ? Math.min(apertures[index].clearSemiDia, cap) : apertures[index].clearSemiDia;
    };
    const rMax = b ? Math.min(groupRadius(i), groupRadius(j)) : groupRadius(i);
    let minGap = Infinity, minGapR = 0, sagInvalid = false;
    const sample = r => {
      const g1 = surfaceSag(surfaces[i], Math.min(r, r1), convention);
      const g2 = surfaceSag(surfaces[j] || plane, Math.min(r, r2), convention);
      if (!g1.valid || !g2.valid) sagInvalid = true;
      const gap = sign * (zs[j] - zs[i] + g2.sag - g1.sag);
      if (gap < minGap) { minGap = gap; minGapR = r; }
    };
    for (let k = 0; k <= 64; k++) sample(rMax * k / 64);
    // Include the exact shoulder radii, where piecewise profiles change derivative.
    if (r1 <= rMax) sample(r1);
    if (r2 <= rMax) sample(r2);
    return { minGap, minGapR, rMax, sagInvalid };
  };
  const margin = ({ i, j }) => {
    const d = Math.abs(zs[j] - zs[i]);
    if (d === 0) return 0;
    return isGlass(surfaces[i].material) ? Math.min(d * 0.15, Math.max(0.02 * d, 0.05))
      : Math.min(d * 0.15, Math.max(0.01 * d, 0.02));
  };
  // Several coupled passes: changing a shoulder can affect its other neighbour.
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (const pair of pairs) {
      const measured = measure(pair);
      if (!measured.sagInvalid && measured.minGap >= margin(pair) - 1e-9) continue;
      const candidates = new Set([...(groupOf.get(pair.i)?.indices || [pair.i]),
        ...(groupOf.get(pair.j)?.indices || (apertures[pair.j] ? [pair.j] : []))]
        .filter(i => apertures[i].estimated));
      if (!candidates.size || pair.sign * (zs[pair.j] - zs[pair.i]) < 0) continue;
      const hi = Math.max(...[...candidates].map(i => apertures[i].clearSemiDia));
      const safe = radius => {
        const m = measure(pair, radius, candidates);
        return !m.sagInvalid && m.minGap >= margin(pair) - 1e-9;
      };
      if (!safe(0)) continue;
      const radius = bisect(hi, safe);
      for (const i of candidates) {
        const before = apertures[i].clearSemiDia;
        limit(i, radius, isGlass(surfaces[pair.i].material) ? "edge_thickness" : "air_gap");
        changed ||= apertures[i].clearSemiDia < before;
      }
    }
    if (!changed) break;
  }
  mechanical();
  const gaps = pairs.map(pair => {
    const { i, j, sign } = pair;
    const m = measure(pair);
    const kind = surfaces[i].material?.kind || "AIR";
    const info = { surfaceIndex: i, toIndex: j, fromId: surfaces[i].id, toId: surfaces[j]?.id || "IMG",
      centerThickness: sign * (zs[j] - zs[i]), edgeThickness: m.minGap, atR: m.minGapR,
      kind, rMax: m.rMax, crossed: m.minGap < -1e-4, sagInvalid: m.sagInvalid };
    if (info.crossed && !(j === surfaces.length && zs[j] === zs[i])) {
      const locked = !apertures[i].estimated && (!apertures[j] || !apertures[j].estimated);
      issues.push({ ...info, type: kind === "AIR" || kind === "MIRROR" ? "air_crossing" : "negative_edge_thickness",
        level: locked || info.centerThickness < 0 ? "error" : "warn" });
    }
    return info;
  });
  for (const a of apertures) {
    a.semiDia = a.clearSemiDia;
    a.rayEnvelopeExceeded = a.rayEnvelope > a.clearSemiDia + 1e-6;
    if (a.limited) issues.push({ surfaceIndex: a.surfaceIndex, fromId: a.id, type: "aperture_limited", level: "warn", reason: a.limitReason });
    if (!surfaceSag(surfaces[a.surfaceIndex], a.clearSemiDia, convention).valid) {
      issues.push({ surfaceIndex: a.surfaceIndex, fromId: a.id, type: "hemisphere_exceeded", level: a.estimated ? "warn" : "error" });
    }
  }
  for (const [index, e] of elements.entries()) {
    e.id = `L${index + 1}`;
    const ownGaps = gaps.filter(g => e.indices.includes(g.surfaceIndex) && e.indices.includes(g.toIndex));
    const min = ownGaps.reduce((best, g) => !best || g.edgeThickness < best.edgeThickness ? g : best, null);
    e.centerThickness = ownGaps.reduce((sum, g) => sum + g.centerThickness, 0);
    e.edgeThickness = min?.edgeThickness ?? null;
    e.atR = min?.atR ?? null;
  }
  return { apertures, elements, gaps, issues };
}

/** Same flat shoulder geometry used by collision checks. */
export function sampleMechanicalProfile(surface, z, aperture, convention = "STANDARD", steps = 64) {
  const profile = sampleSurfaceProfile(surface, z, aperture.clearSemiDia, convention, steps);
  const points = [...profile.points];
  if (points.length && aperture.mechSemiDia > profile.semiDia) {
    points.unshift({ z: points[0].z, y: -aperture.mechSemiDia });
    points.push({ z: points.at(-1).z, y: aperture.mechSemiDia });
  }
  return { ...profile, points };
}
