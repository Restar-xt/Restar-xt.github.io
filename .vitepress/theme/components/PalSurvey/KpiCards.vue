<!-- 顶部核心 KPI 概览卡片 -->
<template>
  <div class="kpi-grid">
    <div v-for="item in cards" :key="item.key" class="kpi-card s-card">
      <span class="kpi-label">{{ item.label }}</span>
      <strong class="kpi-value">{{ item.value }}</strong>
      <span v-if="item.sub" class="kpi-sub">{{ item.sub }}</span>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { getMetricValue } from "@/tools-core/literature/schema.mjs";

const { t, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, vocab, filters } = storeToRefs(store);

const cards = computed(() => {
  const list = filteredCorePapers.value;
  const low = filters.value.includeLowConfidence;
  const years = list.map((p) => p.year);
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "—";

  const fovs = list.map((p) => getMetricValue(p, "fullFov", low)).filter((v) => v != null);
  const fnos = list.map((p) => getMetricValue(p, "fno", low)).filter((v) => v != null);
  const temps = list.map((p) => getMetricValue(p, "tempRange", low)).filter((v) => v != null);

  const activeThreads = new Set(list.flatMap((p) => p.threads || [])).size;

  return [
    {
      key: "papers",
      label: t("pal.kpiPapers"),
      value: list.length,
      sub: isEn.value ? `of ${store.meta?.counts?.total || 0} total` : `总库 ${store.meta?.counts?.total || 0} 篇`,
    },
    {
      key: "span",
      label: t("pal.kpiSpan"),
      value: span,
      sub: `${eras.value.length} ${t("pal.kpiEras")}`,
    },
    {
      key: "threads",
      label: t("pal.kpiThreads"),
      value: `${activeThreads}/${vocab.value?.threads?.length || 16}`,
      sub: isEn.value ? "active tracks" : "活跃技术脉络",
    },
    {
      key: "fov",
      label: t("pal.kpiMaxFov"),
      value: fovs.length ? `${Math.max(...fovs)}°` : "—",
      sub: `n = ${fovs.length}`,
    },
    {
      key: "fno",
      label: t("pal.kpiMinFno"),
      value: fnos.length ? `F/${Math.min(...fnos)}` : "—",
      sub: `n = ${fnos.length}`,
    },
    {
      key: "temp",
      label: t("pal.kpiMaxTemp"),
      value: temps.length ? `${Math.max(...temps)} °C` : "—",
      sub: `n = ${temps.length}`,
    },
  ];
});
</script>

<style lang="scss" scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.75rem;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 600px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .kpi-card {
    padding: 0.85rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
    cursor: default;

    .kpi-label {
      font-size: 0.74rem;
      color: var(--main-font-second-color);
      font-weight: 600;
    }
    .kpi-value {
      font-family: var(--font-mono);
      font-size: 1.28rem;
      font-weight: 700;
      color: var(--main-color);
      line-height: 1.25;
    }
    .kpi-sub {
      font-size: 0.72rem;
      color: var(--main-font-second-color);
      opacity: 0.85;
    }
  }
}
</style>
