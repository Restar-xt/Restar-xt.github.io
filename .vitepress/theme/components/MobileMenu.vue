<template>
  <Teleport to="body">
    <!-- 移动端菜单 -->
    <Transition name="fade" mode="out-in">
      <div v-show="store.mobileMenuShow" class="mobile-menu">
        <!-- 背景遮罩 -->
        <div class="menu-mask" @click="closeMenu" />
        <Transition name="toLeft" mode="out-in">
          <div
            v-show="store.mobileMenuShow"
            ref="drawerRef"
            class="menu-content s-card"
            role="dialog"
            :aria-label="t('nav.openMenu')"
            tabindex="-1"
          >
            <div class="drawer-top">
              <LangSwitch />
              <!-- 关闭按钮 -->
              <button
                type="button"
                class="close-control"
                :aria-label="t('toolbox.close')"
                @click="closeMenu"
              >
                <i class="iconfont icon-close" aria-hidden="true"></i>
              </button>
            </div>
            <!-- 菜单 -->
            <div class="menu-list">
              <div v-for="(item, index) in theme.nav" :key="index" class="menu-item">
                <!-- 直接链接项 -->
                <a
                  v-if="item.link && !item.items"
                  :href="item.link"
                  class="link-single-btn"
                  @click.prevent="pageJump(item.link)"
                >
                  <span class="name">{{ item.text }}</span>
                </a>
                <!-- 带子菜单的分组 -->
                <template v-else>
                  <span class="link-title">{{ item.text }}</span>
                  <div v-if="item.items" class="link-child">
                    <a
                      v-for="(child, childIndex) in item.items"
                      :key="childIndex"
                      :href="child.link"
                      class="link-child-btn"
                      @click.prevent="pageJump(child.link)"
                    >
                      <i v-if="child.icon" :class="`iconfont icon-${child.icon}`" aria-hidden="true" />
                      <span class="name">{{ child.text }}</span>
                    </a>
                  </div>
                </template>
              </div>
            </div>
            <hr />
            <!-- 标签 -->
            <div class="tags-list menu-item">
              <span class="link-title">{{ t("nav.tags") }}</span>
              <div class="link-child">
                <a
                  v-for="(item, tag, index) in theme.tagsData"
                  :key="index"
                  :href="`/pages/tags/${tag}`"
                  class="link-child-btn"
                  @click.prevent="pageJump(`/pages/tags/${tag}`)"
                >
                  <span class="name">{{ tag }}</span>
                  <sup class="num">{{ item.count }}</sup>
                </a>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { useOverlay } from "@/composables/useOverlay";

const store = mainStore();
const { mobileMenuShow } = storeToRefs(store);
const router = useRouter();
const { theme } = useData();
const { t } = useI18n();

const drawerRef = ref(null);

const closeMenu = () => {
  if (store.mobileMenuShow) store.changeShowStatus("mobileMenuShow");
};

useOverlay(mobileMenuShow, drawerRef, closeMenu, { trapFocus: true, restoreFocus: true });

const pageJump = (url) => {
  if (!url) return false;
  closeMenu();
  router.go(url);
};
</script>

<style lang="scss" scoped>
.mobile-menu {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 3000;
  .menu-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    background-color: var(--main-mask-background);
  }
  .menu-content {
    position: absolute;
    top: 0;
    right: 0;
    height: 100%;
    width: 100%;
    max-width: 300px;
    border-radius: 12px 0 0 12px;
    padding: 20px;
    overflow: auto;
    &:focus {
      outline: none;
    }
    .drawer-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .close-control {
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      width: 35px;
      height: 35px;
      padding: 0;
      transition:
        background-color 0.3s,
        opacity 0.3s;
      border-radius: 50%;
      cursor: pointer;
      .iconfont {
        font-size: 18px;
        line-height: 1;
        color: var(--main-font-second-color);
        transition:
          color 0.3s,
          opacity 0.3s;
      }
      &:hover {
        background-color: var(--main-color);
        .iconfont {
          color: var(--badge-text);
        }
      }
    }
    .menu-list {
      margin-bottom: 20px;
      &:last-child {
        margin-bottom: 0;
      }
    }
    .menu-item {
      margin-bottom: 12px;
      .link-single-btn {
        display: flex;
        align-items: center;
        border-radius: 10px;
        padding: 11px 14px;
        font-size: 15px;
        font-weight: 600;
        background-color: var(--main-card-second-background);
        border: 1px solid var(--main-card-border);
        cursor: pointer;
        transition:
          color 0.2s,
          border-color 0.2s;
        &:hover {
          color: var(--main-color);
          border-color: var(--main-color);
        }
      }
      .link-title {
        font-size: 14px;
        margin-bottom: 10px;
        display: inline-block;
        color: var(--main-font-second-color);
      }
      .link-child {
        display: grid;
        gap: 10px;
        grid-template-columns: 1fr 1fr;
        .link-child-btn {
          display: flex;
          flex-direction: row;
          justify-content: flex-start;
          align-items: center;
          border-radius: 8px;
          padding: 10px 12px;
          background-color: var(--main-card-background);
          border: 1px solid var(--main-card-border);
          box-shadow: 0 6px 12px -4px var(--main-border-shadow);
          font-size: 14px;
          cursor: pointer;
          .iconfont {
            margin-right: 6px;
            opacity: 0.6;
          }
          .name {
            max-width: 84px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .num {
            opacity: 0.5;
            font-size: 12px;
            margin-bottom: auto;
            margin-left: 4px;
          }
        }
      }
      &:last-child {
        margin-bottom: 0;
      }
    }
    hr {
      margin: 1rem 0;
      opacity: 0.4;
      border: 1px dashed var(--main-font-second-color);
    }
  }
}
</style>
