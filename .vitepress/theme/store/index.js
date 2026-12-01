import { defineStore } from "pinia";
import { zh, en } from "@/i18n";

export const mainStore = defineStore("main", {
  state: () => {
    return {
      // 主题类别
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
      // 中控台显示
      controlShow: false,
      // 个性化配置显示
      showSeetings: false,
      // 移动端菜单显示
      mobileMenuShow: false,
      // 背景模糊
      backgroundBlur: false,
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
      backgroundUrl: "https://tuapi.eees.cc/api.php?category={dongman,fengjing}&type=302",
    };
  },
  getters: {},
  actions: {
    // 切换应用状态
    changeShowStatus(value, blur = true) {
      this[value] = !this[value];
      document.body.style.overflowY = this[value] ? "hidden" : "";
      const globalApp = document.getElementById("app");
      if (globalApp) {
        this[value] && this.backgroundBlur && blur
          ? globalApp.classList.add("blur")
          : globalApp.classList.remove("blur");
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
      const htmlElement = document.documentElement;
      htmlElement.style.fontSize = this.fontSize + "px";
    },
    // 切换明暗模式
    changeThemeType() {
      const isEn =
        typeof document !== "undefined" &&
        (document.documentElement.lang || "").toLowerCase().startsWith("en");
      const msg = isEn ? en.msg : zh.msg;

      // 禁止壁纸模式切换（仅在当前确实应用了壁纸 class 时限制）
      if (
        this.backgroundType === "image" &&
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("image")
      ) {
        if (typeof $message !== "undefined") {
          $message.warning(msg.themeBlockedInImage, { duration: 1500 });
        }
        return false;
      }

      this.themeType === "auto"
        ? (this.themeType = "dark")
        : this.themeType === "dark"
          ? (this.themeType = "light")
          : (this.themeType = "auto");

      if (typeof $message !== "undefined") {
        const text =
          this.themeType === "light"
            ? msg.themeLight
            : this.themeType === "dark"
              ? msg.themeDark
              : msg.themeAuto;
        $message.info(text, { duration: 1500 });
      }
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
        "backgroundBlur",
        "backgroundType",
        "fontFamily",
        "fontSize",
        "infoPosition",
        "backgroundUrl",
      ],
    },
  ],
});
