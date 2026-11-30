<!-- 相关文章 -->
<template>
  <div v-if="relatedData" class="related-post">
    <div class="title">
      <span class="name">
        <i class="iconfont icon-star"></i>
        {{ t("post.relatedPosts") }}
      </span>
      <span class="shuffle" @click="router.go(shufflePost(theme.postData))">
        {{ t("post.shuffleBrowse") }}
      </span>
    </div>
    <!-- 文章列表 -->
    <PostList :listData="relatedData" simple />
  </div>
</template>

<script setup>
import { generateId } from "@/utils/commonTools";
import { shufflePost } from "@/utils/helper";
import { useI18n } from "@/i18n";

const router = useRouter();
const { theme, page, frontmatter } = useData();
const { t } = useI18n();

// 文章信息
const relatedData = ref(null);

// 获取同一分类的文章
const getRelatedData = () => {
  const catName = frontmatter.value.categories?.[0];
  const postData = theme.value.categoriesData?.[catName]?.articles || [];
  const postId = generateId(page.value?.filePath || "");
  const filteredPosts = postData.filter((post) => post.id !== postId);
  relatedData.value = filteredPosts.length ? filteredPosts.slice(0, 2) : null;
};

watch(
  () => router.route?.path,
  () => {
    getRelatedData();
  },
);

onMounted(() => {
  getRelatedData();
});
</script>

<style lang="scss" scoped>
.related-post {
  margin-top: 1rem;
  .title {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin: 3rem 0 1rem 0;
    padding: 0 6px;
    .name {
      display: flex;
      align-items: center;
      font-size: 24px;
      font-weight: bold;
      .iconfont {
        font-size: 26px;
        font-weight: normal;
        margin-right: 8px;
      }
    }
    .shuffle {
      opacity: 0.6;
      font-size: 14px;
      transition:
        color 0.3s,
        opacity 0.3s;
      cursor: pointer;
      &:hover {
        opacity: 1;
        color: var(--main-color);
      }
    }
  }
}
</style>
