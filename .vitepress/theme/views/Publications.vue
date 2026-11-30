<!-- 全部论文页面（按类型/年份/关键词筛选 + 按年份分组 + 全部导出 BibTeX） -->
<template>
  <div class="publications-page">
    <header class="pubs-header s-card">
      <div class="header-text">
        <h1 class="page-title">{{ t("pub.pageTitle") }}</h1>
        <p class="page-subtitle">
          {{ t("pub.pageSubtitle") }} ·
          <strong>{{ t("pub.totalCount", { n: filteredPubs.length }) }}</strong>
        </p>
      </div>
      <div class="header-actions">
        <button
          v-if="allBibtex"
          type="button"
          class="export-btn"
          @click="openAllBibtex"
        >
          {{ t("pub.exportAllBib") }}
        </button>
      </div>
    </header>

    <PaperFilter
      v-model:selectedType="selectedType"
      v-model:selectedYear="selectedYear"
      v-model:keyword="keyword"
      :years="allYears"
      :counts="typeCounts"
    />

    <p v-if="hasEqualAuthor || hasCorrespondingAuthor" class="legend-bar">
      <span v-if="hasEqualAuthor">{{ t("home.coFirstLegend") }}</span>
      <span v-if="hasEqualAuthor && hasCorrespondingAuthor" class="dot">·</span>
      <span v-if="hasCorrespondingAuthor">{{ t("home.correspondingLegend") }}</span>
    </p>

    <div v-if="groupedByYear.length" class="year-groups">
      <section v-for="group in groupedByYear" :key="group.year" class="year-group">
        <div class="year-divider">
          <span class="year-label">{{ group.year }}</span>
          <span class="year-line" />
          <span class="year-count">{{ group.items.length }}</span>
        </div>
        <div class="year-papers">
          <PaperCard
            v-for="paper in group.items"
            :key="paper.id"
            :paper="paper"
            @open-bibtex="openSingleBibtex"
          />
        </div>
      </section>
    </div>

    <div v-else class="empty-state s-card">
      {{ t("pub.empty") }}
    </div>

    <!-- 底部学术档案外链 -->
    <div v-if="profile.links.scholar || profile.links.orcid" class="profile-footer s-card">
      <span>{{ t("pub.moreOnProfile") }}</span>
      <a
        v-if="profile.links.scholar"
        :href="profile.links.scholar"
        target="_blank"
        rel="noopener noreferrer"
        class="paper-link external-badge"
      >
        Google Scholar ↗
      </a>
      <a
        v-if="profile.links.orcid"
        :href="profile.links.orcid"
        target="_blank"
        rel="noopener noreferrer"
        class="paper-link external-badge"
      >
        ORCID ↗
      </a>
    </div>

    <BibtexModal
      :show="bibModalShow"
      :title="bibModalTitle"
      :content="bibModalContent"
      :filename="bibModalFile"
      @close="bibModalShow = false"
    />
  </div>
</template>

<script setup>
import profile from "@/data/profile.mjs";
import publications from "@/data/publications.mjs";
import initFancybox from "@/utils/initFancybox";
import { useI18n } from "@/i18n";

const { theme } = useData();
const { t, tr } = useI18n();

const selectedType = ref("all");
const selectedYear = ref("all");
const keyword = ref("");

const allYears = computed(() => {
  const set = new Set(publications.map((p) => p.year).filter(Boolean));
  return Array.from(set).sort((a, b) => b - a);
});

const typeCounts = computed(() => {
  const counts = {
    all: publications.length,
    journal: 0,
    conference: 0,
    patent: 0,
    preprint: 0,
  };
  publications.forEach((p) => {
    if (p.type && counts[p.type] !== undefined) counts[p.type]++;
  });
  return counts;
});

const filteredPubs = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return publications.filter((p) => {
    if (selectedType.value !== "all" && p.type !== selectedType.value) return false;
    if (selectedYear.value !== "all" && String(p.year) !== selectedYear.value) return false;
    if (kw) {
      const hay = [
        p.title?.en,
        p.title?.zh,
        p.badge,
        p.venue?.en,
        p.venue?.zh,
        ...(p.authors || []).flatMap((a) =>
          a.name && typeof a.name === "object" ? [a.name.zh, a.name.en] : [a.name],
        ),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const groupedByYear = computed(() => {
  const map = new Map();
  filteredPubs.value.forEach((p) => {
    const y = p.year || "Other";
    if (!map.has(y)) map.set(y, []);
    map.get(y).push(p);
  });
  return Array.from(map.entries())
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([year, items]) => ({ year, items }));
});

const hasEqualAuthor = computed(() =>
  filteredPubs.value.some((p) => (p.authors || []).some((a) => a.equal)),
);
const hasCorrespondingAuthor = computed(() =>
  filteredPubs.value.some((p) => (p.authors || []).some((a) => a.corresponding)),
);

const allBibtex = computed(() =>
  filteredPubs.value
    .map((p) => p.bibtex)
    .filter(Boolean)
    .join("\n\n"),
);

// BibTeX 弹窗
const bibModalShow = ref(false);
const bibModalTitle = ref("");
const bibModalContent = ref("");
const bibModalFile = ref("publications.bib");

const openSingleBibtex = (paper) => {
  bibModalTitle.value = paper.badge || tr(paper.title);
  bibModalContent.value = paper.bibtex || "";
  bibModalFile.value = `${paper.id || "citation"}.bib`;
  bibModalShow.value = true;
};

const openAllBibtex = () => {
  bibModalTitle.value = t("pub.pageTitle");
  bibModalContent.value = allBibtex.value;
  bibModalFile.value = "publications.bib";
  bibModalShow.value = true;
};

onMounted(() => {
  initFancybox(theme.value);
});
</script>

<style lang="scss" scoped>
.publications-page {
  width: 100%;
  max-width: 1180px;
  margin: 0.75rem auto 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  user-select: text;
  animation: fade-up 0.5s backwards;

  .pubs-header {
    padding: 1.5rem 1.75rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    cursor: default;

    .page-title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--main-font-color);
    }

    .page-subtitle {
      margin: 0.4rem 0 0;
      font-size: 0.92rem;
      color: var(--main-font-second-color);
    }

    .export-btn {
      padding: 0.5rem 1rem;
      border-radius: 10px;
      border: 1px solid var(--main-color);
      background-color: var(--main-color-bg);
      color: var(--main-color);
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
      transition:
        background-color 0.2s,
        color 0.2s;
      &:hover {
        background-color: var(--main-color);
        color: var(--badge-text);
      }
    }
  }

  .legend-bar {
    margin: 0;
    padding: 0 0.25rem;
    font-size: 0.82rem;
    color: var(--main-font-second-color);
    display: flex;
    align-items: center;
    gap: 0.45rem;
    .dot {
      opacity: 0.5;
    }
  }

  .year-groups {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  .year-group {
    .year-divider {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
      .year-label {
        position: relative;
        padding-left: 12px;
        font-family: var(--font-serif);
        font-size: 1.35rem;
        font-weight: 700;
        color: var(--main-font-color);
        &::before {
          content: "";
          position: absolute;
          left: 0;
          top: 15%;
          width: 4px;
          height: 70%;
          border-radius: 4px;
          background-color: var(--main-color);
        }
      }
      .year-line {
        flex: 1;
        height: 1px;
        background-color: var(--main-card-border);
      }
      .year-count {
        font-family: var(--font-mono);
        font-size: 0.8rem;
        color: var(--main-font-second-color);
        padding: 0.1rem 0.55rem;
        border-radius: 999px;
        background-color: var(--main-card-second-background);
        border: 1px solid var(--main-card-border);
      }
    }

    .year-papers {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
  }

  .empty-state {
    padding: 2.5rem;
    text-align: center;
    color: var(--main-font-second-color);
    cursor: default;
  }

  .profile-footer {
    padding: 1rem 1.4rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.9rem;
    color: var(--main-font-second-color);
    cursor: default;
    .external-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      border: 1px solid var(--main-card-border);
      color: var(--main-color);
      font-weight: 600;
      &:hover {
        background-color: var(--main-color);
        border-color: var(--main-color);
        color: var(--badge-text);
      }
    }
  }
}
</style>
