<!-- 顶部右侧工具箱面板（桌面端锚定下拉卡片，移动端底部抽屉） -->
<template>
  <Teleport to="body">
    <Transition name="toolbox-pop">
      <div
        v-if="store.toolboxShow"
        class="toolbox-layer"
        @click.self="closeToolbox"
      >
        <div
          ref="panelRef"
          class="toolbox-card s-card"
          role="dialog"
          :aria-label="t('toolbox.title')"
          tabindex="-1"
          @click.stop
        >
          <!-- 移动端拖拽条 -->
          <div class="sheet-handle" aria-hidden="true"><span /></div>

          <!-- 顶部标签栏与关闭按钮 -->
          <div class="toolbox-header">
            <div class="toolbox-tabs" role="tablist">
              <button
                v-for="tab in tabs"
                :key="tab.id"
                type="button"
                role="tab"
                :aria-selected="activeTab === tab.id"
                :class="['tab-btn', { active: activeTab === tab.id }]"
                @click="activeTab = tab.id"
              >
                {{ t(tab.labelKey) }}
              </button>
            </div>
            <button
              type="button"
              class="close-btn"
              :title="t('toolbox.close')"
              :aria-label="t('toolbox.close')"
              @click="closeToolbox"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- 主体内容区 -->
          <div class="toolbox-body">
            <!-- Tab 1: 外观（原 Settings 合并） -->
            <div v-show="activeTab === 'appearance'" class="tab-panel" role="tabpanel">
              <!-- 主题模式 -->
              <div class="setting-row">
                <span class="row-label">{{ t("toolbox.themeMode") }}</span>
                <div class="seg-group">
                  <button
                    v-for="mode in ['auto', 'light', 'dark']"
                    :key="mode"
                    type="button"
                    :class="['seg-btn', { active: themeType === mode }]"
                    @click="handleSelectTheme(mode, $event)"
                  >
                    {{ t(`toolbox.theme_${mode}`) }}
                  </button>
                </div>
              </div>

              <!-- 字体 -->
              <div class="setting-row">
                <span class="row-label">{{ t("settings.siteFont") }}</span>
                <div class="seg-group">
                  <button
                    type="button"
                    :class="['seg-btn', { active: fontFamily === 'hmos' }]"
                    @click="fontFamily = 'hmos'"
                  >
                    {{ t("settings.fontHmos") }}
                  </button>
                  <button
                    type="button"
                    :class="['seg-btn', { active: fontFamily === 'lxgw' }]"
                    @click="fontFamily = 'lxgw'"
                  >
                    {{ t("settings.fontLxgw") }}
                  </button>
                </div>
              </div>

              <!-- 字号 -->
              <div class="setting-row">
                <span class="row-label">{{ t("settings.fontSize") }}</span>
                <div class="stepper">
                  <button
                    type="button"
                    class="step-btn"
                    :disabled="fontSize <= 14"
                    :aria-label="t('toolbox.decreaseFont')"
                    @click="store.changeFontSize(false)"
                  >
                    −
                  </button>
                  <span class="step-val">{{ fontSize }}px</span>
                  <button
                    type="button"
                    class="step-btn"
                    :disabled="fontSize >= 20"
                    :aria-label="t('toolbox.increaseFont')"
                    @click="store.changeFontSize(true)"
                  >
                    +
                  </button>
                </div>
              </div>

              <!-- 博客区域专属设置（仅博客区域显示，修复 D2） -->
              <template v-if="isBlogArea">
                <div class="section-divider">{{ t("toolbox.blogSection") }}</div>

                <!-- 背景样式 -->
                <div class="setting-row">
                  <span class="row-label">{{ t("settings.siteBackground") }}</span>
                  <div class="seg-group">
                    <button
                      type="button"
                      :class="['seg-btn', { active: backgroundType === 'close' }]"
                      @click="backgroundType = 'close'"
                    >
                      {{ t("settings.bgClose") }}
                    </button>
                    <button
                      type="button"
                      :class="['seg-btn', { active: backgroundType === 'patterns' }]"
                      @click="backgroundType = 'patterns'"
                    >
                      {{ t("settings.bgPatterns") }}
                    </button>
                    <button
                      type="button"
                      :class="['seg-btn', { active: backgroundType === 'image' }]"
                      @click="backgroundType = 'image'"
                    >
                      {{ t("settings.bgImage") }}
                    </button>
                  </div>
                </div>

                <!-- 精选光学壁纸 + 自定义 URL（修复 D4） -->
                <div v-if="backgroundType === 'image'" class="wallpaper-picker">
                  <div class="preset-grid">
                    <button
                      v-for="preset in WALLPAPER_PRESETS"
                      :key="preset.id"
                      type="button"
                      :class="['preset-thumb', { active: backgroundUrl === preset.url }]"
                      :title="t(preset.labelKey)"
                      @click="backgroundUrl = preset.url"
                    >
                      <img :src="preset.url" :alt="t(preset.labelKey)" loading="lazy" />
                      <span class="preset-name">{{ t(preset.labelKey) }}</span>
                    </button>
                  </div>
                  <div class="custom-url-row">
                    <input
                      v-model.lazy="backgroundUrl"
                      type="url"
                      class="url-input"
                      :placeholder="t('settings.bgUrlTip')"
                      :aria-label="t('settings.bgUrl')"
                    />
                  </div>
                </div>

                <!-- Banner 高度 -->
                <div class="setting-row">
                  <span class="row-label">{{ t("settings.bannerHeight") }}</span>
                  <div class="seg-group">
                    <button
                      type="button"
                      :class="['seg-btn', { active: bannerType === 'half' }]"
                      @click="bannerType = 'half'"
                    >
                      {{ t("settings.bannerHalf") }}
                    </button>
                    <button
                      type="button"
                      :class="['seg-btn', { active: bannerType === 'full' }]"
                      @click="bannerType = 'full'"
                    >
                      {{ t("settings.bannerFull") }}
                    </button>
                  </div>
                </div>

                <!-- 下一篇卡片位置 -->
                <div class="setting-row">
                  <span class="row-label">{{ t("settings.extraInfoPos") }}</span>
                  <div class="seg-group">
                    <button
                      type="button"
                      :class="['seg-btn', { active: infoPosition === 'normal' }]"
                      @click="infoPosition = 'normal'"
                    >
                      {{ t("settings.posNormal") }}
                    </button>
                    <button
                      type="button"
                      :class="['seg-btn', { active: infoPosition === 'fixed' }]"
                      @click="infoPosition = 'fixed'"
                    >
                      {{ t("settings.posFixed") }}
                    </button>
                  </div>
                </div>
              </template>
            </div>

            <!-- Tab 2: 实用工具 -->
            <div v-show="activeTab === 'tools'" class="tab-panel" role="tabpanel">
              <!-- 可开关工具列表 -->
              <div class="feature-list">
                <div
                  v-for="item in toolFeatures"
                  :key="item.id"
                  :class="['feature-row', { dimmed: !inScope(item.scope) }]"
                >
                  <div class="feature-info">
                    <div class="feature-title-line">
                      <span class="feature-name">{{ t(`${item.i18n}.name`) }}</span>
                      <kbd v-if="item.shortcut" class="kbd-badge">{{ item.shortcut }}</kbd>
                      <span v-if="!inScope(item.scope)" class="scope-tag">
                        {{ t(`toolbox.scope_${item.scope}`) }}
                      </span>
                    </div>
                    <p class="feature-desc">{{ t(`${item.i18n}.desc`) }}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    :aria-checked="Boolean(store.features[item.id])"
                    :aria-label="t(`${item.i18n}.name`)"
                    :class="['switch-btn', { on: Boolean(store.features[item.id]) }]"
                    @click="store.toggleFeature(item.id)"
                  >
                    <span class="switch-thumb" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Tab 3: 光学装饰 -->
            <div v-show="activeTab === 'decor'" class="tab-panel" role="tabpanel">
              <p v-if="motionBlocked" class="motion-notice">
                {{ t("toolbox.motionReducedHint") }}
              </p>

              <!-- 场景预设（2×2 卡片 + 悬停动态预览缩略图 §3.3 / §5） -->
              <div class="decor-block">
                <div class="block-head">{{ t("toolbox.sceneLabel") }}</div>
                <div class="scene-grid">
                  <button
                    v-for="scene in DECOR_SCENES"
                    :key="scene.id"
                    type="button"
                    :class="['scene-card', { active: store.decorScene === scene.id }]"
                    @click="store.applyDecorScene(scene.id)"
                    @pointerenter="hoveredScene = scene.id"
                    @pointerleave="hoveredScene = null"
                  >
                    <ScenePreviewCanvas
                      :scene="scene.id"
                      :playing="hoveredScene === scene.id && !motionBlocked"
                      :wavelength="wavelength"
                      :is-dark="store.themeValue === 'dark'"
                    />
                    <div class="scene-meta">
                      <span class="scene-title">{{ scene.icon }} {{ t(scene.labelKey) }}</span>
                      <span class="scene-desc">{{ t(scene.descKey) }}</span>
                    </div>
                  </button>
                </div>
              </div>

              <!-- 全局强度与波长 λ 滑杆 -->
              <div class="decor-sliders">
                <div class="slider-row">
                  <div class="slider-head">
                    <span class="slider-label">{{ t("toolbox.decorIntensity") }}</span>
                    <span class="slider-val">{{ Math.round(decorIntensity * 100) }}%</span>
                  </div>
                  <input
                    type="range"
                    class="decor-range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    :value="decorIntensity"
                    :aria-label="t('toolbox.decorIntensity')"
                    @input="store.setDecorIntensity(Number($event.target.value))"
                  />
                </div>

                <div class="slider-row">
                  <div class="slider-head">
                    <span class="slider-label">{{ t("toolbox.decorWavelength") }}</span>
                    <span class="slider-val wavelength-val">
                      <span>{{ wavelength }} nm</span>
                      <span
                        class="lam-swatch"
                        :style="{ backgroundColor: wavelengthColor }"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                  <input
                    type="range"
                    class="decor-range spectrum-range"
                    min="400"
                    max="700"
                    step="2"
                    :value="wavelength"
                    :style="{ background: spectrumTrack }"
                    :aria-label="t('toolbox.decorWavelength')"
                    @input="store.setDecorParam('wavelength', Number($event.target.value))"
                  />
                </div>
              </div>

              <!-- 单项装饰开关 + 参数控制 + ⓘ 原理卡片 -->
              <div class="section-divider">{{ t("toolbox.decorCustomList") }}</div>
              <div class="feature-list">
                <div
                  v-for="item in decorFeatures"
                  :key="item.id"
                  :class="['feature-card', { active: Boolean(store.features[item.id]) }]"
                >
                  <div class="feature-row-top">
                    <div class="feature-info">
                      <div class="feature-title-line">
                        <span class="feature-name">{{ t(`${item.i18n}.name`) }}</span>
                        <span v-if="item.motion" class="scope-tag">{{ t("toolbox.motionTag") }}</span>
                      </div>
                      <p class="feature-desc">{{ t(`${item.i18n}.desc`) }}</p>
                    </div>
                    <div class="feature-controls">
                      <button
                        v-if="item.theory"
                        type="button"
                        :class="['theory-btn', { open: expandedTheory[item.id] }]"
                        :title="t('toolbox.theoryToggle')"
                        :aria-label="t('toolbox.theoryToggle')"
                        :aria-expanded="Boolean(expandedTheory[item.id])"
                        @click="toggleTheory(item.id)"
                      >
                        ⓘ
                      </button>
                      <button
                        type="button"
                        role="switch"
                        :aria-checked="Boolean(store.features[item.id])"
                        :aria-label="t(`${item.i18n}.name`)"
                        :class="['switch-btn', { on: Boolean(store.features[item.id]) }]"
                        @click="store.toggleFeature(item.id)"
                      >
                        <span class="switch-thumb" />
                      </button>
                    </div>
                  </div>

                  <!-- 牛顿环专属参数：白光/单色、疏密(1/R)、空气隙(e0)、尺寸 -->
                  <div
                    v-if="item.id === 'fringeBackground' && store.features.fringeBackground"
                    class="inline-params"
                  >
                    <div class="param-line">
                      <span class="param-label">{{ t("toolbox.newtonSource") }}</span>
                      <div class="seg-group compact">
                        <button
                          type="button"
                          :class="['seg-btn', { active: newtonMode === 'white' }]"
                          @click="store.setDecorParam('newtonMode', 'white')"
                        >
                          {{ t("toolbox.newtonWhite") }}
                        </button>
                        <button
                          type="button"
                          :class="['seg-btn', { active: newtonMode === 'mono' }]"
                          @click="store.setDecorParam('newtonMode', 'mono')"
                        >
                          {{ t("toolbox.newtonMono") }}
                        </button>
                      </div>
                    </div>
                    <div class="param-line">
                      <span class="param-label">{{ t("toolbox.newtonDensity") }} {{ newtonDensity.toFixed(1) }}</span>
                      <input
                        type="range"
                        class="decor-range mini"
                        min="1.6"
                        max="5.6"
                        step="0.2"
                        :value="newtonDensity"
                        :aria-label="t('toolbox.newtonDensity')"
                        @input="store.setDecorParam('newtonDensity', Number($event.target.value))"
                      />
                    </div>
                    <div class="param-line">
                      <span class="param-label">{{ t("toolbox.newtonGap") }} {{ newtonGap }} nm</span>
                      <input
                        type="range"
                        class="decor-range mini"
                        min="0"
                        max="350"
                        step="10"
                        :value="newtonGap"
                        :aria-label="t('toolbox.newtonGap')"
                        @input="store.setDecorParam('newtonGap', Number($event.target.value))"
                      />
                    </div>
                    <div class="param-line">
                      <span class="param-label">{{ t("toolbox.newtonSize") }} {{ newtonSize }}vh</span>
                      <input
                        type="range"
                        class="decor-range mini"
                        min="45"
                        max="95"
                        step="5"
                        :value="newtonSize"
                        :aria-label="t('toolbox.newtonSize')"
                        @input="store.setDecorParam('newtonSize', Number($event.target.value))"
                      />
                    </div>
                  </div>

                  <!-- ⓘ 原理展开卡片 -->
                  <div v-if="item.theory && expandedTheory[item.id]" class="theory-card">
                    <div v-if="item.formula" class="theory-formula">{{ item.formula }}</div>
                    <p class="theory-text">{{ t(item.theory) }}</p>
                    <button
                      v-if="item.theoryLink"
                      type="button"
                      class="theory-link"
                      @click="handleTheoryLink(item.theoryLink)"
                    >
                      {{ t(item.theoryLink.labelKey) }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 演示 5 秒按钮 -->
              <button
                type="button"
                :class="['demo-btn', { running: demoCountdown > 0 }]"
                :disabled="demoCountdown > 0"
                @click="startDemo5s"
              >
                {{
                  demoCountdown > 0
                    ? t("toolbox.demoRunning").replace("{s}", String(demoCountdown))
                    : t("toolbox.demo5s")
                }}
              </button>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <div class="toolbox-footer">
            <button
              type="button"
              class="footer-btn"
              @click="handleDisableDecorations"
            >
              {{ t("toolbox.disableAllDecor") }}
            </button>
            <button
              type="button"
              class="footer-btn danger"
              @click="handleResetAll"
            >
              {{ t("toolbox.resetAll") }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import { storeToRefs } from "pinia";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { useSiteArea } from "@/composables/useSiteArea";
import { useOverlay } from "@/composables/useOverlay";
import { FEATURES, DECOR_SCENES, WALLPAPER_PRESETS } from "@/features";
import { spectrumGradient, wavelengthToCSS, runIrisThemeTransition } from "@/utils/optics";
import ScenePreviewCanvas from "@/components/ScenePreviewCanvas.vue";

const router = useRouter();
const store = mainStore();
const { t } = useI18n();
const { isBlogArea, inScope } = useSiteArea();
const reduced = usePreferredReducedMotion();

const {
  themeType,
  fontFamily,
  fontSize,
  infoPosition,
  backgroundType,
  backgroundUrl,
  bannerType,
  toolboxShow,
  decorIntensity,
} = storeToRefs(store);

const panelRef = ref(null);
const activeTab = computed({
  get: () => store.toolboxTab || "appearance",
  set: (val) => {
    store.toolboxTab = val;
  },
});

const hoveredScene = ref(null);
const expandedTheory = reactive({});
const demoCountdown = ref(0);
let demoTimer = null;
let demoPrevIntensity = null;

const tabs = [
  { id: "appearance", labelKey: "toolbox.tabAppearance" },
  { id: "tools", labelKey: "toolbox.tabTools" },
  { id: "decor", labelKey: "toolbox.tabDecor" },
];

const toolFeatures = computed(() => FEATURES.filter((f) => f.group === "tools"));
const decorFeatures = computed(() => FEATURES.filter((f) => f.group === "decor"));
const motionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

const wavelength = computed(() => Number(store.decorParams?.wavelength ?? 532));
const newtonMode = computed(() => store.decorParams?.newtonMode || "white");
const newtonDensity = computed(() => Number(store.decorParams?.newtonDensity ?? 3.4));
const newtonGap = computed(() => Number(store.decorParams?.newtonGap ?? 0));
const newtonSize = computed(() => Number(store.decorParams?.newtonSize ?? 76));
const wavelengthColor = computed(() => wavelengthToCSS(wavelength.value, 1));
const spectrumTrack = spectrumGradient(90, 14);

const toggleTheory = (id) => {
  expandedTheory[id] = !expandedTheory[id];
};

const handleTheoryLink = (link) => {
  if (!link) return;
  closeToolbox();
  if (link.type === "action" && link.action === "opticsCalc") {
    store.changeShowStatus("opticsCalcShow");
  } else if (link.type === "route" && link.to) {
    router.go(link.to);
  }
};

const handleSelectTheme = (mode, event) => {
  const prevDark = store.themeValue === "dark";
  const nextDark =
    mode === "dark"
      ? true
      : mode === "light"
        ? false
        : typeof window !== "undefined" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches;

  if (prevDark !== nextDark) {
    runIrisThemeTransition(
      event,
      nextDark,
      () => store.setThemeType(mode),
      motionBlocked.value,
    );
  } else {
    store.setThemeType(mode);
  }
};

const startDemo5s = () => {
  if (demoCountdown.value > 0) return;
  if (!store.hasAnyDecor) {
    store.applyDecorScene("lab");
  }
  demoPrevIntensity = store.decorIntensity;
  store.setDecorIntensity(1.0);
  demoCountdown.value = 5;

  clearInterval(demoTimer);
  demoTimer = setInterval(() => {
    demoCountdown.value -= 1;
    if (demoCountdown.value <= 0) {
      clearInterval(demoTimer);
      demoTimer = null;
      if (demoPrevIntensity !== null) {
        store.setDecorIntensity(demoPrevIntensity);
        demoPrevIntensity = null;
      }
    }
  }, 1000);
};

const closeToolbox = () => {
  store.toggleToolbox(false);
};

// Shared Escape & focus management (fixes B4)
useOverlay(toolboxShow, panelRef, closeToolbox, { trapFocus: false, restoreFocus: true });

// Close on outside click (desktop has no full-screen blocking mask)
const onDocumentClick = (e) => {
  if (!store.toolboxShow) return;
  const target = e.target;
  if (!(target instanceof Node)) return;
  if (panelRef.value?.contains(target)) return;
  const trigger = document.getElementById("open-control");
  if (trigger?.contains(target)) return;
  closeToolbox();
};

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentClick);
  if (demoTimer) {
    clearInterval(demoTimer);
    demoTimer = null;
  }
});

const handleDisableDecorations = () => {
  store.disableDecorations();
  if (typeof $message !== "undefined") {
    $message.info(t("toolbox.decorDisabledMsg"), { duration: 1800 });
  }
};

const handleResetAll = () => {
  store.resetAllSettings();
  if (typeof $message !== "undefined") {
    $message.success(t("toolbox.resetDoneMsg"), { duration: 2000 });
  }
};
</script>

<style lang="scss" scoped>
.toolbox-layer {
  position: fixed;
  inset: 0;
  z-index: 1200;
  pointer-events: none;

  @media (max-width: 768px) {
    pointer-events: auto;
    background-color: var(--main-mask-background);
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
}

.toolbox-card {
  pointer-events: auto;
  position: fixed;
  top: 66px;
  right: max(1.25rem, calc((100vw - 1400px) / 2 + 2rem));
  width: 368px;
  max-width: calc(100vw - 24px);
  max-height: min(72vh, 560px);
  display: flex;
  flex-direction: column;
  padding: 0;
  border-radius: 16px;
  background-color: var(--main-card-background);
  border: 1px solid var(--main-card-border);
  box-shadow:
    0 18px 42px -12px var(--main-dark-shadow),
    0 4px 12px -4px var(--main-border-shadow);
  overflow: hidden;
  cursor: default;
  transform-origin: top right;

  &:focus {
    outline: none;
  }

  @media (max-width: 768px) {
    position: relative;
    top: auto;
    right: auto;
    width: 100%;
    max-width: 100%;
    max-height: 85vh;
    border-radius: 18px 18px 0 0;
    transform-origin: bottom center;
  }
}

.sheet-handle {
  display: none;
  @media (max-width: 768px) {
    display: flex;
    justify-content: center;
    padding: 8px 0 2px;
    span {
      width: 38px;
      height: 4px;
      border-radius: 999px;
      background-color: var(--main-card-border);
    }
  }
}

.toolbox-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--main-card-border);
  gap: 8px;
  flex-shrink: 0;
}

.toolbox-tabs {
  display: flex;
  gap: 4px;
  background-color: var(--main-card-second-background);
  padding: 3px;
  border-radius: 10px;
  flex: 1;
}

.tab-btn {
  flex: 1;
  border: none;
  background: transparent;
  color: var(--main-font-second-color);
  font-size: 0.84rem;
  font-weight: 600;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;

  &:hover {
    color: var(--main-font-color);
  }

  &.active {
    background-color: var(--main-card-background);
    color: var(--main-color);
    box-shadow: 0 2px 6px var(--main-border-shadow);
  }
}

.close-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--main-font-second-color);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  transition:
    background-color 0.2s,
    color 0.2s;

  svg {
    width: 16px;
    height: 16px;
  }

  &:hover {
    background-color: var(--main-card-second-background);
    color: var(--main-font-color);
  }
}

.toolbox-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
}

.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-divider {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--main-font-second-color);
  padding-top: 8px;
  margin-top: 2px;
  border-top: 1px dashed var(--main-card-border);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 34px;

  .row-label {
    font-size: 0.86rem;
    font-weight: 500;
    color: var(--main-font-color);
    white-space: nowrap;
  }
}

.seg-group {
  display: inline-flex;
  background-color: var(--main-card-second-background);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;

  .seg-btn {
    border: none;
    background: transparent;
    color: var(--main-font-second-color);
    font-size: 0.78rem;
    font-weight: 500;
    padding: 5px 9px;
    border-radius: 6px;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 0.2s,
      color 0.2s;

    &:hover {
      color: var(--main-font-color);
    }

    &.active {
      background-color: var(--main-color);
      color: var(--badge-text);
    }
  }
}

.stepper {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .step-btn {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.95rem;
    font-weight: 700;
    cursor: pointer;
    display: grid;
    place-items: center;

    &:hover:not(:disabled) {
      border-color: var(--main-color);
      color: var(--main-color);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }

  .step-val {
    min-width: 40px;
    text-align: center;
    font-size: 0.82rem;
    font-variant-numeric: tabular-nums;
    color: var(--main-font-second-color);
  }
}

.wallpaper-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border-radius: 10px;
  background-color: var(--main-card-second-background);

  .preset-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .preset-thumb {
    position: relative;
    border: 2px solid transparent;
    border-radius: 8px;
    overflow: hidden;
    padding: 0;
    background: var(--main-card-background);
    cursor: pointer;
    aspect-ratio: 16 / 10;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .preset-name {
      position: absolute;
      inset-inline: 0;
      bottom: 0;
      font-size: 0.65rem;
      padding: 2px 4px;
      color: #fff;
      background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &.active {
      border-color: var(--main-color);
    }
  }

  .url-input {
    width: 100%;
    height: 32px;
    padding: 0 10px;
    border-radius: 7px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-background);
    color: var(--main-font-color);
    font-size: 0.78rem;
    outline: none;

    &:focus {
      border-color: var(--main-color);
    }
  }
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feature-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
  transition: opacity 0.2s;

  &.dimmed {
    opacity: 0.65;
  }

  .feature-info {
    min-width: 0;
    flex: 1;
  }

  .feature-title-line {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .feature-name {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--main-font-color);
  }

  .kbd-badge {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-background);
    color: var(--main-font-second-color);
  }

  .scope-tag {
    font-size: 0.66rem;
    padding: 1px 5px;
    border-radius: 4px;
    background-color: var(--main-color-bg);
    color: var(--main-color);
  }

  .feature-desc {
    margin: 2px 0 0;
    font-size: 0.74rem;
    line-height: 1.35;
    color: var(--main-font-second-color);
  }
}

.switch-btn {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: none;
  padding: 2px;
  background-color: var(--main-card-border);
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.2s;

  .switch-thumb {
    display: block;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background-color: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    transform: translateX(0);
    transition: transform 0.2s;
  }

  &.on {
    background-color: var(--main-color);
    .switch-thumb {
      transform: translateX(16px);
    }
  }
}

.motion-notice {
  margin: 0;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 0.75rem;
  color: var(--main-warning-color);
  background-color: var(--accent-color-bg);
}

.decor-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.block-head {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--main-font-second-color);
  letter-spacing: 0.03em;
}

.scene-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
}

.scene-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border-radius: 10px;
  border: 1.5px solid var(--main-card-border);
  background-color: var(--main-card-second-background);
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.2s,
    box-shadow 0.2s,
    transform 0.15s;

  &:hover {
    border-color: var(--main-color);
  }

  &.active {
    border-color: var(--main-color);
    box-shadow: 0 0 0 2px var(--main-color-bg);
  }

  .scene-meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 0 2px;
  }

  .scene-title {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--main-font-color);
  }

  .scene-desc {
    font-size: 0.67rem;
    color: var(--main-font-second-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.decor-sliders {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
}

.slider-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.78rem;
}

.slider-label {
  font-weight: 600;
  color: var(--main-font-color);
}

.slider-val {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--main-font-second-color);
}

.wavelength-val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.lam-swatch {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.18);
}

.decor-range {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  appearance: none;
  -webkit-appearance: none;
  background: var(--main-card-border);
  outline: none;
  cursor: pointer;

  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--main-card-background);
    border: 2px solid var(--main-color);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
    cursor: pointer;
  }

  &::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--main-card-background);
    border: 2px solid var(--main-color);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
    cursor: pointer;
  }

  &.mini {
    flex: 1;
    height: 5px;
  }
}

.feature-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
  border: 1px solid transparent;
  transition: border-color 0.2s;

  &.active {
    border-color: var(--main-color-bg);
  }
}

.feature-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  .feature-info {
    min-width: 0;
    flex: 1;
  }

  .feature-title-line {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .feature-name {
    font-size: 0.83rem;
    font-weight: 600;
    color: var(--main-font-color);
  }

  .scope-tag {
    font-size: 0.65rem;
    padding: 1px 5px;
    border-radius: 4px;
    background-color: var(--main-color-bg);
    color: var(--main-color);
  }

  .feature-desc {
    margin: 2px 0 0;
    font-size: 0.72rem;
    line-height: 1.35;
    color: var(--main-font-second-color);
  }
}

.feature-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.theory-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid var(--main-card-border);
  background: var(--main-card-background);
  color: var(--main-font-second-color);
  font-size: 0.76rem;
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
  transition:
    color 0.2s,
    border-color 0.2s,
    background-color 0.2s;

  &:hover,
  &.open {
    color: var(--main-color);
    border-color: var(--main-color);
    background-color: var(--main-color-bg);
  }
}

.inline-params {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px dashed var(--main-card-border);
}

.param-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.param-label {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--main-font-second-color);
  white-space: nowrap;
}

.seg-group.compact .seg-btn {
  padding: 3px 7px;
  font-size: 0.72rem;
}

.achromat-check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.72rem;
  color: var(--main-font-color);
  cursor: pointer;
  white-space: nowrap;

  input {
    accent-color: var(--main-color);
    cursor: pointer;
  }
}

.theory-card {
  padding: 8px 10px;
  border-radius: 8px;
  background-color: var(--main-card-background);
  border: 1px solid var(--main-card-border);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.theory-formula {
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.8rem;
  color: var(--main-color);
  background-color: var(--main-color-bg);
  padding: 4px 8px;
  border-radius: 6px;
  text-align: center;
  overflow-x: auto;
}

.theory-text {
  margin: 0;
  font-size: 0.73rem;
  line-height: 1.5;
  color: var(--main-font-second-color);
}

.theory-link {
  align-self: flex-start;
  border: none;
  background: transparent;
  padding: 0;
  font-size: 0.73rem;
  font-weight: 600;
  color: var(--main-color);
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.demo-btn {
  width: 100%;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid var(--main-color);
  background-color: var(--main-color-bg);
  color: var(--main-color);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s,
    opacity 0.2s;

  &:hover:not(:disabled) {
    background-color: var(--main-color);
    color: var(--badge-text);
  }

  &:disabled,
  &.running {
    opacity: 0.78;
    cursor: default;
  }
}

.toolbox-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-top: 1px solid var(--main-card-border);
  background-color: var(--main-card-second-background);
  flex-shrink: 0;

  .footer-btn {
    border: none;
    background: transparent;
    color: var(--main-font-second-color);
    font-size: 0.78rem;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition:
      background-color 0.2s,
      color 0.2s;

    &:hover {
      background-color: var(--main-card-background);
      color: var(--main-font-color);
    }

    &.danger:hover {
      color: var(--main-error-color);
    }
  }
}

// 150ms scale+fade animation
.toolbox-pop-enter-active,
.toolbox-pop-leave-active {
  transition: opacity 0.15s ease;
  .toolbox-card {
    transition:
      transform 0.15s ease,
      opacity 0.15s ease;
  }
}

.toolbox-pop-enter-from,
.toolbox-pop-leave-to {
  opacity: 0;
  .toolbox-card {
    opacity: 0;
    transform: scale(0.95) translateY(-6px);
    @media (max-width: 768px) {
      transform: translateY(24px);
    }
  }
}
</style>
