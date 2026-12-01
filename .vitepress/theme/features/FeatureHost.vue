<template>
  <ClientOnly>
    <component :is="f.async" v-for="f in activeComponents" :key="f.id" />
    <OpticsCalc v-if="store.opticsCalcShow" />
    <CitePageModal v-if="store.citeModalShow" />
  </ClientOnly>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, watchEffect } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { FEATURES } from "@/features";
import { mainStore } from "@/store";
import { useSiteArea } from "@/composables/useSiteArea";

const store = mainStore();
const reduced = usePreferredReducedMotion();
const { inScope } = useSiteArea();

const OpticsCalc = defineAsyncComponent(() => import("./OpticsCalc.vue"));
const CitePageModal = defineAsyncComponent(() => import("./CitePageModal.vue"));

const withAsync = FEATURES.filter((f) => typeof f.component === "function").map((f) => ({
  ...f,
  async: defineAsyncComponent(f.component),
}));

const cssFeatures = FEATURES.filter((f) => Boolean(f.cssClass));

const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

const activeComponents = computed(() =>
  withAsync.filter(
    (f) =>
      Boolean(store.features?.[f.id]) &&
      inScope(f.scope) &&
      !(f.motion && isMotionBlocked.value),
  ),
);

// Sync CSS-class-driven features onto <html>
const stopSync = watchEffect(() => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const f of cssFeatures) {
    const enabled = Boolean(store.features?.[f.id]) && inScope(f.scope);
    root.classList.toggle(f.cssClass, enabled);
  }
});

onBeforeUnmount(() => {
  stopSync();
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    for (const f of cssFeatures) {
      root.classList.remove(f.cssClass);
    }
  }
});
</script>
