<!-- 文献来源题图组件（官方原色展示，无图自动降级为色块 + 刊名缩写，仅打印时灰度） -->
<template>
  <component
    :is="href ? 'a' : 'div'"
    class="paper-cover"
    :class="{ 'is-clickable': Boolean(href) }"
    :href="href || undefined"
    :target="href ? '_blank' : undefined"
    :rel="href ? 'noopener noreferrer' : undefined"
    :title="venue.abbr || paper.venueNorm || paper.venue"
    :style="{ background: venue.bg || '#475569', color: coverTextColor(venue.bg) }"
  >
    <img
      v-if="src"
      :src="withBase(src)"
      :alt="paper.venueNorm || paper.venue || venue.abbr"
      loading="lazy"
      decoding="async"
      @error="failed.push(src)"
    />
    <span v-else class="cover-fallback">{{ venue.abbr }}</span>
  </component>
</template>

<script setup>
import { withBase } from "vitepress";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { coverTextColor, paperHref } from "@/tools-core/literature/venues.mjs";

const props = defineProps({
  paper: { type: Object, required: true },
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
.paper-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  overflow: hidden;
  text-decoration: none;
  border: 1px solid var(--main-card-border);
  box-sizing: border-box;
  transition: transform 0.16s ease, box-shadow 0.16s ease;

  &.is-clickable:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }

  .cover-fallback {
    padding: 0.55rem 0.65rem;
    text-align: center;
    font-size: 0.86rem;
    font-weight: 700;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
}

@media (max-width: 640px) {
  .paper-cover {
    height: 72px;
    aspect-ratio: auto;
  }
}

@media print {
  .paper-cover {
    filter: grayscale(1);
  }
}
</style>
