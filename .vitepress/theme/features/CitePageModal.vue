<!-- 引用当前页面弹窗（BibTeX / APA） -->
<template>
  <Modal
    :show="store.citeModalShow"
    :title="t('toolbox.actionCite')"
    titleIcon="quote"
    :maxWidth="660"
    @mask-click="store.citeModalShow = false"
    @modal-close="store.citeModalShow = false"
  >
    <div class="cite-body">
      <div class="cite-tabs">
        <button
          type="button"
          :class="['cite-tab', { active: format === 'bibtex' }]"
          @click="format = 'bibtex'"
        >
          BibTeX
        </button>
        <button
          type="button"
          :class="['cite-tab', { active: format === 'apa' }]"
          @click="format = 'apa'"
        >
          APA
        </button>
      </div>
      <pre class="cite-code"><code>{{ activeText }}</code></pre>
      <div class="cite-actions">
        <button type="button" class="action-btn primary" @click="copyCitation">
          {{ t("toolbox.copyCitation") }}
        </button>
        <button v-if="format === 'bibtex'" type="button" class="action-btn" @click="downloadBib">
          {{ t("pub.downloadBib") }}
        </button>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { computed, ref } from "vue";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { copyText } from "@/utils/helper";

const store = mainStore();
const { page, frontmatter, theme } = useData();
const { t, isEn } = useI18n();

const format = ref("bibtex");

const pageUrl = computed(() => {
  if (typeof window !== "undefined") return window.location.href;
  return theme.value.siteMeta?.site || "";
});

const pageTitle = computed(
  () => frontmatter.value?.title || page.value?.title || theme.value.siteMeta?.title || "Chasing Light",
);

const authorName = computed(
  () => theme.value.siteMeta?.author?.enName || theme.value.siteMeta?.author?.name || "Xiaotong Zhang",
);

const pubYear = computed(() => {
  const raw = frontmatter.value?.date;
  if (raw) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d.getFullYear();
  }
  return new Date().getFullYear();
});

const citeKey = computed(() => {
  const slug = (page.value?.relativePath || "page")
    .replace(/\.md$/, "")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .slice(0, 18)
    .toLowerCase();
  return `zhang${pubYear.value}${slug || "page"}`;
});

const bibtexText = computed(() => {
  const today = new Date().toISOString().slice(0, 10);
  return `@misc{${citeKey.value},
  author       = {${authorName.value}},
  title        = {${pageTitle.value}},
  year         = {${pubYear.value}},
  howpublished = {\\url{${pageUrl.value}}},
  note         = {Accessed: ${today}}
}`;
});

const apaText = computed(() => {
  return `${authorName.value}. (${pubYear.value}). ${pageTitle.value}. Chasing Light. ${pageUrl.value}`;
});

const activeText = computed(() => (format.value === "bibtex" ? bibtexText.value : apaText.value));

const copyCitation = async () => {
  await copyText(activeText.value, isEn.value);
};

const downloadBib = () => {
  const blob = new Blob([bibtexText.value + "\n"], { type: "application/x-bibtex;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${citeKey.value}.bib`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
</script>

<style lang="scss" scoped>
.cite-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  user-select: text;
}

.cite-tabs {
  display: inline-flex;
  gap: 4px;
  background-color: var(--main-card-second-background);
  padding: 3px;
  border-radius: 8px;
  width: fit-content;

  .cite-tab {
    border: none;
    background: transparent;
    color: var(--main-font-second-color);
    font-size: 0.82rem;
    font-weight: 600;
    padding: 5px 12px;
    border-radius: 6px;
    cursor: pointer;

    &.active {
      background-color: var(--main-color);
      color: var(--badge-text);
    }
  }
}

.cite-code {
  margin: 0;
  padding: 1rem 1.15rem;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  font-family: var(--font-mono);
  font-size: 0.84rem;
  line-height: 1.65;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.cite-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;

  .action-btn {
    padding: 0.45rem 0.95rem;
    border-radius: 9px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;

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
</style>
