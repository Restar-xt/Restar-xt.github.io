<!-- D3 作者产出（全计数/分数计数与普赖斯定律）、Louvain 合作网络与机构/国家版图 -->
<template>
  <ChartFrame
    interaction="filter"
    code="D3"
    :title="titleText"
    :subtitle="subtitleText"
    :sample-count="filteredCorePapers.length"
    :sample-papers="filteredCorePapers"
    :table-data="tableData"
    :method-note="
      isEn
        ? 'Full counting credits 1 per paper per distinct author/institution; fractional counting assigns 1/k per paper to reduce large-group inflation. Price core threshold m = 0.749·√N_max. Co-authorship communities use Louvain modularity optimization (Q reported).'
        : '全计数按每篇文献为每位去重作者/机构计 1；分数计数按 1/k 均分以缓解大课题组署名膨胀。普赖斯核心作者阈值 m = 0.749·√N_max；合作网络采用 Louvain 社团划分并报告模块度 Q。'
    "
    @export-svg="(fn) => chartRef?.exportSvg(fn)"
    @export-png="(fn) => chartRef?.exportPng(fn)"
  >
    <template #controls>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'ranking' }"
        @click="view = 'ranking'"
      >
        {{ isEn ? "Productivity" : "产出排行" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'network' }"
        @click="view = 'network'"
      >
        {{ isEn ? "Co-authorship" : "合作网络" }}
      </button>
      <button
        type="button"
        class="mini-btn"
        :class="{ active: view === 'countries' }"
        @click="view = 'countries'"
      >
        {{ isEn ? "Countries" : "国家/地区" }}
      </button>
      <select v-if="view !== 'countries'" v-model="mode" class="mini-select">
        <option value="author">{{ isEn ? "Authors" : "作者" }}</option>
        <option value="institution">{{ isEn ? "Institutions" : "机构" }}</option>
      </select>
      <select v-if="view === 'ranking'" v-model="counting" class="mini-select">
        <option value="full">{{ isEn ? "Full count" : "全计数" }}</option>
        <option value="fractional">{{ isEn ? "Fractional" : "分数计数" }}</option>
      </select>
    </template>

    <EChartBox
      v-if="option"
      ref="chartRef"
      :option="option"
      height="390px"
      @chart-click="onChartClick"
    />
    <EmptyState v-else />
  </ChartFrame>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { computeAuthorEcosystem } from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const siteStore = mainStore();
const store = usePalSurveyStore();
const { themeValue } = storeToRefs(siteStore);
const { filteredCorePapers, academicWhite } = storeToRefs(store);
const isDark = computed(() => !academicWhite.value && themeValue.value === "dark");

const chartRef = ref(null);
const view = ref("ranking");
const mode = ref("author");
const counting = ref("full");

const eco = computed(() => computeAuthorEcosystem(filteredCorePapers.value, mode.value, 15));

const COUNTRY_ZH = {
  CN: "中国 (CN)",
  US: "美国 (US)",
  RU: "俄罗斯 (RU)",
  HU: "匈牙利 (HU)",
  IT: "意大利 (IT)",
  CA: "加拿大 (CA)",
  CH: "瑞士 (CH)",
  DE: "德国 (DE)",
};

const PALETTE = ["#1f5f9e", "#1b9e77", "#d95f02", "#7570b3", "#e7298a", "#66a61e", "#e6ab02", "#a6761d"];

const titleText = computed(() => {
  if (view.value === "network") {
    return isEn.value
      ? mode.value === "author"
        ? "Author Co-authorship Network (Louvain)"
        : "Institution Collaboration Network"
      : mode.value === "author"
        ? "作者合作共现网络（Louvain 社团）"
        : "机构合作共现网络（Louvain 社团）";
  }
  if (view.value === "countries") {
    return isEn.value ? "Country / Region Distribution" : "国家与地区分布";
  }
  return isEn.value
    ? mode.value === "author"
      ? "Core Author Productivity & Price's Law"
      : "Core Institution Productivity"
    : mode.value === "author"
      ? "核心作者产出与普赖斯定律检验"
      : "核心研究机构产出排行";
});

const subtitleText = computed(() => {
  const e = eco.value;
  if (view.value === "network") {
    const net = e.network;
    return isEn.value
      ? `${net.nodes.length} nodes · ${net.edges.length} edges · ${net.communityCount} communities · Q=${net.modularity} · Multi-author ${e.multiAuthorRate}%`
      : `节点 ${net.nodes.length} · 合作边 ${net.edges.length} · ${net.communityCount} 个社团 · 模块度 Q=${net.modularity} · 多作者率 ${e.multiAuthorRate}%`;
  }
  if (view.value === "countries") {
    return isEn.value
      ? `${e.countries.length} countries/regions · International collaboration ${e.intlCollabCount}/${filteredCorePapers.value.length} (${e.intlCollabRate}%)`
      : `共 ${e.countries.length} 个国家/地区 · 国际合作 ${e.intlCollabCount}/${filteredCorePapers.value.length} 篇（${e.intlCollabRate}%）`;
  }
  if (counting.value === "fractional") {
    return isEn.value
      ? `${e.totalEntities} unique ${mode.value}s · Fractional sum=${e.totalFractional} · Multi-author ${e.multiAuthorRate}%`
      : `去重共 ${e.totalEntities} 个 · 分数总计=${e.totalFractional} · 多作者论文占比 ${e.multiAuthorRate}%`;
  }
  return isEn.value
    ? `${e.totalEntities} unique · Price core threshold m=${e.priceThreshold} (${e.coreCount} core, covering ${e.coreCoverage}% papers)`
    : `去重共 ${e.totalEntities} 个 · 普赖斯核心阈值 m=${e.priceThreshold}（核心 ${e.coreCount} 个，覆盖 ${e.coreCoverage}% 文献）`;
});

const activeRows = computed(() =>
  counting.value === "fractional" ? eco.value.lifecycleFractional : eco.value.lifecycle,
);

const option = computed(() => {
  if (view.value === "countries") {
    const list = eco.value.countries;
    if (!list.length) return null;
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      grid: { top: 24, left: 110, right: 64, bottom: 32 },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: {
        type: "category",
        inverse: true,
        data: list.map((c) => (isEn.value ? c.country : COUNTRY_ZH[c.country] || c.country)),
      },
      series: [
        {
          type: "bar",
          barMaxWidth: 24,
          data: list.map((c, idx) => ({
            value: c.count,
            itemStyle: { color: PALETTE[idx % PALETTE.length] },
          })),
          label: {
            show: true,
            position: "right",
            formatter: (p) => `${p.value} (${list[p.dataIndex]?.share}%)`,
          },
        },
      ],
    };
  }

  if (view.value === "network") {
    const net = eco.value.network;
    if (!net.nodes.length) return null;
    const commCount = Math.max(1, net.communityCount);
    const categories = Array.from({ length: commCount }, (_, i) => ({
      name: isEn.value ? `Cluster ${i + 1}` : `社团 ${i + 1}`,
      itemStyle: { color: PALETTE[i % PALETTE.length] },
    }));
    return {
      tooltip: {
        formatter: (p) => {
          if (p.dataType === "edge") {
            return `${p.data.sourceName || p.data.source} — ${p.data.targetName || p.data.target}: ${p.data.value} ${isEn.value ? "co-authored" : "篇合作"}`;
          }
          return `<strong>${p.data.name}</strong><br/>${isEn.value ? "Papers" : "发文"}: ${p.data.value} (${isEn.value ? "Frac" : "分数"}: ${p.data.fractional})<br/>${isEn.value ? "Cluster" : "社团"} #${p.data.category + 1}`;
        },
      },
      legend: { type: "scroll", bottom: 0, data: categories.map((c) => c.name) },
      series: [
        {
          type: "graph",
          layout: "force",
          roam: true,
          draggable: true,
          categories,
          force: { repulsion: 140, edgeLength: [36, 110], gravity: 0.14 },
          label: {
            show: true,
            position: "right",
            fontSize: 10,
            color: isDark.value ? "#e2e8f0" : "#1e293b",
          },
          labelLayout: { hideOverlap: true },
          lineStyle: { color: "source", curveness: 0.15, opacity: 0.45 },
          emphasis: { focus: "adjacency" },
          data: net.nodes.map((n) => ({
            id: n.id,
            name: n.name,
            value: n.value,
            fractional: n.fractional,
            category: n.community,
            symbolSize: Math.max(10, Math.min(36, 8 + Math.sqrt(n.value) * 4.8)),
          })),
          links: net.edges.map((e) => ({
            source: e.source,
            target: e.target,
            value: e.weight,
            lineStyle: { width: Math.max(1, Math.min(5, e.weight * 0.9)) },
          })),
        },
      ],
    };
  }

  const rows = activeRows.value.slice(0, 12);
  if (!rows.length) return null;
  const threshold = eco.value.priceThreshold;
  const isFull = counting.value === "full";

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const r = rows[params[0]?.dataIndex];
        if (!r) return "";
        return `<strong>${r.name}</strong><br/>${isEn.value ? "Full count" : "全计数"}: ${r.total}<br/>${isEn.value ? "Fractional" : "分数计数"}: ${r.fractional}<br/>${isEn.value ? "Active span" : "活跃年份"}: ${r.startYear}–${r.endYear}`;
      },
    },
    grid: { top: 34, left: 150, right: 86, bottom: 32 },
    xAxis: { type: "value", minInterval: isFull ? 1 : 0.5 },
    yAxis: {
      type: "category",
      inverse: true,
      data: rows.map((r) => r.name),
      axisLabel: { width: 136, overflow: "truncate", fontSize: 11 },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 20,
        data: rows.map((r) => ({
          value: isFull ? r.total : r.fractional,
          itemStyle: {
            color:
              isFull && r.total >= Math.ceil(threshold)
                ? "#1f5f9e"
                : "#1b9e77",
          },
        })),
        label: {
          show: true,
          position: "right",
          fontSize: 10.5,
          formatter: (p) => {
            const r = rows[p.dataIndex];
            const span = r.startYear === r.endYear ? `${r.startYear}` : `${r.startYear}–${r.endYear}`;
            return `${p.value}  (${span})`;
          },
        },
        markLine:
          isFull && threshold > 0
            ? {
                silent: true,
                symbol: "none",
                lineStyle: { type: "dashed", color: "#ef4444", width: 1.4 },
                label: {
                  position: "end",
                  distance: 6,
                  formatter: `m=${threshold}`,
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: "#ef4444",
                },
                data: [{ xAxis: threshold }],
              }
            : undefined,
      },
    ],
  };
});

function onChartClick(params) {
  if (view.value === "ranking") {
    const row = activeRows.value[params.dataIndex];
    if (row?.name) {
      store.changeFilters({ keyword: store.filters.keyword === row.name ? "" : row.name }, "D3");
    }
  } else if (view.value === "network" && params.dataType === "node" && params.data?.name) {
    store.changeFilters(
      { keyword: store.filters.keyword === params.data.name ? "" : params.data.name },
      "D3",
    );
  }
}

const tableData = computed(() => {
  if (view.value === "countries") {
    return {
      headers: [
        isEn.value ? "Country / Region" : "国家/地区",
        isEn.value ? "Papers" : "篇数",
        isEn.value ? "Share (%)" : "占比 (%)",
      ],
      rows: eco.value.countries.map((c) => [c.country, c.count, `${c.share}%`]),
    };
  }
  return {
    headers: [
      isEn.value ? "Name" : "名称",
      isEn.value ? "Full" : "全计数",
      isEn.value ? "Fractional" : "分数计数",
      isEn.value ? "Span" : "活跃年份",
    ],
    rows: activeRows.value.map((r) => [
      r.name,
      r.total,
      r.fractional,
      `${r.startYear}–${r.endYear}`,
    ]),
  };
});
</script>

<style lang="scss" scoped>
.mini-select,
.mini-btn {
  padding: 0.22rem 0.55rem;
  font-size: 0.74rem;
  border-radius: 7px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  cursor: pointer;

  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
  }
}
</style>
