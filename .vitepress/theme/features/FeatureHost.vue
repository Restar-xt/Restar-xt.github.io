<template>
  <ClientOnly>
    <component :is="f.async" v-for="f in activeComponents" :key="f.id" />
  </ClientOnly>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, watchEffect } from "vue";
import { FEATURES } from "@/features";
import { mainStore } from "@/store";
import { useSiteArea } from "@/composables/useSiteArea";
import { wavelengthToCSS } from "@/utils/optics";

const store = mainStore();
const { inScope } = useSiteArea();

const withAsync = FEATURES.filter((f) => typeof f.component === "function").map((f) => ({
  ...f,
  async: defineAsyncComponent(f.component),
}));

const cssFeatures = FEATURES.filter((f) => Boolean(f.cssClass));

// Mount active components even when reduced-motion is active so each decoration
// can render its static fallback frame (§6).
const activeComponents = computed(() =>
  withAsync.filter((f) => Boolean(store.features?.[f.id]) && inScope(f.scope)),
);

// Sync CSS-class-driven features, decor-bg glassmorphism, and CSS custom properties onto <html>
const stopSync = watchEffect(() => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  for (const f of cssFeatures) {
    const enabled = Boolean(store.features?.[f.id]) && inScope(f.scope);
    root.classList.toggle(f.cssClass, enabled);
  }

  root.classList.toggle("decor-bg", store.hasActiveBackgroundDecor);
  root.classList.toggle("decor-low-perf", Boolean(store.decorLowPerf));

  const intensity = Number(store.decorIntensity ?? 0.6);
  root.style.setProperty("--decor-intensity", String(intensity));

  const lam = Number(store.decorParams?.wavelength ?? 532);
  root.style.setProperty("--decor-wavelength-color", wavelengthToCSS(lam, 1));
});

onBeforeUnmount(() => {
  stopSync();
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    for (const f of cssFeatures) {
      root.classList.remove(f.cssClass);
    }
    root.classList.remove("decor-bg", "decor-low-perf");
    root.style.removeProperty("--decor-intensity");
    root.style.removeProperty("--decor-wavelength-color");
  }
});
</script>
