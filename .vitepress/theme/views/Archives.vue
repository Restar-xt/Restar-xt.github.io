<template>
  <div class="archives s-card">
    <div class="title">
      <h1 class="name">{{ t("blog.archivesTitle") }}</h1>
      <sup v-if="theme.postData?.length" class="num">{{ theme.postData.length }}</sup>
    </div>
    <div class="archives-list">
      <div v-for="(year, index) in theme.archivesData.year" :key="index" class="year-list">
        <span class="year">{{ year }}</span>
        <div class="posts">
          <a
            v-for="(post, postIndex) in theme.archivesData.data[year].articles"
            :key="postIndex"
            :href="withBase(post.regularPath)"
            target="_blank"
            rel="noopener noreferrer"
            class="posts-item s-card hover"
          >
            <span class="title">{{ trPostTitle(post) }}</span>
            <div class="tags">
              <span
                v-for="(tags, tagsIndex) in post.tags"
                :key="tagsIndex"
                class="type-item"
                @click.prevent.stop="router.go(`/pages/tags/${tags}`)"
              >
                <i class="iconfont icon-hashtag" />
                <span class="name">{{ trCat(tags) }}</span>
              </span>
            </div>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { withBase } from "vitepress";
import { useI18n } from "@/i18n";

const { theme } = useData();
const router = useRouter();
const { t, trPostTitle, trCat } = useI18n();
</script>

<style lang="scss" scoped>
.archives {
  padding: 2rem;
  .title {
    display: flex;
    margin-bottom: 1rem;
    .name {
      margin: 0;
      border-bottom: none;
    }
    .num {
      margin-left: 8px;
      font-size: 20px;
      font-weight: bold;
      opacity: 0.6;
    }
  }
  .archives-list {
    .year-list {
      margin-bottom: 2rem;
      .year {
        position: relative;
        display: flex;
        flex-direction: row;
        align-items: center;
        margin-left: 6px;
        padding-left: 12px;
        font-size: 20px;
        font-weight: bold;
        margin-bottom: 1rem;
        &::before {
          content: "";
          position: absolute;
          left: 0;
          width: 4px;
          height: 70%;
          background-color: var(--main-color);
          border-radius: 8px;
        }
      }
      .posts {
        .posts-item {
          display: block;
          padding: 20px;
          margin-bottom: 1rem;
          .title {
            margin-bottom: 16px;
            font-size: 18px;
            font-weight: bold;
            transition: color 0.3s;
          }
          .tags {
            display: flex;
            flex-wrap: wrap;
            flex-direction: row;
            align-items: center;
            opacity: 0.6;
            .type-item {
              font-size: 14px;
              display: flex;
              flex-direction: row;
              align-items: center;
              margin-right: 8px;
              .name {
                transition: color 0.3s;
              }
              .iconfont {
                margin-right: 2px;
                transition: color 0.3s;
              }
              &:hover {
                .name,
                .iconfont {
                  color: var(--main-color);
                }
              }
            }
          }
          &:last-child {
            margin-bottom: 0;
          }
          &:hover {
            color: var(--main-font-color);
            .title {
              color: var(--main-color);
            }
          }
        }
      }
      &:last-child {
        margin-bottom: 0;
      }
    }
  }
}
</style>
