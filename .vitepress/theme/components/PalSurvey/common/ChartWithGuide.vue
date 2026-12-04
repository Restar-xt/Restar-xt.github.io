<!-- 图表侧栏读图指南与结论翼卡（与页面主容器等宽对齐，窄屏自动折叠到上方） -->
<template>
  <div class="winged-row" :class="[`wing-${side}`, { 'is-collapsed': collapsed }]">
    <div class="wing-chart-slot">
      <slot />
    </div>

    <aside class="guide-wing-card s-card" :style="{ '--wing-accent': accent }">
      <button
        type="button"
        class="wing-head"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        <span class="wing-title">
          {{ isEn ? "How to read this chart" : "如何读这张图" }}
        </span>
        <span class="wing-toggle">{{ collapsed ? "＋" : "−" }}</span>
      </button>

      <div v-show="!collapsed" class="wing-body" :class="{ 'show-more': more }">
        <div v-if="guideTitle || guidePoints?.length" class="wing-section">
          <h4 class="wing-subhead">
            {{ isEn ? "How to read & metrics" : "读图指南 · 方法解读" }}
          </h4>
          <p v-if="guideTitle" class="wing-lead">{{ guideTitle }}</p>
          <ul v-if="guidePoints?.length" class="wing-list">
            <li v-for="(pt, i) in guidePoints" :key="i" :class="{ 'extra-point': i >= 2 }">
              {{ pt }}
            </li>
          </ul>
        </div>

        <button
          v-if="guidePoints.length > 2"
          type="button"
          class="guide-more"
          @click="more = !more"
        >
          {{ more ? (isEn ? "Less" : "收起更多") : isEn ? "More" : "更多" }}
        </button>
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
import { useGuideState } from "./useGuideState.mjs";
import { useI18n } from "@/i18n";

const props = defineProps({
  side: { type: String, default: "right" }, // "left" | "right"
  code: { type: String, required: true },
  accent: { type: String, default: "var(--main-color)" },
  guideTitle: { type: String, default: "" },
  guidePoints: { type: Array, default: () => [] },
  conclusions: { type: Array, default: () => [] },
});

const { isEn } = useI18n();
const { collapsed, more } = useGuideState(props.code);
</script>

<style lang="scss" scoped>
.winged-row {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-width: 0;
  width: 100%;
  .guide-wing-card {
    order: 0;
  }
  .wing-chart-slot {
    order: 1;
  }
  @media (max-width: 640px) {
    .guide-wing-card {
      order: 2;
    }
  }
}
.guide-more {
  display: none;
}
@media (max-width: 640px) {
  .guide-more {
    display: block;
    background: transparent;
    border: 0;
    color: var(--main-color);
    cursor: pointer;
  }
  .wing-body:not(.show-more) .extra-point {
    display: none;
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

  .wing-badge {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.1rem 0.4rem;
    border-radius: 5px;
    background: var(--wing-accent);
    color: #fff;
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
