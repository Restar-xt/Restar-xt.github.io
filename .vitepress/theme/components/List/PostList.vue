<!-- 文章列表（支持 normal / simple / compact 模式） -->
<template>
  <div
    class="post-lists"
    :class="{ 'layout-grid': !compact && !simple && layoutType === 'twoColumns', 'is-compact': compact }"
    :style="!compact && !simple ? gridStyle : {}"
  >
    <div
      v-for="(item, index) in listData"
      :key="index"
      :class="[
        'post-item',
        's-card',
        'hover',
        {
          simple,
          compact,
          cover: !compact && !simple && showCover(item),
          [`cover-${layoutType}`]: !compact && !simple && showCover(item),
        },
      ]"
      :style="compact ? {} : { animationDelay: `${0.2 + index / 12}s` }"
      @click="toPost(item.regularPath)"
    >
      <div
        v-if="!simple && !compact && showCover(item)"
        :class="['post-cover', { 'is-zemax': isZemaxPost(item), 'is-diagram': !isZemaxPost(item) && !item.cover }]"
      >
        <img :src="getCover(item)" :alt="item.title" loading="lazy" />
      </div>

      <div class="post-content">
        <div v-if="!simple && !compact && item?.categories" class="post-category">
          <span v-for="cat in item?.categories" :key="cat" class="cat-name">
            <i class="iconfont icon-folder" />
            {{ trCat(cat) }}
          </span>
          <!-- 置顶 -->
          <span v-if="item?.top" class="top">
            <i class="iconfont icon-align-top" />
            {{ t("blog.pinned") }}
          </span>
          <!-- 语言标记 -->
          <span v-if="showLangBadge" class="lang-badge">
            {{ isPostEn(item) ? t("blog.langEn") : t("blog.langZh") }}
          </span>
        </div>

        <div class="post-title-row">
          <span class="post-title">{{ trPostTitle(item) }}</span>
          <span v-if="compact && showLangBadge" class="lang-badge">
            {{ isPostEn(item) ? t("blog.langEn") : t("blog.langZh") }}
          </span>
        </div>

        <span v-if="!compact && trPostDesc(item)" class="post-desc">
          {{ trPostDesc(item) }}
        </span>

        <div v-if="!simple" class="post-meta">
          <div v-if="item?.tags" class="post-tags">
            <span
              v-for="tag in item?.tags"
              :key="tag"
              class="tags-name"
              @click.stop="router.go(`/pages/tags/${tag}`)"
            >
              <i class="iconfont icon-hashtag" />
              {{ trCat(tag) }}
            </span>
          </div>
          <span class="post-time">{{ formatTimestamp(item?.date, isEn) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { mainStore } from "@/store";
import { formatTimestamp } from "@/utils/helper";
import { useI18n } from "@/i18n";

const store = mainStore();
const router = useRouter();
const { t, trPostTitle, trPostDesc, trCat, isEn } = useI18n();

const props = defineProps({
  // 列表数据
  listData: {
    type: [Array, String],
    default: () => [],
  },
  // 简洁模式（相关推荐）
  simple: {
    type: Boolean,
    default: false,
  },
  // 紧凑模式（学术首页最新文章）
  compact: {
    type: Boolean,
    default: false,
  },
  // 显示文章语言标签
  showLangBadge: {
    type: Boolean,
    default: false,
  },
});

const { theme: themeConfig } = useData();

const isPostEn = (item) => (item?.lang || "zh-CN").toLowerCase().startsWith("en");

// 计算布局类型
const layoutType = computed(() =>
  themeConfig.value?.cover?.twoColumns
    ? "twoColumns"
    : themeConfig.value?.cover?.showCover?.coverLayout ?? "left",
);

// 计算网格样式
const gridStyle = computed(() =>
  layoutType.value === "twoColumns"
    ? {
        "--grid-columns": 2,
        "--grid-gap": "1rem",
      }
    : {},
);

// 判断是否显示封面
const showCover = () => themeConfig.value?.cover?.showCover?.enable;

// 判断文章是否属于 Zemax 相关分类或标签
const isZemaxPost = (item) => {
  const cats = Array.isArray(item?.categories) ? item.categories : [];
  const tags = Array.isArray(item?.tags) ? item.tags : [];
  const text = [...cats, ...tags, item?.title || ""].join(" ").toLowerCase();
  return text.includes("zemax");
};

// 获取封面图片：文章自定义 cover > Zemax 分类专用图 > 本地光学示意图（1.png / 2.png 确定性交替）
const getCover = (item) => {
  const { cover } = themeConfig.value ?? {};
  if (!cover?.showCover?.enable) return false;
  if (item?.cover) return item.cover;
  if (isZemaxPost(item) && cover.showCover.zemaxCover) {
    return cover.showCover.zemaxCover;
  }
  if (Array.isArray(cover.showCover.defaultCover) && cover.showCover.defaultCover.length) {
    const idx = Math.abs(Number(item?.id || 0)) % cover.showCover.defaultCover.length;
    return cover.showCover.defaultCover[idx];
  }
  return false;
};

// 前往文章
const toPost = (path) => {
  if (typeof window !== "undefined") {
    store.lastScrollY = window.scrollY;
  }
  router.go(path);
};
</script>

<style lang="scss" scoped>
.post-lists {
  .lang-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.08rem 0.45rem;
    margin-left: 8px;
    border-radius: 6px;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--main-color);
    background-color: var(--main-color-bg);
    white-space: nowrap;
  }

  .post-item {
    padding: 0 !important;
    display: flex;
    margin-bottom: 1rem;
    animation: fade-up 0.6s 0.2s backwards;
    cursor: pointer;
    overflow: hidden;
    min-height: 200px;

    .post-cover {
      position: relative;
      flex: 0 0 35%;
      overflow: hidden;
      transform: translateZ(0);

      &.is-zemax {
        background-color: #000000;
        img {
          object-fit: cover;
        }
      }

      &.is-diagram {
        background-color: #ffffff;
        border-left: 1px solid var(--main-card-border);
        img {
          padding: 8px;
          box-sizing: border-box;
          object-fit: contain;
        }
      }

      img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transform-origin: center center;
        will-change: transform, filter;
        transition:
          transform 0.5s ease-out,
          filter 0.5s ease-out;
        backface-visibility: hidden;
      }
    }

    .post-content {
      flex: 1;
      padding: 1.25rem 1.75rem;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      gap: 0.35rem;
      min-width: 0;

      .post-category {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        width: 100%;
        color: var(--main-font-second-color);
        font-size: 13.5px;
        .cat-name {
          display: flex;
          flex-direction: row;
          align-items: center;
          .iconfont {
            opacity: 0.8;
            margin-right: 6px;
            color: var(--main-font-second-color);
          }
        }
        .top {
          margin-left: 12px;
          color: var(--main-color);
          .iconfont {
            opacity: 0.8;
            color: var(--main-color);
          }
        }
      }

      .post-title-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.5rem;
      }

      .post-title {
        font-size: 19px;
        line-height: 28px;
        font-weight: 700;
        margin: 0.2rem 0 0.1rem;
        transition: color 0.3s;
        display: -webkit-box;
        overflow: hidden;
        word-break: break-word;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      .post-desc {
        margin: 0;
        font-size: 0.92rem;
        color: var(--main-font-second-color);
        line-height: 1.6;
        word-break: break-word;
      }

      .post-meta {
        margin-top: auto;
        padding-top: 0.4rem;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        color: var(--main-font-second-color);
        .post-tags {
          display: flex;
          flex-wrap: wrap;
          opacity: 0.85;
          margin-right: 16px;
          overflow: hidden;
          font-size: 0.85rem;
          .tags-name {
            display: flex;
            flex-direction: row;
            align-items: center;
            margin-right: 10px;
            white-space: nowrap;
            transition: color 0.25s;
            .iconfont {
              font-weight: normal;
              opacity: 0.6;
              margin-right: 3px;
              transition: color 0.25s;
            }
            &:hover {
              color: var(--main-color);
              .iconfont {
                color: var(--main-color);
              }
            }
          }
          @media (max-width: 768px) {
            flex-wrap: nowrap;
          }
        }
        .post-time {
          opacity: 0.7;
          font-size: 13px;
          white-space: nowrap;
        }
      }
    }

    &.simple {
      animation: none;
      padding: 0.5rem 1.4rem !important;
      background-color: var(--main-card-second-background);
      height: auto;
      min-height: 0;
      .post-content {
        padding: 0.4rem 0;
      }
    }

    &.compact {
      animation: none;
      height: auto;
      min-height: 0;
      border-radius: 12px;
      margin-bottom: 0.7rem;
      background-color: var(--main-card-second-background);
      box-shadow: none;
      .post-content {
        padding: 0.85rem 1.1rem;
        gap: 0.35rem;
        .post-title {
          font-size: 0.98rem;
          line-height: 1.45;
          margin: 0;
          -webkit-line-clamp: 1;
        }
        .post-meta {
          font-size: 0.82rem;
        }
      }
    }

    &:last-child {
      margin-bottom: 0;
    }

    &:hover {
      .post-cover img {
        filter: brightness(0.85);
        transform: scale(1.04);
      }
      .post-content {
        .post-title {
          color: var(--main-color);
        }
      }
    }

    &:active {
      transform: scale(0.99);
    }

    @media (max-width: 768px) {
      flex-direction: column;
      height: auto;
      min-height: 0;
      .post-cover {
        flex: none;
        width: 100%;
        height: 180px;
      }
    }

    &.cover-left {
      flex-direction: row;
    }

    &.cover-right {
      flex-direction: row-reverse;
    }

    &.cover-both {
      &:nth-child(odd) {
        flex-direction: row;
      }
      &:nth-child(even) {
        flex-direction: row-reverse;
      }
    }

    @media (max-width: 768px) {
      &.cover-left,
      &.cover-right,
      &.cover-both {
        flex-direction: column !important;
      }
    }
  }

  &.layout-grid {
    display: grid;
    grid-template-columns: repeat(var(--grid-columns, 2), 1fr);
    gap: var(--grid-gap, 1rem);

    .post-item {
      margin: 0;
      flex-direction: column;
      height: auto;
      min-height: 0;

      .post-cover {
        flex: none;
        width: 100%;
        height: 225px;
      }

      .post-content {
        flex: 1;
      }
    }

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
    }
  }
}
</style>
