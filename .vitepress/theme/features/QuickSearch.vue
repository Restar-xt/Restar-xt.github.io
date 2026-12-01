<!-- 快捷搜索弹窗（Ctrl/Cmd + K） -->
<template>
  <Modal
    :show="store.quickSearchShow"
    :title="t('features.quickSearch.name')"
    titleIcon="search"
    :maxWidth="620"
    :maxHeight="76"
    @mask-click="close"
    @modal-close="close"
  >
    <div class="qs-wrap">
      <div class="qs-input-box">
        <input
          ref="inputRef"
          v-model="query"
          type="search"
          class="qs-input"
          :placeholder="t('toolbox.searchPlaceholder')"
          @keydown.down.prevent="moveSelection(1)"
          @keydown.up.prevent="moveSelection(-1)"
          @keydown.enter.prevent="openSelected"
        />
        <span class="qs-count">{{ results.length }}</span>
      </div>

      <div v-if="results.length" class="qs-list" role="listbox">
        <button
          v-for="(item, idx) in results"
          :key="item.key"
          type="button"
          role="option"
          :aria-selected="idx === activeIndex"
          :class="['qs-item', { active: idx === activeIndex }]"
          @mouseenter="activeIndex = idx"
          @click="goItem(item)"
        >
          <span class="qs-badge">{{ item.kindLabel }}</span>
          <div class="qs-meta">
            <div class="qs-title">{{ item.title }}</div>
            <div v-if="item.sub" class="qs-sub">{{ item.sub }}</div>
          </div>
          <span class="qs-enter">↵</span>
        </button>
      </div>
      <div v-else class="qs-empty">
        {{ t("toolbox.searchEmpty") }}
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { publications } from "@/data/publications.mjs";

const store = mainStore();
const router = useRouter();
const { theme } = useData();
const { t, isEn, trPostTitle } = useI18n();

const inputRef = ref(null);
const query = ref("");
const activeIndex = ref(0);

const close = () => {
  store.quickSearchShow = false;
};

const corpus = computed(() => {
  const items = [];
  for (const post of theme.value.postData || []) {
    items.push({
      key: `post-${post.id}`,
      kindLabel: t("toolbox.kindPost"),
      title: trPostTitle(post) || post.title,
      sub: [...(post.categories || []), ...(post.tags || [])].join(" · "),
      searchText: `${post.title || ""} ${post.titleEn || ""} ${(post.tags || []).join(" ")} ${(post.categories || []).join(" ")}`.toLowerCase(),
      url: post.regularPath,
    });
  }
  for (const note of theme.value.readingNotePosts || []) {
    items.push({
      key: `note-${note.id}`,
      kindLabel: t("toolbox.kindNote"),
      title: trPostTitle(note) || note.title,
      sub: (note.tags || []).join(" · "),
      searchText: `${note.title || ""} ${note.titleEn || ""} ${(note.tags || []).join(" ")}`.toLowerCase(),
      url: note.regularPath,
    });
  }
  for (const pub of publications) {
    const pubTitle = isEn.value ? pub.title?.en || pub.title?.zh : pub.title?.zh || pub.title?.en;
    const pubVenue = isEn.value ? pub.venue?.en || pub.venue?.zh : pub.venue?.zh || pub.venue?.en;
    items.push({
      key: `pub-${pub.id}`,
      kindLabel: t("toolbox.kindPub"),
      title: pubTitle,
      sub: `${pub.year} · ${pubVenue || ""}`,
      searchText: `${pub.title?.en || ""} ${pub.title?.zh || ""} ${pub.venue?.en || ""} ${pub.venue?.zh || ""} ${pub.year || ""}`.toLowerCase(),
      url: isEn.value ? "/publications" : "/zh/publications",
    });
  }
  return items;
});

const results = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return corpus.value.slice(0, 12);
  const tokens = q.split(/\s+/).filter(Boolean);
  return corpus.value
    .map((item) => {
      let score = 0;
      const titleLower = (item.title || "").toLowerCase();
      for (const tok of tokens) {
        if (!item.searchText.includes(tok)) return null;
        score += titleLower.includes(tok) ? 3 : 1;
      }
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map((x) => x.item);
});

watch(results, () => {
  activeIndex.value = 0;
});

watch(
  () => store.quickSearchShow,
  async (open) => {
    if (open) {
      query.value = "";
      activeIndex.value = 0;
      await nextTick();
      inputRef.value?.focus();
    }
  },
);

const moveSelection = (delta) => {
  const len = results.value.length;
  if (!len) return;
  activeIndex.value = (activeIndex.value + delta + len) % len;
};

const goItem = (item) => {
  if (!item?.url) return;
  close();
  router.go(item.url);
};

const openSelected = () => {
  const target = results.value[activeIndex.value];
  if (target) goItem(target);
};

const onKeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    store.quickSearchShow = !store.quickSearchShow;
  }
};

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>

<style lang="scss" scoped>
.qs-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qs-input-box {
  position: relative;
  display: flex;
  align-items: center;

  .qs-input {
    width: 100%;
    height: 42px;
    padding: 0 42px 0 14px;
    border-radius: 10px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.95rem;
    outline: none;
    transition: border-color 0.2s;

    &:focus {
      border-color: var(--main-color);
    }
  }

  .qs-count {
    position: absolute;
    right: 12px;
    font-size: 0.75rem;
    color: var(--main-font-second-color);
    font-variant-numeric: tabular-nums;
  }
}

.qs-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 48vh;
  overflow-y: auto;
}

.qs-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background-color: var(--main-card-second-background);
  color: var(--main-font-color);
  cursor: pointer;
  transition:
    border-color 0.15s,
    background-color 0.15s;

  &.active,
  &:hover {
    border-color: var(--main-color);
    background-color: var(--main-color-bg);
  }

  .qs-badge {
    font-size: 0.7rem;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    background-color: var(--main-card-background);
    color: var(--main-color);
    flex-shrink: 0;
  }

  .qs-meta {
    min-width: 0;
    flex: 1;
  }

  .qs-title {
    font-size: 0.9rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .qs-sub {
    font-size: 0.75rem;
    color: var(--main-font-second-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 2px;
  }

  .qs-enter {
    font-size: 0.8rem;
    color: var(--main-font-second-color);
    opacity: 0.6;
  }
}

.qs-empty {
  text-align: center;
  padding: 24px 12px;
  color: var(--main-font-second-color);
  font-size: 0.9rem;
}
</style>
