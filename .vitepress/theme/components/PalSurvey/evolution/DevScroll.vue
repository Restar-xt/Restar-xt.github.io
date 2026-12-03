<!-- E1 发展长卷时间轴（按阶段分段、首现事件锚点、代表作卡片、移动端纵向降级） -->
<template>
  <ChartFrame
    interaction="mixed"
    code="A1"
    :title="isEn ? 'PAL collection timeline' : 'PAL 文献库发展时间线'"
    :subtitle="
      isEn
        ? 'Click an era to filter, or click any milestone/paper to inspect'
        : '点击阶段可筛选；点击事件或论文查看文献详情'
    "
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :can-export="false"
    :method-note="
      isEn
        ? 'Horizontal era-segmented timeline combining curated eras (meta.eras), auto-computed First Appearance events (architectures, threads, record thresholds), and representative landmark papers.'
        : '基于阶段分期（meta.eras）自动叠加结构类型、技术脉络与光学纪录阈值的首现事件，以及各阶段代表作。移动端自动转为纵向时间线。'
    "
  >
    <div v-if="eraBlocks.length" class="dev-scroll-track">
      <article
        v-for="block in eraBlocks"
        :key="block.era.id"
        class="era-column"
        :class="{ active: filters.eraId === block.era.id }"
        :style="{ '--era-color': block.era.color }"
      >
        <header class="era-head" @click="store.setEra(block.era.id)">
          <div class="era-range">{{ block.era.start }} – {{ block.era.end }}</div>
          <h4 class="era-name">{{ tr(block.era.name) }}</h4>
          <span class="era-count">{{ block.count }} {{ isEn ? "papers" : "篇" }}</span>
        </header>

        <p class="era-summary">{{ tr(block.era.summary) }}</p>

        <!-- First Appearance Anchors -->
        <div v-if="block.events.length" class="era-events">
          <div class="sub-heading">{{ isEn ? "First in this collection" : "库内首次出现" }}</div>
          <button
            v-for="ev in block.events.slice(0, 6)"
            :key="`${ev.kind}-${ev.key}`"
            type="button"
            class="event-chip"
            @click="store.openDrawer(ev.paperId)"
          >
            <span class="ev-icon">{{ kindIcon(ev.kind) }}</span>
            <span class="ev-year">{{ ev.year }}</span>
            <span class="ev-label">{{ tr(ev.label) }}</span><small
              v-if="!isReviewed(paperById.get(ev.paperId) || {})"
              >{{ isEn ? "Pending" : "待核" }}</small
            >
          </button>
        </div>

        <!-- Representative Papers -->
        <div v-if="block.reps.length" class="era-reps">
          <div class="sub-heading">{{ isEn ? "Representative Works" : "阶段代表作" }}</div>
          <button
            v-for="p in block.reps"
            :key="p.id"
            type="button"
            class="rep-card"
            @click="store.openDrawer(p.id)"
          >
            <div class="rep-top">
              <span class="rep-year">{{ p.year }}</span>
              <span v-if="p.isOwnWork" class="own-tag">★ {{ isEn ? "Own" : "本人" }}</span>
              <span class="rep-venue">{{ p.venueNorm || p.venue }}</span>
            </div>
            <div class="rep-title" :title="p.title">{{ paperTitle(p, isEn, store.vocab) }}</div>
            <div class="rep-innov">{{ tr(p.innovation) || tr(p.digest) }}</div>
          </button>
        </div>
      </article>
    </div>
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { paperTitle, isReviewed, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeFirstAppearances } from "@/tools-core/literature/evolution.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab, filters, papers } = storeToRefs(store);

const allEvents = computed(() =>
  computeFirstAppearances(filteredCorePapers.value, vocab.value, store.meta?.recordThresholds),
);

const paperById = computed(() => new Map(papers.value.map((p) => [p.id, p])));

const eraBlocks = computed(() =>
  eras.value.map((era) => {
    const inEra = filteredCorePapers.value.filter((p) => p.year >= era.start && p.year <= era.end);
    const events = allEvents.value.filter((e) => e.year >= era.start && e.year <= era.end);
    const reps = (era.representativePapers || [])
      .map((id) => paperById.value.get(id))
      .filter((p) => p && inEra.some((item) => item.id === p.id))
      .sort((a, b) => a.year - b.year);
    return { era, count: inEra.length, events, reps };
  }),
);

function kindIcon(kind) {
  if (kind === "record") return "🏆";
  if (kind === "architecture") return "🏛";
  if (kind === "spectrum") return "🌈";
  return "✦";
}
</script>

<style lang="scss" scoped>
.dev-scroll-track {
  display: grid;
  grid-template-columns: repeat(4, minmax(260px, 1fr));
  gap: 0.85rem;
  overflow-x: auto;
  padding-bottom: 0.35rem;

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
    overflow-x: visible;
  }
}

.era-column {
  min-width: 0;
  box-sizing: border-box;
  overflow-wrap: anywhere;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.9rem;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  border-top: 4px solid var(--era-color);
  background: var(--main-card-second-background);
  transition:
    border-color 0.2s,
    box-shadow 0.2s;

  &.active {
    border-color: var(--era-color);
    box-shadow: 0 6px 18px -6px rgba(0, 0, 0, 0.2);
  }

  .era-head {
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    .era-range {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--era-color);
    }
    .era-name {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 700;
      color: var(--main-font-color);
    }
    .era-count {
      font-size: 0.74rem;
      color: var(--main-font-second-color);
    }
  }

  .era-summary {
    margin: 0;
    font-size: 0.78rem;
    line-height: 1.55;
    color: var(--main-font-second-color);
    min-height: 6.2em;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;

    @media (max-width: 768px) {
      min-height: 0;
      -webkit-line-clamp: unset;
    }
  }

  .sub-heading {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--main-font-second-color);
    margin-bottom: 0.35rem;
  }

  .era-events {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .event-chip {
    display: grid;
    grid-template-columns: 1.15rem 2.45rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.3rem;
    padding: 0.28rem 0.48rem;
    border-radius: 7px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-background);
    color: var(--main-font-color);
    font-size: 0.74rem;
    line-height: 1.3;
    text-align: left;
    width: 100%;
    box-sizing: border-box;
    cursor: pointer;
    &:hover {
      border-color: var(--era-color);
    }
    .ev-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.15rem;
      font-size: 0.78rem;
    }
    .ev-year {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      color: var(--era-color);
    }
    .ev-label {
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .era-reps {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: auto;
  }

  .rep-card {
    text-align: left;
    padding: 0.55rem 0.65rem;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-background);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    &:hover {
      border-color: var(--era-color);
    }
    .rep-top {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.7rem;
      color: var(--main-font-second-color);
      .rep-year {
        font-family: var(--font-mono);
        font-weight: 700;
        color: var(--era-color);
      }
      .own-tag {
        padding: 0.05rem 0.35rem;
        border-radius: 4px;
        background: #fef3c7;
        color: #92400e;
        font-weight: 700;
      }
      .rep-venue {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
    .rep-title {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--main-font-color);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .rep-innov {
      font-size: 0.72rem;
      color: var(--main-font-second-color);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
}
</style>
