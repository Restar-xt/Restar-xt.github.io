import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { reconstructTextFromItems } from "../parse/pdf.mjs";
import { toGrayscale, binarizeOtsu, removeTableLines, reconstructFromOcrWords } from "../parse/ocr.mjs";

describe("PDF layout reconstruction", () => {
  it("clusters rows, inserts column tabs, and merges superscript exponents", () => {
    const items = [
      { str: "4*", x: 50, y: 700, width: 14, height: 10 },
      { str: "-85.000", x: 100, y: 700, width: 40, height: 10 },
      { str: "1.20", x: 180, y: 700, width: 24, height: 10 },
      { str: "1.23×10", x: 50, y: 650, width: 42, height: 10 },
      { str: "-5", x: 93, y: 654, width: 10, height: 6 },
      { str: "3.4×10", x: 50, y: 610, width: 38, height: 10 },
      { str: "-", x: 89, y: 614, width: 4, height: 6 },
      { str: "7", x: 94, y: 614, width: 5, height: 6 },
    ];
    const res = reconstructTextFromItems(items, { yDirection: "up", twoColumn: false });
    const lines = res.text.split("\n");
    assert.equal(lines.length, 3);
    assert.equal(lines[0], "4*\t-85.000\t1.20");
    assert.equal(lines[1], "1.23e-5");
    assert.equal(lines[2], "3.4e-7");
  });

  it("handles two-column layout and cropBox filtering", () => {
    const items = [];
    for (let i = 0; i < 10; i++) {
      items.push({ str: `L${i}`, x: 50, y: 700 - i * 14, width: 20, height: 10 });
      items.push({ str: `R${i}`, x: 350, y: 700 - i * 14, width: 20, height: 10 });
    }
    const twoCol = reconstructTextFromItems(items, { yDirection: "up", pageWidth: 600 });
    assert.ok(twoCol.text.indexOf("L9") < twoCol.text.indexOf("R0"));

    const cropped = reconstructTextFromItems(items, {
      yDirection: "up",
      cropBox: { xMin: 300, xMax: 400, yMin: 670, yMax: 710 },
    });
    assert.ok(cropped.text.includes("R0"));
    assert.ok(!cropped.text.includes("L0"));
  });
});

describe("OCR image preprocessing & word reconstruction", () => {
  it("binarizes with Otsu and removes long table lines", () => {
    const w = 80;
    const h = 40;
    const rgba = new Uint8ClampedArray(w * h * 4);
    // White background
    rgba.fill(255);
    // Draw a horizontal black line across full width at y=10
    for (let x = 0; x < w; x++) {
      const o = (10 * w + x) * 4;
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
    }
    // Draw a small character block at x=20..24, y=20..28
    for (let y = 20; y < 28; y++) {
      for (let x = 20; x < 24; x++) {
        const o = (y * w + x) * 4;
        rgba[o] = 10;
        rgba[o + 1] = 10;
        rgba[o + 2] = 10;
      }
    }

    const gray = toGrayscale(rgba, w, h);
    const bin = binarizeOtsu(gray);
    assert.equal(bin[10 * w + 5], 0);
    assert.equal(bin[22 * w + 21], 0);
    assert.equal(bin[0], 255);

    const cleaned = removeTableLines(bin, w, h, 0.5);
    // Horizontal line removed, character block preserved
    assert.equal(cleaned[10 * w + 5], 255);
    assert.equal(cleaned[22 * w + 21], 0);
  });

  it("reconstructs OCR words and collects low-confidence tokens", () => {
    const words = [
      { text: "1", confidence: 96, bbox: { x0: 10, y0: 10, x1: 20, y1: 24 } },
      { text: "45.23", confidence: 62, bbox: { x0: 60, y0: 10, x1: 110, y1: 24 } },
      { text: "3.20", confidence: 92, bbox: { x0: 150, y0: 10, x1: 190, y1: 24 } },
    ];
    const res = reconstructFromOcrWords(words, 75);
    assert.equal(res.text, "1\t45.23\t3.20");
    assert.equal(res.lowConfidenceWords.length, 1);
    assert.equal(res.lowConfidenceWords[0].text, "45.23");
  });
});
