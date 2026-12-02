<!-- 普通页面 -->
<template>
  <div :class="[frontmatter.layout || 'page', { 'has-aside': frontmatter.aside }]">
    <div class="page-content">
      <!-- 页面内容（工具页跳过博客正文排版样式以免干扰组件 UI） -->
      <Content id="page-content" :class="[{ 'markdown-main-style': !isToolsPage, 's-card': frontmatter.card }]" />
    </div>
    <Aside v-if="frontmatter.aside" />
  </div>
</template>

<script setup>
import { useSiteArea } from "@/composables/useSiteArea";

const { frontmatter } = useData();
const { isToolsPage } = useSiteArea();
</script>

<style lang="scss" scoped>
@use "../style/post.scss";

.page {
  width: 100%;
  display: flex;
  flex-direction: row;
  animation: fade-up 0.6s 0.1s backwards;
  .page-content {
    width: 100%;
    transition: width 0.3s;
    .s-card {
      padding: 1rem 2rem;
    }
  }
  &.has-aside {
    animation: fade-up 0.6s 0.3s backwards;
    .page-content {
      width: calc(100% - 300px);
    }
    .main-aside {
      width: 300px;
      padding-left: 1rem;
    }
  }
  @media (max-width: 1200px) {
    .page-content {
      width: 100% !important;
    }
    .main-aside {
      display: none;
    }
  }
}
</style>
