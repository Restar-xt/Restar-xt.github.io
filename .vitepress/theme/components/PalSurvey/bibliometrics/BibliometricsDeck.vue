<!-- D 板块：文献计量全套 6 图（每图配备读图指南 + 实时数据结论翼卡） -->
<template>
  <div class="bib-deck">
    <ChartWithGuide
      code="D1"
      side="right"
      accent="#1f5f9e"
      :guide-title="
        isEn
          ? 'Annual stacked counts + cumulative curve + Exponential/Logistic fit'
          : '年度技术路线堆叠 + 累计曲线 + 生长模型拟合'
      "
      :guide-points="d1Guide"
      :conclusions="d1Conclusions"
    >
      <Growth />
    </ChartWithGuide>

    <ChartWithGuide
      code="D2"
      side="right"
      accent="#1b9e77"
      :guide-title="
        isEn
          ? 'Bradford Law of Scattering (3-zone equal-1/3 split on journal & conference venues)'
          : 'Bradford 离散定律三区检验（按累计 33.3% / 66.7% 划分）'
      "
      :guide-points="d2Guide"
      :conclusions="d2Conclusions"
    >
      <Bradford />
    </ChartWithGuide>

    <ChartWithGuide
      code="D3"
      side="right"
      accent="#7570b3"
      :guide-title="
        isEn
          ? 'Price Law core-author threshold, fractional counting & Louvain communities'
          : '普赖斯定律核心作者阈值、分数计数与 Louvain 合作社团'
      "
      :guide-points="d3Guide"
      :conclusions="d3Conclusions"
    >
      <Ecosystem />
    </ChartWithGuide>

    <ChartWithGuide
      code="D4"
      side="right"
      accent="#d95f02"
      :guide-title="
        isEn
          ? 'Callon Strategic Diagram (Centrality × Density) & Kleinberg Burst Detection'
          : 'Callon 战略坐标四象限（向心度 × 密度）与 Kleinberg 突现检测'
      "
      :guide-points="d4Guide"
      :conclusions="d4Conclusions"
    >
      <StrategicBurst />
    </ChartWithGuide>

    <ChartWithGuide
      code="D5"
      side="right"
      accent="#e7298a"
      :guide-title="
        isEn
          ? 'Local Citation Score (LCS), citation half-life & Price Index'
          : '库内被引数（LCS）、引文半衰期与普赖斯指数'
      "
      :guide-points="d5Guide"
      :conclusions="d5Conclusions"
    >
      <CitationMetrics />
    </ChartWithGuide>

    <ChartWithGuide
      code="D6"
      side="right"
      accent="#0891b2"
      :guide-title="
        isEn
          ? 'Language × document type composition & research-type paradigm shift'
          : '语种 × 载体结构与研究类型跨阶段范式演进'
      "
      :guide-points="d6Guide"
      :conclusions="d6Conclusions"
    >
      <CorpusProfile />
    </ChartWithGuide>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import {
  computeAuthorEcosystem,
  computeBradfordZones,
  computeCallonStrategicDiagram,
  computeCorpusComposition,
  computeGrowthAnalysis,
  computeKleinbergBursts,
  computeLocalCitationMetrics,
} from "@/tools-core/literature/bibliometrics.mjs";

const { isEn } = useI18n();
const store = usePalSurveyStore();
const { filteredCorePapers, eras, citations, vocab } = storeToRefs(store);

onMounted(() => {
  store.ensureCitations();
});

const lastComplete = computed(() => store.meta?.lastCompleteYear ?? new Date().getFullYear() - 1);
const growth = computed(() =>
  computeGrowthAnalysis(filteredCorePapers.value, "architecture", lastComplete.value),
);
const bradford = computed(() => computeBradfordZones(filteredCorePapers.value));
const eco = computed(() => computeAuthorEcosystem(filteredCorePapers.value, "author", 15));
const callon = computed(() =>
  computeCallonStrategicDiagram(filteredCorePapers.value, { minFreq: 2, minClusterSize: 3 }),
);
const burst = computed(() =>
  computeKleinbergBursts(filteredCorePapers.value, { s: 1.8, gamma: 0.45, minFreq: 3, topN: 10 }),
);
const lcs = computed(() =>
  computeLocalCitationMetrics(
    filteredCorePapers.value,
    citations.value?.edges || [],
    eras.value,
    { topN: 12 },
  ),
);
const comp = computed(() => computeCorpusComposition(filteredCorePapers.value, eras.value));

const kwZh = (k) => {
  const fb = {
    infrared: "红外",
    "freeform-surface": "自由曲面",
    "blind-zone-free": "无盲区",
    "aberration-theory": "像差理论",
    "compact-lightweight": "紧凑轻量化",
    athermalization: "无热化",
    "stereo-3d": "立体全景",
  };
  return isEn.value ? k : vocab.value?.keywordLabelsZh?.[k] || fb[k] || k;
};

// D1
const d1Guide = computed(() =>
  isEn.value
    ? [
        "Left axis stacks annual counts by architecture/spectrum/venue/paper type; right axis plots cumulative counts.",
        "AIC selects between Exponential (early expansion) and Logistic S-curve (saturation); hollow circle marks incomplete year excluded from fitting.",
        "Toggle JSD to view 3-year sliding Jensen-Shannon divergence peaks against curated era boundaries.",
      ]
    : [
        "左轴堆叠柱展示不同结构/波段/载体路线的年度构成；右轴折线为累计文献量，点击柱体可按单年筛选。",
        "拟合线按 AIC 择优对比指数增长（持续扩张）与 Logistic S 曲线（趋近饱和）；未满年以空心点标示且不参与拟合。",
        "切换「分期依据 (JSD)」可查看 3 年滑动窗口 JS 散度峰值与人工历史分期边界的对应关系。",
      ],
);
const d1Conclusions = computed(() => {
  const g = growth.value;
  const peakIdx = g.annual.length ? g.annual.indexOf(Math.max(...g.annual)) : -1;
  const peakYear = peakIdx >= 0 ? g.years[peakIdx] : "—";
  const peakVal = peakIdx >= 0 ? g.annual[peakIdx] : 0;
  const f = g.fit;
  const pref = f?.[f.preferred];
  const recent5 = filteredCorePapers.value.filter((p) => p.year >= lastComplete.value - 4).length;
  const share5 = g.total ? ((recent5 / g.total) * 100).toFixed(1) : "0";
  return isEn.value
    ? [
        `Peak year: ${peakYear} (${peakVal} papers); last 5+ years account for ${recent5}/${g.total} (${share5}%).`,
        pref
          ? `${f.preferred === "logistic" ? "Logistic S-curve" : "Exponential"} fits best through ${lastComplete.value} (R²=${pref.r2}, AIC=${pref.aic}).`
          : "Sample/span below fitting threshold.",
      ]
    : [
        `峰值年份为 ${peakYear} 年（${peakVal} 篇）；${lastComplete.value - 4} 年以来累计 ${recent5}/${g.total} 篇（占 ${share5}%），呈明显加速态势。`,
        pref
          ? `截至 ${lastComplete.value} 年，${f.preferred === "logistic" ? "Logistic S 曲线" : "指数模型"}拟合更优（R²=${pref.r2}，AIC=${pref.aic}），尚未出现明显饱和拐点。`
          : "当前筛选子集跨度或样本量不足，暂不执行生长拟合。",
      ];
});

// D2
const d2Guide = computed(() =>
  isEn.value
    ? [
        "Bradford's Law divides ranked journal/conference venues into Core (0–33.3%), Related (33.3–66.7%), and Peripheral zones.",
        "Only normalized journal & conference articles enter Bradford testing; SPIE proceedings are unified.",
        "Switch to 'Venue Types' to inspect theses, books, and patents excluded from Bradford zones.",
      ]
    : [
        "Bradford 离散定律按发文量降序排列期刊/会议，以累计占比 33.3% 与 66.7% 划分为核心区、相关区与边缘区。",
        "仅纳入归一化后的期刊与会议论文（SPIE 系列已统一合并），学位论文/专著/专利可在「载体类型」查看。",
        "若核心区仅由极少数刊物构成，说明该细分光学方向高度集中于少数专业光学期刊与会议。",
      ],
);
const d2Conclusions = computed(() => {
  const v = bradford.value.venues;
  const total = bradford.value.totalEligible || 1;
  const coreVenues = v.filter((x) => x.zone === "core");
  const coreN = coreVenues.reduce((s, x) => s + x.count, 0);
  const top3N = v.slice(0, 3).reduce((s, x) => s + x.count, 0);
  return isEn.value
    ? [
        `Core zone has ${coreVenues.length} venues (${coreVenues.map((x) => x.venue).join(" + ")}), contributing ${coreN}/${total} (${((coreN / total) * 100).toFixed(1)}%).`,
        `Top 3 channels account for ${top3N}/${total} (${((top3N / total) * 100).toFixed(1)}%) of journal/conference papers, showing strong concentration.`,
      ]
    : [
        `核心区仅 ${coreVenues.length} 种渠道（${coreVenues.map((x) => x.venue).join(" + ")}），即贡献 ${coreN}/${total} 篇（${((coreN / total) * 100).toFixed(1)}%）。`,
        `Top 3 渠道合计占期刊/会议文献的 ${((top3N / total) * 100).toFixed(1)}%（${top3N}/${total} 篇），呈现高度单领域集中特征。`,
      ];
});

// D3
const d3Guide = computed(() =>
  isEn.value
    ? [
        "Price's Law defines core authors as those with ≥ m = 0.749·√N_max publications (red dashed threshold).",
        "Full counting credits 1 per author per paper; Fractional counting assigns 1/k per paper to counter large-group inflation.",
        "Co-authorship network uses Louvain community detection; modularity Q > 0.3 indicates well-defined research groups.",
      ]
    : [
        "普赖斯定律（Price's Law）以 m = 0.749·√N_max 界定核心作者（红色虚线），用于检验少数高产学者是否主导领域产出。",
        "「全计数」每篇每人计 1；「分数计数」按单篇 1/k 均分，可有效消除大课题组长署名列表带来的计数膨胀。",
        "「合作网络」基于 Louvain 算法划分学术社团，模块度 Q > 0.3 通常表明存在清晰稳定的课题组群落结构。",
      ],
);
const d3Conclusions = computed(() => {
  const e = eco.value;
  const top1 = e.lifecycle[0];
  return isEn.value
    ? [
        `${e.totalEntities} unique authors; Price threshold m=${e.priceThreshold} yields ${e.coreCount} core authors covering ${e.coreCoverage}% of papers.`,
        `Louvain network finds ${e.network.communityCount} clusters (Q=${e.network.modularity}); multi-author rate ${e.multiAuthorRate}%, international collab ${e.intlCollabRate}%.`,
      ]
    : [
        `去重共 ${e.totalEntities} 位作者，普赖斯阈值 m=${e.priceThreshold} 对应 ${e.coreCount} 位核心作者（最高产：${top1?.name || "—"} ${top1?.total || 0} 篇），覆盖 ${e.coreCoverage}% 文献。`,
        `合作网络检出 ${e.network.communityCount} 个社团（模块度 Q=${e.network.modularity}），多作者率 ${e.multiAuthorRate}%，跨国合作占比 ${e.intlCollabRate}%。`,
      ];
});

// D4
const d4Guide = computed(() =>
  isEn.value
    ? [
        "Callon Centrality (X) measures external links to other themes (field importance); Density (Y) measures internal cohesion (maturity).",
        "Quadrants: Top-Right = Motor (core driving); Top-Left = Niche (specialized/isolated); Bottom-Right = Basic (foundational); Bottom-Left = Emerging/Declining.",
        "Kleinberg 2-state burst detection identifies time intervals where a keyword's frequency surges above baseline (s=1.8, γ=0.45).",
      ]
    : [
        "Callon 向心度（X 轴）衡量主题簇与其他主题的外部联系强度（学科核心地位）；密度（Y 轴）衡量簇内关键词凝聚度（技术成熟度）。",
        "四象限含义：右上「核心驱动 (Motor)」成熟且居中；左上「专精孤立 (Niche)」内部成熟但外联弱；右下「基础共性 (Basic)」广泛交叉但仍在演化；左下「新兴/边缘」尚处萌芽或衰退。",
        "切换「Kleinberg 突现」可识别特定时期词频显著跃升的前沿方向（红条越长/数值越高表示突现越强）。",
      ],
);
const d4Conclusions = computed(() => {
  const cs = callon.value.clusters;
  const byQ = (q) => cs.filter((c) => c.quadrant === q).map((c) => kwZh(c.label));
  const motor = byQ("motor");
  const basic = byQ("basic");
  const niche = byQ("niche");
  const topBurst = burst.value.bursts.slice(0, 3).map((b) => `${kwZh(b.keyword)} (${b.startYear}–${b.endYear})`);
  return isEn.value
    ? [
        `Motor: ${motor.join(", ") || "—"}; Basic: ${basic.join(", ") || "—"}; Niche: ${niche.join(", ") || "—"}.`,
        `Top bursts: ${topBurst.join(" · ") || "none"}.`,
      ]
    : [
        `核心驱动：${motor.join("、") || "暂无"}；基础共性：${basic.join("、") || "暂无"}；专精孤立：${niche.join("、") || "暂无"}。`,
        `显著突现前沿：${topBurst.join(" · ") || "当前子集无显著突现"}。`,
      ];
});

// D5
const d5Guide = computed(() =>
  isEn.value
    ? [
        "Local Citation Score (LCS) counts citations strictly within this curated corpus (distinct from global WoS/Scholar GCS).",
        "Citation Half-Life is the median lag Δt = citing year − cited year; shorter half-life means faster knowledge turnover.",
        "Price Index = share of citations with Δt ≤ 5 years; higher values indicate a fast-moving research front.",
      ]
    : [
        "库内被引数（LCS）统计本专题库内部文献的互相引用次数，反映某篇工作在 PAL 细分脉络中的奠基权重（不同于外部总被引 GCS）。",
        "引文半衰期为引文时滞 Δt（引用年 − 被引年）的中位数：半衰期越短，说明知识迭代越快。",
        "普赖斯指数（Price Index）指近 5 年内引文占比（Δt ≤ 5 年），常用于衡量学科前沿活跃度（工程光学通常在 40%–65%）。",
      ],
);
const d5Conclusions = computed(() => {
  const m = lcs.value;
  const top1 = m.topCited[0];
  return isEn.value
    ? [
        `E=${m.totalEdges} internal citation edges (avg ${m.avgInternalRefs}/paper); highest LCS: ${top1 ? `${top1.author} (${top1.year}, LCS=${top1.lcs})` : "—"}.`,
        `Half-life = ${m.halfLife ?? "—"} yr; Price Index (≤5 yr) = ${m.priceIndex ?? "—"}%, indicating active recent iteration alongside classic foundations.`,
      ]
    : [
        `库内形成 ${m.totalEdges} 条内部引文边（篇均 ${m.avgInternalRefs} 条）；最高 LCS 为 ${top1 ? `${top1.author} (${top1.year})，被引 ${top1.lcs} 次` : "—"}。`,
        `引文半衰期 ${m.halfLife ?? "—"} 年，普赖斯指数 ${m.priceIndex ?? "—"}%，表明近五年迭代活跃且仍持续回溯经典光学设计。`,
      ];
});

// D6
const d6Guide = computed(() =>
  isEn.value
    ? [
        "Language × Document Type reveals how English journal/conference papers and Chinese theses complement each other.",
        "PaperType × Era (100% stacked) tracks the paradigm shift from pure optical design toward system integration and computational algorithms.",
      ]
    : [
        "「语种 × 载体」展示中英文文献在期刊、会议、学位论文中的构成，体现中文硕博论文对公差/装调等工程细节的补充价值。",
        "「研究类型演进」以 100% 堆叠柱追踪 PAL 从纯光学设计向系统集成、计算成像算法与批产加工验证的范式扩展。",
      ],
);
const d6Conclusions = computed(() => {
  const { en, zh } = comp.value.langTotals;
  const tot = filteredCorePapers.value.length || 1;
  const thesis = comp.value.langByVenue.find((r) => r.venueType === "thesis");
  const latestEra = comp.value.paperTypeByEra[comp.value.paperTypeByEra.length - 1];
  const nonDesign = latestEra ? (100 - (latestEra.shares.design || 0)).toFixed(1) : "0";
  return isEn.value
    ? [
        `English ${en} (${((en / tot) * 100).toFixed(1)}%) vs. Chinese ${zh} (${((zh / tot) * 100).toFixed(1)}%); theses (${thesis?.total || 0}) are predominantly Chinese (${thesis?.zh || 0}).`,
        latestEra
          ? `In ${latestEra.start}–${latestEra.end}, non-pure-design papers (system/algorithm/fabrication/review) reach ${nonDesign}%.`
          : "",
      ].filter(Boolean)
    : [
        `英文 ${en} 篇（${((en / tot) * 100).toFixed(1)}%）、中文 ${zh} 篇（${((zh / tot) * 100).toFixed(1)}%）；学位论文共 ${thesis?.total || 0} 篇，其中中文占 ${thesis?.zh || 0} 篇。`,
        latestEra
          ? `在 ${latestEra.start}–${latestEra.end} 阶段，非纯光学设计类工作（系统集成/算法/加工/综述）占比达 ${nonDesign}%，研究形态趋于多元。`
          : "",
      ].filter(Boolean);
});
</script>

<style lang="scss" scoped>
.bib-deck {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  width: 100%;
}
</style>
