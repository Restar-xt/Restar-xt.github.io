<template>
  <header class="main-header">
    <nav :class="['main-nav', scrollData.direction, { top: scrollData.height === 0 }]">
      <div class="nav-all">
        <!-- 导航栏左侧 -->
        <div class="left-nav">
          <a
            :href="isEn ? '/' : '/zh/'"
            class="site-name"
            @click.prevent="router.go(isEn ? '/' : '/zh/')"
          >
            <span class="site-name-text">Chasing Light</span>
          </a>
        </div>
        <!-- 导航栏菜单 -->
        <div class="nav-center">
          <div class="site-menu">
            <div
              v-for="(item, index) in navItems"
              :key="index"
              :class="['menu-item', { active: isNavActive(item) }]"
            >
              <a
                v-if="item.link"
                :href="item.link"
                class="link-btn"
                @click.prevent="router.go(item.link)"
              >
                {{ item.text }}
              </a>
              <button v-else type="button" class="link-btn">
                {{ item.text }}
              </button>
              <div v-if="item.items" class="link-child">
                <a
                  v-for="(child, childIndex) in item.items"
                  :key="childIndex"
                  :href="child.link"
                  class="link-child-btn"
                  @click.prevent="router.go(child.link)"
                >
                  <i v-if="child.icon" :class="`iconfont icon-${child.icon}`" aria-hidden="true" />
                  {{ child.text }}
                </a>
              </div>
            </div>
          </div>
          <button
            type="button"
            class="site-title"
            :data-top-tip="t('nav.backToTop')"
            :title="t('nav.backToTop')"
            @click="smoothScrolling"
          >
            {{ page.title || site.description }}
          </button>
        </div>
        <!-- 导航栏右侧 -->
        <div class="right-nav">
          <!-- 语言切换 -->
          <LangSwitch class="nav-lang" />
          <!-- 明暗主题二态快速切换（光阑 View Transition 动画 §4.8） -->
          <button
            type="button"
            class="menu-btn nav-btn theme-toggle-btn"
            :title="themeToggleLabel"
            :aria-label="themeToggleLabel"
            @click="handleThemeToggle($event)"
          >
            <svg
              v-if="store.themeValue === 'dark'"
              class="nav-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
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
              aria-hidden="true"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <!-- 工具箱（移动端同样可用，修复 B3） -->
          <div class="toolbox-btn-wrap">
            <Transition name="hint-pop">
              <button
                v-if="showDecorHint"
                type="button"
                class="decor-hint-bubble"
                @click="openDecorFromHint"
              >
                {{ t("toolbox.decorHintBubble") }}
              </button>
            </Transition>
            <button
              id="open-control"
              type="button"
              :class="['menu-btn', 'nav-btn', 'toolbox-trigger', { active: store.toolboxShow }]"
              :title="t('toolbox.title')"
              :aria-label="t('toolbox.title')"
              :aria-expanded="store.toolboxShow"
              aria-haspopup="dialog"
              @click="handleOpenToolbox"
            >
              <i class="iconfont icon-dashboard" aria-hidden="true" />
            </button>
          </div>
          <!-- 返回顶部 -->
          <button
            type="button"
            :class="[
              'to-top',
              'menu-btn',
              { hidden: scrollData.height === 0, long: scrollData.percentage > 90 },
            ]"
            :title="t('nav.backToTop')"
            :aria-label="t('nav.backToTop')"
            @click="smoothScrolling"
          >
            <div class="to-top-btn">
              <Transition name="fade" mode="out-in">
                <span :key="scrollData.percentage > 90" class="num">
                  {{ scrollData.percentage <= 90 ? scrollData.percentage : t("nav.backToTop") }}
                </span>
              </Transition>
              <i class="iconfont icon-up" aria-hidden="true"></i>
            </div>
          </button>
          <!-- 移动端菜单 -->
          <button
            type="button"
            class="menu-btn nav-btn mobile"
            :title="t('nav.openMenu')"
            :aria-label="t('nav.openMenu')"
            :aria-expanded="store.mobileMenuShow"
            @click="store.changeShowStatus('mobileMenuShow')"
          >
            <i class="iconfont icon-toc" aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
    <!-- 移动端菜单 -->
    <MobileMenu />
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { smoothScrolling } from "@/utils/helper";
import { runIrisThemeTransition } from "@/utils/optics";
import { useI18n } from "@/i18n";
import { navEn, navZh } from "@/assets/themeConfig.mjs";
import { useSiteArea } from "@/composables/useSiteArea";

const router = useRouter();
const store = mainStore();
const { scrollData } = storeToRefs(store);
const { site, theme, page, frontmatter } = useData();
const { t, isEn } = useI18n();
const navItems = computed(() => (isEn.value ? navEn : navZh));
const { normalizedPath } = useSiteArea();
const reduced = usePreferredReducedMotion();

const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

const themeToggleLabel = computed(() =>
  store.themeValue === "dark" ? t("nav.switchToLight") : t("nav.switchToDark"),
);

const handleThemeToggle = (event) => {
  const nextIsDark = store.themeValue !== "dark";
  runIrisThemeTransition(
    event,
    nextIsDark,
    () => store.toggleThemeLightDark(),
    isMotionBlocked.value,
  );
};

// 首次访问博客首页时，在工具箱旁弹出一次 3-4 秒气泡提示 (§3.3)
const showDecorHint = ref(false);
let hintShowTimer = null;
let hintHideTimer = null;

const triggerDecorHintIfNeeded = () => {
  if (typeof window === "undefined") return;
  if (store.decorHintShown || store.hasAnyDecor) return;
  if (frontmatter.value?.layout !== "home") return;
  clearTimeout(hintShowTimer);
  clearTimeout(hintHideTimer);
  hintShowTimer = setTimeout(() => {
    if (store.decorHintShown || store.hasAnyDecor || store.toolboxShow) return;
    showDecorHint.value = true;
    store.decorHintShown = true;
    hintHideTimer = setTimeout(() => {
      showDecorHint.value = false;
    }, 3600);
  }, 1100);
};

const openDecorFromHint = () => {
  showDecorHint.value = false;
  store.decorHintShown = true;
  store.toggleToolbox(true, "decor");
};

const handleOpenToolbox = () => {
  showDecorHint.value = false;
  store.toggleToolbox();
};

watch(
  () => frontmatter.value?.layout,
  () => triggerDecorHintIfNeeded(),
);

onMounted(() => {
  triggerDecorHintIfNeeded();
});

onBeforeUnmount(() => {
  clearTimeout(hintShowTimer);
  clearTimeout(hintHideTimer);
});

const isNavActive = (item) => {
  const p = normalizedPath.value;
  if (item.link) {
    const target =
      item.link.length > 1 && item.link.endsWith("/") ? item.link.slice(0, -1) : item.link;
    if (target === "/" || target === "/zh") return p === target;
    return p === target || p.startsWith(target + "/");
  }
  if (item.items) {
    return (
      item.items.some((child) => p === child.link || p.startsWith(child.link + "/")) ||
      p.includes("/posts/")
    );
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
        font-size: 1.125rem;
        font-weight: 700;
        height: 34px;
        padding: 0 6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--main-font-color);
        transition: transform 0.3s;
        cursor: pointer;
        .site-name-text {
          display: inline-block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          transition: opacity 0.25s;
        }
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
          font-size: 1.25rem;
          border-radius: 25px;
          opacity: 0;
          pointer-events: none;
          z-index: 1;
          transition: opacity 0.3s;
        }
        @media (min-width: 768px) {
          &:hover {
            .site-name-text {
              opacity: 0;
            }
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
            border: none;
            background: transparent;
            color: var(--main-font-color);
            letter-spacing: 0.04em;
            padding: 0 0.9rem;
            font-weight: 600;
            font-size: 0.94rem;
            height: 35px;
            line-height: 35px;
            border-radius: 50px;
            white-space: nowrap;
            cursor: pointer;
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
          &:hover,
          &:focus-within {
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
        border: none;
        background: transparent;
        color: var(--main-font-color);
        width: 100%;
        min-width: 240px;
        max-width: 440px;
        height: 35px;
        font-weight: 700;
        font-size: 1rem;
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
          font-size: 0.94rem;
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
        .nav-svg {
          width: 1.1875rem;
          height: 1.1875rem;
        }
        &:hover {
          color: var(--badge-text);
        }
      }
      .toolbox-btn-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .decor-hint-bubble {
        position: absolute;
        right: calc(100% + 6px);
        top: 50%;
        transform: translateY(-50%);
        white-space: nowrap;
        border: 1px solid var(--main-color);
        background-color: var(--main-card-background);
        color: var(--main-color);
        font-size: 0.76rem;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 999px;
        box-shadow: 0 6px 18px -4px var(--main-border-shadow);
        cursor: pointer;
        z-index: 20;
        transition:
          background-color 0.2s,
          color 0.2s;

        &:hover {
          background-color: var(--main-color);
          color: var(--badge-text);
        }

        @media (max-width: 768px) {
          display: none;
        }
      }
      .hint-pop-enter-active,
      .hint-pop-leave-active {
        transition:
          opacity 0.25s ease,
          transform 0.25s ease;
      }
      .hint-pop-enter-from,
      .hint-pop-leave-to {
        opacity: 0;
        transform: translate(8px, -50%);
      }
      .toolbox-trigger.active {
        background-color: var(--main-color);
        color: var(--badge-text);
        .iconfont {
          color: var(--badge-text);
        }
      }
      .to-top {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        background: transparent;
        padding: 0;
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
          pointer-events: none;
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
    border: none;
    background: transparent;
    color: var(--main-font-color);
    width: 34px;
    height: 34px;
    padding: 0;
    transition:
      background-color 0.25s,
      color 0.25s;
    border-radius: 50%;
    cursor: pointer;
    .iconfont {
      font-size: 1.1875rem;
      line-height: 1;
      transition:
        color 0.25s,
        opacity 0.25s;
    }
    &:hover {
      background-color: var(--main-color);
      color: var(--badge-text);
      .iconfont {
        color: var(--badge-text);
      }
    }
  }
}
</style>
