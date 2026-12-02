import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PATENT_EXAMPLES } from "../../components/Tools/PatentToZmx/examples.mjs";
import { parseLensText } from "../lens/parse.mjs";
import { createLensSystem, createSurface, cloneLens, serializeLens } from "../lens/schema.mjs";
import { analyzeParaxial, compareWithSpec } from "../optics/paraxial.mjs";
import { checkGeometry, surfaceSag, surfaceSlope, computeVertexZ } from "../optics/sag.mjs";
import { traceMeridional, traceRealRay, refractDirection } from "../optics/realray.mjs";
import { buildLayout } from "../optics/layout.mjs";
import { auditLensSystem } from "../optics/audit.mjs";
import { toZmx } from "../export/zmx.mjs";
import { toSeq } from "../export/seq.mjs";
import { optilandPayload } from "../optics/optiland-client.mjs";

const example = id => parseLensText(PATENT_EXAMPLES.find(e => e.id === id).text).system;
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
const glass = { kind: "MODEL", nd: 1.5, vd: 50 };
const biconvex = (aperture = null) => createLensSystem({ aperture: { type: "EPD", value: 20 }, surfaces: [
  createSurface({ id: "1", radius: 12, thickness: 1, material: glass, isStop: true, semiDiameter: aperture }),
  createSurface({ id: "2", radius: -12, thickness: 20, semiDiameter: aperture }),
] });

describe("real meridional tracing and geometry", () => {
  for (const id of ["doublet", "cooke", "aspheric", "mirror", "zoom"]) {
    it(`${id}: exact hits, safe flat edges, no export mutation`, () => {
      const sys = example(id), before = serializeLens(sys), zmx = toZmx(sys), seq = toSeq(sys);
      const p = analyzeParaxial(sys), r = traceMeridional(sys, p), g = checkGeometry(sys, p, r);
      assert.ok(r.successfulRays > 0);
      assert.ok(g.gaps.every(g => !g.crossed && !g.sagInvalid));
      assert.ok(g.issues.every(i => i.level !== "error"));
      assert.equal(g.apertures.length, sys.surfaces.length);
      const zs = computeVertexZ(sys.surfaces);
      for (const ray of r.rays) for (const hit of ray.points) {
        if (hit.surfaceIndex < 0 || hit.surfaceIndex >= sys.surfaces.length) continue;
        near(hit.z, zs[hit.surfaceIndex] + surfaceSag(sys.surfaces[hit.surfaceIndex], hit.y, sys.asphereConvention).sag, 2e-9);
      }
      // Independently sample the actual piecewise mechanical profiles densely.
      for (const gap of g.gaps) {
        const i = gap.surfaceIndex, j = gap.toIndex;
        const direction = p.traceA.rays[i].nOut < 0 ? -1 : 1;
        for (let k = 0; k <= 2048; k++) {
          const rad = gap.rMax * k / 2048;
          const front = surfaceSag(sys.surfaces[i], Math.min(rad, g.apertures[i].clearSemiDia), sys.asphereConvention).sag;
          const back = sys.surfaces[j] ? surfaceSag(sys.surfaces[j], Math.min(rad, g.apertures[j].clearSemiDia), sys.asphereConvention).sag : 0;
          assert.ok(direction * (zs[j] - zs[i] + back - front) >= -1e-6, `${id}: gap ${i}/${j}`);
        }
      }
      const layout = buildLayout(sys, p, g, r);
      assert.ok(!JSON.stringify(layout).includes("NaN"));
      for (const element of g.elements) for (const i of element.indices) near(g.apertures[i].mechSemiDia, element.mechSemiDia);
      assert.equal(serializeLens(sys), before);
      assert.equal(toZmx(sys), zmx);
      assert.equal(toSeq(sys), seq);
      assert.ok(!/^\s*DIAM /m.test(zmx));
    });
  }

  it("negative stop is virtual but a glass exit marked STOP remains physical", () => {
    const sys = example("aspheric"), p = analyzeParaxial(sys), g = checkGeometry(sys, p);
    near(p.ttl, 3.45);
    assert.ok(!g.gaps.some(g => g.surfaceIndex === 0));
    assert.ok(!auditLensSystem(sys).warnings.some(w => w.surfaceIndex === 0 && w.code === "negative_thickness"));
    const cooke = checkGeometry(example("cooke"));
    assert.ok(cooke.gaps.some(g => g.toIndex === 3 && g.kind === "MODEL"));
  });

  it("keeps S1 aspheric coefficients off a preceding unnumbered STO", () => {
    const sys = example("aspheric");
    assert.equal(sys.surfaces[0].id, "STO");
    assert.equal(sys.surfaces[0].type, "STANDARD");
    assert.deepEqual(sys.surfaces[0].coeffs, {});
    assert.equal(sys.surfaces[1].id, "1");
    assert.equal(sys.surfaces[1].type, "EVENASPH");
    near(sys.surfaces[1].coeffs["4"], 0.012);
    near(sys.surfaces[1].conic, -0.85);
  });

  it("wide-angle failed rays do not inflate the clear envelope", () => {
    const sys = example("aspheric"), p = analyzeParaxial(sys), r = traceMeridional(sys, p);
    assert.ok(r.failedRays > 0);
    assert.ok(r.envelopes[3] < p.surfaces[3].raySemiDia * 0.7);
    for (let i = 0; i < sys.surfaces.length; i++) {
      near(r.envelopes[i], Math.max(...r.rays.filter(r => !r.failed).map(r => Math.abs(r.points.find(pt => pt.surfaceIndex === i).y))));
    }
    for (const ray of r.rays.filter(r => !r.failed)) near(ray.points.find(pt => pt.surfaceIndex === 0).y, ray.targetStopY, 1.1e-6);
  });

  it("cemented group has one closed outline and aligned shoulders", () => {
    const sys = example("doublet");
    sys.surfaces[0].semiDiameter = 7;
    sys.surfaces[1].semiDiameter = 9;
    sys.surfaces[2].semiDiameter = 10;
    const p = analyzeParaxial(sys), r = traceMeridional(sys, p), g = checkGeometry(sys, p, r), layout = buildLayout(sys, p, g, r);
    assert.equal(g.elements.length, 1);
    assert.equal(g.elements[0].kind, "cemented");
    assert.equal(layout.elements.length, 1);
    assert.equal(layout.surfacePaths.length, 3);
    for (const profile of layout.profiles) {
      near(profile.points[0].y, -10);
      near(profile.points.at(-1).y, 10);
    }
    near(layout.profiles[0].points[0].z, layout.profiles[0].points[1].z);
  });

  it("real small-angle focus matches doublet BFL", () => {
    const sys = example("doublet"), p = analyzeParaxial(sys), ray = traceRealRay(sys, 1e-3);
    assert.equal(ray.failed, false);
    const last = ray.points.at(-2), zs = computeVertexZ(sys.surfaces);
    const focus = last.z - last.y * ray.direction.L / ray.direction.M;
    near(focus - zs.at(-2), p.bfl, 1e-4);
  });

  it("reflects twice in the Cassegrain and reports mechanical TTL", () => {
    const sys = example("mirror"), p = analyzeParaxial(sys);
    near(p.ttl, 240);
    near(p.pathLength, 380);
    const first = traceRealRay(createLensSystem({ surfaces: [createSurface({ radius: -400, thickness: -140, material: { kind: "MIRROR" } })] }), 1);
    assert.ok(first.direction.L < 0);
    const ray = traceRealRay(sys, 1);
    assert.equal(ray.failed, false);
    assert.ok(ray.direction.L > 0);
    assert.ok(ray.points[2].z < ray.points[1].z);
    assert.ok(ray.points[3].z > ray.points[2].z);
  });

  it("preserves explicitly wrong apertures as hard errors", () => {
    const sys = biconvex(10), g = checkGeometry(sys);
    assert.ok(g.issues.some(i => i.type === "negative_edge_thickness" && i.level === "error"));
    assert.deepEqual(g.apertures.map(a => a.clearSemiDia), [10, 10]);
    assert.ok(g.apertures.every(a => !a.limited));
    const estimated = checkGeometry(biconvex(), null, { valid: false });
    assert.ok(estimated.apertures.some(a => a.limited));
    assert.ok(estimated.gaps.every(g => !g.crossed));
  });

  it("does not shrink a locked surface while solving a mixed pair", () => {
    const sys = biconvex();
    sys.surfaces[0].semiDiameter = 3;
    const g = checkGeometry(sys);
    near(g.apertures[0].clearSemiDia, 3);
    assert.ok(g.gaps.every(g => !g.crossed));
  });

  it("checks beyond the smaller clear aperture, including flat shoulders", () => {
    const sys = biconvex();
    Object.assign(sys.surfaces[0], { radius: Infinity, thickness: 0.3, semiDiameter: 1 });
    sys.surfaces[1].semiDiameter = 5;
    const g = checkGeometry(sys);
    const issue = g.issues.find(i => i.type === "negative_edge_thickness");
    assert.equal(issue.level, "error");
    assert.ok(issue.atR > 1);
    near(g.apertures[0].clearSemiDia, 1);
    near(g.apertures[1].clearSemiDia, 5);
  });

  it("coordinates cemented groups represented by a zero air gap", () => {
    const sys = example("doublet");
    const cement = cloneLens(sys).surfaces[1];
    sys.surfaces.splice(1, 0, createSurface({ ...cement, id: "contact", material: { kind: "AIR" }, thickness: 0 }));
    const g = checkGeometry(sys);
    assert.equal(g.elements.length, 1);
    assert.equal(g.elements[0].kind, "cemented");
    assert.deepEqual(g.elements[0].indices, [0, 1, 2, 3]);
    assert.ok(g.gaps.every(g => !g.crossed));
  });

  it("does not collapse the last aperture onto an unsolved zero-distance image", () => {
    const sys = example("doublet");
    sys.surfaces.at(-1).thickness = 0;
    const g = checkGeometry(sys);
    assert.ok(g.apertures.at(-1).clearSemiDia > 1);
    assert.ok(!g.gaps.some(g => g.toId === "IMG"));
  });

  it("keeps true negative center thickness errors", () => {
    const sys = biconvex(); sys.surfaces[0].thickness = -1;
    assert.ok(checkGeometry(sys).issues.some(i => i.level === "error"));
  });

  it("A2 contributes to first-order focus; K_IS_KAPPA slopes match sag", () => {
    for (const convention of ["STANDARD", "K_IS_KAPPA"]) {
      const sys = biconvex(); sys.aperture.value = 1;
      sys.asphereConvention = convention;
      Object.assign(sys.surfaces[0], { type: "EVENASPH", conic: 0.3, coeffs: { 2: 0.003, 4: -0.0001, 6: 1e-6 } });
      const p = analyzeParaxial(sys), ray = traceRealRay(sys, 1e-4);
      const last = ray.points.at(-2), z = computeVertexZ(sys.surfaces).at(-2);
      near(last.z - last.y * ray.direction.L / ray.direction.M - z, p.bfl, 1e-4);
      for (const y of [-2, -0.1, 0, 0.1, 2]) {
        const h = 1e-5;
        const numerical = (surfaceSag(sys.surfaces[0], y + h, convention).sag - surfaceSag(sys.surfaces[0], y - h, convention).sag) / (2 * h);
        near(surfaceSlope(sys.surfaces[0], y, convention), numerical, 1e-8);
      }
    }
  });

  it("finite conjugates retain EFL/BFL and match a real paraxial ray", () => {
    const sys = example("doublet"), infinity = analyzeParaxial(sys);
    sys.object.distance = 200;
    const p = analyzeParaxial(sys);
    near(p.efl, infinity.efl); near(p.bfl, infinity.bfl);
    assert.ok(p.conjugateDistance > p.bfl);
    assert.ok(p.magnification < 0 && p.workingFno > p.fno);
    const ray = traceRealRay(sys, 1e-4, 1e-4 / 200), last = ray.points.at(-2);
    near(last.z - last.y * ray.direction.L / ray.direction.M, p.conjugateImageZ, 1e-4);
    const bundle = traceMeridional(sys, p);
    for (const ray of bundle.rays.filter(r => !r.failed)) near(ray.points[1].y, ray.targetStopY, 1.1e-6);
  });

  it("reports TIR and explicit aperture blocks without nonfinite points", () => {
    assert.equal(refractDirection(0.5, Math.sqrt(0.75), 0, 1.5, 1), null);
    const sys = createLensSystem({ surfaces: [
      createSurface({ thickness: 1, material: glass }),
      createSurface({ type: "EVENASPH", coeffs: { 2: 1 }, thickness: 10 }),
    ] });
    const tir = traceRealRay(sys, 1);
    assert.equal(tir.reason, "TIR");
    assert.equal(tir.failedAt, 1);
    const block = example("doublet"); block.surfaces[0].semiDiameter = 0.5;
    const blocked = traceRealRay(block, 1);
    assert.equal(blocked.reason, "blocked_aperture");
    assert.equal(blocked.points.at(-1).surfaceIndex, 0);
  });

  it("falls back for missing aperture / all failed rays / empty systems", () => {
    const sys = example("doublet");
    sys.aperture.value = null; sys.patentSpec.fno = null;
    assert.equal(traceMeridional(sys).reason, "missing_aperture");
    assert.ok(checkGeometry(sys).apertures.every(a => a.source === "paraxial_fallback"));
    const invalid = biconvex(); invalid.surfaces[0].thickness = -100;
    assert.equal(traceMeridional(invalid).valid, false);
    assert.ok(checkGeometry(invalid).apertures.every(a => a.source === "paraxial_fallback"));
    assert.deepEqual(checkGeometry(createLensSystem()).apertures, []);
  });

  it("checks physical gaps across a dummy air plane", () => {
    const sys = biconvex(10);
    sys.surfaces[1].thickness = 0.1;
    sys.surfaces.push(createSurface({ id: "dummy", thickness: 0.1 }),
      createSurface({ id: "3", radius: -12, thickness: 1, material: glass, semiDiameter: 10 }),
      createSurface({ id: "4", radius: 12, thickness: 10, semiDiameter: 10 }));
    const g = checkGeometry(sys);
    assert.ok(g.gaps.some(g => g.surfaceIndex === 1 && g.toIndex === 3));
    assert.ok(!g.gaps.some(g => g.surfaceIndex === 2 || g.toIndex === 2));
  });

  it("adds FOV and cover plate diagnostics", () => {
    assert.ok(compareWithSpec({ imageHeight: 2 }, { imageHeight: 4 }).hints.includes("full_vs_half_fov"));
    const p = analyzeParaxial(example("aspheric"));
    assert.ok(p.comparisons.hints.includes("cover_glass_bfl"));
    near(p.coverGlass.airGap, 0.65);
    near(p.coverGlass.lensToImage, 1.34);
  });

  it("traces all three zoom positions without dropping variable metadata", () => {
    const sys = example("zoom");
    for (let position = 0; position < 3; position++) {
      const next = cloneLens(sys);
      for (const s of next.surfaces) if (s.thicknessVar) s.thickness = next.zoom.variables[s.thicknessVar][position];
      assert.ok(traceMeridional(next).successfulRays > 0);
      const payload = JSON.parse(optilandPayload(next));
      assert.ok(payload.surfaces.every(s => !s.thicknessVar));
      assert.ok(next.surfaces.some(s => s.thicknessVar));
    }
  });
});
