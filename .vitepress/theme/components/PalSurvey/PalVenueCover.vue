<!-- 官方期刊/会议刊名图片徽章（仅在存在官方图片时渲染，原色展示，打印时灰度） -->
<template>
  <component
    v-if="src"
    :is="href ? 'a' : 'div'"
    class="venue-masthead"
    :class="{ 'is-padded': venue.pad, 'is-clickable': Boolean(href), 'is-drawer': drawer }"
    :href="href || undefined"
    :target="href ? '_blank' : undefined"
    :rel="href ? 'noopener noreferrer' : undefined"
    :title="paper.venueNorm || paper.venue || venue.abbr"
    :style="{ background: venue.bg || '#ffffff' }"
  >
    <img
      :src="withBase(src)"
      :alt="paper.venueNorm || paper.venue || venue.abbr"
      loading="lazy"
      decoding="async"
      @error="failed.push(src)"
    />
  </component>
</template>

<script setup>
import { withBase } from "vitepress";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { paperHref } from "@/tools-core/literature/venues.mjs";

const props = defineProps({
  paper: { type: Object, required: true },
  drawer: { type: Boolean, default: false },
});

const store = usePalSurveyStore();
const failed = ref([]);

const venue = computed(() => store.venueOf(props.paper));
const href = computed(() => paperHref(props.paper));
const src = computed(() =>
  [props.paper.titleImage, venue.value.image].find((s) => s && !failed.value.includes(s)),
);

watch(
  () => props.paper.id,
  () => {
    failed.value = [];
  },
);
</script>

<style lang="scss" scoped>
.venue-masthead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  max-width: 176px;
  border-radius: 5px;
  overflow: hidden;
  border: 1px solid var(--main-card-border);
  box-sizing: border-box;
  flex-shrink: 0;
  text-decoration: none;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;

  &.is-padded {
    padding: 3px 8px;
  }

  &.is-clickable:hover {
    transform: translateY(-1px);
    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.14);
  }

  &.is-drawer {
    height: 36px;
    max-width: 240px;
    align-self: flex-start;
  }

  img {
    display: block;
    height: 100%;
    width: auto;
    max-width: 100%;
    object-fit: contain;
  }
}

@media (max-width: 640px) {
  .venue-masthead {
    height: 24px;
    max-width: 140px;
  }
}

@media print {
  .venue-masthead {
    filter: grayscale(1);
  }
}
</style>
