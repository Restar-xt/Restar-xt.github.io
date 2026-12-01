<template>
  <aside class="main-aside">
    <Hello v-if="theme.aside.hello.enable" class="widgets" />
    <div class="sticky">
      <Toc v-if="theme.aside.toc.enable && showToc" class="widgets" />
      <Tags v-if="theme.aside.tags.enable" class="widgets" />
      <SiteData v-if="theme.aside.siteData.enable" class="widgets" />
    </div>
  </aside>
</template>

<script setup>
const { theme } = useData();
defineProps({
  // 显示目录
  showToc: {
    type: Boolean,
    default: false,
  },
});
</script>

<style lang="scss" scoped>
.main-aside {
  padding-left: 1rem;
  display: flex;
  flex-direction: column;
  animation: fade-up 0.6s 0.3s backwards;
  .widgets {
    padding: 18px;
    margin-bottom: 1rem;
    :deep(.title) {
      margin-bottom: 12px;
      font-weight: bold;
      display: flex;
      align-items: center;
      opacity: 0.75;
      .iconfont {
        opacity: 0.6;
        margin-right: 6px;
      }
      .title-name {
        opacity: 0.8;
      }
    }
  }
  .sticky {
    position: sticky;
    top: calc(60px + 1rem);
    .widgets {
      animation: fade-up 0.6s 0.4s backwards;
      &:last-child {
        margin-bottom: 0;
      }
    }
  }
}
</style>
