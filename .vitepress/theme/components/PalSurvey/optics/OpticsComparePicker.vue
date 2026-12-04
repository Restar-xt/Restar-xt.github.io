<!-- 光学指标对比篮选择器（全库 75 篇可选、按阶段分组、已选置顶、键盘导航、预设替换确认/撤销） -->
<template>
  <div ref="wrapRef" class="compare-picker s-card">
    <div class="picker-bar">
      <div class="picker-trigger-wrap">
        <button
          type="button"
          class="picker-toggle"
          :class="{ active: pickerOpen }"
          :aria-expanded="pickerOpen"
          @click="toggleOpen"
        >
          <span class="toggle-icon">▤</span>
          <span>
            {{
              isEn
                ? `Compare basket (${selectedIds.length}/${MAX_SELECTED})`
                : `选择对比文献（${selectedIds.length}/${MAX_SELECTED}）`
            }}
          </span>
          <span class="caret">{{ pickerOpen ? "▴" : "▾" }}</span>
        </button>

        <span class="picker-hint">
          {{
            isEn
              ? "Add papers to optical comparison charts"
              : "勾选任意文献加入光学指标对比"
          }}
        </span>
      </div>

      <div class="picker-actions">
        <template v-if="pendingPreset">
          <span class="confirm-label">
            {{
              isEn
                ? `Basket has ${selectedIds.length}:`
                : `已有 ${selectedIds.length} 篇：`
            }}
          </span>
          <button type="button" class="mini-action primary" @click="applyPreset('replace')">
            {{ isEn ? "Replace" : "替换" }}
          </button>
          <button type="button" class="mini-action" @click="applyPreset('append')">
            {{ isEn ? "Append" : "追加" }}
          </button>
          <button type="button" class="mini-action subtle" @click="pendingPreset = null">
            {{ isEn ? "Cancel" : "取消" }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="mini-action" @click="requestPreset('rep')">
            {{ isEn ? "Fill representative works" : "一键填入代表作" }}
          </button>
          <button type="button" class="mini-action" @click="requestPreset('fov')">
            {{ isEn ? "Top 5 FOV" : "视场 Top 5" }}
          </button>
          <button
            v-if="selectedIds.length"
            type="button"
            class="mini-action subtle"
            @click="store.clearSelected()"
          >
            {{ isEn ? "Clear" : "清空" }}
          </button>
        </template>
      </div>
    </div>

    <div v-if="store.previousSelectedIds && store.selectionNotice" class="undo-strip" role="status">
      <span>
        {{
          store.selectionNotice === "cleared"
            ? isEn
              ? "Compare basket cleared."
              : "已清空对比篮。"
            : store.selectionNotice === "appended"
              ? isEn
                ? "Papers appended to compare basket."
                : "已追加到对比篮。"
              : isEn
                ? "Compare basket replaced."
                : "已替换对比篮。"
        }}
      </span>
      <button type="button" class="undo-btn" @click="store.undoSelected()">
        ↺ {{ isEn ? "Undo" : "撤销" }}
      </button>
    </div>

    <div
      v-if="pickerOpen"
      class="picker-dropdown s-card"
      role="dialog"
      :aria-label="isEn ? 'Select papers to compare' : '选择对比文献'"
      @keydown="onKeydown"
    >
      <div class="dropdown-top">
        <input
          ref="searchRef"
          v-model="query"
          type="search"
          class="picker-input"
          :placeholder="
            isEn
              ? 'Find in list by title, author, year, venue, or DOI…'
              : '在下拉中查找标题、作者、年份、期刊或 DOI…'
          "
        />
        <button type="button" class="close-btn" @click="pickerOpen = false">
          {{ isEn ? "Done" : "收起" }}
        </button>
      </div>

      <div class="dropdown-meta">
        <div class="picker-scope" role="radiogroup">
          <label class="scope-opt" :class="{ active: scope === 'all' }">
            <input v-model="scope" type="radio" value="all" />
            {{
              isEn
                ? `All papers (${store.papers.length})`
                : `全部文献（${store.papers.length}）`
            }}
          </label>
          <label class="scope-opt" :class="{ active: scope === 'filtered' }">
            <input v-model="scope" type="radio" value="filtered" />
            {{
              isEn
                ? `Current filter (${opticsFilteredPapers.length})`
                : `仅当前筛选（${opticsFilteredPapers.length}）`
            }}
          </label>
        </div>
        <span class="match-info">
          {{
            isEn
              ? `${matches.length} shown`
              : `共 ${matches.length} 篇`
          }}
        </span>
      </div>

      <div v-if="isFull" class="full-banner" role="status">
        {{
          isEn
            ? `Compare basket is full (${MAX_SELECTED}/${MAX_SELECTED}). Remove one first.`
            : `对比篮已满（${MAX_SELECTED}/${MAX_SELECTED}），先移除一篇`
        }}
      </div>

      <div v-if="groupedSections.length" ref="listRef" class="dropdown-list">
        <div v-for="sec in groupedSections" :key="sec.key" class="dropdown-group">
          <div class="group-header">
            <span>{{ sec.label }}</span>
            <span class="group-count">
              {{ isEn ? `${sec.items.length}` : `${sec.items.length} 篇` }}
            </span>
          </div>
          <button
            v-for="item in sec.items"
            :key="item.paper.id"
            :data-idx="item.flatIdx"
            type="button"
            class="dropdown-item"
            :class="{
              selected: selectedSet.has(item.paper.id),
              focused: activeIndex === item.flatIdx,
            }"
            :disabled="!selectedSet.has(item.paper.id) && isFull"
            @click="store.toggleSelected(item.paper.id)"
            @mouseenter="activeIndex = item.flatIdx"
          >
            <span class="check-box">{{ selectedSet.has(item.paper.id) ? "✓" : "+" }}</span>
            <span class="item-year">{{ item.paper.year }}</span>
            <span class="item-main">
              <span class="item-title" :title="item.paper.title">
                {{ paperTitle(item.paper, isEn) }}
              </span>
              <span class="item-sub">
                <span>{{ item.paper.authors?.[0]?.name || "" }}</span>
                <span v-if="venueAbbr(item.paper)" class="item-venue">
                  · {{ venueAbbr(item.paper) }}
                </span>
                <span v-if="typeBadge(item.paper)" class="item-type">
                  {{ typeBadge(item.paper) }}
                </span>
                <span
                  v-if="selectedSet.has(item.paper.id) && !filteredIdSet.has(item.paper.id)"
                  class="item-out"
                >
                  {{ isEn ? "outside filter" : "不在当前筛选" }}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>

      <div v-else class="dropdown-empty">
        {{ isEn ? "No matching papers" : "无匹配文献" }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { MAX_SELECTED, paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { getPaperEra } from "@/tools-core/literature/schema.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { comparablePapers, opticsFilteredPapers, selectedIds, eras, pickerOpen } =
  storeToRefs(store);

const query = ref("");
const scope = ref("all"); // "all" | "filtered"
const wrapRef = ref(null);
const searchRef = ref(null);
const listRef = ref(null);
const activeIndex = ref(-1);
const pendingPreset = ref(null);

const selectedSet = computed(() => new Set(selectedIds.value));
const filteredIdSet = computed(() => new Set(opticsFilteredPapers.value.map((p) => p.id)));
const isFull = computed(() => selectedIds.value.length >= MAX_SELECTED);

const base = computed(() =>
  scope.value === "all" ? comparablePapers.value : opticsFilteredPapers.value,
);

const matches = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return base.value;
  return base.value.filter((p) => {
    const venue = store.venueOf(p);
    const hay = [
      p.title,
      p.titleZh,
      String(p.year),
      ...(p.authors || []).map((a) => a.name),
      p.venueNorm,
      p.venue,
      venue?.abbr,
      p.doi,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
});

// Selected papers pinned at top (even if outside current filter), rest grouped by era
const groupedSections = computed(() => {
  const sections = [];
  let flatIdx = 0;

  const q = query.value.trim().toLowerCase();
  const pinned = store.selectedPapers.filter((p) => {
    if (!q) return true;
    const venue = store.venueOf(p);
    const hay = [
      p.title,
      p.titleZh,
      String(p.year),
      ...(p.authors || []).map((a) => a.name),
      p.venueNorm,
      venue?.abbr,
      p.doi,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  if (pinned.length) {
    sections.push({
      key: "__selected__",
      label: isEn.value
        ? `Selected (${pinned.length}/${MAX_SELECTED})`
        : `已选文献（${pinned.length}/${MAX_SELECTED}）`,
      items: pinned.map((paper) => ({ paper, flatIdx: flatIdx++ })),
    });
  }

  const remaining = matches.value.filter((p) => !selectedSet.value.has(p.id));
  const byEra = new Map();
  const other = [];
  for (const p of remaining) {
    const era = getPaperEra(p, eras.value);
    if (era) {
      if (!byEra.has(era.id)) byEra.set(era.id, { era, papers: [] });
      byEra.get(era.id).papers.push(p);
    } else {
      other.push(p);
    }
  }

  // Order eras newest first to match year-desc ordering
  for (const era of [...eras.value].reverse()) {
    const bucket = byEra.get(era.id);
    if (!bucket?.papers.length) continue;
    sections.push({
      key: era.id,
      label: `${era.start}–${era.end} · ${tr(era.name)}`,
      items: bucket.papers.map((paper) => ({ paper, flatIdx: flatIdx++ })),
    });
  }
  if (other.length) {
    sections.push({
      key: "__other__",
      label: isEn.value ? "Other" : "其他",
      items: other.map((paper) => ({ paper, flatIdx: flatIdx++ })),
    });
  }

  return sections;
});

const flatItems = computed(() => groupedSections.value.flatMap((s) => s.items));

function venueAbbr(paper) {
  return store.venueOf(paper)?.abbr || paper.venueNorm || "";
}

function typeBadge(paper) {
  if (paper.paperType === "review") return isEn.value ? "Review" : "综述";
  if (paper.venueType === "book") return isEn.value ? "Book" : "专著";
  if (paper.venueType === "thesis") return isEn.value ? "Thesis" : "学位论文";
  if (paper.venueType === "patent") return isEn.value ? "Patent" : "专利";
  return "";
}

function toggleOpen() {
  pickerOpen.value = !pickerOpen.value;
}

function requestPreset(kind) {
  if (selectedIds.value.length > 0) {
    pendingPreset.value = kind;
  } else {
    pendingPreset.value = kind;
    applyPreset("replace");
  }
}

function applyPreset(mode) {
  const kind = pendingPreset.value;
  pendingPreset.value = null;
  if (kind === "rep") store.fillRepresentativeSelection(mode);
  else if (kind === "fov") store.fillTopFovSelection(mode);
}

function onKeydown(ev) {
  const total = flatItems.value.length;
  if (ev.key === "Escape") {
    pickerOpen.value = false;
    return;
  }
  if (!total) return;
  if (ev.key === "ArrowDown") {
    ev.preventDefault();
    activeIndex.value = (activeIndex.value + 1) % total;
    scrollActiveIntoView();
  } else if (ev.key === "ArrowUp") {
    ev.preventDefault();
    activeIndex.value = activeIndex.value <= 0 ? total - 1 : activeIndex.value - 1;
    scrollActiveIntoView();
  } else if (ev.key === "Enter" && activeIndex.value >= 0 && activeIndex.value < total) {
    ev.preventDefault();
    const target = flatItems.value[activeIndex.value]?.paper;
    if (target && (selectedSet.value.has(target.id) || !isFull.value)) {
      store.toggleSelected(target.id);
    }
  }
}

function scrollActiveIntoView() {
  nextTick(() => {
    const el = listRef.value?.querySelector(`[data-idx="${activeIndex.value}"]`);
    el?.scrollIntoView({ block: "nearest" });
  });
}

watch(pickerOpen, (val) => {
  if (val) {
    activeIndex.value = -1;
    nextTick(() => searchRef.value?.focus());
  }
});

watch([query, scope], () => {
  activeIndex.value = -1;
});

function onDocClick(ev) {
  if (wrapRef.value && !wrapRef.value.contains(ev.target)) {
    pickerOpen.value = false;
  }
}

onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));
</script>

<style lang="scss" scoped>
.compare-picker {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.65rem 0.9rem;
  position: relative;
  z-index: 15;
  cursor: default;
  overflow: visible;
}

.picker-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
}

.picker-trigger-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}

.picker-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 34px;
  padding: 0 0.85rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;

  &:hover,
  &.active {
    border-color: var(--main-color);
    color: var(--main-color);
    background: var(--main-color-bg);
  }
}

.picker-hint {
  font-size: 0.76rem;
  color: var(--main-font-second-color);
}

.picker-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.confirm-label {
  font-size: 0.75rem;
  color: var(--main-font-second-color);
  font-weight: 600;
}

.undo-strip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.65rem;
  border-radius: 7px;
  background: var(--main-color-bg);
  color: var(--main-color);
  font-size: 0.76rem;
  font-weight: 600;

  .undo-btn {
    border: 1px solid var(--main-color);
    background: transparent;
    color: var(--main-color);
    border-radius: 6px;
    padding: 0.12rem 0.5rem;
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    &:hover {
      background: var(--main-color);
      color: var(--badge-text, #fff);
    }
  }
}

.picker-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  max-height: min(60vh, 520px);
  display: flex;
  flex-direction: column;
  padding: 0.55rem;
  gap: 0.4rem;
  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.22);
  z-index: 45;
}

.dropdown-top {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.picker-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.8rem;
  outline: none;

  &:focus {
    border-color: var(--main-color);
  }
}

.dropdown-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.4rem;
  padding: 0.15rem 0.2rem 0.35rem;
  font-size: 0.74rem;
  color: var(--main-font-second-color);
  border-bottom: 1px solid var(--main-card-border);
}

.picker-scope {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.scope-opt {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  cursor: pointer;
  font-weight: 500;
  &.active {
    color: var(--main-color);
    font-weight: 700;
  }
}

.match-info {
  font-variant-numeric: tabular-nums;
}

.full-banner {
  padding: 0.32rem 0.6rem;
  border-radius: 6px;
  background: rgba(234, 179, 8, 0.14);
  color: #b45309;
  font-size: 0.75rem;
  font-weight: 600;
}

.close-btn {
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-color);
  border-radius: 7px;
  padding: 0.3rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.dropdown-list {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1 1 auto;
  min-height: 0;
}

.dropdown-group {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.group-header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.25rem 0.5rem;
  border-radius: 5px;
  background: var(--main-card-second-background);
  color: var(--main-font-second-color);
  font-size: 0.72rem;
  font-weight: 700;
  border-bottom: 1px solid var(--main-card-border);
}

.dropdown-item {
  display: grid;
  grid-template-columns: 1.35rem 2.7rem minmax(0, 1fr);
  align-items: start;
  gap: 0.4rem;
  padding: 0.38rem 0.5rem;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--main-font-color);
  font-size: 0.78rem;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled),
  &.focused:not(:disabled) {
    background: var(--main-card-second-background);
    border-color: var(--main-card-border);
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
    line-height: 1.4;
  }

  .item-main {
    display: flex;
    flex-direction: column;
    gap: 0.12rem;
    min-width: 0;
  }

  .item-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    line-height: 1.35;
  }

  .item-sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.71rem;
    color: var(--main-font-second-color);
  }

  .item-type {
    padding: 0.02rem 0.38rem;
    border-radius: 4px;
    background: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    font-size: 0.68rem;
    font-weight: 600;
  }

  .item-out {
    padding: 0.02rem 0.38rem;
    border-radius: 4px;
    border: 1px dashed var(--main-color);
    color: var(--main-color);
    font-size: 0.67rem;
  }
}

.dropdown-empty {
  padding: 1.2rem;
  text-align: center;
  font-size: 0.78rem;
  color: var(--main-font-second-color);
}

.mini-action {
  height: 30px;
  padding: 0 0.65rem;
  border-radius: 7px;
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

  &.primary {
    background: var(--main-color);
    border-color: var(--main-color);
    color: var(--badge-text, #fff);
    &:hover {
      opacity: 0.9;
      color: var(--badge-text, #fff);
    }
  }

  &.subtle {
    color: var(--main-font-second-color);
  }
}
</style>
