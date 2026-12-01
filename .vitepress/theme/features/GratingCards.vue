<!-- 衍射光栅结构色卡片悬停控制器（d sin θ = mλ, d ≈ 1.6 μm §4.7） -->
<template>
  <span class="grating-cards-sentinel" aria-hidden="true" />
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import { mainStore } from "@/store";
import { wavelengthToCSS } from "@/utils/optics";

const store = mainStore();
const CARD_SELECTOR = ".post-item, .paper-card, .reading-note-card";

let activeCard = null;
let rafId = null;
let pendingEvent = null;

const clearCard = (card) => {
  if (!card) return;
  card.style.setProperty("--grating-opacity", "0");
};

const applyGrating = () => {
  rafId = null;
  const e = pendingEvent;
  if (!e) return;

  const target = e.target instanceof Element ? e.target.closest(CARD_SELECTOR) : null;
  if (activeCard && activeCard !== target) {
    clearCard(activeCard);
  }
  activeCard = target;
  if (!target) return;

  const rect = target.getBoundingClientRect();
  const gx = e.clientX - rect.left;
  const gy = e.clientY - rect.top;

  // Angle theta relative to card center -> grating equation lambda = d * sin(theta), d = 1600 nm
  const nx = (gx - rect.width / 2) / Math.max(1, rect.width / 2);
  const ny = (gy - rect.height / 2) / Math.max(1, rect.height / 2);
  const sinTheta = Math.max(-1, Math.min(1, nx * 0.65 + ny * 0.35));
  // Map |d * sin(theta)| into first-order visible spectrum 390-690 nm
  const lam1 = 390 + ((sinTheta + 1) * 0.5) * 300;
  const lam2 = 390 + ((((sinTheta + 1) * 0.5) + 0.22) % 1) * 300;

  const intensity = Number(store.decorIntensity ?? 0.6);
  const isAcademicCard = target.classList.contains("paper-card");
  // Keep academic paper cards slightly more restrained than blog cards (§4.7)
  const op = Math.min(0.95, (isAcademicCard ? 0.55 : 0.82) * Math.max(0.45, intensity));

  target.style.setProperty("--gx", `${gx.toFixed(1)}px`);
  target.style.setProperty("--gy", `${gy.toFixed(1)}px`);
  target.style.setProperty("--lam-color", wavelengthToCSS(lam1, 0.72));
  target.style.setProperty("--lam-color-2", wavelengthToCSS(lam2, 0.35));
  target.style.setProperty("--grating-opacity", op.toFixed(2));
};

const onPointerMove = (e) => {
  if (e.pointerType === "touch") return;
  pendingEvent = e;
  if (rafId === null) {
    rafId = requestAnimationFrame(applyGrating);
  }
};

const onPointerLeave = () => {
  if (activeCard) {
    clearCard(activeCard);
    activeCard = null;
  }
};

onMounted(() => {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  if (rafId !== null) cancelAnimationFrame(rafId);
  if (activeCard) clearCard(activeCard);
});
</script>

<style scoped>
.grating-cards-sentinel {
  display: none;
}
</style>
