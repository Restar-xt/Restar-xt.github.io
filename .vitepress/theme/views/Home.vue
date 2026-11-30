<!-- 博客列表页（/blog 及 /en/blog，原首页） -->
<template>
  <div class="home">
    <Banner v-if="showHeader" :height="store.bannerType" />
    <div class="home-content">
      <div class="posts-content">
        <!-- 英文博客尚无英文文章时的提示 -->
        <div v-if="showEnFallbackNotice" class="en-fallback-notice s-card">
          {{ t("blog.enFallbackNotice") }}
        </div>
        <!-- 分类总览 -->
        <TypeBar :type="showTags ? 'tags' : 'categories'" />
        <!-- 文章列表 -->
        <PostList :listData="postData" :showLangBadge="showEnFallbackNotice" />
        <!-- 分页 -->
        <Pagination
          :total="allListTotal"
          :page="Number(page)"
          :limit="postSize"
          :useParams="showCategories || showTags ? true : false"
          :routePath="
            showCategories
              ? `/pages/categories/${showCategories}`
              : showTags
                ? `/pages/tags/${showTags}`
                : isEn
                  ? '/en/blog'
                  : '/blog'
          "
        />
      </div>
      <!-- 侧边栏 -->
      <Aside />
    </div>
  </div>
</template>

<script setup>
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";

const { theme } = useData();
const store = mainStore();
const { t, isEn } = useI18n();

const props = defineProps({
  // 显示首页头部
  showHeader: {
    type: Boolean,
    default: false,
  },
  // 当前页数
  page: {
    type: Number,
    default: 1,
  },
  // 显示分类
  showCategories: {
    type: [null, String],
    default: null,
  },
  // 显示标签
  showTags: {
    type: [null, String],
    default: null,
  },
});

// 每页文章数
const postSize = theme.value.postSize;

// 英文博客：优先仅展示 lang: en 文章，没有则展示全部文章并标出语言
const enOnlyPosts = computed(() =>
  (theme.value.postData || []).filter((p) => (p.lang || "zh-CN").toLowerCase().startsWith("en")),
);

const showEnFallbackNotice = computed(
  () =>
    isEn.value &&
    !props.showCategories &&
    !props.showTags &&
    enOnlyPosts.value.length === 0 &&
    (theme.value.postData || []).length > 0,
);

const sourceList = computed(() => {
  if (props.showCategories) {
    return theme.value.categoriesData[props.showCategories]?.articles || [];
  }
  if (props.showTags) {
    return theme.value.tagsData[props.showTags]?.articles || [];
  }
  if (isEn.value && enOnlyPosts.value.length > 0) {
    return enOnlyPosts.value;
  }
  return theme.value.postData || [];
});

// 列表总数量
const allListTotal = computed(() => sourceList.value.length);

// 获得当前页数
const getCurrentPage = () => {
  if (props.showCategories || props.showTags) {
    if (typeof window === "undefined") return 0;
    const params = new URLSearchParams(window.location.search);
    const page = params.get("page");
    if (!page) return 0;
    const currentPage = Number(page);
    return currentPage ? currentPage - 1 : 0;
  }
  return props.page ? props.page - 1 : 0;
};

// 根据页数计算列表数据
const postData = computed(() => {
  const page = getCurrentPage();
  return sourceList.value.slice(page * postSize, page * postSize + postSize);
});

// 恢复滚动位置
onMounted(() => {
  const scrollY = store.lastScrollY;
  if (!scrollY) return;
  store.lastScrollY = 0;
  nextTick().then(() => {
    window.scrollTo({
      top: scrollY,
      behavior: "smooth",
    });
  });
});
</script>

<style lang="scss" scoped>
.home {
  .home-content {
    width: 100%;
    display: flex;
    flex-direction: row;
    .posts-content {
      width: calc(100% - 300px);
      transition: width 0.3s;
      .en-fallback-notice {
        margin-bottom: 1rem;
        padding: 0.75rem 1.1rem;
        font-size: 0.88rem;
        color: var(--main-font-second-color);
        border-left: 4px solid var(--main-color);
        border-radius: 6px 12px 12px 6px;
        cursor: default;
      }
    }
    .main-aside {
      width: 300px;
      padding-left: 1rem;
    }
    @media (max-width: 1200px) {
      .posts-content {
        width: 100%;
      }
      .main-aside {
        display: none;
      }
    }
  }
}
</style>
