<template>
  <footer id="main-footer" class="main-footer">
    <div class="footer-content">
      <div class="copyright">
        <span class="time">© {{ startYear }}–{{ thisYear }} </span>
        <a :href="theme.siteMeta.author.link" class="author link" target="_blank">
          {{ isEn ? theme.siteMeta.author.enName || theme.siteMeta.author.name : theme.siteMeta.author.name }}
        </a>
      </div>
      <div v-if="theme.aside.siteData.enable" class="traffic">
        <span>
          {{ t("aside.totalViews") }}
          {{ siteTraffic ? `${siteTraffic.views} ${t("aside.viewsUnit")}`.trim() : "—" }}
        </span>
        <span>
          {{ t("aside.totalVisitors") }}
          {{ siteTraffic ? `${siteTraffic.visitors} ${t("aside.visitorsUnit")}`.trim() : "—" }}
        </span>
      </div>
      <div class="meta">
        <a class="power link" href="https://vitepress.dev/" target="_blank">
          <span class="by">{{ t("footer.poweredBy") }}</span>
          <span class="name">VitePress</span>
        </a>
        <a class="theme link power" href="https://github.com/imsyy/vitepress-theme-curve" target="_blank">
          <span class="name">{{ t("footer.theme") }}</span>
        </a>
        <a class="rss link" href="/rss.xml" target="_blank">
          <i class="iconfont icon-rss" />
          <span class="name">{{ t("footer.rss") }}</span>
        </a>
        <a
          class="cc link"
          href="/pages/cc"
          :aria-label="t('footer.ccLabel')"
          target="_blank"
        >
          <i class="iconfont icon-line" />
          <i class="iconfont icon-by-line" />
          <i class="iconfont icon-nc-line" />
          <i class="iconfont icon-nd-line" />
        </a>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";

const store = mainStore();
const { theme } = useData();
const { footerIsShow, siteTraffic } = storeToRefs(store);
const { t, isEn } = useI18n();

const observer = ref(null);
const startYear = new Date(theme.value.since).getFullYear();
const thisYear = computed(() => new Date().getFullYear());

const isShowFooter = () => {
  const footerDom = document.getElementById("main-footer");
  if (!footerDom) return false;
  if (observer.value) observer.value?.disconnect();
  observer.value = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      footerIsShow.value = entry.isIntersecting ? true : false;
    });
  });
  observer.value?.observe(footerDom);
};

onMounted(() => {
  isShowFooter();
});

onBeforeUnmount(() => {
  if (observer.value) observer.value?.disconnect();
});
</script>

<style lang="scss" scoped>
.main-footer {
  display: flex;
  margin-top: 1rem;
  padding: 1rem 0;
  background-color: var(--main-card-background);
  border-top: 1px solid var(--main-card-border);
  overflow: hidden;
  animation: show 0.3s backwards;
  transition:
    color 0.3s,
    border 0.3s,
    background-color 0.3s;
  .footer-content {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;
    padding: 0.55rem 1rem;
    color: var(--main-font-color);
    line-height: 1;
    .traffic {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 0.875rem;
      font-size: 0.875rem;
    }
    min-height: 32px;
    .meta {
      display: flex;
      flex-direction: row;
      align-items: center;
      .power {
        margin-right: 4px;
        .by {
          font-weight: normal;
          opacity: 0.8;
          margin-right: 6px;
        }
      }
      .rss {
        margin-right: 4px;
        .iconfont {
          font-weight: normal;
          margin-right: 6px;
        }
      }
      .cc {
        .iconfont {
          margin: 0 2px;
          font-weight: normal;
        }
      }
    }
    .link {
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      font-weight: bold;
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
      padding: 8px;
      margin: 0 2px;
      height: 38px;
      border-radius: 12px;
      transition:
        color 0.3s,
        background-color 0.3s;
      cursor: pointer;
      .iconfont {
        font-size: 22px;
        margin-right: 4px;
        transition: color 0.3s;
      }
      &:hover {
        color: var(--main-color);
        background-color: var(--main-color-bg);
        .iconfont {
          color: var(--main-color);
        }
      }
    }
    @media (max-width: 768px) {
      font-size: 14px;
      .meta {
        display: none;
      }
    }
  }
}
</style>
