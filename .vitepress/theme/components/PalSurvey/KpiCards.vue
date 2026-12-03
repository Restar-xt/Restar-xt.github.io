<!-- 顶部紧凑型核心指标条 -->
<template>
  <div class="kpi-strip s-card">
    <div v-for="item in cards" :key="item.key" class="kpi-item">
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
import { uniqueDesigns, getMetricValue } from "@/tools-core/literature/schema.mjs";

const { t, isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredPapers, eras, filters } = storeToRefs(store);

const cards = computed(() => {
  const list = filteredPapers.value;
  const low = filters.value.includeLowConfidence;
  const years = list.map((p) => p.year);
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "—";

  const reviewed = uniqueDesigns(
    list.filter((p) => p.paperType !== "review" && p.venueType !== "book"),
  );
  const fovs = reviewed.map((p) => getMetricValue(p, "verticalFov", low)).filter((v) => v != null);
  const fnos = reviewed.map((p) => getMetricValue(p, "fno", low)).filter((v) => v != null);
  const temps = reviewed.map((p) => getMetricValue(p, "tempRange", low)).filter((v) => v != null);

  return [
    {
      key: "papers",
      label: t("pal.kpiPapers"),
      value: `${list.length}`,
      sub: filters.value.onlyReviewed
        ? isEn.value
          ? "Reviewed only"
          : "仅已核对"
        : isEn.value
          ? "Includes drafts"
          : "含未核对",
    },
    {
      key: "span",
      label: t("pal.kpiSpan"),
      value: span,
      sub: `${eras.value.length} ${t("pal.kpiEras")}`,
    },
    {
      key: "fov",
      label: isEn.value ? "Maximum vertical FOV" : "最大竖直视场",
      value: fovs.length ? `${Math.max(...fovs)}°` : "—",
      sub: `n=${fovs.length}`,
    },
    {
      key: "fno",
      label: t("pal.kpiMinFno"),
      value: fnos.length ? `F/${Math.min(...fnos)}` : "—",
      sub: `n=${fnos.length}`,
    },
    {
      key: "temp",
      label: t("pal.kpiMaxTemp"),
      value: temps.length ? `${Math.max(...temps)} °C` : "—",
      sub: `n=${temps.length}`,
    },
  ];
});
</script>

<style lang="scss" scoped>
.kpi-strip {
  padding: 0.65rem 1.1rem;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem 0.9rem;
  cursor: default;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 600px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .kpi-item {
    display: flex;
    flex-direction: column;
    gap: 0.08rem;
    min-width: 0;
  }

  .kpi-label {
    font-size: var(--pal-fs-xs, 0.75rem);
    color: var(--main-font-second-color);
    font-weight: 500;
  }

  .kpi-value {
    font-size: 1.05rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--main-font-color);
    line-height: 1.25;
  }

  .kpi-sub {
    font-size: var(--pal-fs-xs, 0.75rem);
    font-variant-numeric: tabular-nums;
    color: var(--main-font-second-color);
    opacity: 0.85;
  }
}
</style>
