<template>
  <div class="not-found">
    <div class="not-found-content">
      <template v-if="isRedirecting">
        <p class="redirect-tip">{{ t("notFound.redirecting") }}</p>
      </template>
      <template v-else>
        <h1 class="title">404</h1>
        <span class="title-tip">{{ t("notFound.tip") }}</span>
        <button class="to-home" @click="router.go(isEn ? '/en/' : '/')">
          {{ t("notFound.backHome") }}
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n";

const router = useRouter();
const { t, isEn } = useI18n();
const isRedirecting = ref(false);

// 老路由兼容：GitHub Pages 不支持服务端重定向，在此将 /page/:n 自动转到 /blog/page/:n
onMounted(() => {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname;
  const match = pathname.match(/^\/page\/(\d+)\/?$/);
  if (match) {
    const num = Number(match[1]);
    isRedirecting.value = true;
    router.go(num <= 1 ? "/blog" : `/blog/page/${num}`);
  } else if (pathname === "/page" || pathname === "/page/") {
    isRedirecting.value = true;
    router.go("/blog");
  }
});
</script>

<style lang="scss" scoped>
.not-found-content {
  animation: fade-up 0.6s 0.1s backwards;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 4rem 0;
  .title {
    font-family: var(--font-serif);
    font-size: 7rem;
    margin: 2rem 0 1rem;
    line-height: 1;
  }
  .title-tip,
  .redirect-tip {
    font-size: 1.5rem;
    opacity: 0.7;
  }
  .to-home {
    margin-top: 2rem;
    padding: 12px 26px;
    font-size: 1rem;
    font-weight: 600;
    color: var(--main-font-color);
    background-color: var(--main-card-border);
    border-radius: 12px;
    outline: none;
    border: none;
    transition:
      color 0.3s,
      background-color 0.3s;
    cursor: pointer;
    &:hover {
      color: var(--badge-text);
      background-color: var(--main-color);
    }
  }
}
</style>
