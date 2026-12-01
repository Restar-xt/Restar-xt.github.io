<!-- 论文阅读笔记卡片（左图+操作区、右文布局，支持无图降级） -->
<template>
  <article :class="['reading-note-card', 's-card', { 'note-text-only': !note.image }]">
    <!-- 左侧：论文示意图 + 快捷操作按钮 -->
    <div v-if="note.image" class="note-aside">
      <div class="note-media">
        <a
          :href="note.image"
          data-fancybox="reading-notes"
          :data-caption="tr(note.title)"
          class="media-link paper-link"
        >
          <img :src="note.image" :alt="tr(note.title)" loading="lazy" class="note-img" />
        </a>
        <span v-if="note.badge || note.venue" class="venue-badge overlay">
          {{ note.badge || note.venue }}
        </span>
      </div>

      <div v-if="note.post || doiUrl" class="note-actions aside-actions">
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
    </div>

    <!-- 右侧内容 -->
    <div class="note-content">
      <div class="note-top">
        <div class="note-badges">
          <span v-if="!note.image && (note.badge || note.venue)" class="venue-badge">
            {{ note.badge || note.venue }}
          </span>
          <span v-for="tag in note.tags" :key="tag" class="tag-pill">#{{ tag }}</span>
        </div>
        <span v-if="note.noteDate" class="note-date">{{ t("reading.notedAt") }} {{ note.noteDate }}</span>
      </div>

      <h3 class="note-title">
        <a v-if="note.post" :href="note.post">{{ tr(note.title) }}</a>
        <span v-else>{{ tr(note.title) }}</span>
      </h3>

      <p v-if="note.authors" class="note-authors">{{ note.authors }}</p>
      <p v-if="note.venue" class="note-venue">{{ note.venue }}</p>
      <p v-if="note.summary" class="note-summary">{{ tr(note.summary) }}</p>

      <!-- 无图卡片保留在右侧底部的操作区 -->
      <div v-if="!note.image && (note.post || doiUrl)" class="note-actions">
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
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 1.35rem;
  padding: 1.15rem 1.3rem;
  align-items: start;
  cursor: default;
  user-select: text;

  &:hover {
    border-color: var(--main-color);
    box-shadow: 0 8px 18px -6px var(--main-color-bg);
  }

  &.note-text-only {
    grid-template-columns: 1fr;
    gap: 0.45rem;
  }

  .note-aside {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    width: 100%;
  }

  .note-media {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    border-radius: 10px;
    background-color: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    overflow: visible;

    .media-link {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 6px;
      border-radius: 10px;
      background-color: #ffffff;
      overflow: hidden;
    }

    .note-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      transition: transform 0.3s ease;
    }

    &:hover .note-img {
      transform: scale(1.03);
    }

    .venue-badge.overlay {
      position: absolute;
      top: 0.5rem;
      left: -0.45rem;
      z-index: 2;
      max-width: calc(100% + 0.25rem);
      color: var(--badge-text);
      background-color: var(--badge-journal);
      box-shadow: 0 4px 10px -2px rgba(0, 0, 0, 0.25);
    }
  }

  .note-content {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.38rem;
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
    gap: 0.45rem;
    .tag-pill {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--main-color);
      background-color: var(--main-color-bg);
      padding: 0.08rem 0.5rem;
      border-radius: 999px;
    }
  }

  .venue-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.18rem 0.6rem;
    border-radius: 6px;
    font-size: 0.72rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--main-color);
    background-color: var(--main-color-bg);
  }

  .note-date {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: var(--main-font-second-color);
  }

  .note-title {
    margin: 0.05rem 0 0;
    font-family: var(--font-serif);
    font-size: 1.06rem;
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
    font-size: 0.85rem;
    color: var(--main-font-second-color);
  }

  .note-venue {
    margin: 0;
    font-size: 0.84rem;
    font-style: italic;
    color: var(--main-font-second-color);
  }

  .note-summary {
    margin: 0.15rem 0 0;
    font-size: 0.88rem;
    line-height: 1.62;
    color: var(--main-font-color);
    opacity: 0.92;
  }

  .note-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.35rem;

    &.aside-actions {
      margin-top: 0;
      .pill-btn {
        flex: 1 1 0;
        justify-content: center;
        padding: 0.3rem 0.55rem;
        white-space: nowrap;
      }
    }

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

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
    gap: 0.9rem;
    .note-media .venue-badge.overlay {
      left: 0.5rem;
      max-width: calc(100% - 1rem);
    }
  }
}
</style>
