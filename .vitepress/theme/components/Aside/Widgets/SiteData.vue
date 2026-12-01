<!-- 侧边栏 - 站点数据 -->
<template>
  <div class="site-data s-card">
    <div class="title">
      <i class="iconfont icon-chart"></i>
      <span class="title-name">{{ t("aside.siteData") }}</span>
    </div>
    <div class="all-data">
      <div class="data-item">
        <span class="name">
          <i class="iconfont icon-article"></i>
          {{ t("aside.totalPosts") }}
        </span>
        <span class="num">{{ theme.postData?.length || 0 }} {{ t("aside.postsUnit") }}</span>
      </div>
      <div class="data-item">
        <span class="name">
          <i class="iconfont icon-date"></i>
          {{ t("aside.runningDays") }}
        </span>
        <span class="num">{{ daysFromNow(theme.since) }} {{ t("aside.daysUnit") }}</span>
      </div>
      <div class="data-item">
        <span class="name">
          <i class="iconfont icon-visibility"></i>
          {{ t("aside.totalViews") }}
        </span>
        <span v-if="siteTraffic" class="num">{{ siteTraffic.views }} {{ t("aside.viewsUnit") }}</span>
        <span v-else class="num">—</span>
      </div>
      <div class="data-item">
        <span class="name">
          <i class="iconfont icon-account"></i>
          {{ t("aside.totalVisitors") }}
        </span>
        <span v-if="siteTraffic" class="num">{{ siteTraffic.visitors }} {{ t("aside.visitorsUnit") }}</span>
        <span v-else class="num">—</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { daysFromNow } from "@/utils/helper";
import { useI18n } from "@/i18n";
import { mainStore } from "@/store";

const { theme } = useData();
const { t } = useI18n();
const { siteTraffic } = storeToRefs(mainStore());
</script>

<style lang="scss" scoped>
.site-data {
  .all-data {
    .data-item {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 0.2rem;
      .name {
        display: flex;
        flex-direction: row;
        align-items: center;
        .iconfont {
          margin-right: 8px;
          opacity: 0.6;
          font-size: 18px;
        }
      }
      .num {
        opacity: 0.8;
        font-size: 15px;
      }
      &:last-child {
        padding-bottom: 0;
      }
    }
  }
}
</style>
