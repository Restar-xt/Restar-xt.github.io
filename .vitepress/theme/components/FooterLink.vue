<!-- 页脚 - 链接 -->
<template>
  <div class="footer-link">
    <div v-if="showBar" class="footer-bar">
      <span class="site-title">{{ site.title }}</span>
      <span class="site-desc">{{ site.description }}</span>
      <a :href="isEn ? '/en/' : '/'" class="to-home">{{ t("footer.learnMore") }}</a>
    </div>
    <div class="footer-social">
      <a
        v-for="(item, index) in socialLinkData.first"
        :key="`first-${index}`"
        :href="item.link"
        target="_blank"
        rel="noopener noreferrer"
        class="social-link"
        :title="item.label || item.icon"
        :aria-label="item.label || item.icon"
      >
        <svg v-if="item.icon === 'scholar'" class="svg-icon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
        </svg>
        <svg v-else-if="item.icon === 'orcid'" class="svg-icon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2ZM8.3 17.4H6.9V9.6h1.4Zm-.7-8.9a.9.9 0 1 1 .9-.9.9.9 0 0 1-.9.9Zm9.3 5a4 4 0 0 1-4.3 3.9h-2.8V9.6h2.8a4 4 0 0 1 4.3 3.9Zm-1.5 0a2.6 2.6 0 0 0-2.8-2.6h-1.4v5.2h1.4a2.6 2.6 0 0 0 2.8-2.6Z" />
        </svg>
        <i v-else :class="`iconfont icon-${item.icon}`"></i>
      </a>
      <div class="logo" :title="t('nav.backToTop')" @click="smoothScrolling">
        <img :src="theme.siteMeta.author.cover" alt="author" class="author" />
      </div>
      <a
        v-for="(item, index) in socialLinkData.second"
        :key="`second-${index}`"
        :href="item.link"
        target="_blank"
        rel="noopener noreferrer"
        class="social-link"
        :title="item.label || item.icon"
        :aria-label="item.label || item.icon"
      >
        <svg v-if="item.icon === 'scholar'" class="svg-icon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
        </svg>
        <svg v-else-if="item.icon === 'orcid'" class="svg-icon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2ZM8.3 17.4H6.9V9.6h1.4Zm-.7-8.9a.9.9 0 1 1 .9-.9.9.9 0 0 1-.9.9Zm9.3 5a4 4 0 0 1-4.3 3.9h-2.8V9.6h2.8a4 4 0 0 1 4.3 3.9Zm-1.5 0a2.6 2.6 0 0 0-2.8-2.6h-1.4v5.2h1.4a2.6 2.6 0 0 0 2.8-2.6Z" />
        </svg>
        <i v-else :class="`iconfont icon-${item.icon}`"></i>
      </a>
    </div>
    <div class="footer-sitemap">
      <div v-for="(item, index) in theme.footer.sitemap" :key="index" class="sitemap-item">
        <span class="title">{{ item.text }}</span>
        <div class="links">
          <a
            v-for="(link, linkIndex) in item.items"
            :key="linkIndex"
            :href="link.link"
            :target="link.newTab ? '_blank' : null"
            class="link-text"
          >
            {{ link.text }}
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { smoothScrolling } from "@/utils/helper";
import profile from "@/data/profile.mjs";
import { useI18n } from "@/i18n";

const { theme, site } = useData();
const { t, isEn } = useI18n();

defineProps({
  showBar: {
    type: Boolean,
    default: true,
  },
});

// 合并 themeConfig.footer.social 与 profile.links 中的 Scholar/ORCID（如已配置）
const mergedSocial = computed(() => {
  const base = [...(theme.value.footer?.social || [])];
  const has = (icon) => base.some((s) => s.icon === icon);
  if (profile.links?.scholar && !has("scholar")) {
    base.push({ icon: "scholar", label: "Google Scholar", link: profile.links.scholar });
  }
  if (profile.links?.orcid && !has("orcid")) {
    base.push({ icon: "orcid", label: "ORCID", link: profile.links.orcid });
  }
  return base;
});

const socialLinkData = computed(() => {
  const list = mergedSocial.value;
  const halfLength = Math.ceil(list.length / 2);
  return {
    first: list.slice(0, halfLength),
    second: list.slice(halfLength),
  };
});
</script>

<style lang="scss" scoped>
.footer-link {
  width: 100%;
  max-width: 1180px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  flex-direction: row;
  margin: 1rem auto;
  margin-bottom: 2.5rem;
  padding: 0 1rem;
  animation: show 0.3s backwards;
  .footer-bar {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 2rem;
    .site-title {
      font-family: var(--font-serif);
      font-weight: bold;
      font-size: 22px;
    }
    .site-desc {
      margin: 0.6rem 0;
      font-weight: 500;
      font-size: 16px;
      color: var(--main-font-second-color);
    }
    .to-home {
      padding: 8px 18px;
      border-radius: 25px;
      margin-top: 8px;
      font-size: 14px;
      font-weight: 600;
      color: var(--main-font-color);
      background-color: var(--main-card-second-background);
      border: 1px solid var(--main-card-border);
      transition:
        color 0.3s,
        transform 0.3s,
        border-color 0.3s,
        background-color 0.3s;
      cursor: pointer;
      &:hover {
        color: var(--badge-text);
        background-color: var(--main-color);
        transform: scale(1.06);
        border-color: var(--main-color);
      }
    }
  }
  .footer-social {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    flex-direction: row;
    justify-content: center;
    align-items: center;
    margin-top: 1.5rem;
    .social-link {
      display: flex;
      justify-content: center;
      align-items: center;
      width: 34px;
      height: 34px;
      margin: 0.75rem 20px;
      border-radius: 50%;
      background-color: var(--main-font-color);
      color: var(--main-card-background);
      transition:
        transform 0.3s,
        background-color 0.3s;
      .iconfont {
        font-size: 19px;
        color: var(--main-card-background);
      }
      .svg-icon {
        width: 18px;
        height: 18px;
      }
      &:hover {
        transform: scale(1.15);
        background-color: var(--main-color);
        color: var(--badge-text);
        .iconfont {
          color: var(--badge-text);
        }
      }
      &:active {
        transform: scale(1);
      }
    }
    .logo {
      width: 56px;
      height: 56px;
      margin: 0 1rem;
      transition: transform 0.3s;
      cursor: pointer;
      img {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
      }
      &:hover {
        transform: scale(1.15);
      }
      &:active {
        transform: scale(1);
      }
    }
    @media (max-width: 768px) {
      .logo {
        display: none;
      }
    }
  }
  .footer-sitemap {
    width: 100%;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: space-around;
    margin: 1rem 0;
    .sitemap-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 120px;
      .title {
        display: inline-block;
        margin: 0.85rem 0;
        font-size: 15px;
        font-weight: bold;
        color: var(--main-font-second-color);
      }
      .links {
        display: flex;
        flex-direction: column;
        align-items: center;
        .link-text {
          color: var(--main-font-color);
          display: inline-block;
          max-width: 140px;
          width: max-content;
          margin: 3px 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          padding: 6px 10px;
          border-radius: 10px;
          font-size: 0.92rem;
          transition:
            color 0.25s,
            background-color 0.25s;
          cursor: pointer;
          &:hover {
            color: var(--main-color);
            background-color: var(--main-color-bg);
          }
        }
      }
    }
  }
}
</style>
