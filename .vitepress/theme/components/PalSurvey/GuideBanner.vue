<!-- 脉络 / 阶段演进导读横幅 ([5] GuideBanner) -->
<template>
  <details open v-if="activeThread || activeEra" class="guide-banner s-card">
    <summary>{{ isEn ? "Reading guide" : "阅读导读" }}</summary>
    <div v-if="activeEra" class="guide-block">
      <div class="guide-head">
        <span class="guide-badge" :style="{ backgroundColor: activeEra.color }">
          {{ activeEra.start }}–{{ activeEra.end }}
        </span>
        <h4>{{ tr(activeEra.name) }}</h4>
      </div>
      <p class="guide-desc">{{ tr(activeEra.summary) }}</p>
    </div>

    <div v-if="activeThread" class="guide-block">
      <div class="guide-head">
        <span class="guide-badge" :style="{ backgroundColor: activeThread.color }">
          {{ isEn ? "Thread Guide" : "脉络说明" }}
        </span>
        <h4>{{ tr(activeThread.label) }}</h4>
      </div>
      <p class="guide-desc">{{ tr(activeThread.summary) }}</p>
      <p v-if="activeThread.keyQuestions" class="guide-question">
        <strong>{{ isEn ? "Core Question:" : "关注问题：" }}</strong>
        {{ tr(activeThread.keyQuestions) }}
      </p>

      <!-- 3-point mini evolution timeline: First -> Mid -> Latest -->
      <div v-if="miniChain.length >= 2" class="mini-chain">
        <button
          v-for="(node, idx) in miniChain"
          :key="node.paper.id"
          type="button"
          class="chain-node"
          @click="store.openDrawer(node.paper.id)"
        >
          <span class="chain-tag">{{ node.tag }} · {{ node.paper.year }}</span>
          <span class="chain-title" :title="node.paper.title">{{ paperTitle(node.paper, isEn, store.vocab) }}</span>
          <span v-if="idx < miniChain.length - 1" class="chain-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  </details>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filters, eras, vocab, filteredPapers } = storeToRefs(store);

const activeEra = computed(() =>
  filters.value.eraId ? eras.value.find((e) => e.id === filters.value.eraId) : null,
);

const activeThread = computed(() => {
  if (filters.value.threads.length !== 1) return null;
  return vocab.value?.threads?.find((t) => t.id === filters.value.threads[0]) || null;
});

const miniChain = computed(() => {
  if (!activeThread.value) return [];
  const sorted = [...filteredPapers.value].sort((a, b) => a.year - b.year);
  if (sorted.length < 2) return [];
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  const mid = sorted.length >= 3 ? sorted[Math.floor(sorted.length / 2)] : null;
  const res = [{ tag: isEn.value ? "First" : "首篇", paper: first }];
  if (mid && mid.id !== first.id && mid.id !== latest.id) {
    res.push({ tag: isEn.value ? "Mid-period paper" : "中期代表", paper: mid });
  }
  res.push({ tag: isEn.value ? "Latest" : "最新进展", paper: latest });
  return res;
});
</script>

<style lang="scss" scoped>
.guide-banner {
  padding: 1rem 1.2rem;
  border-left: 4px solid var(--main-color);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  cursor: default;

  .guide-head {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    h4 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
    }
  }

  .guide-badge {
    padding: 0.14rem 0.55rem;
    border-radius: 6px;
    color: #ffffff;
    font-size: 0.72rem;
    font-weight: 700;
    font-family: var(--font-mono);
  }

  .guide-desc {
    margin: 0.35rem 0 0;
    font-size: 0.86rem;
    line-height: 1.6;
    color: var(--main-font-color);
  }

  .guide-question {
    margin: 0.3rem 0 0;
    font-size: 0.82rem;
    color: var(--main-font-second-color);
  }

  .mini-chain {
    margin-top: 0.65rem;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 0.55rem;
  }

  .chain-node {
    position: relative;
    text-align: left;
    padding: 0.55rem 0.7rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    &:hover {
      border-color: var(--main-color);
    }
    .chain-tag {
      font-size: 0.7rem;
      font-weight: 700;
      color: var(--main-color);
      font-family: var(--font-mono);
    }
    .chain-title {
      font-size: 0.78rem;
      color: var(--main-font-color);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .chain-arrow {
      display: none;
    }
  }
}
</style>
