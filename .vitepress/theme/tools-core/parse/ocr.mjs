// 浏览器端 OCR（tesseract.js 按需动态加载）与表格图像预处理、置信度重建（对应方案 §12.5）
import { reconstructTextFromItems } from "./pdf.mjs";

const TESSERACT_CDN_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js";

let tesseractPromise = null;

/** 按需动态加载 tesseract.js */
export async function loadTesseract() {
  if (typeof window === "undefined") {
    throw new Error("Tesseract OCR 仅在浏览器环境中运行。");
  }
  if (!tesseractPromise) {
    tesseractPromise = import(/* @vite-ignore */ TESSERACT_CDN_URL);
  }
  return tesseractPromise;
}

/** RGBA 转灰度 Uint8Array */
export function toGrayscale(rgba, width, height) {
  const n = width * height;
  const gray = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    gray[i] = Math.round(0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2]);
  }
  return gray;
}

/** Otsu 自动阈值 */
export function computeOtsuThreshold(gray) {
  const hist = new Int32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]] += 1;

  const total = gray.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }
  return threshold;
}

/** 二值化（前景黑 0，背景白 255） */
export function binarizeOtsu(gray) {
  const th = computeOtsuThreshold(gray);
  const bin = new Uint8Array(gray.length);
  for (let i = 0; i < gray.length; i++) {
    bin[i] = gray[i] <= th ? 0 : 255;
  }
  return bin;
}

/**
 * 去掉长表格横线与竖线，防止被 OCR 识别为 | / - / 1
 * 仅擦除连续黑像素长度超过阈值（默认画幅宽/高 35%）的直线段
 */
export function removeTableLines(binary, width, height, minLineRatio = 0.35) {
  const out = new Uint8Array(binary);
  const minH = Math.max(24, Math.floor(width * minLineRatio));
  const minV = Math.max(24, Math.floor(height * minLineRatio));

  // 检测并抹除水平长线（仅当上下相邻不是密集文字笔画时）
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    let x = 0;
    while (x < width) {
      if (binary[rowOff + x] === 0) {
        const start = x;
        while (x < width && binary[rowOff + x] === 0) x += 1;
        if (x - start >= minH) {
          for (let k = start; k < x; k++) out[rowOff + k] = 255;
        }
      } else {
        x += 1;
      }
    }
  }

  // 检测并抹除垂直长线
  for (let x = 0; x < width; x++) {
    let y = 0;
    while (y < height) {
      if (binary[y * width + x] === 0) {
        const start = y;
        while (y < height && binary[y * width + x] === 0) y += 1;
        if (y - start >= minV) {
          for (let k = start; k < y; k++) out[k * width + x] = 255;
        }
      } else {
        y += 1;
      }
    }
  }

  return out;
}

/** 在浏览器中裁剪并预处理图像，返回可用于 OCR 的离屏 Canvas */
export function preprocessCanvasForOcr(sourceCanvas, cropRect = null, options = {}) {
  const { scale = 2.0, removeLines = true } = options;
  const sx = cropRect ? Math.max(0, Math.round(cropRect.x)) : 0;
  const sy = cropRect ? Math.max(0, Math.round(cropRect.y)) : 0;
  const sw = cropRect ? Math.min(sourceCanvas.width - sx, Math.round(cropRect.width)) : sourceCanvas.width;
  const sh = cropRect ? Math.min(sourceCanvas.height - sy, Math.round(cropRect.height)) : sourceCanvas.height;

  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const outCanvas = document.createElement("canvas");
  outCanvas.width = dw;
  outCanvas.height = dh;
  const ctx = outCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, dw, dh);

  const imgData = ctx.getImageData(0, 0, dw, dh);
  const gray = toGrayscale(imgData.data, dw, dh);
  let bin = binarizeOtsu(gray);
  if (removeLines) {
    bin = removeTableLines(bin, dw, dh);
  }
  for (let i = 0; i < bin.length; i++) {
    const v = bin[i];
    const o = i * 4;
    imgData.data[o] = v;
    imgData.data[o + 1] = v;
    imgData.data[o + 2] = v;
    imgData.data[o + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return { canvas: outCanvas, scale, offsetX: sx, offsetY: sy };
}

/**
 * 将 OCR 返回的带坐标/置信度单词数组重建为表格文本与低置信度清单
 * @param {Array<{text:string, confidence:number, bbox:{x0:number,y0:number,x1:number,y1:number}}>} words
 */
export function reconstructFromOcrWords(words, lowConfidenceThreshold = 75) {
  const items = [];
  const lowConfidenceWords = [];

  for (const w of words || []) {
    const str = String(w.text || "").trim();
    if (!str) continue;
    const b = w.bbox || { x0: 0, y0: 0, x1: 10, y1: 10 };
    const item = {
      str,
      x: b.x0,
      y: b.y0,
      width: Math.max(1, b.x1 - b.x0),
      height: Math.max(4, b.y1 - b.y0),
      confidence: w.confidence ?? 100,
    };
    items.push(item);
    if ((w.confidence ?? 100) < lowConfidenceThreshold) {
      lowConfidenceWords.push({
        text: str,
        confidence: Math.round(w.confidence),
        bbox: b,
      });
    }
  }

  const reconstructed = reconstructTextFromItems(items, {
    yDirection: "down",
    twoColumn: false,
  });

  return {
    ...reconstructed,
    lowConfidenceWords,
    avgConfidence: items.length
      ? Math.round(items.reduce((s, it) => s + it.confidence, 0) / items.length)
      : 0,
  };
}

export const NUMERIC_TABLE_WHITELIST = "0123456789.-+eEdD∞*STOIMGP() ";

/** 在浏览器中对预处理后的 Canvas 执行 Tesseract OCR */
export async function runOcrOnCanvas(canvas, options = {}) {
  const {
    lang = "eng",
    numericWhitelist = false,
    onProgress = null,
    lowConfidenceThreshold = 75,
  } = options;

  const TesseractMod = await loadTesseract();
  const createWorker = TesseractMod.createWorker || TesseractMod.default?.createWorker;
  if (!createWorker) {
    throw new Error("无法加载 Tesseract createWorker。");
  }

  const worker = await createWorker(lang, 1, {
    logger: (m) => {
      if (onProgress && typeof m.progress === "number") {
        onProgress(m.progress, m.status || "recognizing");
      }
    },
  });

  try {
    const params = {
      tessedit_pageseg_mode: "6",
    };
    if (numericWhitelist) {
      params.tessedit_char_whitelist = NUMERIC_TABLE_WHITELIST;
    }
    await worker.setParameters(params);
    const { data } = await worker.recognize(canvas);
    const words = (data.words || []).map((w) => ({
      text: w.text,
      confidence: w.confidence,
      bbox: w.bbox,
    }));
    const result = reconstructFromOcrWords(words, lowConfidenceThreshold);
    return {
      ...result,
      rawText: data.text || result.text,
    };
  } finally {
    await worker.terminate();
  }
}
