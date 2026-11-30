<!-- 论文阅读笔记卡片（独立于个人 Publications） -->
<template>
  <article class="reading-note-card s-card">
    <div class="note-top">
      <div class="note-badges">
        <span class="venue-badge">{{ note.badge || note.venue }}</span>
        <span v-for="tag in note.tags" :key="tag" class="tag-pill">#{{ tag }}</span>
      </div>
      <span v-if="note.noteDate" class="note-date">{{ t("reading.notedAt") }} {{ note.noteDate }}</span>
    </div>

    <h3 class="note-title">
      <a v-if="note.post" :href="note.post">{{ tr(note.title) }}</a>
      <span v-else>{{ tr(note.title) }}</span>
    </h3>

    <p v-if="note.authors" class="note-authors">{{ note.authors }}</p>
    <p v-if="note.summary" class="note-summary">{{ tr(note.summary) }}</p>

    <div class="note-actions">
      <a v-if="note.post" :href="note.post" class="pill-btn primary">
        <span aria-hidden="true">📖</span>
        <span>{{ t("reading.readNote") }}</span>
      </a>
      <a
        v-if="doiUrl"
        :href="doiUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="pill-btn paper-link"
      >
        {{ t("reading.originalPaper") }} ↗
      </a>
    </div>
  </article>
</template>

<script setup>
import { useI18n } from "@/i18n";

const { t, tr } = useI18n();

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
});

const doiUrl = computed(() => {
  const raw = props.note.doi;
  if (!raw) return "";
  return raw.startsWith("http") ? raw : `https://doi.org/${raw}`;
});
</script>

<style lang="scss" scoped>
.reading-note-card {
  padding: 1.05rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.42rem;
  cursor: default;
  user-select: text;

  &:hover {
    border-color: var(--main-color);
    box-shadow: 0 8px 18px -6px var(--main-color-bg);
  }

  .note-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .note-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    .venue-badge {
      padding: 0.14rem 0.56rem;
      border-radius: 6px;
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--main-color);
      background-color: var(--main-color-bg);
    }
    .tag-pill {
      font-size: 0.75rem;
      color: var(--main-font-second-color);
    }
  }

  .note-date {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: var(--main-font-second-color);
  }

  .note-title {
    margin: 0.1rem 0 0;
    font-family: var(--font-serif);
    font-size: 1.04rem;
    font-weight: 600;
    line-height: 1.45;
    a {
      color: var(--main-font-color);
      &:hover {
        color: var(--main-color);
      }
    }
  }

  .note-authors {
    margin: 0;
    font-size: 0.84rem;
    font-style: italic;
    color: var(--main-font-second-color);
  }

  .note-summary {
    margin: 0.15rem 0 0;
    font-size: 0.88rem;
    line-height: 1.6;
    color: var(--main-font-color);
    opacity: 0.9;
  }

  .note-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.3rem;

    .pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      padding: 0.24rem 0.72rem;
      border-radius: 999px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.78rem;
      font-weight: 600;
      transition:
        background-color 0.2s,
        color 0.2s,
        border-color 0.2s;

      &:hover {
        background-color: var(--main-color);
        border-color: var(--main-color);
        color: var(--badge-text);
      }

      &.primary {
        border-color: var(--main-color);
        color: var(--main-color);
        background-color: var(--main-color-bg);
        &:hover {
          background-color: var(--main-color);
          color: var(--badge-text);
        }
      }
    }
  }
}
</style>
