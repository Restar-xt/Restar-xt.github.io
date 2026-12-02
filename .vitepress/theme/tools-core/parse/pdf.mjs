// PDF 文字层提取与坐标重建行/列算法（对应方案 §12.4）
// 纯坐标重建逻辑无外部依赖，可在 Node 与浏览器测试；pdfjs-dist 仅在浏览器中按需动态加载

const PDFJS_VERSION = "4.8.69";
const PDFJS_ESM_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
const PDFJS_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

let pdfjsPromise = null;

/** 在浏览器中按需动态加载 pdfjs-dist */
export async function loadPdfJs() {
  if (typeof window === "undefined") {
    throw new Error("PDF.js 仅在浏览器环境中运行。");
  }
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* @vite-ignore */ PDFJS_ESM_URL).then((mod) => {
      if (mod.GlobalWorkerOptions) {
        mod.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      }
      return mod;
    });
  }
  return pdfjsPromise;
}

/** 将 pdf.js getTextContent() 返回的 items 标准化为统一坐标结构 */
export function normalizePdfItems(rawItems) {
  const out = [];
  for (const it of rawItems || []) {
    const str = String(it.str ?? "");
    if (!str.trim()) continue;
    const tr = it.transform || [1, 0, 0, 12, 0, 0];
    const x = tr[4] ?? it.x ?? 0;
    const y = tr[5] ?? it.y ?? 0;
    const height = Math.max(4, Math.abs(tr[3]) || Math.abs(tr[0]) || it.height || 10);
    const width = Math.max(1, it.width ?? str.length * height * 0.5);
    out.push({ str, x, y, width, height });
  }
  return out;
}

/**
 * 基于坐标重建行、列、上下标，支持双栏与矩形框选过滤
 * @param {Array<{str:string, x:number, y:number, width:number, height:number}>} rawItems
 * @param {object} options { yDirection?: "up"|"down", cropBox?: {xMin,xMax,yMin,yMax}, twoColumn?: boolean|"auto", pageWidth?: number }
 */
export function reconstructTextFromItems(rawItems, options = {}) {
  const {
    yDirection = "up",
    cropBox = null,
    twoColumn = "auto",
    pageWidth = null,
  } = options;

  let items = (rawItems || [])
    .filter((it) => it && String(it.str || "").trim().length > 0)
    .map((it) => ({ ...it, str: String(it.str) }));

  if (cropBox) {
    items = items.filter((it) => {
      const cx = it.x + (it.width || 0) * 0.5;
      const cy = it.y;
      return cx >= cropBox.xMin && cx <= cropBox.xMax && cy >= cropBox.yMin && cy <= cropBox.yMax;
    });
  }

  if (!items.length) {
    return { text: "", lines: [], charCount: 0, lineCount: 0, isLikelyScanned: true };
  }

  // 双栏检测（仅当未指定 cropBox 且未关闭 twoColumn）
  let groups = [items];
  if (twoColumn === true || (twoColumn === "auto" && !cropBox && items.length >= 20)) {
    const minX = Math.min(...items.map((it) => it.x));
    const maxX = Math.max(...items.map((it) => it.x + (it.width || 0)));
    const midX = pageWidth ? pageWidth / 2 : (minX + maxX) / 2;
    const crossMid = items.filter((it) => it.x < midX - 5 && it.x + (it.width || 0) > midX + 5);
    const leftCount = items.filter((it) => it.x + (it.width || 0) <= midX + 4).length;
    const rightCount = items.filter((it) => it.x >= midX - 4).length;
    if (crossMid.length <= items.length * 0.04 && leftCount >= 8 && rightCount >= 8) {
      groups = [
        items.filter((it) => it.x + (it.width || 0) * 0.5 < midX),
        items.filter((it) => it.x + (it.width || 0) * 0.5 >= midX),
      ];
    }
  }

  const allLines = [];
  for (const grp of groups) {
    allLines.push(...clusterAndFormatRows(grp, yDirection));
  }

  const text = allLines.map((l) => l.text).join("\n");
  const charCount = text.replace(/\s+/g, "").length;
  return {
    text,
    lines: allLines,
    charCount,
    lineCount: allLines.length,
    isLikelyScanned: charCount < 40,
  };
}

function clusterAndFormatRows(items, yDirection) {
  if (!items.length) return [];
  const heights = items.map((it) => it.height || 10).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 10;
  const rowTol = medianH * 0.5;

  // yDirection === "up" 时 y 越大越靠上；"down" 时 y 越小越靠上
  const sorted = [...items].sort((a, b) => (yDirection === "up" ? b.y - a.y : a.y - b.y));

  const rows = [];
  for (const it of sorted) {
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(it.y - lastRow.anchorY) <= rowTol) {
      lastRow.items.push(it);
    } else {
      rows.push({ anchorY: it.y, items: [it] });
    }
  }

  // 对每行按 x 排序并识别上下标及列间隙
  return rows.map((row) => {
    const rowItems = row.items.sort((a, b) => a.x - b.x);
    const charWidths = rowItems
      .filter((it) => it.str.trim().length > 0)
      .map((it) => (it.width || 8) / Math.max(1, it.str.trim().length));
    const avgCharW = charWidths.length
      ? charWidths.reduce((s, v) => s + v, 0) / charWidths.length
      : medianH * 0.5;

    let lineStr = "";
    let prev = null;

    for (const curr of rowItems) {
      const s = curr.str.trim();
      if (!s) continue;

      if (!prev) {
        lineStr = s;
        prev = { ...curr, str: s };
        continue;
      }

      const gap = curr.x - (prev.x + (prev.width || 0));
      const isSmaller = (curr.height || medianH) < (prev.height || medianH) * 0.82;
      const shiftedUp = yDirection === "up"
        ? curr.y - prev.y > (prev.height || medianH) * 0.18
        : prev.y - curr.y > (prev.height || medianH) * 0.18;

      // 科学计数法上标拼接：1.23×10 + (-5) 或拆分符号 "-" + "5" -> 1.23e-5
      const isSupSign = isSmaller && shiftedUp && gap < (prev.height || medianH) * 0.9 && /^[+-−]$/.test(s);
      if (isSupSign && /(?:[×·xX*]?\s*10)$/.test(lineStr)) {
        const signCh = s === "−" ? "-" : s;
        lineStr = lineStr.replace(/(?:\s*[×·xX*]?\s*10)$/, `e${signCh}`);
        prev = { ...curr, str: s, height: prev.height, y: prev.y };
        continue;
      }
      if (isSmaller && shiftedUp && gap < (prev.height || medianH) * 0.9 && /^[+-−]?\d{1,2}$/.test(s)) {
        const expVal = s.replace(/[−]/g, "-");
        if (/(?:[×·xX*]?\s*10)$/.test(lineStr)) {
          lineStr = lineStr.replace(/(?:\s*[×·xX*]?\s*10)$/, `e${expVal}`);
          prev = { ...curr, str: s, height: prev.height, y: prev.y };
          continue;
        }
        if (/e[+-]$/.test(lineStr) && /^\d{1,2}$/.test(expVal)) {
          lineStr += expVal;
          prev = { ...curr, str: s, height: prev.height, y: prev.y };
          continue;
        }
        lineStr += `^${expVal}`;
        prev = { ...curr, str: s, height: prev.height, y: prev.y };
        continue;
      }

      if (gap > avgCharW * 1.45) {
        lineStr += `\t${s}`;
      } else if (gap > avgCharW * 0.18) {
        lineStr += ` ${s}`;
      } else {
        lineStr += s;
      }
      prev = { ...curr, str: s };
    }

    return { y: row.anchorY, text: lineStr.trim() };
  });
}

/** 打开 PDF 文档（支持 File / Blob / ArrayBuffer / Uint8Array） */
export async function openPdfDocument(input) {
  const pdfjs = await loadPdfJs();
  const data = input instanceof Uint8Array
    ? input
    : input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : new Uint8Array(await input.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  return loadingTask.promise;
}

/** 将 PDF 指定页渲染到 canvas */
export async function renderPdfPageToCanvas(page, canvas, scale = 2.0) {
  const viewport = page.getViewport({ scale });
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  await page.render({ canvasContext: ctx, viewport }).promise;
  return viewport;
}

/**
 * 从 PDF 页面提取文本（支持框选 canvas 矩形区域）
 * @param {object} page PDFPageProxy
 * @param {object} options { cropRect?: { x, y, width, height }, viewport?: object, twoColumn?: boolean|"auto" }
 */
export async function extractPdfPageText(page, options = {}) {
  const content = await page.getTextContent();
  const items = normalizePdfItems(content.items);
  const baseViewport = page.getViewport({ scale: 1 });

  let cropBox = null;
  if (options.cropRect && options.viewport) {
    const r = options.cropRect;
    const p1 = options.viewport.convertToPdfPoint(r.x, r.y);
    const p2 = options.viewport.convertToPdfPoint(r.x + r.width, r.y + r.height);
    cropBox = {
      xMin: Math.min(p1[0], p2[0]),
      xMax: Math.max(p1[0], p2[0]),
      yMin: Math.min(p1[1], p2[1]),
      yMax: Math.max(p1[1], p2[1]),
    };
  }

  return reconstructTextFromItems(items, {
    yDirection: "up",
    cropBox,
    twoColumn: options.twoColumn ?? "auto",
    pageWidth: baseViewport.width,
  });
}
