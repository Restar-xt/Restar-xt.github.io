<!-- 教育 / 科研经历时间线 -->
<template>
  <div class="academic-timeline">
    <div v-for="(item, idx) in items" :key="idx" class="timeline-item">
      <span class="timeline-dot" :style="{ backgroundColor: item.color || 'var(--main-color)' }" />
      <div class="timeline-body">
        <div class="timeline-top">
          <h3 class="institution">{{ tr(item.institution) }}</h3>
          <span class="period">{{ item.period }}</span>
        </div>
        <div class="timeline-meta">
          <span class="degree">{{ tr(item.degree || item.role) }}</span>
          <span v-if="item.location" class="location">· {{ tr(item.location) }}</span>
        </div>
        <p v-if="item.description" class="desc">{{ tr(item.description) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

const { tr } = useI18n();

defineProps({
  items: {
    type: Array,
    default: () => [],
  },
});
</script>

<style lang="scss" scoped>
.academic-timeline {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  padding-left: 1.35rem;

  &::before {
    content: "";
    position: absolute;
    left: 5px;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background-color: var(--main-card-border);
  }

  .timeline-item {
    position: relative;

    .timeline-dot {
      position: absolute;
      left: -1.35rem;
      top: 6px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 2px solid var(--main-card-background);
      box-shadow: 0 0 0 2px var(--main-card-border);
    }

    .timeline-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.4rem 1rem;
      .institution {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
        color: var(--main-font-color);
      }
      .period {
        font-family: var(--font-mono);
        font-size: 0.82rem;
        color: var(--main-font-second-color);
        white-space: nowrap;
      }
    }

    .timeline-meta {
      margin-top: 0.2rem;
      font-size: 0.9rem;
      color: var(--main-color);
      font-weight: 500;
      .location {
        margin-left: 0.35rem;
        color: var(--main-font-second-color);
        font-weight: 400;
      }
    }

    .desc {
      margin: 0.35rem 0 0;
      font-size: 0.88rem;
      line-height: 1.6;
      color: var(--main-font-second-color);
    }
  }
}
</style>
