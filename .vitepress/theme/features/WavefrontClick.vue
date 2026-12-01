<!-- 惠更斯波前点击特效（2–3 圈同心子波扩散，650ms 自动清理） -->
<template>
  <Teleport to="body">
    <div ref="layerRef" class="wavefront-layer" aria-hidden="true" />
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";

const layerRef = ref(null);
const timers = new Set();

const onPointerDown = (e) => {
  if (document.visibilityState === "hidden") return;
  if (e.button !== 0) return;
  const host = layerRef.value;
  if (!host) return;

  const group = document.createElement("div");
  group.className = "wf-burst";
  group.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;

  for (let i = 0; i < 3; i++) {
    const ring = document.createElement("span");
    ring.className = "wf-ring";
    ring.style.animationDelay = `${i * 90}ms`;
    group.appendChild(ring);
  }

  host.appendChild(group);
  const tid = setTimeout(() => {
    group.remove();
    timers.delete(tid);
  }, 750);
  timers.add(tid);
};

onMounted(() => {
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onPointerDown);
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
  if (layerRef.value) layerRef.value.innerHTML = "";
});
</script>

<style lang="scss">
.wavefront-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 950;
  overflow: hidden;

  .wf-burst {
    position: fixed;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
  }

  .wf-ring {
    position: absolute;
    top: 0;
    left: 0;
    width: 14px;
    height: 14px;
    margin: -7px 0 0 -7px;
    border-radius: 50%;
    border: 1.5px solid var(--main-color);
    opacity: 0;
    animation: wf-expand 0.56s cubic-bezier(0.22, 0.61, 0.36, 1) forwards;
  }
}

@keyframes wf-expand {
  0% {
    opacity: 0.65;
    transform: scale(0.4);
  }
  100% {
    opacity: 0;
    transform: scale(5.4);
  }
}
</style>
