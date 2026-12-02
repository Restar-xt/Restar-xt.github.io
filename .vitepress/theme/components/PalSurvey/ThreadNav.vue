<!-- 技术脉络快速导航条 (D2) -->
<template>
  <nav class="thread-nav s-card" aria-label="Technology Threads">
    <button
      type="button"
      class="thread-pill"
      :class="{ active: !filters.threads.length }"
      @click="clearThreads"
    >
      <span>{{ isEn ? "All Threads" : "全部脉络" }}</span>
      <span class="pill-count">{{ totalCore }}</span>
    </button>

    <button
      v-for="item in expanded ? threadStats : threadStats.slice(0, 6)"
      :key="item.id"
      type="button"
      class="thread-pill"
      :class="{ active: filters.threads.includes(item.id) }"
      :style="
        filters.threads.includes(item.id) ? { borderColor: item.color, color: item.color } : {}
      "
      @click="store.setSingleThread(item.id)"
    >
      <span class="dot" :style="{ backgroundColor: item.color }" />
      <span>{{ tr(item.label) }}</span>
      <span class="pill-count">{{ item.count }}</span>
    </button>
    <button
      v-if="threadStats.length > 6"
      class="thread-pill"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? (isEn ? "Less" : "收起") : "+" + (threadStats.length - 6) }}
    </button>
  </nav>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { vocab, filters, papers } = storeToRefs(store);

const expanded = ref(false);
const corePapers = computed(() =>
  papers.value.filter((p) => {
    if (p.scope === "benchmark") return false;
    if (filters.value.timeReplayYear != null && p.year > filters.value.timeReplayYear) return false;
    return true;
  }),
);

const totalCore = computed(() => corePapers.value.length);

const threadStats = computed(() => {
  const list = vocab.value?.threads || [];
  return list
    .map((th) => ({
      ...th,
      count: corePapers.value.filter((p) => p.threads?.includes(th.id)).length,
    }))
    .filter((th) => th.count > 0)
    .sort((a, b) => b.count - a.count);
});

function clearThreads() {
  store.clearFilter("threads");
}
</script>

<style lang="scss" scoped>
.thread-nav {
  padding: 0.75rem 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  cursor: default;

  .thread-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.28rem 0.68rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.16s;

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .pill-count {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      opacity: 0.75;
    }

    &:hover {
      border-color: var(--main-color);
    }
    &.active {
      background: var(--main-color-bg);
      border-color: var(--main-color);
      color: var(--main-color);
    }
  }
}
</style>
