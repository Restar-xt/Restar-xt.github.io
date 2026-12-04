<template>
  <div ref="wrapRef" class="compare-picker s-card" @keydown.esc="store.pickerOpen = false">
    <button
      ref="toggleRef"
      class="picker-toggle"
      type="button"
      :aria-expanded="store.pickerOpen"
      @click="store.pickerOpen = !store.pickerOpen"
    >
      {{ isEn ? "Manage optical comparison" : "加入光学指标对比 / 管理" }} ({{
        selectedIds.length
      }}/{{ MAX_SELECTED }})
    </button>
    <div class="picker-actions">
      <button type="button" @click="store.fillRepresentativeSelection()">
        {{ isEn ? "Representative works" : "一键填入代表作" }}
      </button>
      <button type="button" @click="store.fillTopFovSelection()">
        {{ isEn ? "Top 5 FOV" : "视场 Top 5" }}
      </button>
      <button v-if="selectedIds.length" type="button" @click="store.clearSelected()">
        {{ isEn ? "Clear" : "清空已选" }}
      </button>
      <span v-if="store.selectionBeforePreset !== null" role="status"
        >{{ isEn ? "Selection replaced" : "已替换" }}
        <button type="button" @click="store.undoSelection()">
          {{ isEn ? "Undo" : "撤销" }}
        </button></span
      >
    </div>
    <div v-if="store.pickerOpen" class="picker-dropdown s-card">
      <div class="picker-scope">
        <label
          ><input v-model="scope" type="radio" value="all" />{{
            isEn ? "All papers" : "全部文献"
          }}
          ({{ store.papers.length }})</label
        >
        <label
          ><input v-model="scope" type="radio" value="filtered" />{{
            isEn ? "Current filters only" : "仅当前筛选"
          }}
          ({{ filteredPapers.length }})</label
        >
        <button type="button" @click="store.pickerOpen = false">
          {{ isEn ? "Done" : "收起" }}
        </button>
      </div>
      <input
        v-model="query"
        type="search"
        class="picker-input"
        :aria-label="isEn ? 'Find papers in picker' : '在下拉中查找文献'"
        :placeholder="
          isEn
            ? 'Find title / author / year / venue / DOI…'
            : '在下拉中查找标题、作者、年份、来源或 DOI…'
        "
        @keydown.down.prevent="focusRow(0)"
        @keydown.up.prevent="focusRow(rows.length - 1)"
      />
      <p role="status">
        {{ isEn ? `${matches.length} matches` : `匹配 ${matches.length} 篇` }}
        <strong v-if="selectedIds.length >= MAX_SELECTED"
          >{{ isEn ? "Basket full; remove a paper first" : "对比篮已满，先移除一篇" }} ({{
            MAX_SELECTED
          }}/{{ MAX_SELECTED }})</strong
        >
      </p>
      <div
        class="dropdown-list"
        @keydown.down.prevent="moveFocus(1)"
        @keydown.up.prevent="moveFocus(-1)"
      >
        <section v-for="group in groups" :key="group.id">
          <h4>{{ group.label }} · {{ group.papers.length }}</h4>
          <button
            v-for="p in group.papers"
            :key="p.id"
            type="button"
            class="dropdown-item"
            :data-paper-id="p.id"
            :class="{ selected: selectedIds.includes(p.id) }"
            :aria-pressed="selectedIds.includes(p.id)"
            :disabled="!selectedIds.includes(p.id) && selectedIds.length >= MAX_SELECTED"
            @click="togglePaper(p.id)"
          >
            <span>{{ selectedIds.includes(p.id) ? "✓" : "+" }}</span><span>{{ p.year }}</span>
            <span class="item-body"
              ><span>{{ paperTitle(p, isEn, store.vocab) }}</span
              ><small
                >{{ p.authors?.[0]?.name }} · {{ store.venueOf(p).abbr }} ·
                {{ typeLabel(p) }}</small
              ></span
            >
          </button>
        </section>
        <p v-if="!rows.length">{{ isEn ? "No matching papers" : "无匹配文献" }}</p>
      </div>
    </div>
  </div>
</template>
<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { MAX_SELECTED, paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";
const store = usePalSurveyStore();
const { isEn, tr } = useI18n();
const { filteredPapers, selectedIds } = storeToRefs(store);
const scope = ref("all");
const query = ref("");
const wrapRef = ref(null);
const toggleRef = ref(null);
const matches = computed(() => {
  const q = query.value.trim().toLowerCase();
  return (scope.value === "all" ? store.comparablePapers : filteredPapers.value).filter((p) =>
    [p.title, p.titleZh, p.year, p.venueNorm, p.doi, ...(p.authors || []).map((a) => a.name)]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
});
const groups = computed(() => {
  const unselected = matches.value.filter((p) => !selectedIds.value.includes(p.id));
  const groups = store.eras.map((e) => ({
    id: e.id,
    label: `${e.start}–${e.end} · ${tr(e.name)}`,
    papers: unselected.filter((p) => p.year >= e.start && p.year <= e.end),
  }));
  const rest = unselected.filter(
    (p) => !store.eras.some((e) => p.year >= e.start && p.year <= e.end),
  );
  if (rest.length)
    groups.push({ id: "other", label: isEn.value ? "Other years" : "其他年份", papers: rest });
  return [
    {
      id: "selected",
      label: isEn.value ? "Selected (always visible)" : "已选文献（常驻显示）",
      papers: store.selectedPapers,
    },
    ...groups,
  ].filter((g) => g.papers.length);
});
const rows = computed(() => groups.value.flatMap((g) => g.papers));
async function togglePaper(id) {
  store.toggleSelected(id);
  await nextTick();
  [...(wrapRef.value?.querySelectorAll(".dropdown-item") || [])]
    .find((button) => button.dataset.paperId === id)
    ?.focus();
}
function typeLabel(p) {
  const item = store.vocab?.venueTypes?.find((v) => v.id === p.venueType);
  const type = store.vocab?.paperTypes?.find((v) => v.id === p.paperType);
  return [item && tr(item.label), type && tr(type.label)].filter(Boolean).join(" / ");
}
function focusRow(index) {
  const buttons = [...(wrapRef.value?.querySelectorAll(".dropdown-item:not(:disabled)") || [])];
  buttons[(index + buttons.length) % buttons.length]?.focus();
}
function moveFocus(delta) {
  const buttons = [...wrapRef.value.querySelectorAll(".dropdown-item:not(:disabled)")];
  focusRow(buttons.indexOf(document.activeElement) + delta);
}
function onDocClick(ev) {
  if (
    wrapRef.value &&
    !wrapRef.value.contains(ev.target) &&
    !ev.target.closest(".floating-compare")
  )
    store.pickerOpen = false;
}
watch(
  () => store.pickerOpen,
  async (open) => {
    if (open) {
      await nextTick();
      wrapRef.value?.querySelector(".picker-input")?.focus();
    } else if (wrapRef.value?.contains(document.activeElement)) toggleRef.value?.focus();
  },
);
onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));
</script>
<style scoped lang="scss">
.compare-picker {
  position: relative;
  z-index: 12;
  padding: 0.8rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
  cursor: default;
}
button,
input {
  font: inherit;
}
button {
  color: var(--main-font-color);
  background: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  border-radius: 7px;
  padding: 0.35rem 0.6rem;
  cursor: pointer;
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--main-color);
  outline-offset: 2px;
}
.picker-actions,
.picker-scope {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.picker-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  padding: 0.8rem;
  z-index: 40;
  box-shadow: 0 12px 32px #0003;
  cursor: default;
}
.picker-input {
  width: 100%;
  box-sizing: border-box;
  margin-top: 0.6rem;
  padding: 0.6rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
}
.dropdown-list {
  max-height: min(60vh, 520px);
  overflow: auto;
}
h4 {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 0.5rem;
  margin: 0;
  background: var(--main-card-background);
  font-size: 0.875rem;
}
.dropdown-item {
  display: grid;
  grid-template-columns: 1rem 3rem 1fr;
  width: 100%;
  gap: 0.5rem;
  text-align: left;
  margin: 0.2rem 0;
}
.dropdown-item.selected {
  border-color: var(--main-color);
}
.dropdown-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.item-body {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}
small {
  color: var(--main-font-second-color);
}
</style>
