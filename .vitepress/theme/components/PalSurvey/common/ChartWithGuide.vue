<!-- 图表外侧对称阅读指南小卡片包装器（左列在左、右列在右，窄屏自动折叠到上方） -->
<template>
  <div class="winged-item" :class="[`wing-${side}`, { 'is-collapsed': collapsed }]">
    <aside class="guide-wing-card s-card" :style="{ '--wing-accent': accent }">
      <button
        type="button"
        class="wing-head"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        <span class="wing-badge">{{ code }}</span>
        <span class="wing-title">{{ isEn ? "Reading Guide" : "读图指南" }}</span>
        <span class="wing-toggle">{{ collapsed ? "＋" : "−" }}</span>
      </button>

      <div v-show="!collapsed" class="wing-body">
        <p v-if="lead" class="wing-lead">{{ lead }}</p>
        <ul v-if="points?.length" class="wing-list">
          <li v-for="(pt, i) in points" :key="i">{{ pt }}</li>
        </ul>
        <p v-if="tip" class="wing-tip">{{ tip }}</p>
      </div>
    </aside>

    <div class="wing-chart-slot">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

defineProps({
  side: { type: String, default: "left" }, // "left" | "right"
  code: { type: String, required: true },
  accent: { type: String, default: "var(--main-color)" },
  lead: { type: String, default: "" },
  points: { type: Array, default: () => [] },
  tip: { type: String, default: "" },
});

const { isEn } = useI18n();
const collapsed = ref(false);

onMounted(() => {
  if (window.matchMedia("(max-width: 1359px)").matches) {
    collapsed.value = true;
  }
});
</script>

<style lang="scss" scoped>
.winged-item {
  display: grid;
  gap: 0.75rem;
  align-items: start;
  min-width: 0;
  height: 100%;

  &.wing-left {
    grid-template-columns: 188px minmax(0, 1fr);
    .guide-wing-card {
      order: 1;
      border-top: 3px solid var(--wing-accent);
    }
    .wing-chart-slot {
      order: 2;
    }
  }

  &.wing-right {
    grid-template-columns: minmax(0, 1fr) 188px;
    .wing-chart-slot {
      order: 1;
    }
    .guide-wing-card {
      order: 2;
      border-top: 3px solid var(--wing-accent);
    }
  }

  &.is-collapsed {
    &.wing-left {
      grid-template-columns: auto minmax(0, 1fr);
    }
    &.wing-right {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .guide-wing-card {
      width: fit-content;
      padding: 0.55rem 0.7rem;
    }
  }

  @media (max-width: 1359px) {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;

    &.wing-left,
    &.wing-right {
      .guide-wing-card {
        order: 1;
        width: 100%;
        box-sizing: border-box;
      }
      .wing-chart-slot {
        order: 2;
        width: 100%;
      }
    }
  }
}

.wing-chart-slot {
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;

  :deep(> .chart-frame) {
    flex: 1;
  }
}

.guide-wing-card {
  padding: 0.85rem 0.9rem;
  border-radius: 12px;
  background: var(--main-card-background);
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  cursor: default;
  user-select: text;
  font-size: 0.76rem;
  line-height: 1.55;
  color: var(--main-font-second-color);
  transition: box-shadow 0.2s ease, border-color 0.2s ease;

  &:hover {
    box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
  }

  :global(html.dark) & {
    background: linear-gradient(180deg, rgba(28, 34, 43, 0.78) 0%, #161b22 100%);
    border-color: #2c3543;
    &:hover {
      border-color: rgba(110, 168, 232, 0.34);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.36);
    }
  }
}

.wing-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--main-font-color);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  text-align: left;
}

.wing-badge {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.08rem 0.38rem;
  border-radius: 5px;
  background: var(--main-color-bg);
  color: var(--wing-accent);
  flex-shrink: 0;
}

.wing-title {
  flex: 1;
  white-space: nowrap;
}

.wing-toggle {
  font-size: 0.85rem;
  line-height: 1;
  color: var(--main-font-second-color);
  opacity: 0.75;
}

.wing-body {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.wing-lead {
  margin: 0;
  color: var(--main-font-color);
  font-weight: 500;
  font-size: 0.76rem;
}

.wing-list {
  margin: 0;
  padding-left: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;

  li {
    margin: 0;
  }
}

.wing-tip {
  margin: 0.15rem 0 0;
  padding: 0.42rem 0.55rem;
  border-radius: 7px;
  background: var(--main-card-second-background);
  font-size: 0.72rem;
  line-height: 1.45;
  color: var(--main-font-second-color);
}
</style>
