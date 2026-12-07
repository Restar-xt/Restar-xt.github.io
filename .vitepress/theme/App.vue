<template>
  <!-- 背景图片（学术页面和工具页面默认关闭，仅博客及文章页启用） -->
  <Background v-if="!isAcademicPage && !isToolsPage" />
  <!-- 顶部右侧工具箱 -->
  <Toolbox />
  <!-- 功能与装饰宿主（按需异步挂载） -->
  <FeatureHost />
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
    <!-- 全景环带发展与文献分析页 -->
    <PalSurvey v-else-if="frontmatter.layout === 'pal-survey'" />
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
  <!-- 全局消息 -->
  <Message />
</template>

<script setup>
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { calculateScroll, specialDayGray } from "@/utils/helper";
import { useI18n } from "@/i18n";
import { useSiteArea } from "@/composables/useSiteArea";
import { getCachedSiteTraffic, recordPageView } from "@/utils/siteTraffic";
import FeatureHost from "@/features/FeatureHost.vue";

const route = useRoute();
const store = mainStore();
const { frontmatter, page, theme } = useData();
const { t, isEn } = useI18n();
const { isPostPage, isAcademicPage, isToolsPage } = useSiteArea();
const { themeValue, themeType, backgroundType, fontFamily, fontSize } = storeToRefs(store);

// 复制时触发（受 features.copyToast 控制，且忽略输入框内复制，修复 D7）
const copyTip = () => {
  if (!store.features?.copyToast) return;
  const activeTag = document.activeElement?.tagName;
  if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
  const copiedText = window.getSelection()?.toString() || "";
  if (copiedText.trim().length > 0 && typeof $message !== "undefined") {
    $message.success(t("msg.copied"));
  }
};

// 同步主题到同源嵌入式图表 iframe（如 PAL-EFFL.html / PAL-Num.html，修复 D8）
const syncIframesTheme = (mode) => {
  if (typeof document === "undefined") return;
  document.querySelectorAll("iframe").forEach((iframe) => {
    try {
      iframe.contentWindow?.postMessage({ type: "theme", theme: mode }, "*");
    } catch {
      // ignore cross-origin iframes
    }
  });
};

// 更改正确主题类别
const changeSiteThemeType = () => {
  if (typeof document === "undefined") return;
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
  syncIframesTheme(themeValue.value);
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

let darkMediaQuery = null;

onMounted(() => {
  // 迁移旧版持久化配置
  store.migrateSettings();

  const { enable, aliasOrigins = [] } = theme.value.aside.siteData;
  if (import.meta.env.PROD && enable) {
    const site = new URL(theme.value.siteMeta.site);
    if (location.origin === site.origin || aliasOrigins.includes(location.origin)) {
      const cached = getCachedSiteTraffic();
      if (cached) store.siteTraffic = cached;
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
              // 请求超时或瞬时失败时保留已有统计值，避免闪回 "—"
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
  darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  darkMediaQuery.addEventListener("change", changeSiteThemeType);
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", calculateScroll);
  window.removeEventListener("copy", copyTip);
  if (darkMediaQuery) {
    darkMediaQuery.removeEventListener("change", changeSiteThemeType);
  }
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
</style>
