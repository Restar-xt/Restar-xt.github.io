---
title: 正在重定向
---

<script setup>
import { onMounted } from "vue";
import { useData, useRouter } from "vitepress";

const { params } = useData();
const router = useRouter();
onMounted(() => {
  const num = Number(params.value?.num);
  router.go(num > 1 ? `/blog/page/${num}` : "/blog");
});
</script>
