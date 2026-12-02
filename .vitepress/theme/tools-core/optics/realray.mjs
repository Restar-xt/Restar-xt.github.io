// Meridional rays in global (z,y), mm, d-line indices. No prescription mutation.
import { surfaceSag, surfaceSlope, computeVertexZ } from "./sag.mjs";
import { analyzeParaxial, refractiveIndexAt } from "./paraxial.mjs";
import { isVirtualSurface } from "./topology.mjs";

export function intersectSurface(surface, vertexZ, ray, convention = "STANDARD") {
  if (Math.abs(ray.L) < 1e-12) return null;
  let t = (vertexZ - ray.z) / ray.L;
  for (let iteration = 0; iteration < 20; iteration++) {
    const y = ray.y + ray.M * t;
    const z = ray.z + ray.L * t;
    const { sag, valid } = surfaceSag(surface, y, convention);
    const slope = surfaceSlope(surface, y, convention);
    if (!valid || !Number.isFinite(slope)) return null;
    const f = z - vertexZ - sag;
    if (Math.abs(f) < 1e-9) return { z, y, t, slope };
    const derivative = ray.L - ray.M * slope;
    if (Math.abs(derivative) < 1e-12) return null;
    // Backtracking keeps Newton inside the conic domain and avoids jumping branches.
    let step = f / derivative;
    let accepted = false;
    for (let j = 0; j < 10; j++, step /= 2) {
      const next = t - step;
      const g = surfaceSag(surface, ray.y + ray.M * next, convention);
      if (g.valid && Math.abs(ray.z + ray.L * next - vertexZ - g.sag) < Math.abs(f)) {
        t = next;
        accepted = true;
        break;
      }
    }
    if (!accepted || !Number.isFinite(t)) return null;
  }
  return null;
}

export function refractDirection(L, M, slope, n1, n2, mirror = false) {
  const norm = Math.hypot(1, slope);
  let nz = 1 / norm, ny = -slope / norm;
  let dot = L * nz + M * ny;
  if (mirror) return { L: L - 2 * dot * nz, M: M - 2 * dot * ny };
  if (dot > 0) { nz = -nz; ny = -ny; dot = -dot; }
  const mu = n1 / n2;
  const rad = 1 - mu * mu * (1 - dot * dot);
  if (rad < -1e-12) return null;
  const factor = -mu * dot - Math.sqrt(Math.max(0, rad));
  const l = mu * L + factor * nz, m = mu * M + factor * ny;
  const length = Math.hypot(l, m);
  return { L: l / length, M: m / length };
}

/** y1 is the incoming ray's intercept at the first vertex plane. */
export function traceRealRay(sys, y1, u0 = 0, options = {}) {
  const surfaces = sys.surfaces || [];
  const zs = options.vertexZ || computeVertexZ(surfaces);
  const convention = sys.asphereConvention || "STANDARD";
  const lead = Math.max(1, (Math.max(...zs) - Math.min(...zs)) * 0.12);
  const norm = Math.hypot(1, u0);
  let ray = { z: -lead, y: y1 - lead * u0, L: 1 / norm, M: u0 / norm };
  let n = 1;
  const points = [{ z: ray.z, y: ray.y, surfaceIndex: -1 }];
  const fail = (reason, i) => ({ points, failed: true, reason, failedAt: i, direction: { L: ray.L, M: ray.M } });
  const last = options.endIndex ?? surfaces.length - 1;
  for (let i = 0; i <= last; i++) {
    const s = surfaces[i];
    const hit = intersectSurface(s, zs[i], ray, convention);
    if (!hit) return fail("miss_surface", i);
    // Negative air dummy distances are sequential coordinate bookkeeping, not solid overlap.
    if (hit.t < -1e-7 && !isVirtualSurface(surfaces, i) && !(i > 0 && isVirtualSurface(surfaces, i - 1))) {
      return fail("backward_intersection", i);
    }
    points.push({ z: hit.z, y: hit.y, surfaceIndex: i });
    if (!options.ignoreApertures && s.semiDiameter > 0 && Math.abs(hit.y) > s.semiDiameter + 1e-7) {
      return fail("blocked_aperture", i);
    }
    if (options.endIndex === i) return { points, failed: false, direction: { L: ray.L, M: ray.M } };
    const mirror = s.material?.kind === "MIRROR";
    const nextN = mirror ? n : refractiveIndexAt(s.material);
    const direction = refractDirection(ray.L, ray.M, hit.slope, n, nextN, mirror);
    if (!direction) return fail("TIR", i);
    ray = { ...hit, ...direction };
    n = nextN;
  }
  const t = (zs.at(-1) - ray.z) / ray.L;
  if (!Number.isFinite(t) || t < -1e-7) return fail("image_behind_ray", surfaces.length);
  points.push({ z: zs.at(-1), y: ray.y + t * ray.M, surfaceIndex: surfaces.length });
  return { points, failed: false, direction: { L: ray.L, M: ray.M } };
}

export function traceMeridional(sys, paraxial = analyzeParaxial(sys), options = {}) {
  const surfaces = sys.surfaces || [];
  const envelopes = surfaces.map(() => 0);
  const empty = reason => ({ rays: [], envelopes, failedRays: 0, successfulRays: 0, valid: false, reason });
  if (!surfaces.length || !paraxial.valid) return empty("empty_surfaces");
  if (surfaces.some(s => s.thicknessVar && (!Number.isFinite(s.thickness)
    || !sys.zoom?.variables?.[s.thicknessVar]?.some(Number.isFinite)))) return empty("unresolved_zoom");
  if (paraxial.epdEstimated || !(paraxial.epd > 0)) return empty("missing_aperture");
  const stopIdx = Math.max(0, surfaces.findIndex(s => s.isStop));
  const vertexZ = computeVertexZ(surfaces);
  const semiEpd = paraxial.epd / 2 * paraxial.pupilScale;
  const slope0 = paraxial.objectSlope;
  const partial = (h, fieldSlope) => traceRealRay(sys, h, h * slope0 + fieldSlope,
    { endIndex: stopIdx, ignoreApertures: true, vertexZ });
  const marginal = partial(semiEpd, 0);
  const stopRadius = surfaces[stopIdx].semiDiameter > 0 ? surfaces[stopIdx].semiDiameter
    : (!marginal.failed ? Math.abs(marginal.points.at(-1).y) : Math.abs(paraxial.surfaces[stopIdx].ym));
  if (!(stopRadius > 0) || !Number.isFinite(stopRadius)) return empty("invalid_stop");
  const rays = [];
  const fractions = options.fieldFractions || (paraxial.chiefScale ? [0, 0.7, 1] : [0]);
  const pupils = options.pupils || Array.from({ length: 9 }, (_, i) => (i - 4) / 4);
  for (const field of fractions) {
    const fieldSlope = paraxial.chiefScale * field;
    for (const pupil of pupils) {
      const target = pupil * stopRadius;
      let h = semiEpd * pupil + paraxial.chiefAlpha * fieldSlope;
      let aimed = false, lastPartial;
      for (let iteration = 0; iteration < 10; iteration++) {
        const trial = partial(h, fieldSlope);
        lastPartial = trial;
        if (trial.failed) break;
        const error = trial.points.at(-1).y - target;
        if (Math.abs(error) < 1e-6) { aimed = true; break; }
        const dh = Math.max(1e-6, Math.abs(h) * 1e-5);
        const nearby = partial(h + dh, fieldSlope);
        if (nearby.failed) break;
        const derivative = (nearby.points.at(-1).y - trial.points.at(-1).y) / dh;
        if (Math.abs(derivative) < 1e-10) break;
        const delta = error / derivative;
        let accepted = false;
        for (let damping = 1; damping >= 1 / 64; damping /= 2) {
          const test = partial(h - delta * damping, fieldSlope);
          if (!test.failed && Math.abs(test.points.at(-1).y - target) < Math.abs(error)) {
            h -= delta * damping; accepted = true; break;
          }
        }
        if (!accepted) break;
      }
      const ray = aimed ? traceRealRay(sys, h, h * slope0 + fieldSlope, { vertexZ })
        : { ...lastPartial, failed: true, reason: lastPartial?.reason || "aim_failed", failedAt: lastPartial?.failedAt ?? stopIdx };
      rays.push({ ...ray, field, pupil, targetStopY: target });
      // Failed rays never inflate any surface's clear-aperture estimate.
      if (!ray.failed) for (const p of ray.points) {
        if (p.surfaceIndex >= 0 && p.surfaceIndex < surfaces.length) {
          envelopes[p.surfaceIndex] = Math.max(envelopes[p.surfaceIndex], Math.abs(p.y));
        }
      }
    }
  }
  const successfulRays = rays.filter(r => !r.failed).length;
  const valid = successfulRays > 0 && envelopes.some(r => r > 1e-9);
  return { rays, envelopes, successfulRays, failedRays: rays.length - successfulRays, valid,
    reason: valid ? null : "no_valid_bundle", stopRadius, wavelength: 0.5875618 };
}
