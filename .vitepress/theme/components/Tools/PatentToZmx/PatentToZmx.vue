<!-- 专利镜头数据 -> ZMX 主组件 -->
<template>
  <div class="patent-zmx-app">
    <!-- 顶部栏 -->
    <header class="tool-header s-card">
      <div class="head-left">
        <a :href="isEn ? '/tools' : '/zh/tools'" class="back-link" @click.prevent="router.go(isEn ? '/tools' : '/zh/tools')">
          {{ t("tools.backToHub") }}
        </a>
        <h1 class="tool-h1">{{ isEn ? "Patent Lens → ZMX Converter" : "专利镜头数据 → ZMX 转换工具" }}</h1>
      </div>
      <div class="head-right">
        <span class="privacy-badge">🔒 {{ t("tools.privacyBadge") }}</span>
        <button v-if="system.surfaces.length" type="button" class="reset-btn" @click="resetWorkspace">
          {{ isEn ? "Reset" : "重置工作区" }}
        </button>
      </div>
    </header>

    <!-- 步骤导航条 -->
    <nav class="step-bar" aria-label="Workflow steps">
      <button
        v-for="st in steps"
        :key="st.id"
        type="button"
        :disabled="st.id > 1 && !system.surfaces.length"
        :class="['step-btn', { active: activeStep === st.id, done: st.id < activeStep && system.surfaces.length }]"
        @click="activeStep = st.id"
      >
        {{ t(st.labelKey) }}
      </button>
    </nav>

    <!-- 步骤 1: 输入与解析 -->
    <InputPanel
      v-show="activeStep === 1"
      v-model:rawText="rawText"
      @parse-text="handleParseText"
      @import-system="handleImportSystem"
      @ocr-meta="ocrMeta = $event"
    />

    <!-- 步骤 2: 表格校对 -->
    <SurfaceTable
      v-if="activeStep === 2 && system.surfaces.length"
      v-model:system="system"
      :parse-warnings="parseWarnings"
      :source-lines="sourceLines"
      :surface-lines="surfaceLines"
      :ocr-meta="ocrMeta"
    />

    <!-- 步骤 3: 近轴校验与 2D 截面 -->
    <CheckPanel
      v-if="activeStep === 3 && system.surfaces.length"
      v-model:system="system"
    />

    <!-- 步骤 4: 导出 ZMX -->
    <ExportPanel
      v-if="activeStep === 4 && system.surfaces.length"
      :system="system"
    />

    <!-- 底部步进按钮 -->
    <div v-if="system.surfaces.length && activeStep > 1" class="step-footer">
      <button type="button" class="nav-step-btn" @click="activeStep -= 1">
        ← {{ isEn ? "Previous Step" : "上一步" }}
      </button>
      <button v-if="activeStep < 4" type="button" class="nav-step-btn primary" @click="activeStep += 1">
        {{ isEn ? "Next Step" : "下一步" }} →
      </button>
    </div>

    <!-- 免责与合规说明 (§10) -->
    <footer class="disclaimer-box s-card">
      <strong>{{ t("tools.disclaimerTitle") }}</strong>
      <ul>
        <li>{{ t("tools.disclaimer1") }}</li>
        <li>{{ t("tools.disclaimer2") }}</li>
        <li>{{ t("tools.disclaimer3") }}</li>
        <li>{{ t("tools.disclaimer4") }}</li>
      </ul>
    </footer>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from "vue";
import { useI18n } from "@/i18n";
import { createLensSystem, deserializeLens, serializeLens } from "@/tools-core/lens/schema.mjs";
import { parseLensText } from "@/tools-core/lens/parse.mjs";
import { decodeSharePayload } from "@/tools-core/export/json.mjs";
import InputPanel from "./InputPanel.vue";
import SurfaceTable from "./SurfaceTable.vue";
import CheckPanel from "./CheckPanel.vue";
import ExportPanel from "./ExportPanel.vue";

const STORAGE_KEY = "starbling:patent-to-zmx:v1";

const router = useRouter();
const { t, isEn } = useI18n();

const activeStep = ref(1);
const rawText = ref("");
const system = ref(createLensSystem());
const parseWarnings = ref([]);
const sourceLines = ref([]);
const surfaceLines = ref([]);
const ocrMeta = ref(null);

const steps = [
  { id: 1, labelKey: "tools.step1" },
  { id: 2, labelKey: "tools.step2" },
  { id: 3, labelKey: "tools.step3" },
  { id: 4, labelKey: "tools.step4" },
];

const handleParseText = () => {
  const res = parseLensText(rawText.value);
  system.value = res.system;
  parseWarnings.value = res.warnings;
  sourceLines.value = res.sourceLines;
  surfaceLines.value = res.surfaceLines;
  if (res.system.surfaces.length) {
    activeStep.value = 2;
  } else if (typeof $message !== "undefined") {
    $message.warning(res.warnings[0]?.msg || "No surface table recognized.");
  }
};

const handleImportSystem = (res) => {
  system.value = res.system;
  parseWarnings.value = res.warnings || [];
  sourceLines.value = [];
  surfaceLines.value = [];
  if (res.system.surfaces.length) {
    activeStep.value = 2;
  }
};

const resetWorkspace = () => {
  rawText.value = "";
  system.value = createLensSystem();
  parseWarnings.value = [];
  sourceLines.value = [];
  surfaceLines.value = [];
  ocrMeta.value = null;
  activeStep.value = 1;
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (window.location.hash.startsWith("#lens=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  } catch {
    // ignore
  }
};

// 持久化到 localStorage
watch(
  [system, rawText],
  () => {
    if (typeof window === "undefined") return;
    try {
      const payload = {
        rawText: rawText.value,
        systemJson: serializeLens(system.value),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  },
  { deep: true },
);

onMounted(() => {
  try {
    // 1. 优先恢复 URL #lens=... 分享链接
    if (window.location.hash.startsWith("#lens=")) {
      const encoded = window.location.hash.slice("#lens=".length);
      const restored = decodeSharePayload(encoded);
      if (restored?.surfaces?.length) {
        system.value = restored;
        activeStep.value = 3;
        return;
      }
    }
    // 2. 否则从 localStorage 恢复上次编辑状态
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.rawText) rawText.value = parsed.rawText;
      if (parsed.systemJson) {
        const restored = deserializeLens(parsed.systemJson);
        if (restored?.surfaces?.length) {
          system.value = restored;
          activeStep.value = 2;
        }
      }
    }
  } catch {
    // ignore corrupted cache
  }
});
</script>

<style lang="scss" scoped>
.patent-zmx-app {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.5rem 0 2.5rem;
}

.tool-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 1rem 1.35rem;
  cursor: default;
}

.head-left {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.back-link {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--main-color);
}

.tool-h1 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--main-font-color);
}

.head-right {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.privacy-badge {
  font-size: 0.76rem;
  font-weight: 600;
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background: var(--main-success-color-gray);
  color: var(--main-success-color);
}

.reset-btn {
  padding: 0.3rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-second-color);
  font-size: 0.8rem;
  cursor: pointer;
  &:hover {
    border-color: var(--main-error-color);
    color: var(--main-error-color);
  }
}

.step-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.55rem;
  @media (max-width: 720px) {
    grid-template-columns: repeat(2, 1fr);
  }
}

.step-btn {
  padding: 0.65rem 0.8rem;
  border-radius: 12px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-background);
  color: var(--main-font-second-color);
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
  transition: all 0.2s;

  &.done {
    border-color: var(--main-success-color);
    color: var(--main-success-color);
  }
  &.active {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
    box-shadow: 0 4px 12px var(--main-color-bg);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.step-footer {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.nav-step-btn {
  padding: 0.55rem 1.2rem;
  border-radius: 10px;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-background);
  color: var(--main-font-color);
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  &.primary {
    background: var(--main-color);
    border-color: var(--main-color);
    color: #fff;
    margin-left: auto;
  }
}

.disclaimer-box {
  margin-top: 0.5rem;
  padding: 0.95rem 1.25rem;
  cursor: default;
  font-size: 0.8rem;
  color: var(--main-font-second-color);
  strong {
    display: block;
    margin-bottom: 0.35rem;
    color: var(--main-font-color);
  }
  ul {
    margin: 0;
    padding-left: 1.2rem;
    line-height: 1.6;
  }
}
</style>
