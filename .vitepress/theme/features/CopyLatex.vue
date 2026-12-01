<!-- 点击公式复制 LaTeX 源码 -->
<template><span v-if="false" /></template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import { useI18n } from "@/i18n";
import { copyText } from "@/utils/helper";

const { t, isEn } = useI18n();

const onClick = async (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  const formulaEl = target.closest("[data-tex]");
  if (!formulaEl) return;
  const tex = formulaEl.getAttribute("data-tex");
  if (!tex) return;
  e.preventDefault();
  e.stopPropagation();
  await copyText(tex, isEn.value);
  if (typeof $message !== "undefined") {
    $message.success(t("toolbox.latexCopied"), { duration: 1600 });
  }
};

onMounted(() => {
  document.documentElement.classList.add("copy-latex-enabled");
  document.addEventListener("click", onClick);
});

onBeforeUnmount(() => {
  document.documentElement.classList.remove("copy-latex-enabled");
  document.removeEventListener("click", onClick);
});
</script>
