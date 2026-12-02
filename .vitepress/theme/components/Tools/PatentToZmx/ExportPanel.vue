<!-- ④ 导出面板：.zmx / .seq / .json / Markdown / CSV 预览、下载与分享链接 -->
<template>
  <div class="export-panel s-card">
    <div class="export-top">
      <div class="fmt-tabs" role="tablist">
        <button
          v-for="fmt in formats"
          :key="fmt.id"
          type="button"
          role="tab"
          :aria-selected="activeFormat === fmt.id"
          :class="['tab-pill', { active: activeFormat === fmt.id }]"
          @click="activeFormat = fmt.id"
        >
          {{ fmt.label }}
        </button>
      </div>

      <div class="export-options">
        <label v-if="system.zoom?.positions?.length && (activeFormat === 'zmx' || activeFormat === 'seq')" class="opt-item">
          <span>{{ isEn ? "Zoom Config:" : "变焦组态：" }}</span>
          <select v-model.number="zoomIdx">
            <option v-for="(pos, idx) in system.zoom.positions" :key="pos" :value="idx">
              {{ pos }}
            </option>
          </select>
        </label>
        <label v-if="activeFormat === 'zmx'" class="opt-item">
          <span>{{ isEn ? "Encoding:" : "文件编码：" }}</span>
          <select v-model="zmxEncoding">
            <option value="utf8">ASCII / UTF-8 (Default)</option>
            <option value="utf16le">UTF-16LE (BOM)</option>
          </select>
        </label>
      </div>
    </div>

    <div class="action-bar">
      <button type="button" class="primary-btn" @click="downloadOutput">
        ⬇ {{ isEn ? `Download ${currentExt}` : `下载 ${currentExt} 文件` }}
      </button>
      <button type="button" class="ghost-btn" @click="copyOutput">
        {{ copied ? (isEn ? "Copied ✓" : "已复制 ✓") : (isEn ? "Copy Content" : "复制内容") }}
      </button>
      <button type="button" class="ghost-btn" @click="copyShareLink">
        🔗 {{ shareCopied ? (isEn ? "Share Link Copied ✓" : "分享链接已复制 ✓") : (isEn ? "Copy Share Link" : "复制分享链接") }}
      </button>
    </div>

    <pre class="code-preview">{{ outputText }}</pre>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "@/i18n";
import { toZmx } from "@/tools-core/export/zmx.mjs";
import { toSeq } from "@/tools-core/export/seq.mjs";
import { encodeSharePayload, toJson } from "@/tools-core/export/json.mjs";
import { toCsv, toMarkdownTable } from "@/tools-core/export/table.mjs";

const props = defineProps({
  system: { type: Object, required: true },
});

const { isEn } = useI18n();

const activeFormat = ref("zmx");
const zoomIdx = ref(0);
const zmxEncoding = ref("utf8");
const copied = ref(false);
const shareCopied = ref(false);

const formats = [
  { id: "zmx", label: "OpticStudio (.zmx)", ext: ".zmx" },
  { id: "seq", label: "CODE V (.seq)", ext: ".seq" },
  { id: "json", label: "LensSystem (.json)", ext: ".json" },
  { id: "md", label: "Markdown", ext: ".md" },
  { id: "csv", label: "CSV", ext: ".csv" },
];

const currentExt = computed(() => formats.find((f) => f.id === activeFormat.value)?.ext || ".txt");

const outputText = computed(() => {
  switch (activeFormat.value) {
    case "zmx":
      return toZmx(props.system, { zoomPositionIndex: zoomIdx.value });
    case "seq":
      return toSeq(props.system, { zoomPositionIndex: zoomIdx.value });
    case "json":
      return toJson(props.system);
    case "md":
      return toMarkdownTable(props.system);
    case "csv":
      return toCsv(props.system);
    default:
      return "";
  }
});

const baseFileName = computed(() => {
  const raw = props.system.meta?.source || props.system.meta?.title || "patent-lens";
  const safe = raw.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  const zoomPos = props.system.zoom?.positions?.[zoomIdx.value];
  const suffix = zoomPos && (activeFormat.value === "zmx" || activeFormat.value === "seq") ? `_${zoomPos}` : "";
  return `${safe || "patent-lens"}${suffix}`;
});

const encodeUtf16LeWithBom = (str) => {
  const buf = new Uint8Array(2 + str.length * 2);
  buf[0] = 0xff;
  buf[1] = 0xfe;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    buf[2 + i * 2] = code & 0xff;
    buf[2 + i * 2 + 1] = code >> 8;
  }
  return buf;
};

const downloadOutput = () => {
  const text = outputText.value;
  let blob;
  if (activeFormat.value === "zmx" && zmxEncoding.value === "utf16le") {
    blob = new Blob([encodeUtf16LeWithBom(text)], { type: "text/plain;charset=utf-16le" });
  } else {
    blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${baseFileName.value}${currentExt.value}`;
  a.click();
  URL.revokeObjectURL(url);
};

const copyOutput = async () => {
  try {
    await navigator.clipboard.writeText(outputText.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // ignore clipboard errors
  }
};

const copyShareLink = async () => {
  try {
    const payload = encodeSharePayload(props.system);
    const shareUrl = `${window.location.origin}${window.location.pathname}#lens=${payload}`;
    window.history.replaceState(null, "", `#lens=${payload}`);
    await navigator.clipboard.writeText(shareUrl);
    shareCopied.value = true;
    setTimeout(() => {
      shareCopied.value = false;
    }, 2200);
  } catch {
    // ignore
  }
};
</script>

<style lang="scss" scoped>
.export-panel {
  padding: 1.25rem;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.export-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--main-card-border);
}

.fmt-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.tab-pill {
  padding: 0.42rem 0.85rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-second-color);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
}

.export-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  .opt-item {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.82rem;
    color: var(--main-font-second-color);
    select {
      padding: 0.3rem 0.5rem;
      border-radius: 8px;
      border: 1px solid var(--main-card-border);
      background: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.82rem;
    }
  }
}

.action-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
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
}

.ghost-btn {
  padding: 0.52rem 1rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: transparent;
  color: var(--main-font-color);
  font-size: 0.86rem;
  cursor: pointer;
  &:hover {
    border-color: var(--main-color);
  }
}

.code-preview {
  margin: 0;
  padding: 0.95rem;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-site-background);
  color: var(--main-font-color);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  line-height: 1.5;
  max-height: 440px;
  overflow: auto;
  user-select: text;
}
</style>
