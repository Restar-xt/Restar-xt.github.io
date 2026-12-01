<!-- 弹窗组件 -->
<template>
  <Teleport to="body">
    <Transition name="fade" mode="out-in">
      <div v-if="show" class="modal">
        <div class="modal-mask" @click.stop="maskClick" />
        <div
          ref="modalMainRef"
          :style="{
            maxWidth: typeof maxWidth === 'string' ? maxWidth : `${maxWidth}px`,
          }"
          class="modal-main s-card"
          role="dialog"
          aria-modal="true"
          :aria-label="title || 'Dialog'"
          tabindex="-1"
          @click.stop
        >
          <!-- 标题 -->
          <div v-if="title" class="title">
            <div class="title-left">
              <i v-if="titleIcon" :class="`iconfont icon-${titleIcon}`" aria-hidden="true"></i>
              <span class="title-text">{{ title }}</span>
            </div>
            <!-- 关闭按钮 -->
            <button
              v-if="showClose"
              type="button"
              class="close-btn"
              aria-label="Close"
              @click="modalClose"
            >
              <i class="iconfont icon-close" aria-hidden="true" />
            </button>
          </div>
          <!-- 弹窗内容 -->
          <div class="modal-content" :style="{ '--height': maxHeight + 'vh' }">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, toRef, watch, onBeforeUnmount } from "vue";
import { useOverlay } from "@/composables/useOverlay";

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: "",
  },
  titleIcon: {
    type: String,
    default: "",
  },
  showClose: {
    type: Boolean,
    default: true,
  },
  maxWidth: {
    type: [Number, String],
    default: 800,
  },
  maxHeight: {
    type: Number,
    default: 80,
  },
});

const emit = defineEmits(["mask-click", "modal-close"]);

const modalMainRef = ref(null);
const showRef = toRef(props, "show");

const maskClick = () => emit("mask-click");
const modalClose = () => emit("modal-close");

useOverlay(showRef, modalMainRef, modalClose, { trapFocus: true, restoreFocus: true });

watch(
  () => props.show,
  (val) => {
    if (typeof document !== "undefined") {
      document.body.style.overflowY = val ? "hidden" : "";
    }
  },
);

onBeforeUnmount(() => {
  if (props.show && typeof document !== "undefined") {
    document.body.style.overflowY = "";
  }
});
</script>

<style lang="scss" scoped>
.modal {
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100vw;
  height: 100vh;
  z-index: 2000;
  .modal-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    background-color: var(--main-mask-background);
  }
  .modal-main {
    position: absolute;
    padding: 0;
    animation: fade-up 0.35s forwards;
    width: calc(100% - 40px);
    overflow: hidden;
    cursor: default;
    &:focus {
      outline: none;
    }
    .title {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      font-size: 1.125rem;
      padding: 16px 20px;
      height: 60px;
      background-color: var(--main-card-background);
      border-bottom: 1px solid var(--main-card-border);
      .title-left {
        display: flex;
        align-items: center;
        min-width: 0;
        .iconfont {
          font-size: 1.25rem;
          margin-right: 8px;
        }
        .title-text {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }
      .close-btn {
        border: none;
        background: transparent;
        color: var(--main-font-color);
        font-size: 1rem;
        border-radius: 8px;
        padding: 6px 8px;
        transition: background-color 0.2s;
        cursor: pointer;
        flex-shrink: 0;
        &:hover {
          background-color: var(--main-card-border);
        }
      }
    }
    .modal-content {
      max-height: calc(var(--height) - 46px);
      padding: 20px;
      overflow: auto;
    }
  }
}
</style>
