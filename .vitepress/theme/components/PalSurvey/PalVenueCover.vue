<!-- 官方期刊/会议刊名图片徽章（高清矢量/无损图、统一 184×38px 视觉对齐、无图不渲染、打印时灰度） -->
<template>
  <component
    v-if="src"
    :is="href ? 'a' : 'div'"
    class="venue-masthead"
    :class="[
      `pad-${venue.pad || 'normal'}`,
      { 'is-clickable': Boolean(href), 'is-drawer': drawer },
    ]"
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
  width: 184px;
  height: 38px;
  padding: 5px 12px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--main-card-border);
  box-sizing: border-box;
  flex-shrink: 0;
  text-decoration: none;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;

  &.pad-none {
    padding: 0;
    img {
      object-fit: cover;
    }
  }

  &.pad-tight {
    padding: 3px 8px;
  }

  &.is-clickable:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
  }

  &.is-drawer {
    width: 224px;
    height: 46px;
    align-self: flex-start;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

@media (max-width: 640px) {
  .venue-masthead {
    width: 148px;
    height: 32px;
    padding: 4px 8px;

    &.pad-none {
      padding: 0;
    }
    &.pad-tight {
      padding: 2px 6px;
    }
  }
}

@media print {
  .venue-masthead {
    filter: grayscale(1);
  }
}
</style>
