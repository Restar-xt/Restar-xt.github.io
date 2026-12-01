<template>
  <!-- 背景图片（学术页面默认关闭，仅博客及文章页启用） -->
  <Background v-if="!isAcademicPage" />
  <!-- 中控台 -->
  <Control />
  <!-- 导航栏 -->
  <Nav />
  <!-- 主内容 -->
  <main :class="['main-layout', { 'is-post': isPostPage, 'is-academic': isAcademicPage }]">
    <!-- 404 -->
    <NotFound v-if="page.isNotFound" />
    <!-- 学术首页 -->
    <AcademicHome v-else-if="frontmatter.layout === 'academic'" />
    <!-- 全部论文页 -->
    <Publications v-else-if="frontmatter.layout === 'publications'" />
    <!-- 论文阅读笔记页 -->
    <ReadingNotes v-else-if="frontmatter.layout === 'reading-notes'" />
    <!-- 博客首页 -->
    <Home v-else-if="frontmatter.layout === 'home'" showHeader />
    <!-- 其他页面 -->
    <template v-else>
      <!-- 文章页面 -->
      <Post v-if="isPostPage" />
      <!-- 普通页面 -->
      <Page v-else-if="!page.isNotFound" />
    </template>
  </main>
  <!-- 页脚 -->
  <FooterLink :showBar="isPostPage && !page.isNotFound" />
  <Footer />
  <!-- 悬浮菜单 -->
  <Teleport to="body">
    <!-- 左侧菜单 -->
    <div :class="['left-menu', { hidden: footerIsShow }]">
      <!-- 全局设置 -->
      <Settings />
    </div>
  </Teleport>
  <!-- 全局消息 -->
  <Message />
</template>

<script setup>
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { calculateScroll, specialDayGray } from "@/utils/helper";
import { useI18n } from "@/i18n";
import { recordPageView } from "@/utils/siteTraffic";

const route = useRoute();
const store = mainStore();
const { frontmatter, page, theme } = useData();
const { t, isEn } = useI18n();
const { footerIsShow, themeValue, themeType, backgroundType, fontFamily, fontSize } =
  storeToRefs(store);

// 判断是否为文章页面
const isPostPage = computed(() => {
  const routePath = decodeURIComponent(route.path);
  return routePath.includes("/posts/");
});

// 判断是否为学术页面（学术首页、论文页、论文阅读笔记页）
const isAcademicPage = computed(() => {
  return (
    frontmatter.value.layout === "academic" ||
    frontmatter.value.layout === "publications" ||
    frontmatter.value.layout === "reading-notes"
  );
});

// 复制时触发
const copyTip = () => {
  const copiedText = window.getSelection().toString();
  if (copiedText.trim().length > 0 && typeof $message !== "undefined") {
    $message.success(t("msg.copied"));
  }
};

// 更改正确主题类别
const changeSiteThemeType = () => {
  const themeClasses = {
    dark: "dark",
    light: "light",
    auto: "auto",
  };
  const htmlElement = document.documentElement;
  Object.values(themeClasses).forEach((themeClass) => {
    htmlElement.classList.remove(themeClass);
  });
  if (themeType.value === "auto") {
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const autoThemeClass = systemPrefersDark ? themeClasses.dark : themeClasses.light;
    htmlElement.classList.add(autoThemeClass);
    themeValue.value = autoThemeClass;
  } else if (themeClasses[themeType.value]) {
    htmlElement.classList.add(themeClasses[themeType.value]);
    themeValue.value = themeClasses[themeType.value];
  }
  if (backgroundType.value === "image" && !isAcademicPage.value) {
    htmlElement.classList.add("image");
  } else {
    htmlElement.classList.remove("image");
  }
};

// 切换系统字体样式
const changeSiteFont = () => {
  try {
    const htmlElement = document.documentElement;
    htmlElement.classList.remove("lxgw", "hmos");
    htmlElement.classList.add(fontFamily.value);
    htmlElement.style.fontSize = fontSize.value + "px";
  } catch (error) {
    console.error("切换系统字体样式失败", error);
  }
};

// 首次访问语言提示（不做自动跳转，对 SEO 和分享链接友好）
const showFirstVisitLangHint = () => {
  if (typeof window === "undefined" || store.langHintShown || store.preferredLang) return;
  const browserLang = (navigator.language || "").toLowerCase();
  if (!isEn.value && browserLang.startsWith("en")) {
    store.langHintShown = true;
    setTimeout(() => {
      if (typeof $message !== "undefined") {
        $message.info(t("msg.langHintEn"), { duration: 4500, close: true });
      }
    }, 1200);
  } else if (isEn.value && browserLang.startsWith("zh")) {
    store.langHintShown = true;
    setTimeout(() => {
      if (typeof $message !== "undefined") {
        $message.info(t("msg.langHintZh"), { duration: 4500, close: true });
      }
    }, 1200);
  }
};

// 监听设置与页面变化
watch(
  () => [themeType.value, backgroundType.value, isAcademicPage.value],
  () => changeSiteThemeType(),
);
watch(
  () => fontFamily.value,
  () => changeSiteFont(),
);

onMounted(() => {
  const { enable, aliasOrigins = [] } = theme.value.aside.siteData;
  if (import.meta.env.PROD && enable) {
    const site = new URL(theme.value.siteMeta.site);
    if (location.origin === site.origin || aliasOrigins.includes(location.origin)) {
      // 串行上报，让连续翻页时的请求能够复用访客标识。
      let trafficRequest = Promise.resolve();
      watch(
        [() => route.path, () => page.value.isNotFound],
        ([path, isNotFound]) => {
          if (isNotFound) return;
          const url = new URL(site.origin);
          url.pathname = path;
          trafficRequest = trafficRequest.then(async () => {
            try {
              store.siteTraffic = await recordPageView(url.href);
            } catch {
              store.siteTraffic = null;
            }
          });
        },
        { immediate: true },
      );
    }
  }
  specialDayGray();
  changeSiteThemeType();
  changeSiteFont();
  showFirstVisitLangHint();
  window.addEventListener("scroll", calculateScroll);
  window.addEventListener("copy", copyTip);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", changeSiteThemeType);
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", calculateScroll);
  window.removeEventListener("copy", copyTip);
});
</script>

<style lang="scss" scoped>
.main-layout {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 1rem 2rem;
  animation: show 0.5s forwards;
  animation-duration: 0.5s;
  display: block;
  @media (max-width: 768px) {
    padding: 1rem 1.25rem;
    &.is-post {
      padding: 0;
    }
  }
}
.left-menu {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 1002;
  transition:
    opacity 0.3s,
    transform 0.3s;
  &.hidden {
    opacity: 0;
    transform: translateY(100px);
  }
}
</style>
