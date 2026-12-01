import { defineStore } from "pinia";
import { zh, en } from "@/i18n";
import { FEATURES, DEFAULT_WALLPAPER_URL, getDefaultFeatures } from "@/features";

const CURRENT_SETTINGS_VERSION = 2;

const getMsgDict = () => {
  const isEn =
    typeof document !== "undefined" &&
    (document.documentElement.lang || "").toLowerCase().startsWith("en");
  return isEn ? en.msg : zh.msg;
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
    // 持久化配置版本（用于迁移旧 localStorage 数据）
    settingsVersion: CURRENT_SETTINGS_VERSION,
  }),
  getters: {},
  actions: {
    // 切换遮罩类弹窗状态（仅影响对应弹窗与 body 滚动锁定）
    changeShowStatus(value) {
      this[value] = !this[value];
      if (typeof document !== "undefined") {
        document.body.style.overflowY = this[value] ? "hidden" : "";
      }
    },
    // 打开/关闭工具箱（桌面端非全屏遮罩，不锁滚动；移动端由组件控制）
    toggleToolbox(force) {
      this.toolboxShow = typeof force === "boolean" ? force : !this.toolboxShow;
    },
    // 纯布尔开关（无 overflow / blur 副作用，修复 B1）
    toggleFeature(id, force) {
      if (!this.features || typeof this.features !== "object") {
        this.features = getDefaultFeatures();
      }
      this.features[id] = typeof force === "boolean" ? force : !this.features[id];
    },
    // 关闭全部装饰
    disableDecorations() {
      if (!this.features) this.features = getDefaultFeatures();
      FEATURES.filter((f) => f.group === "decor").forEach((f) => {
        this.features[f.id] = false;
      });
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
      if (typeof document !== "undefined") {
        document.documentElement.style.fontSize = "16px";
      }
    },
    // 迁移旧版 localStorage（移除废弃键、替换旧第三方壁纸 API、补全新功能默认值）
    migrateSettings() {
      const defaults = getDefaultFeatures();
      this.features = { ...defaults, ...(this.features || {}) };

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
        "settingsVersion",
      ],
    },
  ],
});
