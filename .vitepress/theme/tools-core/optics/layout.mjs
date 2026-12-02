import { computeVertexZ, surfaceSag } from "./sag.mjs";
import { sampleMechanicalProfile } from "./aperture.mjs";

const path = points => points.map((p, i) => `${i ? "L" : "M"}${p.z},${-p.y}`).join(" ");
const polyline = points => points.map(p => `${p.z},${-p.y}`).join(" ");

export function buildLayout(sys, parax, geo, result, mode = "real") {
  const surfaces = sys.surfaces || [];
  const zs = computeVertexZ(surfaces);
  const convention = sys.asphereConvention || "STANDARD";
  const profiles = surfaces.map((s, i) => sampleMechanicalProfile(s, zs[i], geo.apertures[i], convention));
  const errors = geo.issues.filter(x => x.level === "error");
  const crossed = new Set(errors.flatMap(x => [x.surfaceIndex, x.toIndex]));
  const elements = geo.elements.filter(e => e.kind !== "mirror" && e.indices.length > 1).map(e => {
    const front = profiles[e.indices[0]].points;
    const back = [...profiles[e.indices.at(-1)].points].reverse();
    const radii = e.indices.map(i => geo.apertures[i].clearSemiDia.toFixed(3)).join(" / ");
    return { ...e, d: `${path([...front, ...back])} Z`, crossed: e.indices.some(i => crossed.has(i)),
      title: `${e.id} (${e.indices.map(i => surfaces[i].id).join("–")}) | CT ${e.centerThickness.toFixed(3)} mm | min ET ${e.edgeThickness?.toFixed(3) ?? "—"} mm @ r ${e.atR?.toFixed(3) ?? "—"} | CA ${radii} | MD ${e.mechSemiDia.toFixed(3)} mm` };
  });
  const surfacePaths = profiles.map((p, i) => ({ d: path(p.points), isMirror: surfaces[i].material?.kind === "MIRROR", crossed: crossed.has(i) }));
  const mirrorTicks = profiles.flatMap((p, i) => surfaces[i].material?.kind === "MIRROR"
    ? p.points.filter((_, k) => k % 12 === 4).map(pt => ({ x1: pt.z, y1: -pt.y, x2: pt.z + p.semiDia * 0.14, y2: -pt.y - p.semiDia * 0.14 })) : []);
  const maxY = Math.max(0.2, ...geo.apertures.map(a => a.mechSemiDia), Math.abs(parax.paraxialImageHeight || 0));
  const stopIdx = surfaces.findIndex(s => s.isStop);
  const stopMarker = stopIdx < 0 ? null : { z: zs[stopIdx], r: geo.apertures[stopIdx].clearSemiDia, tick: maxY * 0.15 };
  let rawRays = result?.rays || [];
  if (mode === "paraxial" && parax.valid) {
    const { traceMarginal: a, traceB: b, chiefAlpha, chiefScale, pupilScale, epd, objectSlope } = parax;
    rawRays = [];
    for (const field of chiefScale ? [0, 1] : [0]) for (const pupil of [-1, 0, 1]) {
      const m = epd / 2 * pupilScale * pupil + chiefAlpha * chiefScale * field;
      const heights = surfaces.map((_, i) => a.rays[i].y * m + b.rays[i].y * chiefScale * field);
      const lead = Math.max(1, (Math.max(...zs) - Math.min(...zs)) * 0.12);
      const points = [{ z: -lead, y: heights[0] - lead * (m * objectSlope + chiefScale * field), surfaceIndex: -1 }];
      heights.forEach((y, i) => {
        const g = surfaceSag(surfaces[i], y, convention);
        points.push({ z: zs[i] + (g.valid ? g.sag : 0), y, surfaceIndex: i });
      });
      points.push({ z: zs.at(-1), y: a.yAtImage * m + b.yAtImage * chiefScale * field, surfaceIndex: surfaces.length });
      rawRays.push({ points, field, pupil, failed: false });
    }
  }
  const rays = rawRays.map(ray => {
    const points = [];
    let failed = ray.failed, reason = ray.reason;
    for (const [k, point] of (ray.points || []).entries()) {
      if (!point || !Number.isFinite(point.z) || !Number.isFinite(point.y)) break;
      points.push(point);
      // Optiland includes the object plane as point zero, matching the JS launch point.
      const i = point.surfaceIndex ?? k - 1;
      if (geo.apertures[i] && Math.abs(point.y) > geo.apertures[i].clearSemiDia + 1e-6) {
        failed = true;
        reason = geo.apertures[i].estimated ? "preview_aperture_limit" : "blocked_aperture";
        break;
      }
    }
    return { points: polyline(points), field: ray.field, failed, reason, end: points.at(-1) };
  }).filter(r => r.points);
  const allZ = [...zs, ...profiles.flatMap(p => p.points.map(pt => pt.z))];
  const minZ = Math.min(...allZ), maxZ = Math.max(...allZ);
  const spanZ = Math.max(1, maxZ - minZ), padZ = spanZ * 0.16;
  const fontSize = Math.max(maxY * 0.11, spanZ * 0.012);
  const padY = maxY * 0.35 + fontSize;
  return { viewBox: [minZ - padZ, -maxY - padY, spanZ + padZ * 2, 2 * (maxY + padY)].join(" "),
    minZ, maxZ, padZ, elements, profiles, surfacePaths, mirrorTicks, stopMarker,
    imgZ: zs.at(-1), imgH: maxY, rays, fontSize,
    labels: surfaces.map((s, i) => ({ x: zs[i], y: geo.apertures[i].mechSemiDia + fontSize * 1.15, text: s.isStop ? "STO" : s.id })) };
}
