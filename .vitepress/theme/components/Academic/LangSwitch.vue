<!-- 中英双语切换按钮（默认英文 /，中文 /zh/） -->
<template>
  <button
    type="button"
    class="lang-switch"
    :title="t('nav.switchLang')"
    :aria-label="t('nav.switchLang')"
    @click="switchLanguage"
  >
    <span :class="{ active: isEn }">EN</span>
    <span class="slash">/</span>
    <span :class="{ active: !isEn }">中</span>
  </button>
</template>

<script setup>
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";

const route = useRoute();
const router = useRouter();
const { frontmatter } = useData();
const store = mainStore();
const { t, isEn } = useI18n();

// 英文(/) ⇄ 中文(/zh/) 精确映射表
const enToZhMap = {
  "/": "/zh/",
  "/index": "/zh/",
  "/publications": "/zh/publications",
  "/reading-notes": "/zh/reading-notes",
  "/tools": "/zh/tools",
  "/tools/patent-to-zmx": "/zh/tools/patent-to-zmx",
  "/blog": "/zh/blog",
  "/blog/": "/zh/blog",
  "/pages/about": "/zh/about",
};

const zhToEnMap = {
  "/zh": "/",
  "/zh/": "/",
  "/zh/index": "/",
  "/zh/publications": "/publications",
  "/zh/reading-notes": "/reading-notes",
  "/zh/tools": "/tools",
  "/zh/tools/patent-to-zmx": "/tools/patent-to-zmx",
  "/zh/blog": "/blog",
  "/zh/blog/": "/blog",
  "/zh/about": "/pages/about",
};

const normalizePath = (p) => {
  const clean = decodeURIComponent(p || "/").replace(/\.html$/, "");
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
};

const switchLanguage = () => {
  const current = normalizePath(route.path);
  const targetLang = isEn.value ? "zh-CN" : "en-US";
  store.preferredLang = targetLang;

  // 文章页：优先跳转 frontmatter.translation，否则跳转目标语言博客并提示
  if (current.includes("/posts/")) {
    const translation = frontmatter.value?.translation;
    if (translation) {
      router.go(translation);
      return;
    }
    const targetBlog = targetLang === "zh-CN" ? "/zh/blog" : "/blog";
    router.go(targetBlog);
    if (typeof $message !== "undefined") {
      $message.info(t("msg.noTranslation"), { duration: 3500 });
    }
    return;
  }

  if (targetLang === "zh-CN") {
    const mapped = enToZhMap[current] || enToZhMap[current + "/"];
    if (mapped) {
      router.go(mapped);
    } else if (current.startsWith("/blog/page/")) {
      router.go(`/zh${current}`);
    } else {
      router.go("/zh/");
    }
  } else {
    const mapped = zhToEnMap[current] || zhToEnMap[current + "/"];
    if (mapped) {
      router.go(mapped);
    } else if (current.startsWith("/zh/")) {
      router.go(current.replace(/^\/zh/, "") || "/");
    } else {
      router.go("/");
    }
  }
};
</script>

<style lang="scss" scoped>
.lang-switch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--main-card-border);
  background-color: var(--main-card-second-background);
  color: var(--main-font-second-color);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;

  .active {
    color: var(--main-color);
    font-weight: 700;
  }
  .slash {
    opacity: 0.45;
  }

  &:hover {
    border-color: var(--main-color);
    background-color: var(--main-color-bg);
  }
}
</style>
