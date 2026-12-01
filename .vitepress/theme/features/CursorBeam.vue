<!-- 暗色模式光束光标（柔和径向聚光灯，触屏自动禁用） -->
<template>
  <Teleport to="body">
    <div
      v-show="visible && store.themeValue === 'dark'"
      ref="beamRef"
      class="cursor-beam"
      aria-hidden="true"
    />
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { mainStore } from "@/store";

const store = mainStore();
const beamRef = ref(null);
const visible = ref(false);

let rafId = null;
let targetX = -999;
let targetY = -999;
let dirty = false;

const render = () => {
  rafId = null;
  if (!dirty || document.visibilityState === "hidden") return;
  dirty = false;
  if (beamRef.value) {
    beamRef.value.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
  }
};

const onPointerMove = (e) => {
  if (e.pointerType === "touch") return;
  if (document.visibilityState === "hidden") return;
  targetX = e.clientX;
  targetY = e.clientY;
  visible.value = true;
  if (!dirty) {
    dirty = true;
    rafId = requestAnimationFrame(render);
  }
};

const onPointerLeave = () => {
  visible.value = false;
};

onMounted(() => {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  if (rafId !== null) cancelAnimationFrame(rafId);
});
</script>

<style lang="scss" scoped>
.cursor-beam {
  position: fixed;
  top: -210px;
  left: -210px;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  pointer-events: none;
  z-index: 940;
  will-change: transform;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--main-color) 16%, transparent) 0%,
    color-mix(in srgb, var(--accent-color) 6%, transparent) 38%,
    transparent 70%
  );
}
</style>
