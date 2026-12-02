import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { normalizeText, parseNumber } from "../lens/normalize.mjs";
import { parseLensText } from "../lens/parse.mjs";
import { parseLlmOrLensJson, detectAsphereConvention } from "../lens/llm.mjs";
import { serializeLens, deserializeLens } from "../lens/schema.mjs";
import { matchGlass, lookupGlass, checkGlassPlausibility } from "../glass/match.mjs";

describe("normalize", () => {
  it("normalizes fullwidth chars, minus signs, infinity, and scientific notation", () => {
    const raw = "４＊　−８５．０００　∞　−1.23×10⁻⁵　3.21D-08　1.5 E - 04　PLANO";
    const norm = normalizeText(raw);
    assert.ok(norm.includes("4*"));
    assert.ok(norm.includes("-85.000"));
    assert.ok(norm.includes("Infinity"));
    assert.ok(norm.includes("-1.23e-5"));
    assert.ok(norm.includes("3.21e-08"));
    assert.ok(norm.includes("1.5e-04"));
  });

  it("parses Infinity and scientific numbers cleanly", () => {
    assert.equal(parseNumber("Infinity"), Infinity);
    assert.equal(parseNumber("-Infinity"), -Infinity);
    assert.equal(parseNumber("-1.2345e-5"), -1.2345e-5);
    assert.equal(parseNumber("abc"), null);
  });
});

describe("parseLensText", () => {
  it("parses CN/US column table with aspherics and specs", () => {
    const raw = `
专利 CN112233445A 实施例 1
面号    R          d        nd        νd
1      45.230     3.20    1.80400   46.58
2     120.500     0.15
3      22.810     5.60    1.72916   54.68
4*    -85.000     1.20    1.84666   23.78
STO      ∞        2.00
6     -35.000     4.50
像面     ∞

非球面系数
第4面  K=0.0000  A4=-1.2345E-05  A6=3.21×10⁻⁸

f=50.0  Fno=1.8  ω=23.4°  Y=21.63
`;
    const { system, warnings } = parseLensText(raw);
    assert.equal(system.meta.source, "CN112233445A");
    assert.equal(system.surfaces.length, 6);
    assert.equal(system.surfaces[0].radius, 45.23);
    assert.equal(system.surfaces[0].material.kind, "MODEL");
    assert.equal(system.surfaces[0].material.nd, 1.804);
    assert.equal(system.surfaces[1].material.kind, "AIR");
    assert.equal(system.surfaces[3].type, "EVENASPH");
    assert.equal(system.surfaces[3].coeffs["4"], -1.2345e-5);
    assert.equal(system.surfaces[3].coeffs["6"], 3.21e-8);
    assert.equal(system.surfaces[4].isStop, true);
    assert.equal(system.surfaces[4].radius, Infinity);
    assert.equal(system.patentSpec.efl, 50.0);
    assert.equal(system.patentSpec.fno, 1.8);
    assert.equal(system.patentSpec.halfFov, 23.4);
    assert.equal(warnings.filter((w) => w.level === "error").length, 0);
  });

  it("parses transposed CN asphere table and auto-fills catalog glass", () => {
    const raw = `
Surf   R        d      nd       vd     Glass
1     25.0    3.0     1.5168   64.17   N-BK7
2*   -40.0    5.0
STO   INF     10.0
4     30.0    2.5                      S-LAH66
5    -50.0    12.0

非球面系数
面号     S2
K       -0.5
A4      1.5e-4
A6     -2.3e-6
`;
    const { system } = parseLensText(raw);
    assert.equal(system.surfaces[0].material.kind, "CATALOG");
    assert.equal(system.surfaces[0].material.name, "N-BK7");
    assert.equal(system.surfaces[1].type, "EVENASPH");
    assert.equal(system.surfaces[1].conic, -0.5);
    assert.equal(system.surfaces[1].coeffs["4"], 1.5e-4);
    assert.equal(system.surfaces[3].material.nd, 1.7725);
    assert.equal(system.surfaces[3].material.vd, 49.6);
  });

  it("parses keyed JP format and old A/B/C aspheric coefficients", () => {
    const raw = `
r1 = 20.5  d1 = 2.5  n1 = 1.5168  ν1 = 64.2
r2* = -30.2 d2 = 1.0
r3 (STO) = ∞ d3 = 15.0

Aspherical surface No. 2
K = 1.0  A = -1.2e-4  B = 3.4e-6
z = c r^2 / (1 + sqrt(1 - K c^2 r^2)) + A r^4 + B r^6
`;
    const { system } = parseLensText(raw);
    assert.equal(system.surfaces.length, 3);
    assert.equal(system.asphereConvention, "K_IS_KAPPA");
    assert.equal(system.surfaces[1].conic, 1.0);
    assert.equal(system.surfaces[1].coeffs["4"], -1.2e-4);
    assert.equal(system.surfaces[1].coeffs["6"], 3.4e-6);
    assert.equal(system.surfaces[2].isStop, true);
  });

  it("parses zoom variable intervals", () => {
    const raw = `
面号 R d nd vd
1 30.0 4.0 1.6204 60.3
2 -60.0 d2
STO ∞ 2.0
4 25.0 3.0 1.8052 25.4
5 -25.0 d5

Wide  Middle  Tele
d2  1.5  6.2  12.0
d5  18.0 14.5 10.2
`;
    const { system } = parseLensText(raw);
    assert.ok(system.zoom);
    assert.deepEqual(system.zoom.positions, ["Wide", "Middle", "Tele"]);
    assert.deepEqual(system.zoom.variables.d2, [1.5, 6.2, 12.0]);
    assert.equal(system.surfaces[1].thickness, 1.5);
  });
});

describe("LLM JSON & Schema", () => {
  it("imports Appendix B LLM JSON with fenced markdown and detects JP K formula", () => {
    const llmText = `
\`\`\`json
{
  "surfaces": [
    {"id": "1", "radius": 10.0, "thickness": 2.0, "nd": 1.544, "vd": 56.0, "glass": null, "aspheric": true, "stop": true},
    {"id": "2", "radius": -20.0, "thickness": 8.0, "nd": null, "vd": null, "glass": null, "aspheric": false, "stop": false}
  ],
  "aspheric": {
    "1": {"K": 0.5, "A4": -1.2e-3, "A6": 2.4e-5}
  },
  "asphereFormula": "z = ch^2 / (1 + sqrt(1 - K c^2 h^2)) + A4 h^4 + A6 h^6",
  "spec": {"efl": 12.5, "fno": 2.0, "halfFov": 35.0, "imageHeight": 8.5},
  "zoom": null
}
\`\`\`
`;
    const { system } = parseLlmOrLensJson(llmText);
    assert.equal(system.asphereConvention, "K_IS_KAPPA");
    assert.equal(system.surfaces[0].type, "EVENASPH");
    assert.equal(system.surfaces[0].conic, 0.5);
    assert.equal(system.surfaces[0].isStop, true);
    assert.equal(system.patentSpec.efl, 12.5);
  });

  it("round-trips Infinity via serializeLens / deserializeLens", () => {
    const { system } = parseLensText("面号 R d nd vd\nSTO ∞ 5.0\n2 25.0 3.0 1.5 60\n3 -25.0 24.0");
    const json = serializeLens(system);
    const restored = deserializeLens(json);
    assert.equal(restored.surfaces[0].radius, Infinity);
    assert.equal(restored.object.distance, Infinity);
  });

  it("detects asphere convention strings accurately", () => {
    assert.equal(detectAsphereConvention("1 + sqrt(1 - (1 + K) * c^2 * r^2)"), "STANDARD");
    assert.equal(detectAsphereConvention("1 + sqrt(1 - K * c^2 * r^2)"), "K_IS_KAPPA");
  });

  it("parses lenient JSON with comments, single/smart quotes, unquoted keys, Infinity, trailing commas, and leading {prose}", () => {
    const messy = `提取 {实施例 1} 结果：
{
  // comment line
  surfaces: [
    {id: '1', radius: Infinity, thickness: 2.0, nd: None, vd: None, stop: True,},
    {“id”: “2”, “radius”: 25.0, “thickness”: 5.0, “nd”: 1.5, “vd”: 60, “stop”: False},
  ],
  spec: {efl: 50.0,},
}`;
    const { system } = parseLlmOrLensJson(messy);
    assert.equal(system.surfaces.length, 2);
    assert.equal(system.surfaces[0].radius, Infinity);
    assert.equal(system.surfaces[0].isStop, true);
    assert.equal(system.surfaces[1].material.nd, 1.5);
    assert.equal(system.patentSpec.efl, 50.0);
  });

  it("parses numeric unquoted keys, escaped JSON strings, nested wrappers, and surface aliases", () => {
    const numericAndNested = `{
      result: {
        surfaces: [
          {id: 1, R: ∞, d: 3.0, n: 1.5168, v: 64.17, isStop: true, aspheric: true}
        ],
        aspheric: {
          1: { K: -0.5, A4: -1.2e-5 }
        }
      }
    }`;
    const r1 = parseLlmOrLensJson(numericAndNested);
    assert.equal(r1.system.surfaces[0].radius, Infinity);
    assert.equal(r1.system.surfaces[0].type, "EVENASPH");
    assert.equal(r1.system.surfaces[0].coeffs["4"], -1.2e-5);

    const escaped = '{\\"surfaces\\": [{\\"id\\": \\"1\\", \\"radius\\": 25, \\"thickness\\": 4, \\"nd\\": 1.5, \\"vd\\": 60, \\"stop\\": true}]}';
    const r2 = parseLlmOrLensJson(escaped);
    assert.equal(r2.system.surfaces[0].radius, 25);

    const backslashNewlines = String.raw`{\
&#x20; "surfaces": [\
&#x20;   { "id": "12", "radius": -11.214, "thickness": 1.232, "nd": null, "vd": null, "glass": null, "aspheric": true, "stop": true }\
&#x20; ],\
&#x20; "aspheric": { "12": { "K": 0.000, "A4": 5.422e-5 } },\
&#x20; "spec": { "efl": 8.5, "fno": 1.9, "halfFov": 30.8, "imageHeight": 4.65 }\
}`;
    const r3 = parseLlmOrLensJson(backslashNewlines);
    assert.equal(r3.system.surfaces[0].id, "12");
    assert.equal(r3.system.surfaces[0].type, "EVENASPH");
    assert.equal(r3.system.surfaces[0].coeffs["4"], 5.422e-5);
    assert.equal(r3.system.patentSpec.efl, 8.5);

    const markdownEscapedFormula = String.raw`{\
&#x20; "surfaces": [\
&#x20;   { "id": "1", "radius": "Infinity", "thickness": -0.571, "nd": null, "vd": null, "glass": null, "aspheric": false, "stop": true },\
&#x20;   { "id": "2", "radius": 2.214, "thickness": 1.071, "nd": 1.5444, "vd": 55.82, "glass": null, "aspheric": true, "stop": false }\
&#x20; ],\
&#x20; "aspheric": {\
&#x20;   "2": { "K": -3.6260e-1, "A4": 1.8708e-3, "A6": 3.2365e-3 }\
&#x20; },\
&#x20; "asphereFormula": "y=(x^2/R)/[1+\sqrt(1-(K+1)\*(x^2/R^2))]+A4\*x^4+A6\*x^6",\
&#x20; "spec": { "efl": 5.375, "fno": 1.75, "halfFov": 36.285, "imageHeight": 4.000 },\
&#x20; "zoom": null\
}`;
    const r4 = parseLlmOrLensJson(markdownEscapedFormula);
    assert.equal(r4.warnings.length, 0);
    assert.equal(r4.system.surfaces[1].type, "EVENASPH");
    assert.equal(r4.system.surfaces[1].conic, -0.3626);
    assert.equal(r4.system.surfaces[1].coeffs["4"], 1.8708e-3);
    assert.equal(r4.system.patentSpec.efl, 5.375);
    assert.ok(r4.system.meta.notes.includes("*(x^2/R^2)"));
    assert.ok(r4.system.meta.notes.includes("\\sqrt"));
  });

  it("parses separate multi-page transposed aspheric table with Surf. / 面序号 / * headers", () => {
    const raw = `
面号   R       d      nd      vd
1*    15.0    2.5    1.544   55.9
2*   -30.0    8.0

面序号   1*       2*
K       -0.4     0.2
A4:     1.2e-4  -2.3e-4
`;
    const { system } = parseLensText(raw);
    assert.equal(system.surfaces[0].type, "EVENASPH");
    assert.equal(system.surfaces[0].conic, -0.4);
    assert.equal(system.surfaces[1].coeffs["4"], -2.3e-4);
  });
});

describe("glass catalog & matching", () => {
  it("matches model glass to nearest real catalog glasses", () => {
    const matches = matchGlass(1.5168, 64.17, { topK: 3 });
    assert.equal(matches[0].name, "N-BK7");
    assert.ok(matches[0].distance < 1e-4);
  });

  it("looks up glass names with aliases", () => {
    assert.equal(lookupGlass("bk7")?.name, "N-BK7");
    assert.equal(lookupGlass("S-LAH66")?.nd, 1.7725);
  });

  it("flags implausible OCR glass nd/vd", () => {
    const ok = checkGlassPlausibility(1.804, 46.58);
    assert.equal(ok.plausible, true);
    const bad = checkGlassPlausibility(1.6, 95);
    assert.equal(bad.plausible, false);
  });
});
