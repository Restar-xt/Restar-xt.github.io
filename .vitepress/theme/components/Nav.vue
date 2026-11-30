<template>
  <header class="main-header">
    <nav :class="['main-nav', scrollData.direction, { top: scrollData.height === 0 }]">
      <div class="nav-all">
        <!-- 导航栏左侧 -->
        <div class="left-nav">
          <div class="site-name" @click="router.go(isEn ? '/en/' : '/')">
            {{ site.title }}
          </div>
        </div>
        <!-- 导航栏菜单 -->
        <div class="nav-center">
          <div class="site-menu">
            <div
              v-for="(item, index) in theme.nav"
              :key="index"
              :class="['menu-item', { active: isNavActive(item) }]"
            >
              <span
                class="link-btn"
                @click="item.link ? router.go(item.link) : null"
              >
                {{ item.text }}
              </span>
              <div v-if="item.items" class="link-child">
                <span
                  v-for="(child, childIndex) in item.items"
                  :key="childIndex"
                  class="link-child-btn"
                  @click="router.go(child.link)"
                >
                  <i v-if="child.icon" :class="`iconfont icon-${child.icon}`" />
                  {{ child.text }}
                </span>
              </div>
            </div>
          </div>
          <span
            class="site-title"
            :data-top-tip="t('nav.backToTop')"
            @click="smoothScrolling"
          >
            {{ page.title || site.description }}
          </span>
        </div>
        <!-- 导航栏右侧 -->
        <div class="right-nav">
          <!-- 语言切换 -->
          <LangSwitch class="nav-lang" />
          <!-- 明暗主题快速切换 -->
          <button
            type="button"
            class="menu-btn nav-btn theme-toggle-btn"
            :title="t('nav.toggleTheme')"
            :aria-label="t('nav.toggleTheme')"
            @click="store.changeThemeType"
          >
            <svg
              v-if="store.themeValue === 'dark'"
              class="nav-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"
              />
            </svg>
            <svg
              v-else
              class="nav-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <!-- 随机文章（仅博客区域显示） -->
          <div
            v-if="isBlogArea"
            class="menu-btn nav-btn pc"
            :title="t('nav.randomPost')"
            @click="router.go(shufflePost(theme.postData))"
          >
            <i class="iconfont icon-shuffle"></i>
          </div>
          <!-- 中控台 -->
          <div
            id="open-control"
            class="menu-btn nav-btn pc"
            :title="t('nav.controlPanel')"
            @click="store.changeShowStatus('controlShow')"
          >
            <i class="iconfont icon-dashboard" />
          </div>
          <!-- 返回顶部 -->
          <div
            :class="[
              'to-top',
              'menu-btn',
              { hidden: scrollData.height === 0, long: scrollData.percentage > 90 },
            ]"
            :title="t('nav.backToTop')"
            @click="smoothScrolling"
          >
            <div class="to-top-btn">
              <Transition name="fade" mode="out-in">
                <span :key="scrollData.percentage > 90" class="num">
                  {{ scrollData.percentage <= 90 ? scrollData.percentage : t("nav.backToTop") }}
                </span>
              </Transition>
              <i class="iconfont icon-up"></i>
            </div>
          </div>
          <!-- 移动端菜单 -->
          <div
            class="menu-btn nav-btn mobile"
            :title="t('nav.openMenu')"
            @click="store.changeShowStatus('mobileMenuShow')"
          >
            <i class="iconfont icon-toc" />
          </div>
        </div>
      </div>
    </nav>
    <!-- 移动端菜单 -->
    <MobileMenu />
  </header>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { smoothScrolling, shufflePost } from "@/utils/helper";
import { useI18n } from "@/i18n";

const route = useRoute();
const router = useRouter();
const store = mainStore();
const { scrollData } = storeToRefs(store);
const { site, theme, page } = useData();
const { t, isEn } = useI18n();

const normalizedPath = computed(() => {
  const p = decodeURIComponent(route.path || "/").replace(/\.html$/, "");
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
});

// 是否处于博客区域（随机文章按钮仅在博客区域展示）
const isBlogArea = computed(() => {
  const p = normalizedPath.value;
  return (
    p === "/blog" ||
    p.startsWith("/blog/") ||
    p === "/en/blog" ||
    p.startsWith("/en/blog/") ||
    p.includes("/posts/") ||
    p.startsWith("/pages/archives") ||
    p.startsWith("/pages/categories") ||
    p.startsWith("/pages/tags")
  );
});

const isNavActive = (item) => {
  const p = normalizedPath.value;
  if (item.link) {
    const target = item.link.length > 1 && item.link.endsWith("/")
      ? item.link.slice(0, -1)
      : item.link;
    return p === target;
  }
  if (item.items) {
    return item.items.some((child) => p === child.link || p.startsWith(child.link + "/")) || p.includes("/posts/");
  }
  return false;
};
</script>

<style lang="scss" scoped>
.main-header {
  position: relative;
  width: 100%;
  height: 60px;
  overflow: hidden;
  z-index: 1000;
  animation: show 0.3s backwards;
  .main-nav {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 60px;
    background-color: var(--main-card-background);
    transition:
      background-color 0.3s,
      backdrop-filter 0.3s;
    &::after {
      content: "";
      position: absolute;
      height: 1px;
      width: 100%;
      left: 0;
      bottom: 0;
      background-color: var(--main-card-border);
      transition: opacity 0.3s;
    }
    &.top {
      background-color: transparent;
      outline: 0px;
      &::after {
        opacity: 0;
      }
    }
    &.top,
    &.up {
      .nav-all {
        .site-menu {
          transform: translateY(0);
          opacity: 1;
        }
        .site-title {
          transform: translateY(50px);
          opacity: 0;
        }
      }
      @media (max-width: 768px) {
        .nav-center {
          top: -80px;
        }
      }
    }
  }
  .nav-all {
    position: relative;
    width: 100%;
    height: 100%;
    max-width: 1400px;
    padding: 0 2rem;
    display: grid;
    grid-template-columns: minmax(180px, 1fr) auto minmax(180px, 1fr);
    align-items: center;
    .left-nav {
      display: flex;
      flex-direction: row;
      align-items: center;
      min-width: 160px;
      .site-name {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: var(--font-serif);
        font-size: 18px;
        font-weight: 700;
        height: 34px;
        padding: 0 6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: transform 0.3s;
        cursor: pointer;
        &::after {
          content: "\e032";
          font-family: "iconfont";
          display: flex;
          align-items: center;
          justify-content: center;
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          color: var(--badge-text);
          background-color: var(--main-color);
          font-size: 20px;
          border-radius: 25px;
          opacity: 0;
          transition: opacity 0.3s;
        }
        @media (min-width: 768px) {
          &:hover {
            &::after {
              opacity: 1;
            }
          }
          &:active {
            transform: scale(0.95);
          }
        }
      }
    }
    .nav-center {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: row;
      width: 100%;
      height: 60px;
      overflow: visible;
      transition: top 0.3s;
      .site-menu {
        position: absolute;
        width: fit-content;
        min-height: 60px;
        display: flex;
        flex-direction: row;
        justify-content: center;
        align-items: center;
        z-index: 10;
        opacity: 0;
        transform: translateY(-50px);
        transition:
          transform 0.3s,
          opacity 0.3s;
        .menu-item {
          position: relative;
          padding: 0 0.25rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: auto;
          cursor: pointer;
          .link-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            letter-spacing: 0.04em;
            padding: 0 0.9rem;
            font-weight: 600;
            font-size: 0.94rem;
            height: 35px;
            line-height: 35px;
            border-radius: 50px;
            white-space: nowrap;
            transition:
              color 0.25s,
              background-color 0.25s;
          }
          &.active {
            .link-btn {
              color: var(--main-color);
              background-color: var(--main-color-bg);
            }
          }
          .link-child {
            position: absolute;
            top: 38px;
            margin-top: 6px;
            padding: 6px 4px;
            display: flex;
            flex-direction: row;
            align-items: center;
            background-color: var(--main-card-background);
            border: 1px solid var(--main-color);
            box-shadow: 0 8px 18px -4px var(--main-border-shadow);
            border-radius: 50px;
            transform: translateY(-10px) scale(0.85);
            opacity: 0;
            visibility: hidden;
            transition:
              opacity 0.25s,
              visibility 0.25s,
              transform 0.25s;
            &::before {
              content: "";
              position: absolute;
              top: -16px;
              left: 0;
              width: 100%;
              height: 20px;
            }
            .link-child-btn {
              display: flex;
              align-items: center;
              border-radius: 100px;
              margin: 0 3px;
              padding: 0.5rem 0.85rem;
              font-size: 0.9rem;
              white-space: nowrap;
              transition:
                color 0.25s,
                padding 0.25s,
                background-color 0.25s;
              .iconfont {
                margin-right: 6px;
                font-size: 17px;
                transition: color 0.25s;
              }
              &:hover {
                color: var(--badge-text);
                background-color: var(--main-color);
                .iconfont {
                  color: var(--badge-text);
                }
              }
            }
          }
          &:hover {
            .link-btn {
              color: var(--badge-text);
              background-color: var(--main-color);
            }
            .link-child {
              transform: translateY(0) scale(1);
              opacity: 1;
              visibility: visible;
            }
          }
        }
      }
      .site-title {
        position: relative;
        display: inline-block;
        width: 100%;
        min-width: 240px;
        max-width: 440px;
        height: 35px;
        font-weight: 700;
        font-size: 16px;
        padding: 5px 8px;
        text-align: center;
        text-overflow: ellipsis;
        overflow: hidden;
        white-space: nowrap;
        transition:
          transform 0.3s,
          opacity 0.3s;
        cursor: pointer;
        &::after {
          content: attr(data-top-tip);
          position: absolute;
          top: 0;
          left: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 35px;
          font-size: 15px;
          border-radius: 50px;
          color: var(--badge-text);
          background-color: var(--main-color);
          opacity: 0;
          transition: opacity 0.3s;
          z-index: 1;
        }
        &:hover {
          &::after {
            opacity: 1;
          }
        }
        &:active {
          transform: scale(0.95);
        }
        @media (max-width: 768px) {
          &::after {
            display: none;
          }
        }
      }
    }
    .right-nav {
      display: flex;
      flex-direction: row;
      justify-content: flex-end;
      align-items: center;
      min-width: 160px;
      .nav-lang {
        margin-right: 0.25rem;
      }
      .menu-btn {
        margin-left: 0.4rem;
        &.mobile {
          display: none;
        }
        @media (max-width: 768px) {
          &.mobile {
            display: flex;
          }
          &.pc {
            display: none;
          }
        }
      }
      .theme-toggle-btn {
        border: none;
        background: transparent;
        color: var(--main-font-color);
        .nav-svg {
          width: 19px;
          height: 19px;
        }
        &:hover {
          color: var(--badge-text);
        }
      }
      .to-top {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 35px;
        height: 35px;
        transition: all 0.3s;
        cursor: pointer;
        .to-top-btn {
          position: absolute;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border-radius: 40px;
          background-color: var(--main-font-color);
          transition:
            width 0.3s,
            height 0.3s,
            background-color 0.3s;
          .num {
            position: absolute;
            font-size: 11px;
            color: var(--main-card-background);
            white-space: nowrap;
            transition: opacity 0.1s;
          }
          .icon-up {
            position: absolute;
            color: var(--badge-text);
            opacity: 0;
            transition: opacity 0.3s;
          }
        }

        &.hidden {
          width: 0;
          opacity: 0;
          transform: scale(0);
          margin: 0;
        }
        &.long {
          width: 84px;
          .to-top-btn {
            width: 78px;
          }
        }
        &:hover {
          .to-top-btn {
            width: 35px;
            height: 35px;
            background-color: var(--main-color);
            .num {
              opacity: 0;
            }
            .icon-up {
              opacity: 1;
            }
          }
          &.long {
            width: 84px;
            .to-top-btn {
              width: 84px;
              height: 35px;
            }
          }
        }
        &:active {
          transform: scale(0.9);
        }
      }
    }
    @media (max-width: 768px) {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      padding: 0 1.25rem;
      .left-nav,
      .right-nav {
        min-width: auto;
      }
      .nav-center {
        position: absolute;
        top: 0;
        left: 0;
        overflow: hidden;
        background-color: var(--main-card-background);
        border-bottom: 1px solid var(--main-card-border);
        z-index: 100;
        .site-menu {
          display: none;
        }
        .site-title {
          font-size: 15px;
          height: auto;
          min-width: 0;
        }
      }
    }
  }
  .nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    transition:
      background-color 0.25s,
      color 0.25s;
    border-radius: 50%;
    cursor: pointer;
    .iconfont {
      font-size: 19px;
      line-height: 1;
      transition:
        color 0.25s,
        opacity 0.25s;
    }
    &:hover {
      background-color: var(--main-color);
      .iconfont {
        color: var(--badge-text);
      }
    }
  }
}
</style>
