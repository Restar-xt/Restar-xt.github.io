<!-- 全局键盘快捷键监听与快捷键说明弹窗 -->
<template>
  <Modal
    :show="store.shortcutsShow"
    :title="t('features.shortcuts.name')"
    :maxWidth="460"
    @mask-click="store.shortcutsShow = false"
    @modal-close="store.shortcutsShow = false"
  >
    <div class="shortcuts-list">
      <div v-for="row in shortcutRows" :key="row.key" class="shortcut-row">
        <span class="shortcut-label">{{ t(row.labelKey) }}</span>
        <span class="shortcut-keys">
          <kbd v-for="k in row.keys" :key="k">{{ k }}</kbd>
        </span>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from "vue";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { useSiteArea } from "@/composables/useSiteArea";

const store = mainStore();
const router = useRouter();
const { theme, page } = useData();
const { t, isEn } = useI18n();
const { isPostPage } = useSiteArea();

const shortcutRows = [
  { key: "search", keys: ["Ctrl", "K"], labelKey: "toolbox.scSearch" },
  { key: "reading", keys: ["R"], labelKey: "toolbox.scReading" },
  { key: "theme", keys: ["T"], labelKey: "toolbox.scTheme" },
  { key: "home", keys: ["G", "H"], labelKey: "toolbox.scHome" },
  { key: "prev", keys: ["["], labelKey: "toolbox.scPrevPost" },
  { key: "next", keys: ["]"], labelKey: "toolbox.scNextPost" },
  { key: "help", keys: ["?"], labelKey: "toolbox.scHelp" },
];

let pendingG = false;
let gTimer = null;

const isEditableTarget = (el) => {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
};

const navigateNeighborPost = (delta) => {
  if (!isPostPage.value) return;
  const list = theme.value.postData || [];
  const rel = page.value.relativePath || "";
  const idx = list.findIndex((p) => rel.endsWith(p.regularPath.replace(/^\//, "") + ".md") || p.regularPath === decodeURIComponent(window.location.pathname).replace(/\.html$/, ""));
  if (idx === -1) return;
  const next = list[idx + delta];
  if (next?.regularPath) router.go(next.regularPath);
};

const onKeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isEditableTarget(e.target)) return;

  const key = e.key;
  if (pendingG) {
    pendingG = false;
    clearTimeout(gTimer);
    if (key.toLowerCase() === "h") {
      e.preventDefault();
      router.go(isEn.value ? "/" : "/zh/");
      return;
    }
  }

  if (key === "?") {
    e.preventDefault();
    store.shortcutsShow = !store.shortcutsShow;
  } else if (key.toLowerCase() === "r" && isPostPage.value) {
    e.preventDefault();
    store.toggleFeature("readingMode");
  } else if (key.toLowerCase() === "t") {
    e.preventDefault();
    store.toggleThemeLightDark();
  } else if (key.toLowerCase() === "g") {
    pendingG = true;
    clearTimeout(gTimer);
    gTimer = setTimeout(() => {
      pendingG = false;
    }, 800);
  } else if (key === "[") {
    navigateNeighborPost(-1);
  } else if (key === "]") {
    navigateNeighborPost(1);
  }
};

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  clearTimeout(gTimer);
  window.removeEventListener("keydown", onKeydown);
});
</script>

<style lang="scss" scoped>
.shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shortcut-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 8px;
  background-color: var(--main-card-second-background);

  .shortcut-label {
    font-size: 0.88rem;
    color: var(--main-font-color);
  }

  .shortcut-keys {
    display: inline-flex;
    align-items: center;
    gap: 4px;

    kbd {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 6px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-background);
      color: var(--main-color);
      box-shadow: 0 1px 0 var(--main-card-border);
    }
  }
}
</style>
