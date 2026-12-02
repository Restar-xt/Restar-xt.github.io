<!-- E9 全局时间回放控件 -->
<template>
  <div class="time-replay">
    <button type="button" class="replay-btn" @click="togglePlay">
      {{ playing ? "⏸ " + t("pal.pause") : "▶ " + t("pal.timeReplay") }}
    </button>
    <input
      list="pal-era-years"
      :aria-label="t('pal.timeReplay')"
      type="range"
      class="replay-slider"
      :min="minYear"
      :max="maxYear"
      :value="currentYear"
      @input="onScrub(Number($event.target.value))"
    />
    <datalist id="pal-era-years">
      <option
        v-for="era in store.eras"
        :key="era.id"
        :value="era.start"
        :label="String(era.start)"
      />
    </datalist>
    <span class="replay-year">
      {{ filters.timeReplayYear != null ? `≤ ${filters.timeReplayYear}` : t("pal.allYears") }}
    </span>
    <button
      v-if="filters.timeReplayYear != null"
      type="button"
      class="replay-clear"
      title="Reset"
      @click="stopAndReset"
    >
      ×
    </button>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";

const { t } = useI18n();
const store = usePalSurveyStore();
const { filters, yearBounds } = storeToRefs(store);

const minYear = computed(() => yearBounds.value[0]);
const maxYear = computed(() => yearBounds.value[1]);
const currentYear = computed(() => filters.value.timeReplayYear ?? maxYear.value);

const playing = ref(false);
let timer = null;

function onScrub(yr) {
  pause();
  store.setTimeReplayYear(yr >= maxYear.value ? null : yr);
}

watch(
  () => filters.value.timeReplayYear,
  (y) => {
    if (y == null && playing.value) pause();
  },
);

function togglePlay() {
  if (playing.value) {
    pause();
    return;
  }
  playing.value = true;
  if (filters.value.timeReplayYear == null || filters.value.timeReplayYear >= maxYear.value) {
    store.setTimeReplayYear(minYear.value);
  }
  timer = setInterval(() => {
    const next = (filters.value.timeReplayYear ?? minYear.value) + 1;
    if (next > maxYear.value) {
      pause();
      store.setTimeReplayYear(null);
    } else {
      store.setTimeReplayYear(next);
    }
  }, 260);
}

function pause() {
  playing.value = false;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  store.syncToUrl();
}

function stopAndReset() {
  pause();
  store.setTimeReplayYear(null);
}

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<style lang="scss" scoped>
.time-replay {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.18rem 0.55rem;
  border-radius: 9px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);

  .replay-btn {
    border: none;
    background: transparent;
    color: var(--main-color);
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .replay-slider {
    width: min(45vw, 380px);
    accent-color: var(--main-color);
    cursor: pointer;
  }

  .replay-year {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--main-font-color);
    min-width: 54px;
    text-align: right;
  }

  .replay-clear {
    border: none;
    background: transparent;
    color: var(--main-font-second-color);
    cursor: pointer;
    font-weight: 700;
  }
}
</style>
