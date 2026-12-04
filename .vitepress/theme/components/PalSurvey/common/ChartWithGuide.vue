<!-- 图表侧栏读图指南与结论翼卡（D1–D6/C5 保持右侧翼卡，stacked 仅用于 2×2 格内图表） -->
<template>
  <div
    class="winged-row"
    :class="[`wing-${side}`, { 'is-collapsed': collapsed, 'is-stacked': stacked }]"
  >
    <div class="wing-chart-slot">
      <slot />
    </div>

    <aside class="guide-wing-card s-card" :style="{ '--wing-accent': accent }">
      <button
        type="button"
        class="wing-head"
        :aria-expanded="!collapsed"
        @click="toggleCollapsed"
      >
        <span class="wing-dot" aria-hidden="true" />
        <span class="wing-title">
          {{ isEn ? "Guide & Takeaways" : "读图指南与结论" }}
        </span>
        <span class="wing-toggle">{{ collapsed ? "＋" : "−" }}</span>
      </button>

      <div v-show="!collapsed" class="wing-body">
        <div v-if="guideTitle || guidePoints?.length" class="wing-section">
          <h4 class="wing-subhead">
            {{ isEn ? "How to read & metrics" : "读图指南 · 方法解读" }}
          </h4>
          <p v-if="guideTitle" class="wing-lead">{{ guideTitle }}</p>
          <ul v-if="guidePoints?.length" class="wing-list">
            <li v-for="(pt, i) in guidePoints" :key="i">{{ pt }}</li>
          </ul>
        </div>

        <div v-if="conclusions?.length" class="wing-section conclusion-box">
          <h4 class="wing-subhead">
            {{ isEn ? "Live takeaways" : "当前数据结论" }}
          </h4>
          <ul class="wing-list">
            <li v-for="(c, i) in conclusions" :key="i">{{ c }}</li>
          </ul>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

const props = defineProps({
  side: { type: String, default: "right" }, // "left" | "right"
  stacked: { type: Boolean, default: false }, // Only for 2x2 grid charts (C1-C4)
  code: { type: String, required: true },
  accent: { type: String, default: "var(--main-color)" },
  guideTitle: { type: String, default: "" },
  guidePoints: { type: Array, default: () => [] },
  conclusions: { type: Array, default: () => [] },
});

const { isEn } = useI18n();
const collapsed = ref(false);

const storageKey = computed(() => `pal-guide-collapsed:${props.code}`);

function toggleCollapsed() {
  collapsed.value = !collapsed.value;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(storageKey.value, collapsed.value ? "1" : "0");
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}

onMounted(() => {
  if (typeof window === "undefined") return;
  try {
    const saved = window.localStorage.getItem(storageKey.value);
    if (saved === "1" || saved === "0") {
      collapsed.value = saved === "1";
      return;
    }
  } catch {
    // Ignore storage access errors
  }
  if (window.matchMedia("(max-width: 1100px)").matches) {
    collapsed.value = true;
  }
});
</script>

<style lang="scss" scoped>
.winged-row {
  display: grid;
  gap: 0.9rem;
  align-items: stretch;
  width: 100%;
  min-width: 0;

  &.wing-right {
    grid-template-columns: minmax(0, 1fr) 310px;
    .wing-chart-slot {
      order: 1;
    }
    .guide-wing-card {
      order: 2;
    }
  }

  &.wing-left {
    grid-template-columns: 310px minmax(0, 1fr);
    .guide-wing-card {
      order: 1;
    }
    .wing-chart-slot {
      order: 2;
    }
  }

  &.is-collapsed:not(.is-stacked) {
    &.wing-right {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    &.wing-left {
      grid-template-columns: auto minmax(0, 1fr);
    }
    .guide-wing-card {
      align-self: start;
      width: fit-content;
    }
  }

  // Stacked mode for 2x2 grid charts (C1-C4): uses subgrid on wide screens so left/right guide cards and charts align row-by-row
  &.is-stacked {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    gap: 0.65rem;
    align-items: stretch;

    .guide-wing-card {
      order: 1;
      grid-row: 1;
      width: 100%;
      box-sizing: border-box;
      align-self: stretch;
    }
    .wing-chart-slot {
      order: 2;
      grid-row: 2;
      width: 100%;
      align-self: stretch;
      :deep(> .chart-frame) {
        flex: 1;
        height: 100%;
      }
    }

    @media (max-width: 1120px) {
      display: flex;
      flex-direction: column;
      grid-row: auto;
      grid-template-rows: none;
    }
  }

  @media (max-width: 1100px) {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;

    &.wing-right,
    &.wing-left {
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
  display: flex;
  flex-direction: column;
}

.guide-wing-card {
  border-top: 3px solid var(--wing-accent);
  padding: 0.75rem 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-width: 0;
  cursor: default;
}

.wing-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  width: 100%;
  border: none;
  background: transparent;
  padding: 0;
  color: var(--main-font-color);
  cursor: pointer;
  text-align: left;

  .wing-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--wing-accent);
    flex: 0 0 auto;
  }

  .wing-title {
    font-size: 0.84rem;
    font-weight: 700;
    flex: 1;
  }

  .wing-toggle {
    font-size: 0.9rem;
    color: var(--main-font-second-color);
    font-weight: 700;
  }
}

.wing-body {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  font-size: 0.76rem;
  line-height: 1.58;
  color: var(--main-font-second-color);
}

.wing-section {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.wing-subhead {
  margin: 0;
  font-size: 0.73rem;
  font-weight: 700;
  color: var(--main-font-color);
  letter-spacing: 0.02em;
}

.wing-lead {
  margin: 0;
  color: var(--main-font-color);
  font-weight: 500;
}

.wing-list {
  margin: 0;
  padding-left: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.28rem;

  li {
    margin: 0;
  }
}

.conclusion-box {
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  background: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  border-left: 3px solid var(--wing-accent);

  .wing-list {
    color: var(--main-font-color);
  }
}
</style>
