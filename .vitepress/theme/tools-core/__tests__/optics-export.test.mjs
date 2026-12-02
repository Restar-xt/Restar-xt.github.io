import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { createLensSystem, createSurface } from "../lens/schema.mjs";
import { analyzeParaxial, scaleLensSystem } from "../optics/paraxial.mjs";
import { surfaceSag, checkGeometry, convertConic } from "../optics/sag.mjs";
import { auditLensSystem } from "../optics/audit.mjs";
import { toZmx } from "../export/zmx.mjs";
import { toSeq } from "../export/seq.mjs";
import { toJson, encodeSharePayload, decodeSharePayload } from "../export/json.mjs";
import { toCsv, toMarkdownTable } from "../export/table.mjs";

describe("paraxial ray tracing", () => {
  it("matches analytical thick biconvex lens EFL and BFL", () => {
    // R1 = 50, R2 = -50, d1 = 6, n = 1.5
    // phi1 = (1.5 - 1)/50 = 0.01, phi2 = (1 - 1.5)/(-50) = 0.01
    // phi = phi1 + phi2 - (d/n)*phi1*phi2 = 0.02 - (6/1.5)*0.0001 = 0.0196 => EFL = 51.020408...
    // BFL = EFL * (1 - d*phi1/n) = 51.020408 * (1 - 0.04) = 48.9795918...
    const sys = createLensSystem({
      aperture: { type: "EPD", value: 20 },
      fields: { type: "ANGLE", values: [0, 5, 10] },
      surfaces: [
        createSurface({ id: "1", radius: 50, thickness: 6, material: { kind: "MODEL", nd: 1.5, vd: 50 }, isStop: true }),
        createSurface({ id: "2", radius: -50, thickness: 48.97959, material: { kind: "AIR" } }),
      ],
      patentSpec: { efl: 51.0204, bfl: 48.9796 },
    });

    const res = analyzeParaxial(sys);
    assert.equal(res.valid, true);
    assert.ok(Math.abs(res.efl - 51.02040816) < 1e-5);
    assert.ok(Math.abs(res.bfl - 48.97959184) < 1e-5);
    assert.equal(res.enpPos, 0);
    assert.equal(res.epd, 20);
    assert.equal(res.comparisons.rows[0].status, "pass");
  });

  it("traces concave mirror correctly (R = -100 => f = +50)", () => {
    const sys = createLensSystem({
      aperture: { type: "FNO", value: 2.5 },
      surfaces: [
        createSurface({ id: "1", radius: -100, thickness: -50, material: { kind: "MIRROR" }, isStop: true }),
      ],
    });
    const res = analyzeParaxial(sys);
    assert.ok(Math.abs(res.efl - 50) < 1e-6);
    assert.ok(Math.abs(res.bfl - -50) < 1e-6);
    assert.ok(Math.abs(res.epd - 20) < 1e-6);
  });

  it("scales lens system proportionally to target focal length", () => {
    const sys = createLensSystem({
      aperture: { type: "FNO", value: 2.0 },
      surfaces: [
        createSurface({
          id: "1",
          type: "EVENASPH",
          radius: 10,
          thickness: 2,
          material: { kind: "MODEL", nd: 1.5, vd: 50 },
          isStop: true,
          coeffs: { 4: -1e-3, 6: 2e-5 },
        }),
        createSurface({ id: "2", radius: -10, thickness: 9, material: { kind: "AIR" } }),
      ],
    });
    const before = analyzeParaxial(sys);
    const scaled = scaleLensSystem(sys, 2);
    const after = analyzeParaxial(scaled);
    assert.ok(Math.abs(after.efl - before.efl * 2) < 1e-6);
    // A4 scales by 1/factor^3, A6 by 1/factor^5
    assert.ok(Math.abs(scaled.surfaces[0].coeffs["4"] - -1e-3 / 8) < 1e-12);
    assert.ok(Math.abs(scaled.surfaces[0].coeffs["6"] - 2e-5 / 32) < 1e-12);
  });
});

describe("sag and geometry checks", () => {
  it("computes spherical & aspheric sag and K_IS_KAPPA conversion", () => {
    assert.equal(convertConic(0, "STANDARD"), 0);
    assert.equal(convertConic(1, "K_IS_KAPPA"), 0);
    assert.equal(convertConic(0, "K_IS_KAPPA"), -1);

    const s = createSurface({
      type: "EVENASPH",
      radius: 100,
      conic: 0,
      coeffs: { 4: 1e-6 },
    });
    // Spherical sag at r=10: z = 0.01*100 / (1 + sqrt(1 - 0.01)) = 1 / 1.994987437... ≈ 0.501256289
    const { sag, valid } = surfaceSag(s, 10, "STANDARD");
    assert.equal(valid, true);
    const expected = (0.01 * 100) / (1 + Math.sqrt(1 - 0.01)) + 1e-6 * 1e4;
    assert.ok(Math.abs(sag - expected) < 1e-9);
  });

  it("detects negative edge thickness (lens crossing)", () => {
    // Thin center biconvex lens with steep radii and small thickness => crosses at r=10
    const sys = createLensSystem({
      surfaces: [
        createSurface({ id: "1", radius: 12, thickness: 1.0, material: { kind: "MODEL", nd: 1.5, vd: 50 }, semiDiameter: 10, isStop: true }),
        createSurface({ id: "2", radius: -12, thickness: 10, material: { kind: "AIR" }, semiDiameter: 10 }),
      ],
    });
    const geo = checkGeometry(sys);
    assert.ok(geo.issues.some((x) => x.type === "negative_edge_thickness"));
  });
});

describe("audit & exporters", () => {
  it("flags suspicious cells during audit", () => {
    const sys = createLensSystem({
      surfaces: [
        createSurface({ id: "1", radius: 0.2, thickness: -2, material: { kind: "MODEL", nd: 1.2, vd: 120 }, isStop: true }),
      ],
    });
    const { cellFlags } = auditLensSystem(sys);
    assert.equal(cellFlags["0.radius"].code, "small_radius");
    assert.equal(cellFlags["0.thickness"].code, "negative_thickness");
    assert.equal(cellFlags["0.nd"].code, "nd_range");
    assert.equal(cellFlags["0.vd"].code, "vd_range");
  });

  it("generates valid OpticStudio ZMX, CODE V SEQ, CSV, Markdown, and Share payload", () => {
    const sys = createLensSystem({
      meta: { source: "US12345678", embodiment: "Example 1" },
      aperture: { type: "FNO", value: 2.0 },
      fields: { type: "ANGLE", values: [0, 10, 15] },
      asphereConvention: "K_IS_KAPPA",
      surfaces: [
        createSurface({ id: "1", radius: 25, thickness: 3.5, material: { kind: "CATALOG", name: "N-BK7", nd: 1.5168, vd: 64.17 }, isStop: true }),
        createSurface({ id: "2", type: "EVENASPH", radius: -40, thickness: 15, material: { kind: "AIR" }, conic: 0.5, coeffs: { 4: -1.5e-5, 6: 2.0e-8 } }),
      ],
    });

    const zmx = toZmx(sys);
    assert.ok(zmx.includes("MODE SEQ\r\n"));
    assert.ok(zmx.includes("FNUM 2 0\r\n"));
    assert.ok(zmx.includes("GCAT SCHOTT\r\n"));
    assert.ok(zmx.includes("  STOP\r\n"));
    assert.ok(zmx.includes("  GLAS N-BK7 0 0 1.5168 64.17"));
    assert.ok(zmx.includes("  TYPE EVENASPH\r\n"));
    // K_IS_KAPPA with conic=0.5 => Zemax CONI = -0.5
    assert.ok(zmx.includes("  CONI -5.000000000000E-1"));
    assert.ok(zmx.includes("  PARM 2 -1.500000000000E-5"));
    assert.ok(zmx.includes("SURF 3\r\n  TYPE STANDARD\r\n  CURV 0.0\r\n  DISZ 0.0"));

    const seq = toSeq(sys);
    assert.ok(seq.includes("RDM; LEN"));
    assert.ok(seq.includes("N-BK7_SCHOTT"));
    assert.ok(seq.includes("A -1.5000000000e-5"));

    const csv = toCsv(sys);
    assert.ok(csv.includes("N-BK7"));
    const md = toMarkdownTable(sys);
    assert.ok(md.includes("| 1 (STO) |"));

    const rawJson = toJson(sys);
    assert.ok(rawJson.includes('"version": 1'));
    const encoded = encodeSharePayload(sys);
    const decoded = decodeSharePayload(encoded);
    assert.equal(decoded.meta.source, "US12345678");
    assert.equal(decoded.surfaces[1].coeffs["4"], -1.5e-5);
  });

  it("upgrades even aspheres with A18/A20+ to OpticStudio XASPHERE with XDAT", () => {
    const sys = createLensSystem({
      aperture: { type: "FNO", value: 1.75 },
      fields: { type: "ANGLE", values: [0, 25, 36] },
      surfaces: [
        createSurface({
          id: "1",
          type: "EVENASPH",
          radius: 2.214,
          thickness: 1.071,
          material: { kind: "MODEL", nd: 1.5444, vd: 55.82 },
          isStop: true,
          conic: -0.3626,
          coeffs: { 4: 1.8708e-3, 16: 6.1057e-4, 18: -1.7346e-4, 20: 1.7731e-5 },
        }),
      ],
    });

    const zmx = toZmx(sys);
    assert.ok(zmx.includes("  TYPE XASPHERE\r\n"));
    assert.ok(!zmx.includes("  TYPE EVENASPH\r\n"));
    assert.ok(zmx.includes("  XDAT 1 10 0 0 1 0\r\n"));
    assert.ok(zmx.includes("  XDAT 2 1.0 0 0 1 0\r\n"));
    assert.ok(zmx.includes("  XDAT 3 0 0 0 1 0\r\n"));
    assert.ok(zmx.includes("  XDAT 4 1.870800000000E-3 0 0 1 0\r\n"));
    assert.ok(zmx.includes("  XDAT 11 -1.734600000000E-4 0 0 1 0\r\n"));
    assert.ok(zmx.includes("  XDAT 12 1.773100000000E-5 0 0 1 0\r\n"));
  });
});
