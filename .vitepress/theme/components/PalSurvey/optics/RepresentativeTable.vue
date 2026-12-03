<template>
  <ChartFrame
    code="B6"
    :title="isEn ? 'Representative design parameters' : '代表性设计参数总表'"
    :subtitle="
      isEn
        ? 'Up to two designs per structure, ranked by vertical FOV; provisional labels included'
        : '各结构组合按竖直视场选取至多两个设计；包含待核分类'
    "
    :sample-count="representatives.length"
    :sample-papers="representatives"
    :table-data="tableData"
    :can-export="false"
    :method-note="
      isEn
        ? 'Uses current global filters and confidence setting; removes duplicate designs and excludes reviews/books. Selection is by vertical FOV, then publication year, and does not imply best overall performance.'
        : '遵循全局筛选和置信度设置，按 designId 去重，排除综述与书。按竖直视场降序、年份降序选取，不代表综合性能最优。'
    "
  >
    <template #controls><button type="button" @click="exportCsv">CSV</button></template>
    <div class="parameter-table" v-if="representatives.length">
      <table>
        <thead>
          <tr>
            <th v-for="header in tableData.headers" :key="header">{{ header }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in tableData.rows"
            :key="representatives[i].id"
            @click="store.openDrawer(representatives[i].id)"
          >
            <td v-for="(cell, j) in row" :key="j">
              <button
                v-if="j === 1"
                type="button"
                @click.stop="store.openDrawer(representatives[i].id)"
              >
                {{ cell }}</button
              ><template v-else>{{ cell ?? "—" }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState v-else />
  </ChartFrame>
</template>
<script setup>
import { useI18n } from "@/i18n";
import { paperLabel, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { getMetricValue, uniqueDesigns } from "@/tools-core/literature/schema.mjs";
import { toCsv } from "@/tools-core/literature/export.mjs";

const { tr, isEn } = useI18n();
const store = usePalSurveyStore();
const value = (p, metric) => getMetricValue(p, metric, store.filters.includeLowConfidence);
const representatives = computed(() => {
  const eligible = uniqueDesigns(
    store.filteredPapers.filter(
      (p) => p.paperType !== "review" && p.venueType !== "book" && value(p, "verticalFov") != null,
    ),
  );
  return (store.vocab?.architectures || [])
    .filter((a) => !["n/a", "unverified"].includes(a.id))
    .flatMap((a) =>
      eligible
        .filter((p) => p.architecture === a.id)
        .sort(
          (a, b) =>
            value(b, "verticalFov") - value(a, "verticalFov") ||
            b.year - a.year ||
            a.id.localeCompare(b.id),
        )
        .slice(0, 2),
    );
});
const tableData = computed(() => ({
  headers: [
    isEn.value ? "Structure" : "结构组合",
    isEn.value ? "Paper" : "文献",
    "FOV (°)",
    isEn.value ? "Blind (°)" : "盲区 (°)",
    "F/#",
    "TTL (mm)",
    isEn.value ? "Elements" : "镜片数",
    isEn.value ? "Bands" : "波段",
    isEn.value ? "Review" : "核对状态",
  ],
  rows: representatives.value.map((p) => [
    tr(store.vocab.architectures.find((a) => a.id === p.architecture).label),
    paperLabel(p),
    value(p, "verticalFov"),
    value(p, "blindZone"),
    value(p, "fno"),
    value(p, "ttl"),
    value(p, "elementCount"),
    p.spectrum.join(" / "),
    p.reviewStatus,
  ]),
}));
function exportCsv() {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + toCsv(tableData.value)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "pal-representative-designs.csv";
  link.click();
  URL.revokeObjectURL(url);
}
</script>
<style scoped>
.parameter-table {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}
th,
td {
  text-align: left;
  padding: 0.5rem;
  border-bottom: 1px solid var(--main-card-border);
  white-space: nowrap;
}
button {
  cursor: pointer;
  color: var(--main-color);
}
</style>
