<!-- ① 输入与解析面板：粘贴文本 / PDF 文字提取 / 图片 OCR / 大模型 JSON -->
<template>
  <div class="input-panel s-card">
    <!-- 输入方式切换 -->
    <div class="input-tabs" role="tablist">
      <button
        v-for="tab in inputTabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        :class="['tab-pill', { active: activeTab === tab.id }]"
        @click="activeTab = tab.id"
      >
        <span>{{ tab.icon }}</span>
        <span>{{ t(tab.labelKey) }}</span>
      </button>
    </div>

    <!-- Tab A: 粘贴文本 -->
    <div v-show="activeTab === 'paste'" class="tab-body">
      <div class="examples-bar">
        <span class="bar-label">{{ t("tools.examplesLabel") }}</span>
        <button
          v-for="ex in PATENT_EXAMPLES"
          :key="ex.id"
          type="button"
          class="chip-btn"
          @click="loadExample(ex)"
        >
          {{ t(ex.labelKey) }}
        </button>
      </div>

      <div class="paste-controls">
        <label class="toggle-inline">
          <input v-model="showCleanPreview" type="checkbox" />
          <span>{{ t("tools.cleanPreview") }}</span>
        </label>
        <div class="source-guide">
          <details>
            <summary>{{ t("tools.whereToFind") }}</summary>
            <p>{{ t("tools.whereToFindDesc") }}</p>
            <div class="patent-links">
              <a href="https://patents.google.com/" target="_blank" rel="noopener noreferrer">Google Patents ↗</a>
              <a href="https://ppubs.uspto.gov/pubwebapp/" target="_blank" rel="noopener noreferrer">USPTO ↗</a>
              <a href="https://worldwide.espacenet.com/" target="_blank" rel="noopener noreferrer">Espacenet ↗</a>
              <a href="https://www.j-platpat.inpit.go.jp/" target="_blank" rel="noopener noreferrer">J-PlatPat ↗</a>
              <a href="https://epub.cnipa.gov.cn/" target="_blank" rel="noopener noreferrer">CNIPA ↗</a>
            </div>
          </details>
        </div>
      </div>

      <div :class="['editor-split', { 'has-preview': showCleanPreview }]">
        <textarea
          :value="rawText"
          class="raw-textarea"
          rows="14"
          :placeholder="isEn ? 'Paste patent lens prescription table, aspheric coefficients, and specs (e.g. f=50, Fno=1.8)...' : '粘贴专利镜头数据表、非球面系数与规格参数（例如 f=50.0  Fno=1.8  ω=23.4°）…'"
          @input="emit('update:rawText', $event.target.value)"
        />
        <pre v-if="showCleanPreview" class="clean-preview">{{ normalizedPreview }}</pre>
      </div>

      <div class="action-row">
        <button type="button" class="primary-btn" :disabled="!rawText.trim()" @click="emit('parse-text')">
          {{ t("tools.parseBtn") }}
        </button>
        <button type="button" class="ghost-btn" :disabled="!rawText" @click="emit('update:rawText', '')">
          {{ t("tools.clearBtn") }}
        </button>
      </div>
    </div>

    <!-- Tab B: 文字型 PDF 提取 -->
    <div
      v-show="activeTab === 'pdf'"
      class="tab-body"
      @dragenter.prevent="pdfDragOver = true"
      @dragover.prevent="pdfDragOver = true"
      @dragleave.prevent="onDragLeave($event, 'pdf')"
      @drop.prevent="onPdfDrop"
    >
      <div :class="['drop-bar', { 'drag-over': pdfDragOver }]">
        <div class="upload-bar">
          <label class="file-btn">
            <span>📄 {{ isEn ? "Select Patent PDF" : "选择专利 PDF 文件" }}</span>
            <input type="file" accept="application/pdf,.pdf" hidden @change="onPdfSelected" />
          </label>
          <span v-if="pdfState.fileName" class="file-meta">
            {{ pdfState.fileName }} ({{ pdfState.pageNum }} / {{ pdfState.numPages }})
          </span>
          <span v-else class="hint-muted">
            {{ isEn ? "Or drag & drop a .pdf file here" : "或直接将 .pdf 文件拖拽到此处" }}
          </span>
          <div v-if="pdfState.numPages > 0" class="page-nav">
            <button type="button" class="chip-btn" :disabled="pdfState.pageNum <= 1" @click="changePdfPage(-1)">
              ◀
            </button>
            <input
              v-model.number="pdfState.pageNum"
              type="number"
              min="1"
              :max="pdfState.numPages"
              class="page-input"
              @change="renderCurrentPdfPage"
            />
            <button
              type="button"
              class="chip-btn"
              :disabled="pdfState.pageNum >= pdfState.numPages"
              @click="changePdfPage(1)"
            >
              ▶
            </button>
          </div>
          <label v-if="pdfState.numPages > 0" class="toggle-inline">
            <input v-model="pdfState.twoColumn" type="checkbox" />
            <span>{{ isEn ? "Two-column split" : "双栏自动分栏" }}</span>
          </label>
        </div>
      </div>

      <p v-if="pdfState.error" class="inline-alert error">{{ pdfState.error }}</p>
      <p v-if="pdfState.loading" class="inline-alert info">
        {{ isEn ? "Loading PDF.js / rendering page..." : "正在加载 PDF.js 并渲染页面…" }}
      </p>

      <div v-if="pdfState.numPages > 0" class="canvas-stage">
        <p class="stage-hint">
          {{ isEn ? "Tip: Drag on the page to select only the lens table region (avoids headers/footnotes)." : "提示：在页面上拖拽框选表格区域，可避开页眉页脚与正文干扰。" }}
          <span v-if="pdfBox" class="box-badge">
            {{ isEn ? `Selected: ${Math.round(pdfBox.width)}×${Math.round(pdfBox.height)} px` : `已框选区域：${Math.round(pdfBox.width)}×${Math.round(pdfBox.height)} px` }}
          </span>
        </p>
        <div class="canvas-scroll">
          <div class="canvas-wrap">
            <canvas
              ref="pdfCanvasRef"
              class="page-canvas"
              @pointerdown="startBox($event, 'pdf')"
              @pointermove="moveBox($event, 'pdf')"
              @pointerup="endBox('pdf')"
              @pointercancel="endBox('pdf')"
            />
            <div v-if="pdfBoxStyle" class="crop-overlay" :style="pdfBoxStyle" />
          </div>
        </div>
        <div class="action-row">
          <button type="button" class="primary-btn" :disabled="pdfState.extracting" @click="extractFromPdf(false)">
            {{ pdfState.extracting ? (isEn ? "Extracting..." : "提取中…") : (isEn ? "Extract & Parse Now →" : "提取并直接解析 →") }}
          </button>
          <button type="button" class="ghost-btn" :disabled="pdfState.extracting" @click="extractFromPdf(true)">
            {{ isEn ? "+ Append to Buffer (Multi-Table / Asphere)" : "+ 追加到待解析文本（合并非球面表）" }}
          </button>
          <button v-if="pdfBox" type="button" class="ghost-btn" @click="pdfBox = null">
            {{ isEn ? "Clear Selection" : "清除框选" }}
          </button>
          <button type="button" class="ghost-btn" @click="sendPdfToOcr">
            {{ isEn ? "Send Page/Crop to OCR" : "转到图片 OCR 识别" }}
          </button>
        </div>
      </div>

      <!-- 跨页多表格合并缓冲区（镜头表 + 单独非球面表） -->
      <div v-if="rawText.trim()" class="collected-buffer">
        <div class="buffer-head">
          <strong>
            {{ isEn ? `Collected Text Buffer (${bufferLineCount} lines)` : `已收集待解析文本（共 ${bufferLineCount} 行，可继续切页追加非球面表）` }}
          </strong>
          <div class="buffer-actions">
            <button type="button" class="chip-btn" @click="emit('update:rawText', '')">
              {{ t("tools.clearBtn") }}
            </button>
            <button type="button" class="primary-btn sm" @click="emit('parse-text')">
              {{ isEn ? "Parse All Collected Text →" : "解析全部已收集文本 →" }}
            </button>
          </div>
        </div>
        <textarea
          :value="rawText"
          class="raw-textarea"
          rows="6"
          @input="emit('update:rawText', $event.target.value)"
        />
      </div>

      <div v-if="pdfState.scannedWarning" class="inline-alert warn">
        <span>
          {{ isEn ? "Very few text characters found—this page looks like a scanned image." : "该页提取到的文字极少，疑似扫描/图片型 PDF。" }}
        </span>
        <button type="button" class="chip-btn" @click="sendPdfToOcr">
          {{ isEn ? "Run Image OCR →" : "一键转图片 OCR →" }}
        </button>
      </div>
    </div>

    <!-- Tab C: 图片 / 扫描件 OCR -->
    <div
      v-show="activeTab === 'ocr'"
      class="tab-body"
      @dragenter.prevent="ocrDragOver = true"
      @dragover.prevent="ocrDragOver = true"
      @dragleave.prevent="onDragLeave($event, 'ocr')"
      @drop.prevent="onImageDrop"
    >
      <div :class="['drop-bar', { 'drag-over': ocrDragOver }]">
        <div class="upload-bar">
          <label class="file-btn">
            <span>🖼️ {{ isEn ? "Upload Image / Screenshot" : "上传表格图片 / 截图" }}</span>
            <input type="file" accept="image/*" hidden @change="onImageSelected" />
          </label>
          <span class="hint-muted">
            {{ isEn ? "Drag image here or press Ctrl+V to paste screenshot" : "拖拽图片到此处，或直接按 Ctrl+V 粘贴剪贴板截图" }}
          </span>
        </div>
      </div>

      <div class="ocr-options">
        <label class="opt-field">
          <span>{{ isEn ? "Language" : "识别语言" }}</span>
          <select v-model="ocrState.lang">
            <option value="eng">English / Numbers (Fast)</option>
            <option value="chi_sim+eng">简体中文 + EN</option>
            <option value="jpn+eng">日本語 + EN</option>
          </select>
        </label>
        <label class="toggle-inline">
          <input v-model="ocrState.numericWhitelist" type="checkbox" />
          <span>{{ isEn ? "Numeric whitelist (0-9 . - e ∞ *)" : "纯数值白名单（减少 1/l、0/O 混淆）" }}</span>
        </label>
        <label class="toggle-inline">
          <input v-model="ocrState.removeLines" type="checkbox" />
          <span>{{ isEn ? "Remove table grid lines" : "预处理去除表格框线" }}</span>
        </label>
      </div>

      <div v-show="ocrState.hasImage" class="canvas-stage">
        <p class="stage-hint">
          {{ isEn ? "Drag to box-select the lens data table for higher accuracy." : "拖拽框选纯数据表格区域可显著提升识别率并加快速度。" }}
          <span v-if="ocrBox" class="box-badge">
            {{ isEn ? `Selected: ${Math.round(ocrBox.width)}×${Math.round(ocrBox.height)} px` : `已框选区域：${Math.round(ocrBox.width)}×${Math.round(ocrBox.height)} px` }}
          </span>
        </p>
        <div class="canvas-scroll">
          <div class="canvas-wrap">
            <canvas
              ref="ocrCanvasRef"
              class="page-canvas"
              @pointerdown="startBox($event, 'ocr')"
              @pointermove="moveBox($event, 'ocr')"
              @pointerup="endBox('ocr')"
              @pointercancel="endBox('ocr')"
            />
            <div v-if="ocrBoxStyle" class="crop-overlay" :style="ocrBoxStyle" />
          </div>
        </div>
        <div class="action-row">
          <button type="button" class="primary-btn" :disabled="ocrState.running" @click="runOcr(false)">
            {{ ocrState.running ? `${ocrState.statusText} (${Math.round(ocrState.progress * 100)}%)` : (isEn ? "Run OCR & Parse →" : "开始 OCR 识别并解析 →") }}
          </button>
          <button type="button" class="ghost-btn" :disabled="ocrState.running" @click="runOcr(true)">
            {{ isEn ? "+ Append OCR to Buffer" : "+ 追加 OCR 结果（合并非球面表）" }}
          </button>
          <button v-if="ocrBox" type="button" class="ghost-btn" @click="ocrBox = null">
            {{ isEn ? "Clear Selection" : "清除框选" }}
          </button>
        </div>
      </div>

      <p v-if="ocrState.error" class="inline-alert error">{{ ocrState.error }}</p>
      <p v-if="ocrState.summary" class="inline-alert info">{{ ocrState.summary }}</p>

      <div v-if="rawText.trim()" class="collected-buffer">
        <div class="buffer-head">
          <strong>
            {{ isEn ? `Collected Text Buffer (${bufferLineCount} lines)` : `已收集待解析文本（共 ${bufferLineCount} 行，可继续追加另一张图）` }}
          </strong>
          <div class="buffer-actions">
            <button type="button" class="chip-btn" @click="emit('update:rawText', '')">
              {{ t("tools.clearBtn") }}
            </button>
            <button type="button" class="primary-btn sm" @click="emit('parse-text')">
              {{ isEn ? "Parse All Collected Text →" : "解析全部已收集文本 →" }}
            </button>
          </div>
        </div>
        <textarea
          :value="rawText"
          class="raw-textarea"
          rows="6"
          @input="emit('update:rawText', $event.target.value)"
        />
      </div>
    </div>

    <!-- Tab D: 多模态大模型 JSON 导入 -->
    <div
      v-show="activeTab === 'llm'"
      class="tab-body"
      @dragenter.prevent="jsonDragOver = true"
      @dragover.prevent="jsonDragOver = true"
      @dragleave.prevent="onDragLeave($event, 'json')"
      @drop.prevent="onJsonDrop"
    >
      <div class="llm-box">
        <div class="llm-head">
          <strong>{{ isEn ? "Step 1: Copy prompt template & send screenshot to any multimodal LLM" : "第一步：复制提示词模板，连同专利表格截图发给任意多模态大模型" }}</strong>
          <div class="llm-head-actions">
            <button type="button" class="chip-btn" @click="copyPrompt">
              {{ promptCopied ? (isEn ? "Copied ✓" : "已复制 ✓") : (isEn ? "Copy Prompt" : "复制提示词") }}
            </button>
          </div>
        </div>
        <pre class="prompt-preview">{{ promptTemplate }}</pre>
      </div>

      <div class="llm-box">
        <div class="llm-head">
          <strong>{{ isEn ? "Step 2: Upload/drop a .json file or paste JSON below" : "第二步：上传/拖入 .json 文件，或将返回的 JSON 粘贴到下方" }}</strong>
          <div class="llm-head-actions">
            <label class="chip-btn file-chip">
              <span>📂 {{ isEn ? "Import .json File" : "选择 .json 文件" }}</span>
              <input type="file" accept=".json,application/json,.txt" hidden @change="onJsonFileSelected" />
            </label>
            <button type="button" class="chip-btn" @click="fillSampleJson">
              {{ isEn ? "Load Sample JSON" : "填入示例 JSON" }}
            </button>
          </div>
        </div>
        <textarea
          v-model="llmJsonInput"
          :class="['raw-textarea', { 'drag-over-area': jsonDragOver }]"
          rows="10"
          placeholder='{ "surfaces": [ ... ], "aspheric": { ... }, "spec": { ... } }'
        />
        <p v-if="llmError" class="inline-alert error">{{ llmError }}</p>
        <div class="action-row">
          <button type="button" class="primary-btn" :disabled="!llmJsonInput.trim()" @click="importLlmJson">
            {{ isEn ? "Validate JSON & Review Table →" : "校验 JSON 并进入校对 →" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from "vue";
import { useI18n } from "@/i18n";
import { normalizeText } from "@/tools-core/lens/normalize.mjs";
import { LLM_PROMPT_EN, LLM_PROMPT_ZH, parseLlmOrLensJson } from "@/tools-core/lens/llm.mjs";
import {
  extractPdfPageText,
  openPdfDocument,
  renderPdfPageToCanvas,
} from "@/tools-core/parse/pdf.mjs";
import { preprocessCanvasForOcr, runOcrOnCanvas } from "@/tools-core/parse/ocr.mjs";
import { PATENT_EXAMPLES } from "./examples.mjs";

const props = defineProps({
  rawText: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["update:rawText", "parse-text", "import-system", "ocr-meta"]);

const { t, isEn } = useI18n();

const activeTab = ref("paste");
const showCleanPreview = ref(false);
const inputTabs = [
  { id: "paste", icon: "📋", labelKey: "tools.tabPaste" },
  { id: "pdf", icon: "📄", labelKey: "tools.tabPdf" },
  { id: "ocr", icon: "🖼️", labelKey: "tools.tabOcr" },
  { id: "llm", icon: "🤖", labelKey: "tools.tabLlm" },
];

const normalizedPreview = computed(() => normalizeText(props.rawText));
const bufferLineCount = computed(() => (props.rawText.trim() ? props.rawText.trim().split(/\r?\n/).length : 0));

const loadExample = (ex) => {
  emit("update:rawText", ex.text);
  emit("ocr-meta", null);
  emit("parse-text");
};

// ---------- PDF 提取 ----------
const pdfDocRef = shallowRef(null);
const pdfPageRef = shallowRef(null);
const pdfViewportRef = shallowRef(null);
const pdfCanvasRef = ref(null);
const pdfBox = ref(null);
const pdfDragOver = ref(false);
const ocrDragOver = ref(false);
const jsonDragOver = ref(false);

const pdfState = reactive({
  fileName: "",
  numPages: 0,
  pageNum: 1,
  twoColumn: true,
  loading: false,
  extracting: false,
  scannedWarning: false,
  error: "",
});

const loadPdfFile = async (file) => {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
    pdfState.error = isEn.value ? "Please drop a valid .pdf file." : "请拖入或选择有效的 .pdf 文件。";
    return;
  }
  pdfState.error = "";
  pdfState.scannedWarning = false;
  pdfState.loading = true;
  pdfBox.value = null;
  try {
    const doc = await openPdfDocument(file);
    pdfDocRef.value = doc;
    pdfState.fileName = file.name;
    pdfState.numPages = doc.numPages;
    pdfState.pageNum = 1;
    await renderCurrentPdfPage();
  } catch (err) {
    pdfState.error = `PDF 加载失败: ${err.message}`;
  } finally {
    pdfState.loading = false;
  }
};

const onPdfSelected = async (e) => {
  const file = e.target.files?.[0];
  if (file) await loadPdfFile(file);
};

const onDragLeave = (e, target) => {
  if (!e.currentTarget.contains(e.relatedTarget)) {
    if (target === "pdf") pdfDragOver.value = false;
    else if (target === "ocr") ocrDragOver.value = false;
    else jsonDragOver.value = false;
  }
};

const onPdfDrop = async (e) => {
  pdfDragOver.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) await loadPdfFile(file);
};

const onImageDrop = (e) => {
  ocrDragOver.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file && file.type.startsWith("image/")) {
    loadBlobIntoOcrCanvas(file);
  }
};

const changePdfPage = async (delta) => {
  const next = Math.min(pdfState.numPages, Math.max(1, pdfState.pageNum + delta));
  if (next === pdfState.pageNum) return;
  pdfState.pageNum = next;
  pdfBox.value = null;
  await renderCurrentPdfPage();
};

const renderCurrentPdfPage = async () => {
  if (!pdfDocRef.value || !pdfCanvasRef.value) return;
  pdfState.loading = true;
  pdfState.scannedWarning = false;
  try {
    const p = Math.min(pdfState.numPages, Math.max(1, Number(pdfState.pageNum) || 1));
    pdfState.pageNum = p;
    const page = await pdfDocRef.value.getPage(p);
    pdfPageRef.value = page;
    pdfViewportRef.value = await renderPdfPageToCanvas(page, pdfCanvasRef.value, 2.0);
  } catch (err) {
    pdfState.error = `渲染第 ${pdfState.pageNum} 页失败: ${err.message}`;
  } finally {
    pdfState.loading = false;
  }
};

const extractFromPdf = async (append = false) => {
  if (!pdfPageRef.value) return;
  pdfState.extracting = true;
  pdfState.scannedWarning = false;
  pdfState.error = "";
  try {
    const res = await extractPdfPageText(pdfPageRef.value, {
      cropRect: pdfBox.value,
      viewport: pdfViewportRef.value,
      twoColumn: pdfState.twoColumn,
    });
    if (res.isLikelyScanned) {
      pdfState.scannedWarning = true;
    }
    if (res.text.trim()) {
      const nextText = append && props.rawText.trim()
        ? `${props.rawText.trimEnd()}\n\n${res.text}`
        : res.text;
      emit("update:rawText", nextText);
      emit("ocr-meta", null);
      if (!append && !res.isLikelyScanned) {
        emit("parse-text");
      }
    }
  } catch (err) {
    pdfState.error = `提取失败: ${err.message}`;
  } finally {
    pdfState.extracting = false;
  }
};

const sendPdfToOcr = () => {
  if (!pdfCanvasRef.value || !ocrCanvasRef.value) return;
  const src = pdfCanvasRef.value;
  const dst = ocrCanvasRef.value;
  if (pdfBox.value && pdfBox.value.width > 10 && pdfBox.value.height > 10) {
    const r = pdfBox.value;
    dst.width = Math.round(r.width);
    dst.height = Math.round(r.height);
    dst.getContext("2d").drawImage(src, r.x, r.y, r.width, r.height, 0, 0, dst.width, dst.height);
  } else {
    dst.width = src.width;
    dst.height = src.height;
    dst.getContext("2d").drawImage(src, 0, 0);
  }
  ocrBox.value = null;
  ocrState.hasImage = true;
  ocrState.summary = "";
  ocrState.error = "";
  activeTab.value = "ocr";
};

// ---------- 图片 OCR ----------
const ocrCanvasRef = ref(null);
const ocrBox = ref(null);
const ocrState = reactive({
  hasImage: false,
  lang: "eng",
  numericWhitelist: false,
  removeLines: true,
  running: false,
  progress: 0,
  statusText: "initializing",
  summary: "",
  error: "",
});

const loadBlobIntoOcrCanvas = (blob) => {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const canvas = ocrCanvasRef.value;
    if (canvas) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      ocrState.hasImage = true;
      ocrState.summary = "";
      ocrState.error = "";
      ocrBox.value = null;
    }
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    ocrState.error = isEn.value ? "Failed to decode image." : "图片解码失败。";
    URL.revokeObjectURL(url);
  };
  img.src = url;
};

const onImageSelected = (e) => {
  const file = e.target.files?.[0];
  if (file) loadBlobIntoOcrCanvas(file);
};

const handlePasteEvent = (e) => {
  if (activeTab.value !== "ocr") return;
  const items = e.clipboardData?.items || [];
  for (const it of items) {
    if (it.type.startsWith("image/")) {
      const file = it.getAsFile();
      if (file) {
        loadBlobIntoOcrCanvas(file);
        e.preventDefault();
        break;
      }
    }
  }
};

const runOcr = async (append = false) => {
  if (!ocrCanvasRef.value || !ocrState.hasImage) return;
  ocrState.running = true;
  ocrState.progress = 0;
  ocrState.error = "";
  ocrState.summary = "";
  try {
    const pre = preprocessCanvasForOcr(ocrCanvasRef.value, ocrBox.value, {
      scale: 2.0,
      removeLines: ocrState.removeLines,
    });
    const res = await runOcrOnCanvas(pre.canvas, {
      lang: ocrState.lang,
      numericWhitelist: ocrState.numericWhitelist,
      onProgress: (p, st) => {
        ocrState.progress = p;
        ocrState.statusText = st;
      },
    });
    ocrState.summary = isEn.value
      ? `OCR finished (avg confidence ${res.avgConfidence}%, ${res.lowConfidenceWords.length} low-confidence tokens).`
      : `OCR 识别完成（平均置信度 ${res.avgConfidence}%，低置信度词 ${res.lowConfidenceWords.length} 个）。`;
    emit("ocr-meta", {
      sourceDataUrl: ocrCanvasRef.value.toDataURL("image/png"),
      scale: pre.scale,
      offsetX: pre.offsetX,
      offsetY: pre.offsetY,
      lowConfidenceWords: res.lowConfidenceWords,
    });
    const nextText = append && props.rawText.trim()
      ? `${props.rawText.trimEnd()}\n\n${res.text}`
      : res.text;
    emit("update:rawText", nextText);
    if (!append) emit("parse-text");
  } catch (err) {
    ocrState.error = `OCR 识别失败: ${err.message}`;
  } finally {
    ocrState.running = false;
  }
};

// ---------- 矩形框选通用交互 ----------
const dragState = reactive({
  active: false,
  target: null,
  startX: 0,
  startY: 0,
});

const getCanvasCoords = (e, canvas) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / Math.max(1, rect.width);
  const scaleY = canvas.height / Math.max(1, rect.height);
  return {
    x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
    y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY)),
  };
};

const startBox = (e, target) => {
  const canvas = target === "pdf" ? pdfCanvasRef.value : ocrCanvasRef.value;
  if (!canvas) return;
  e.preventDefault();
  canvas.setPointerCapture?.(e.pointerId);
  const pt = getCanvasCoords(e, canvas);
  dragState.active = true;
  dragState.target = target;
  dragState.startX = pt.x;
  dragState.startY = pt.y;
  const boxRef = target === "pdf" ? pdfBox : ocrBox;
  boxRef.value = { x: pt.x, y: pt.y, width: 0, height: 0 };
};

const moveBox = (e, target) => {
  if (!dragState.active || dragState.target !== target) return;
  const canvas = target === "pdf" ? pdfCanvasRef.value : ocrCanvasRef.value;
  if (!canvas) return;
  const pt = getCanvasCoords(e, canvas);
  const boxRef = target === "pdf" ? pdfBox : ocrBox;
  boxRef.value = {
    x: Math.min(dragState.startX, pt.x),
    y: Math.min(dragState.startY, pt.y),
    width: Math.abs(pt.x - dragState.startX),
    height: Math.abs(pt.y - dragState.startY),
  };
};

const endBox = (target) => {
  if (!dragState.active || dragState.target !== target) return;
  dragState.active = false;
  const boxRef = target === "pdf" ? pdfBox : ocrBox;
  if (boxRef.value && (boxRef.value.width < 8 || boxRef.value.height < 8)) {
    boxRef.value = null;
  }
};

const toBoxStyle = (box, canvas) => {
  if (!box || !canvas || !canvas.width || !canvas.height) return null;
  return {
    left: `${(box.x / canvas.width) * 100}%`,
    top: `${(box.y / canvas.height) * 100}%`,
    width: `${(box.width / canvas.width) * 100}%`,
    height: `${(box.height / canvas.height) * 100}%`,
  };
};

const pdfBoxStyle = computed(() => toBoxStyle(pdfBox.value, pdfCanvasRef.value));
const ocrBoxStyle = computed(() => toBoxStyle(ocrBox.value, ocrCanvasRef.value));

// ---------- LLM JSON 导入 ----------
const llmJsonInput = ref("");
const llmError = ref("");
const promptCopied = ref(false);
const promptTemplate = computed(() => (isEn.value ? LLM_PROMPT_EN : LLM_PROMPT_ZH));

const copyPrompt = async () => {
  try {
    await navigator.clipboard.writeText(promptTemplate.value);
    promptCopied.value = true;
    setTimeout(() => {
      promptCopied.value = false;
    }, 2000);
  } catch {
    // ignore clipboard errors
  }
};

const importLlmJson = () => {
  llmError.value = "";
  try {
    const res = parseLlmOrLensJson(llmJsonInput.value);
    emit("ocr-meta", null);
    emit("import-system", res);
  } catch (err) {
    llmError.value = err.message;
  }
};

const loadJsonFile = async (file) => {
  if (!file) return;
  llmError.value = "";
  try {
    llmJsonInput.value = await file.text();
    importLlmJson();
  } catch (err) {
    llmError.value = `文件读取失败: ${err.message}`;
  }
};

const onJsonFileSelected = async (e) => {
  const file = e.target.files?.[0];
  if (file) await loadJsonFile(file);
};

const onJsonDrop = async (e) => {
  jsonDragOver.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) await loadJsonFile(file);
};

const fillSampleJson = () => {
  llmError.value = "";
  llmJsonInput.value = JSON.stringify(
    {
      surfaces: [
        { id: "1", radius: 61.47, thickness: 6.0, nd: 1.5168, vd: 64.17, glass: "N-BK7", aspheric: false, stop: true },
        { id: "2", radius: -44.64, thickness: 2.5, nd: 1.67271, vd: 32.25, glass: "N-SF5", aspheric: false, stop: false },
        { id: "3", radius: -129.85, thickness: 95.92, nd: null, vd: null, glass: null, aspheric: false, stop: false },
      ],
      aspheric: {},
      asphereFormula: "Standard",
      spec: { efl: 100.0, fno: 5.0, halfFov: 3.0 },
      zoom: null,
    },
    null,
    2,
  );
};

onMounted(() => {
  window.addEventListener("paste", handlePasteEvent);
});

onBeforeUnmount(() => {
  window.removeEventListener("paste", handlePasteEvent);
});
</script>

<style lang="scss" scoped>
.input-panel {
  padding: 1.25rem;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  border-bottom: 1px solid var(--main-card-border);
  padding-bottom: 0.75rem;
}

.tab-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-second-color);
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
}

.tab-body {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.examples-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  .bar-label {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--main-font-second-color);
  }
}

.chip-btn {
  padding: 0.28rem 0.65rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;

  &:hover:not(:disabled) {
    border-color: var(--main-color);
    background: var(--main-color-bg);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.paste-controls {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.toggle-inline {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.84rem;
  color: var(--main-font-second-color);
  cursor: pointer;
}

.source-guide {
  font-size: 0.82rem;
  color: var(--main-font-second-color);
  summary {
    cursor: pointer;
    color: var(--main-color);
    font-weight: 600;
  }
  p {
    margin: 0.4rem 0;
    line-height: 1.5;
  }
  .patent-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
    a {
      color: var(--main-color);
      font-weight: 600;
    }
  }
}

.editor-split {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
  &.has-preview {
    grid-template-columns: 1fr 1fr;
    @media (max-width: 900px) {
      grid-template-columns: 1fr;
    }
  }
}

.raw-textarea {
  width: 100%;
  padding: 0.85rem;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-family: var(--font-mono);
  font-size: 0.84rem;
  line-height: 1.55;
  resize: vertical;
  user-select: text;
  &:focus {
    outline: none;
    border-color: var(--main-color);
  }
}

.clean-preview {
  margin: 0;
  padding: 0.85rem;
  border-radius: 12px;
  border: 1px dashed var(--main-card-border);
  background: var(--main-site-background);
  color: var(--main-font-color);
  font-family: var(--font-mono);
  font-size: 0.82rem;
  line-height: 1.55;
  max-height: 360px;
  overflow: auto;
  white-space: pre;
  user-select: text;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
}

.primary-btn {
  padding: 0.55rem 1.15rem;
  border-radius: 10px;
  border: none;
  background: var(--main-color);
  color: #fff;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  transition: opacity 0.2s;
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.ghost-btn {
  padding: 0.52rem 1rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: transparent;
  color: var(--main-font-color);
  font-size: 0.88rem;
  cursor: pointer;
  &:hover:not(:disabled) {
    border-color: var(--main-color);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.upload-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.file-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border-radius: 10px;
  background: var(--main-color-bg);
  color: var(--main-color);
  border: 1px solid var(--main-color);
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
}

.file-meta,
.hint-muted {
  font-size: 0.84rem;
  color: var(--main-font-second-color);
}

.page-nav {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  .page-input {
    width: 54px;
    padding: 0.22rem 0.4rem;
    border-radius: 6px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    text-align: center;
  }
}

.ocr-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem;
  align-items: center;
  .opt-field {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.84rem;
    select {
      padding: 0.3rem 0.5rem;
      border-radius: 8px;
      border: 1px solid var(--main-card-border);
      background: var(--main-card-second-background);
      color: var(--main-font-color);
    }
  }
}

.canvas-stage {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.stage-hint {
  margin: 0;
  font-size: 0.82rem;
  color: var(--main-font-second-color);
}

.drop-bar {
  padding: 0.75rem 0.9rem;
  border-radius: 12px;
  border: 1.5px dashed var(--main-card-border);
  background: var(--main-site-background);
  transition: border-color 0.2s, background-color 0.2s;
  &.drag-over {
    border-color: var(--main-color);
    background: var(--main-color-bg);
  }
}

.box-badge {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.1rem 0.45rem;
  border-radius: 6px;
  background: var(--main-color-bg);
  color: var(--main-color);
  font-weight: 600;
}

.canvas-scroll {
  width: 100%;
  max-height: 560px;
  overflow: auto;
  border: 1px solid var(--main-card-border);
  border-radius: 10px;
  background: #fff;
}

.canvas-wrap {
  position: relative;
  display: block;
  width: 100%;
  cursor: crosshair;
  user-select: none;
}

.page-canvas {
  display: block;
  width: 100%;
  height: auto;
  touch-action: none;
}

.crop-overlay {
  position: absolute;
  border: 2px solid var(--main-color);
  background: rgba(31, 95, 158, 0.16);
  pointer-events: none;
}

.inline-alert {
  margin: 0;
  padding: 0.6rem 0.85rem;
  border-radius: 10px;
  font-size: 0.84rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  &.info {
    background: var(--main-color-bg);
    color: var(--main-color);
  }
  &.warn {
    background: var(--main-warning-color-gray);
    color: var(--main-warning-color);
  }
  &.error {
    background: var(--main-error-color-gray);
    color: var(--main-error-color);
  }
}

.collected-buffer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.85rem;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-site-background);
}

.buffer-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.85rem;
}

.buffer-actions {
  display: flex;
  gap: 0.45rem;
  align-items: center;
}

.primary-btn.sm {
  padding: 0.35rem 0.78rem;
  font-size: 0.82rem;
}

.llm-head-actions {
  display: flex;
  gap: 0.45rem;
  align-items: center;
  flex-wrap: wrap;
}

.file-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.raw-textarea.drag-over-area {
  border-color: var(--main-color);
  background: var(--main-color-bg);
}

.llm-box {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.llm-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.prompt-preview {
  margin: 0;
  padding: 0.75rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.45;
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  user-select: text;
}
</style>
