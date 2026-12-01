<!-- 论文阅读笔记独立页面 -->
<template>
  <div class="reading-notes-page">
    <header class="notes-header s-card">
      <div class="header-text">
        <h1 class="page-title">{{ t("reading.pageTitle") }}</h1>
        <p class="page-subtitle">
          {{ t("reading.pageSubtitle") }} ·
          <strong>{{ t("reading.totalCount", { n: filteredNotes.length }) }}</strong>
        </p>
      </div>
      <div class="header-search">
        <input
          v-model="keyword"
          type="search"
          class="search-input"
          :placeholder="t('reading.searchPlaceholder')"
        />
      </div>
    </header>

    <div v-if="filteredNotes.length" class="notes-grid">
      <ReadingNoteCard v-for="note in filteredNotes" :key="note.id" :note="note" />
    </div>

    <div v-else class="empty-state s-card">
      {{ t("reading.empty") }}
    </div>
  </div>
</template>

<script setup>
import readingNotes from "@/data/readingNotes.mjs";
import initFancybox from "@/utils/initFancybox";
import { useI18n } from "@/i18n";

const { theme } = useData();
const { t } = useI18n();
const keyword = ref("");

onMounted(() => {
  initFancybox(theme.value);
});

const filteredNotes = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return readingNotes;
  return readingNotes.filter((n) => {
    const hay = [
      n.title?.en,
      n.title?.zh,
      n.authors,
      n.venue,
      n.badge,
      n.summary?.en,
      n.summary?.zh,
      ...(n.tags || []).flatMap((tag) => (typeof tag === "string" ? [tag] : [tag.en, tag.zh])),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(kw);
  });
});
</script>

<style lang="scss" scoped>
.reading-notes-page {
  width: 100%;
  max-width: 1180px;
  margin: 0.75rem auto 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  user-select: text;
  animation: fade-up 0.5s backwards;

  .notes-header {
    padding: 1.5rem 1.75rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    cursor: default;

    .page-title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--main-font-color);
    }

    .page-subtitle {
      margin: 0.4rem 0 0;
      font-size: 0.92rem;
      color: var(--main-font-second-color);
    }

    .search-input {
      height: 38px;
      width: 240px;
      border-radius: 10px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-family: var(--main-font-family);
      font-size: 0.86rem;
      padding: 0 0.85rem;
      outline: none;
      transition: border-color 0.2s;
      &:focus {
        border-color: var(--main-color);
      }
      @media (max-width: 640px) {
        width: 100%;
      }
    }
  }

  .notes-grid {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .empty-state {
    padding: 2.5rem;
    text-align: center;
    color: var(--main-font-second-color);
    cursor: default;
  }
}
</style>
