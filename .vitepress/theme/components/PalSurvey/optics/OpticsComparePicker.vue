<!-- B3/B4 指定文献对比检索与下拉选择器 -->
<template>
  <div ref="wrapRef" class="compare-picker s-card">
    <div class="picker-search">
      <input
        v-model="query"
        type="search"
        class="picker-input"
        :placeholder="
          isEn
            ? 'Search title / author / year to add to B3 & B4 comparison (max 8)…'
            : '输入标题、作者或年份筛选文献加入 B3/B4 对比（最多 8 篇）…'
        "
        @focus="open = true"
      />
      <button
        type="button"
        class="picker-toggle"
        :aria-expanded="open"
        @click="open = !open"
      >
        {{ isEn ? `Pick (${selectedIds.length}/8)` : `下拉选文 (${selectedIds.length}/8)` }}
        {{ open ? "▴" : "▾" }}
      </button>

      <div v-if="open" class="picker-dropdown s-card">
        <div class="dropdown-meta">
          <span>
            {{
              isEn
                ? `${matches.length} matching papers`
                : `匹配 ${matches.length} 篇（点击勾选/取消）`
            }}
          </span>
          <button type="button" class="close-btn" @click="open = false">
            {{ isEn ? "Done" : "收起" }}
          </button>
        </div>
        <div v-if="matches.length" class="dropdown-list">
          <button
            v-for="p in matches.slice(0, 30)"
            :key="p.id"
            type="button"
            class="dropdown-item"
            :class="{ selected: selectedIds.includes(p.id) }"
            :disabled="!selectedIds.includes(p.id) && selectedIds.length >= 8"
            @click="store.toggleSelected(p.id)"
          >
            <span class="check-box">{{ selectedIds.includes(p.id) ? "✓" : "+" }}</span>
            <span class="item-year">{{ p.year }}</span>
            <span class="item-title">{{ paperTitle(p, isEn, store.vocab) }}</span>
            <span class="item-author">{{ p.authors?.[0]?.name || "" }}</span>
          </button>
        </div>
        <div v-else class="dropdown-empty">
          {{ isEn ? "No matching papers" : "无匹配文献" }}
        </div>
      </div>
    </div>

    <div class="picker-actions">
      <button type="button" class="mini-action" @click="store.fillRepresentativeSelection()">
        {{ isEn ? "Fill representative works" : "一键填入代表作" }}
      </button>
      <button type="button" class="mini-action" @click="store.fillTopFovSelection()">
        {{ isEn ? "Top 5 FOV" : "视场 Top 5" }}
      </button>
      <button
        v-if="selectedIds.length"
        type="button"
        class="mini-action subtle"
        @click="store.clearSelected()"
      >
        {{ isEn ? "Clear" : "清空已选" }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredPapers, selectedIds } = storeToRefs(store);

const query = ref("");
const open = ref(false);
const wrapRef = ref(null);

const matches = computed(() => {
  const q = query.value.trim().toLowerCase();
  const base = filteredPapers.value.filter(
    (p) => p.paperType !== "review" && p.venueType !== "book",
  );
  if (!q) return base;
  return base.filter((p) => {
    const hay = [
      p.title,
      p.titleZh,
      String(p.year),
      ...(p.authors || []).map((a) => a.name),
      p.venueNorm,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
});

function onDocClick(ev) {
  if (wrapRef.value && !wrapRef.value.contains(ev.target)) {
    open.value = false;
  }
}

onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));
</script>

<style lang="scss" scoped>
.compare-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  padding: 0.6rem 0.85rem;
  position: relative;
  z-index: 12;
  cursor: default;
}

.picker-search {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex: 1 1 320px;
  min-width: 0;
}

.picker-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 32px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.78rem;
  outline: none;

  &:focus {
    border-color: var(--main-color);
  }
}

.picker-toggle {
  flex: 0 0 auto;
  height: 32px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
}

.picker-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  max-height: 310px;
  display: flex;
  flex-direction: column;
  padding: 0.45rem;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
  z-index: 40;
}

.dropdown-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.2rem 0.35rem 0.4rem;
  font-size: 0.72rem;
  color: var(--main-font-second-color);
  border-bottom: 1px solid var(--main-card-border);
}

.close-btn {
  border: none;
  background: transparent;
  color: var(--main-color);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.dropdown-list {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  margin-top: 0.35rem;
}

.dropdown-item {
  display: grid;
  grid-template-columns: 1.35rem 2.6rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.45rem;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--main-font-color);
  font-size: 0.76rem;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--main-card-second-background);
  }

  &.selected {
    background: var(--main-color-bg);
    border-color: var(--main-color);
    .check-box {
      color: var(--main-color);
      font-weight: 700;
    }
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .item-year {
    font-family: var(--font-mono);
    font-weight: 700;
    color: var(--main-color);
  }

  .item-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-author {
    font-size: 0.72rem;
    color: var(--main-font-second-color);
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.dropdown-empty {
  padding: 1rem;
  text-align: center;
  font-size: 0.76rem;
  color: var(--main-font-second-color);
}

.picker-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.mini-action {
  height: 30px;
  padding: 0 0.65rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
  cursor: pointer;

  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }

  &.subtle {
    color: var(--main-font-second-color);
  }
}
</style>
