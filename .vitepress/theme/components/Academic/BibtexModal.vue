<!-- BibTeX 引用弹窗（复用已有 Modal.vue） -->
<template>
  <Modal
    :show="show"
    :title="modalTitle"
    titleIcon="quote"
    :maxWidth="700"
    @mask-click="$emit('close')"
    @modal-close="$emit('close')"
  >
    <div class="bibtex-modal-body">
      <pre class="bibtex-code"><code>{{ content }}</code></pre>
      <div class="bibtex-actions">
        <button type="button" class="action-btn primary" @click="copyBib">
          {{ t("pub.copyBib") }}
        </button>
        <button type="button" class="action-btn" @click="downloadBib">
          {{ t("pub.downloadBib") }}
        </button>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { useI18n } from "@/i18n";

const { t } = useI18n();

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: "",
  },
  content: {
    type: String,
    default: "",
  },
  filename: {
    type: String,
    default: "citation.bib",
  },
});

defineEmits(["close"]);

const modalTitle = computed(() => (props.title ? `BibTeX — ${props.title}` : "BibTeX"));

const copyBib = async () => {
  if (!props.content) return;
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(props.content);
    } else {
      const ta = document.createElement("textarea");
      ta.value = props.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (typeof $message !== "undefined") {
      $message.success(t("msg.bibCopied"));
    }
  } catch (err) {
    console.error("BibTeX copy error:", err);
    if (typeof $message !== "undefined") {
      $message.error(t("msg.copyFailed"));
    }
  }
};

const downloadBib = () => {
  if (!props.content) return;
  const blob = new Blob([props.content + "\n"], { type: "application/x-bibtex;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = props.filename || "citation.bib";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
</script>

<style lang="scss" scoped>
.bibtex-modal-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  user-select: text;

  .bibtex-code {
    margin: 0;
    padding: 1rem 1.15rem;
    border-radius: 10px;
    background-color: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    font-family: var(--font-mono);
    font-size: 0.85rem;
    line-height: 1.65;
    color: var(--main-font-color);
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .bibtex-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.6rem;
    .action-btn {
      padding: 0.5rem 1rem;
      border-radius: 10px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      transition:
        background-color 0.2s,
        color 0.2s,
        border-color 0.2s;
      &:hover {
        border-color: var(--main-color);
        color: var(--main-color);
      }
      &.primary {
        background-color: var(--main-color);
        border-color: var(--main-color);
        color: var(--badge-text);
        &:hover {
          opacity: 0.9;
          color: var(--badge-text);
        }
      }
    }
  }
}
</style>
