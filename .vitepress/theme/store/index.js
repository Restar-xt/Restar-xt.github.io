import { defineStore } from "pinia";
import { zh, en } from "@/i18n";
import {
  FEATURES,
  DECOR_SCENES,
  DEFAULT_DECOR_PARAMS,
  DEFAULT_WALLPAPER_URL,
  getDefaultFeatures,
  getBackgroundDecorIds,
} from "@/features";

const CURRENT_SETTINGS_VERSION = 3;

const getMsgDict = () => {
  const isEn =
    typeof document !== "undefined" &&
    (document.documentElement.lang || "").toLowerCase().startsWith("en");
  return isEn ? en.msg : zh.msg;
};

const detectMatchingScene = (features) => {
  const decorIds = FEATURES.filter((f) => f.group === "decor").map((f) => f.id);
  const activeIds = decorIds.filter((id) => Boolean(features?.[id]));
  if (activeIds.length === 0) return "off";

  for (const scene of DECOR_SCENES) {
    if (scene.id === "off") continue;
    if (
      scene.features.length === activeIds.length &&
      scene.features.every((id) => Boolean(features?.[id]))
    ) {
      return scene.id;
    }
  }
  return "custom";
};

export const mainStore = defineStore("main", {
  state: () => ({
    // 主题类别: "auto" | "light" | "dark"
    themeType: "auto",
    themeValue: "light",
    // 语言偏好与提示标记
    preferredLang: null,
    langHintShown: false,
    // banner
    bannerType: "half",
    // 滚动高度
    scrollData: {
      height: 0,
      percentage: 0,
      direction: "down",
    },
    // 页脚可见性
    footerIsShow: false,
    siteTraffic: null,
    // 弹窗 / 面板显示状态（仅用于遮罩类或独立面板）
    toolboxShow: false,
    toolboxTab: "appearance",
    mobileMenuShow: false,
    quickSearchShow: false,
    shortcutsShow: false,
    opticsCalcShow: false,
    citeModalShow: false,
    // 全站字体
    fontFamily: "hmos",
    // 全站字体大小
    fontSize: 16,
    // 信息显示位置
    infoPosition: "fixed",
    // 上次滚动位置
    lastScrollY: 0,
    // 站点背景（仅博客区域生效）
    backgroundType: "patterns",
    backgroundUrl: DEFAULT_WALLPAPER_URL,
    // 功能与装饰开关注册表状态
    features: getDefaultFeatures(),
    // 光学装饰全局场景与参数
    decorScene: "off", // "off" | "lab" | "night" | "prism" | "custom"
    decorIntensity: 0.6, // 0.2 - 1.0
    decorParams: { ...DEFAULT_DECOR_PARAMS },
    decorHintShown: false,
    decorLowPerf: false, // 运行时性能降级标记（不持久化）
    // 持久化配置版本（用于迁移旧 localStorage 数据）
    settingsVersion: CURRENT_SETTINGS_VERSION,
  }),
  getters: {
    hasActiveBackgroundDecor(state) {
      return getBackgroundDecorIds().some((id) => Boolean(state.features?.[id]));
    },
    hasAnyDecor(state) {
      return FEATURES.some((f) => f.group === "decor" && Boolean(state.features?.[f.id]));
    },
  },
  actions: {
    // 切换遮罩类弹窗状态（仅影响对应弹窗与 body 滚动锁定）
    changeShowStatus(value) {
      this[value] = !this[value];
      if (typeof document !== "undefined") {
        document.body.style.overflowY = this[value] ? "hidden" : "";
      }
    },
    // 打开/关闭工具箱（桌面端非全屏遮罩，不锁滚动；移动端由组件控制）
    toggleToolbox(force, tab) {
      if (tab) this.toolboxTab = tab;
      this.toolboxShow = typeof force === "boolean" ? force : !this.toolboxShow;
    },
    // 纯布尔开关（无 overflow / blur 副作用；背景类装饰自动互斥）
    toggleFeature(id, force) {
      if (!this.features || typeof this.features !== "object") {
        this.features = getDefaultFeatures();
      }
      const nextVal = typeof force === "boolean" ? force : !this.features[id];
      const meta = FEATURES.find((f) => f.id === id);

      // 背景类装饰互斥：开启一个时自动关闭其他背景类装饰
      if (nextVal && meta?.group === "decor" && meta.layer === "background") {
        getBackgroundDecorIds().forEach((bgId) => {
          if (bgId !== id) this.features[bgId] = false;
        });
      }

      this.features[id] = nextVal;

      if (meta?.group === "decor") {
        this.decorScene = detectMatchingScene(this.features);
      }
    },
    // 应用光学装饰场景预设
    applyDecorScene(sceneId) {
      if (!this.features || typeof this.features !== "object") {
        this.features = getDefaultFeatures();
      }
      if (sceneId === "custom") {
        this.decorScene = "custom";
        return;
      }
      const preset = DECOR_SCENES.find((s) => s.id === sceneId);
      if (!preset) return;
      const enableSet = new Set(preset.features);
      FEATURES.filter((f) => f.group === "decor").forEach((f) => {
        this.features[f.id] = enableSet.has(f.id);
      });
      this.decorScene = preset.id;
    },
    // 设置装饰全局强度 (0.2 - 1.0)
    setDecorIntensity(val) {
      const n = Number(val);
      if (Number.isNaN(n)) return;
      this.decorIntensity = Math.min(1, Math.max(0.2, Math.round(n * 100) / 100));
    },
    // 设置装饰光学参数
    setDecorParam(key, val) {
      if (!this.decorParams || typeof this.decorParams !== "object") {
        this.decorParams = { ...DEFAULT_DECOR_PARAMS };
      }
      this.decorParams[key] = val;
    },
    // 掉帧自动降级（降低一档强度并关闭毛玻璃模糊）
    degradeDecorPerf() {
      if (this.decorLowPerf) return;
      this.decorLowPerf = true;
      if (this.decorIntensity > 0.35) {
        this.decorIntensity = Math.max(0.25, Math.round((this.decorIntensity - 0.2) * 100) / 100);
      }
    },
    // 关闭全部装饰
    disableDecorations() {
      if (!this.features) this.features = getDefaultFeatures();
      FEATURES.filter((f) => f.group === "decor").forEach((f) => {
        this.features[f.id] = false;
      });
      this.decorScene = "off";
    },
    // 重置所有外观与功能设置
    resetAllSettings() {
      this.themeType = "auto";
      this.fontFamily = "hmos";
      this.fontSize = 16;
      this.bannerType = "half";
      this.infoPosition = "fixed";
      this.backgroundType = "patterns";
      this.backgroundUrl = DEFAULT_WALLPAPER_URL;
      this.features = getDefaultFeatures();
      this.decorScene = "off";
      this.decorIntensity = 0.6;
      this.decorParams = { ...DEFAULT_DECOR_PARAMS };
      this.decorLowPerf = false;
      if (typeof document !== "undefined") {
        document.documentElement.style.fontSize = "16px";
      }
    },
    // 迁移旧版 localStorage（移除废弃键、替换旧第三方壁纸 API、迁移旧装饰键、补全新功能默认值）
    migrateSettings() {
      const defaults = getDefaultFeatures();
      const prev = { ...(this.features || {}) };

      // 迁移旧版装饰键 (§7): photonField -> lensRays, cursorBeam -> airyCursor
      let migratedLegacyDecor = false;
      if (prev.photonField) {
        prev.lensRays = true;
        migratedLegacyDecor = true;
      }
      if (prev.cursorBeam) {
        prev.airyCursor = true;
        migratedLegacyDecor = true;
      }
      if (prev.fringeBackground) {
        migratedLegacyDecor = true;
      }
      delete prev.photonField;
      delete prev.cursorBeam;

      this.features = { ...defaults, ...prev };

      // 若旧数据同时开了多个背景装饰，仅保留优先级最高的一个
      const bgIds = getBackgroundDecorIds();
      const activeBgs = bgIds.filter((id) => Boolean(this.features[id]));
      if (activeBgs.length > 1) {
        activeBgs.slice(1).forEach((id) => {
          this.features[id] = false;
        });
      }

      // 补全 decorParams 与 decorIntensity
      this.decorParams = { ...DEFAULT_DECOR_PARAMS, ...(this.decorParams || {}) };
      if (typeof this.decorIntensity !== "number" || Number.isNaN(this.decorIntensity)) {
        this.decorIntensity = 0.6;
      }
      if (migratedLegacyDecor && (!this.decorScene || this.decorScene === "off")) {
        this.decorScene = detectMatchingScene(this.features);
      } else if (!this.decorScene) {
        this.decorScene = detectMatchingScene(this.features);
      }

      if (!this.backgroundUrl || /tuapi\.eees\.cc/i.test(this.backgroundUrl)) {
        this.backgroundUrl = DEFAULT_WALLPAPER_URL;
      }

      if (!this.settingsVersion || this.settingsVersion < CURRENT_SETTINGS_VERSION) {
        if (typeof localStorage !== "undefined") {
          try {
            const raw = localStorage.getItem("siteData");
            if (raw) {
              const parsed = JSON.parse(raw);
              delete parsed.backgroundBlur;
              delete parsed.showSeetings;
              delete parsed.controlShow;
              if (parsed.features) {
                delete parsed.features.photonField;
                delete parsed.features.cursorBeam;
              }
              if (!parsed.backgroundUrl || /tuapi\.eees\.cc/i.test(parsed.backgroundUrl)) {
                parsed.backgroundUrl = DEFAULT_WALLPAPER_URL;
              }
              parsed.settingsVersion = CURRENT_SETTINGS_VERSION;
              localStorage.setItem("siteData", JSON.stringify(parsed));
            }
          } catch {
            // ignore storage parse error
          }
        }
        this.settingsVersion = CURRENT_SETTINGS_VERSION;
      }
    },
    // 更改字体大小
    changeFontSize(isAdd = false) {
      if (isAdd) {
        if (this.fontSize < 20) {
          this.fontSize++;
        }
      } else {
        if (this.fontSize > 14) {
          this.fontSize--;
        }
      }
      if (typeof document !== "undefined") {
        document.documentElement.style.fontSize = this.fontSize + "px";
      }
    },
    // 设置指定主题类别（auto / light / dark）
    setThemeType(type, silent = false) {
      if (!["auto", "light", "dark"].includes(type)) return;
      this.themeType = type;
      if (!silent && typeof $message !== "undefined") {
        const msg = getMsgDict();
        const text =
          type === "light" ? msg.themeLight : type === "dark" ? msg.themeDark : msg.themeAuto;
        $message.info(text, { duration: 1500 });
      }
    },
    // 导航栏二态明暗快速切换（依据当前实际生效的 themeValue 切换，修复 B2 & D3）
    toggleThemeLightDark() {
      const next = this.themeValue === "dark" ? "light" : "dark";
      this.setThemeType(next);
    },
    // 保留兼容方法：循环切换
    changeThemeType() {
      this.toggleThemeLightDark();
    },
  },
  // 数据持久化
  persist: [
    {
      key: "siteData",
      paths: [
        "themeType",
        "preferredLang",
        "langHintShown",
        "bannerType",
        "backgroundType",
        "fontFamily",
        "fontSize",
        "infoPosition",
        "backgroundUrl",
        "features",
        "decorScene",
        "decorIntensity",
        "decorParams",
        "decorHintShown",
        "settingsVersion",
      ],
    },
  ],
});
