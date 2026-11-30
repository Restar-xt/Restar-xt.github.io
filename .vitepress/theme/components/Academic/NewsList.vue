<!-- 最新动态时间线（默认显示 5 条，可展开） -->
<template>
  <div class="news-list">
    <ul class="news-items">
      <li v-for="(item, idx) in visibleItems" :key="idx" class="news-item">
        <span class="news-date">{{ item.date }}</span>
        <span class="news-body">
          <span v-if="item.icon" class="news-icon">{{ item.icon }}</span>
          <a v-if="item.link" :href="resolveLink(item.link)" class="news-link" v-html="tr(item.content)" />
          <span v-else v-html="tr(item.content)" />
        </span>
      </li>
    </ul>
    <button
      v-if="items.length > limit"
      type="button"
      class="toggle-btn"
      @click="expanded = !expanded"
    >
      {{ expanded ? t("home.showLessNews") : `${t("home.showMoreNews")} (${items.length - limit})` }}
    </button>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

const { t, tr, isEn } = useI18n();

const resolveLink = (link) => {
  if (!isEn.value || !link) return link;
  if (["/publications", "/reading-notes", "/blog"].includes(link)) {
    return `/en${link}`;
  }
  return link;
};

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  limit: {
    type: Number,
    default: 5,
  },
});

const expanded = ref(false);
const visibleItems = computed(() =>
  expanded.value ? props.items : props.items.slice(0, props.limit),
);
</script>

<style lang="scss" scoped>
.news-list {
  .news-items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .news-item {
    display: grid;
    grid-template-columns: 76px 1fr;
    gap: 0.75rem;
    align-items: baseline;
    font-size: 0.95rem;
    line-height: 1.65;

    .news-date {
      font-family: var(--font-mono);
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--accent-color);
      white-space: nowrap;
    }

    .news-body {
      color: var(--main-font-color);
      .news-icon {
        margin-right: 0.35rem;
      }
      .news-link {
        color: var(--main-font-color);
        border-bottom: 1px dashed var(--main-card-border);
        transition:
          color 0.2s,
          border-color 0.2s;
        &:hover {
          color: var(--main-color);
          border-bottom-color: var(--main-color);
        }
      }
    }

    @media (max-width: 560px) {
      grid-template-columns: 1fr;
      gap: 0.15rem;
    }
  }

  .toggle-btn {
    margin-top: 0.85rem;
    padding: 0.35rem 0.85rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-second-color);
    font-size: 0.83rem;
    cursor: pointer;
    transition:
      color 0.2s,
      border-color 0.2s,
      background-color 0.2s;
    &:hover {
      color: var(--main-color);
      border-color: var(--main-color);
      background-color: var(--main-color-bg);
    }
  }
}
</style>
