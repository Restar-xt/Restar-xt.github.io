<!-- 学术主页（中英双语共享布局） -->
<template>
  <div class="academic-home">
    <!-- 左侧 sticky 个人卡片 -->
    <div class="academic-sidebar">
      <ProfileCard />
    </div>

    <!-- 右侧学术主内容 -->
    <div class="academic-main">
      <!-- 个人简介 + 研究方向 -->
      <section class="academic-section s-card">
        <SectionTitle id="about" icon="👋" :title="t('home.aboutMe')" />
        <div class="bio-content">
          <p v-for="(paragraph, idx) in bioParagraphs" :key="idx" v-html="paragraph" />
        </div>
        <div v-if="profile.researchInterests?.length" class="interests-wrap">
          <span class="interests-label">{{ t("home.researchInterests") }}:</span>
          <div class="interests-tags">
            <span v-for="(tag, idx) in profile.researchInterests" :key="idx" class="interest-pill">
              {{ tr(tag) }}
            </span>
          </div>
        </div>
      </section>

      <!-- 最新动态 -->
      <section v-if="news.length" class="academic-section s-card">
        <SectionTitle id="news" icon="🔥" :title="t('home.news')" />
        <NewsList :items="news" :limit="5" />
      </section>

      <!-- 代表性论文（仅个人发表成果） -->
      <section v-if="selectedPubs.length" class="academic-section s-card">
        <SectionTitle
          id="publications"
          icon="📝"
          :title="t('home.selectedPubs')"
          :moreText="t('home.allPubs')"
          :moreLink="isEn ? '/publications' : '/zh/publications'"
        />
        <div class="pubs-list">
          <PaperCard
            v-for="paper in selectedPubs"
            :key="paper.id"
            :paper="paper"
            @open-bibtex="openBibtex"
          />
        </div>
        <p v-if="hasEqualAuthor || hasCorrespondingAuthor" class="author-legend">
          <span v-if="hasEqualAuthor">{{ t("home.coFirstLegend") }}</span>
          <span v-if="hasEqualAuthor && hasCorrespondingAuthor" class="dot">·</span>
          <span v-if="hasCorrespondingAuthor">{{ t("home.correspondingLegend") }}</span>
        </p>
      </section>

      <!-- 论文阅读笔记（独立板块） -->
      <section v-if="featuredNotes.length" class="academic-section s-card">
        <SectionTitle
          id="reading-notes"
          icon="📚"
          :title="t('home.readingNotes')"
          :moreText="t('home.allReadingNotes')"
          :moreLink="isEn ? '/reading-notes' : '/zh/reading-notes'"
        />
        <div class="pubs-list">
          <ReadingNoteCard v-for="note in featuredNotes" :key="note.id" :note="note" />
        </div>
      </section>

      <!-- 最新博客文章（复用 PostList compact 模式） -->
      <section v-if="latestPosts.length" class="academic-section s-card">
        <SectionTitle
          id="posts"
          icon="✍️"
          :title="t('home.latestPosts')"
          :moreText="t('home.morePosts')"
          :moreLink="isEn ? '/blog' : '/zh/blog'"
        />
        <PostList :listData="latestPosts" compact :showLangBadge="isEn" />
      </section>

      <!-- 教育与科研经历 -->
      <section class="academic-section s-card">
        <SectionTitle id="education" icon="🎓" :title="t('home.education')" />
        <Timeline :items="education" />

        <template v-if="experience.length">
          <div class="sub-section-divider" />
          <SectionTitle id="experience" icon="💼" :title="t('home.experience')" />
          <Timeline :items="experience" />
        </template>
      </section>

      <!-- 荣誉与奖项 -->
      <section v-if="honors.length" class="academic-section s-card">
        <SectionTitle id="honors" icon="🏆" :title="t('home.honors')" />
        <ul class="honors-list">
          <li v-for="(item, idx) in honors" :key="idx" class="honor-item">
            <span class="honor-year">{{ item.year }}</span>
            <div class="honor-detail">
              <span :class="['honor-title', { highlight: item.highlight }]">
                {{ tr(item.title) }}
              </span>
              <span v-if="item.org" class="honor-org">— {{ tr(item.org) }}</span>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <!-- BibTeX 弹窗 -->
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
import readingNotes from "@/data/readingNotes.mjs";
import news from "@/data/news.mjs";
import { education, experience } from "@/data/timeline.mjs";
import honors from "@/data/honors.mjs";
import initFancybox from "@/utils/initFancybox";
import { useI18n } from "@/i18n";

const { theme } = useData();
const { t, tr, isEn } = useI18n();

const bioParagraphs = computed(() => (isEn.value ? profile.bio.en : profile.bio.zh));

const selectedPubs = computed(() => {
  const picks = publications.filter((p) => p.selected);
  return picks.length ? picks : publications.slice(0, 4);
});

const hasEqualAuthor = computed(() =>
  selectedPubs.value.some((p) => (p.authors || []).some((a) => a.equal)),
);
const hasCorrespondingAuthor = computed(() =>
  selectedPubs.value.some((p) => (p.authors || []).some((a) => a.corresponding)),
);

const featuredNotes = computed(() => readingNotes.slice(0, 3));

const latestPosts = computed(() => {
  const all = theme.value.postData || [];
  if (isEn.value) {
    const enPosts = all.filter((p) => (p.lang || "zh-CN").toLowerCase().startsWith("en"));
    return (enPosts.length ? enPosts : all).slice(0, 3);
  }
  return all.slice(0, 3);
});

// BibTeX 弹窗状态
const bibModalShow = ref(false);
const bibModalTitle = ref("");
const bibModalContent = ref("");
const bibModalFile = ref("citation.bib");

const openBibtex = (paper) => {
  bibModalTitle.value = paper.badge || tr(paper.title);
  bibModalContent.value = paper.bibtex || "";
  bibModalFile.value = `${paper.id || "citation"}.bib`;
  bibModalShow.value = true;
};

onMounted(() => {
  initFancybox(theme.value);
});
</script>

<style lang="scss" scoped>
.academic-home {
  width: 100%;
  max-width: 1340px;
  margin: 0.75rem auto 2rem;
  display: grid;
  grid-template-columns: 255px minmax(0, 1fr);
  gap: 1.65rem;
  align-items: start;
  user-select: text;
  animation: fade-up 0.5s backwards;

  .academic-main {
    display: flex;
    flex-direction: column;
    gap: 1.35rem;
    min-width: 0;
  }

  .academic-section {
    padding: 1.5rem 1.75rem;
    cursor: default;
  }

  .bio-content {
    p {
      margin: 0 0 0.85rem;
      font-size: 0.98rem;
      line-height: var(--body-line-height);
      color: var(--main-font-color);
      &:last-child {
        margin-bottom: 0;
      }
      :deep(a) {
        color: var(--main-color);
        font-weight: 600;
        border-bottom: 1px dashed var(--main-color);
        &:hover {
          border-bottom-style: solid;
        }
      }
    }
  }

  .interests-wrap {
    margin-top: 1.15rem;
    padding-top: 1rem;
    border-top: 1px dashed var(--main-card-border);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.55rem;

    .interests-label {
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--main-font-second-color);
      margin-right: 0.25rem;
    }

    .interests-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .interest-pill {
      padding: 0.25rem 0.72rem;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--main-color);
      background-color: var(--main-color-bg);
      border: 1px solid transparent;
    }
  }

  .pubs-list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .author-legend {
    margin: 0.9rem 0 0;
    font-size: 0.8rem;
    color: var(--main-font-second-color);
    display: flex;
    align-items: center;
    gap: 0.45rem;
    .dot {
      opacity: 0.5;
    }
  }

  .sub-section-divider {
    height: 1.5rem;
  }

  .honors-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;

    .honor-item {
      display: grid;
      grid-template-columns: 56px 1fr;
      gap: 0.75rem;
      align-items: baseline;
      font-size: 0.94rem;
      line-height: 1.6;

      .honor-year {
        font-family: var(--font-mono);
        font-size: 0.84rem;
        font-weight: 700;
        color: var(--accent-color);
      }

      .honor-title.highlight {
        font-weight: 600;
        color: var(--main-font-color);
      }

      .honor-org {
        margin-left: 0.35rem;
        font-size: 0.86rem;
        color: var(--main-font-second-color);
      }
    }
  }

  @media (max-width: 1023px) {
    grid-template-columns: 1fr;
    gap: 1.15rem;
    .academic-section {
      padding: 1.25rem 1.25rem;
    }
  }
}
</style>
