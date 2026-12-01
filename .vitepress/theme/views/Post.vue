<!-- 文章页面 -->
<template>
  <div v-if="postMetaData" class="post">
    <div class="post-meta">
      <div class="meta">
        <template v-if="postMetaData.readingNote">
          <div class="categories">
            <a :href="isEn ? '/reading-notes' : '/zh/reading-notes'" class="cat-item">
              <i class="iconfont icon-article" />
              <span class="name">← {{ t("reading.backToNotes") }}</span>
            </a>
          </div>
        </template>
        <template v-else>
          <div class="categories">
            <a
              v-for="(item, index) in postMetaData.categories"
              :key="index"
              :href="`/pages/categories/${item}`"
              class="cat-item"
            >
              <i class="iconfont icon-folder" />
              <span class="name">{{ trCat(item) }}</span>
            </a>
          </div>
          <div class="tags">
            <a
              v-for="(item, index) in postMetaData.tags"
              :key="index"
              :href="`/pages/tags/${item}`"
              class="tag-item"
            >
              <i class="iconfont icon-hashtag" />
              <span class="name">{{ trCat(item) }}</span>
            </a>
          </div>
        </template>
      </div>
      <h1 class="title">
        {{ trPostTitle(postMetaData) || t("post.untitled") }}
      </h1>
      <div class="other-meta">
        <span class="meta date">
          <i class="iconfont icon-date" />
          {{ formatTimestamp(postMetaData.date, isEn) }}
        </span>
        <span class="update meta">
          <i class="iconfont icon-time" />
          {{ formatTimestamp(page?.lastUpdated || postMetaData.lastModified, isEn) }}
        </span>
        <a
          v-if="frontmatter.translation"
          :href="frontmatter.translation"
          class="meta translation-link"
        >
          🌐 {{ t("post.readTranslation") }}
        </a>
      </div>
    </div>
    <div class="post-content">
      <article class="post-article s-card">
        <!-- 过期提醒 -->
        <div class="expired s-card" v-if="postMetaData?.expired >= 180">
          {{ t("post.expiredNotice", { days: postMetaData?.expired }) }}
        </div>
        <section v-if="frontmatter.articleGPT && frontmatter.articleGPT !== '暂无'" class="post-summary">
          <h2>{{ t("post.summary") }}</h2>
          <p>{{ frontmatter.articleGPT }}</p>
        </section>
        <!-- 文章内容 -->
        <Content id="page-content" class="markdown-main-style" />
        <!-- 参考资料 -->
        <References />
        <!-- 版权 -->
        <Copyright v-if="frontmatter.copyright !== false" :postData="postMetaData" />
        <!-- 其他信息（论文阅读笔记隐藏已删除的博客标签链接） -->
        <div v-if="!postMetaData.readingNote" class="other-meta">
          <div class="all-tags">
            <a
              v-for="(item, index) in postMetaData.tags"
              :key="index"
              :href="`/pages/tags/${item}`"
              class="tag-item"
            >
              <i class="iconfont icon-hashtag" />
              <span class="name">{{ trCat(item) }}</span>
            </a>
          </div>
        </div>
        <!-- 下一篇 -->
        <NextPost v-if="!postMetaData.readingNote" />
        <!-- 相关文章 -->
        <RelatedPost v-if="!postMetaData.readingNote" />
      </article>
      <Aside showToc />
    </div>
  </div>
</template>

<script setup>
import { formatTimestamp } from "@/utils/helper";
import { generateId } from "@/utils/commonTools";
import initFancybox from "@/utils/initFancybox";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";

const { page, theme, frontmatter } = useData();
const { t, trPostTitle, trCat, isEn } = useI18n();
const store = mainStore();

// 获取对应文章数据（兼容博客文章与论文阅读笔记）
const postMetaData = computed(() => {
  const postId = generateId(page.value.relativePath);
  const pool = [...(theme.value.postData || []), ...(theme.value.readingNotePosts || [])];
  return pool.find((item) => item.id === postId);
});

const syncFancybox = () => {
  if (store.features?.imageZoom) {
    initFancybox(theme.value);
  } else if (typeof window !== "undefined" && window.Fancybox) {
    try {
      window.Fancybox.unbind("[data-fancybox]");
    } catch {
      // ignore
    }
  }
};

watch(
  () => store.features?.imageZoom,
  () => syncFancybox(),
);

onMounted(() => {
  syncFancybox();
});
</script>

<style lang="scss" scoped>
@use "../style/post.scss";

.post {
  width: 100%;
  display: flex;
  flex-direction: column;
  animation: fade-up 0.6s 0.1s backwards;
  .post-meta {
    padding: 2rem 0 3rem 18px;
    width: 100%;
    .meta {
      display: flex;
      flex-direction: row;
      align-items: center;
      .categories {
        margin-right: 12px;
        .cat-item {
          display: flex;
          flex-direction: row;
          align-items: center;
          padding: 6px 12px;
          font-size: 14px;
          font-weight: bold;
          border-radius: 8px;
          background-color: var(--main-mask-Inverse-background);
          opacity: 0.8;
          .iconfont {
            margin-right: 6px;
          }
          &:hover {
            color: var(--main-color);
            background-color: var(--main-color-bg);
            .iconfont {
              color: var(--main-color);
            }
          }
        }
      }
      .tags {
        display: flex;
        flex-direction: row;
        align-items: center;
        .tag-item {
          display: flex;
          flex-direction: row;
          align-items: center;
          padding: 6px 12px;
          font-size: 14px;
          font-weight: bold;
          border-radius: 8px;
          opacity: 0.8;
          .iconfont {
            margin-right: 4px;
            opacity: 0.6;
            font-weight: normal;
          }
          &:hover {
            color: var(--main-color);
            background-color: var(--main-color-bg);
            .iconfont {
              color: var(--main-color);
            }
          }
        }
      }
    }
    .title {
      font-size: 2.2rem;
      line-height: 1.2;
      color: var(--main-font-color);
      margin: 1.4rem 0;
    }
    .other-meta {
      display: flex;
      flex-direction: row;
      align-items: center;
      .meta {
        display: flex;
        flex-direction: row;
        align-items: center;
        padding: 6px 12px;
        font-size: 14px;
        border-radius: 8px;
        opacity: 0.8;
        .iconfont {
          margin-right: 6px;
          transition: color 0.3s;
        }
        &.date {
          padding-left: 0;
        }
      }
    }
  }
  .post-content {
    width: 100%;
    display: flex;
    flex-direction: row;
    animation: fade-up 0.6s 0.3s backwards;
    .post-article {
      width: calc(100% - 300px);
      padding: 1rem 2.2rem 2.2rem 2.2rem;
      user-select: text;
      cursor: auto;
      &:hover {
        border-color: var(--main-card-border);
      }
      .post-summary {
        margin: 1.2rem 0;
        padding: 1rem 1.2rem;
        border-radius: 12px;
        background-color: var(--main-card-second-background);
        h2 {
          font-size: 1rem;
          margin: 0 0 0.5rem;
        }
        p {
          margin: 0;
          line-height: 1.6;
        }
      }
      .expired {
        margin: 1.2rem 0 2rem 0;
        padding: 0.8rem 1.2rem;
        border-left: 6px solid var(--main-warning-color);
        border-radius: 6px 16px 16px 6px;
        user-select: none;
        strong {
          color: var(--main-warning-color);
        }
      }
      .other-meta {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        margin: 2rem 0;
        opacity: 0.8;
        .all-tags {
          display: flex;
          flex-direction: row;
          align-items: center;
          .tag-item {
            display: flex;
            flex-direction: row;
            align-items: center;
            padding: 6px 12px;
            font-size: 14px;
            font-weight: bold;
            border-radius: 8px;
            background-color: var(--main-card-border);
            margin-right: 12px;
            .iconfont {
              margin-right: 4px;
              opacity: 0.6;
              font-weight: normal;
            }
            &:hover {
              color: var(--main-color);
              background-color: var(--main-color-bg);
              .iconfont {
                color: var(--main-color);
              }
            }
          }
        }
      }
    }
    .main-aside {
      width: 300px;
      padding-left: 1rem;
    }
    @media (max-width: 1200px) {
      .post-article {
        width: 100%;
      }
      .main-aside {
        display: none;
      }
    }
  }
  @media (max-width: 768px) {
    .post-meta {
      padding: 4rem 1.5rem;
      .meta {
        justify-content: center;
        .categories {
          margin-right: 0;
        }
        .tags {
          display: none;
        }
      }
      .title {
        font-size: 1.6rem;
        text-align: center;
        line-height: 40px;
      }
      .other-meta {
        justify-content: center;
      }
    }
    .post-content {
      .post-article {
        border: none;
        padding: 20px 30px;
        .other-meta {
          margin: 1rem 0 2rem 0;
          flex-direction: column;
          .all-tags {
            flex-wrap: wrap;
            .tag-item {
              margin-top: 12px;
            }
          }
        }
      }
    }
  }
}
</style>
