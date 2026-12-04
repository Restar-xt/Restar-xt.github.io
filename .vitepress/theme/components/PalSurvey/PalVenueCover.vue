<template>
  <component
    :is="href ? 'a' : 'div'"
    class="paper-cover"
    :href="href || undefined"
    :target="href ? '_blank' : undefined"
    :rel="href ? 'noopener noreferrer' : undefined"
    :title="paper.venueNorm || paper.venue"
    :style="{ background: venue.bg || '#475569', color: coverTextColor(venue.bg) }"
  >
    <img
      v-if="src"
      :src="withBase(src)"
      :alt="paper.venueNorm || paper.venue"
      loading="lazy"
      decoding="async"
      width="300"
      height="96"
      @error="failed.push(src)"
    />
    <span v-else class="cover-fallback">{{ venue.abbr }}</span>
  </component>
</template>
<script setup>
import { withBase } from "vitepress";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { paperHref, coverTextColor } from "@/tools-core/literature/venues.mjs";
const props = defineProps({ paper: { type: Object, required: true } });
const store = usePalSurveyStore();
const failed = ref([]);
const venue = computed(() => store.venueOf(props.paper));
const href = computed(() => paperHref(props.paper));
const src = computed(() =>
  [props.paper.titleImage, venue.value.image].find((src) => src && !failed.value.includes(src)),
);
watch(
  () => props.paper.id,
  () => {
    failed.value = [];
  },
);
</script>
<style scoped>
.paper-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16/9;
  border-radius: 8px;
  overflow: hidden;
  text-decoration: none;
}
img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.cover-fallback {
  padding: 0.75rem;
  text-align: center;
  font-size: 1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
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
