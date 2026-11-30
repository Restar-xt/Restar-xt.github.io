import { computed } from "vue";
import { useData } from "vitepress";
import zh from "./zh.mjs";
import en from "./en.mjs";

const dict = {
  "zh-CN": zh,
  "en-US": en,
};

export const useI18n = () => {
  const { lang } = useData();
  const isEn = computed(() => (lang.value || "zh-CN").toLowerCase().startsWith("en"));

  const t = (key, params = {}) => {
    const table = isEn.value ? dict["en-US"] : dict["zh-CN"];
    const fallback = dict["zh-CN"];
    const resolve = (obj) => key.split(".").reduce((o, k) => o?.[k], obj);
    let val = resolve(table) ?? resolve(fallback) ?? key;
    if (typeof val === "string") {
      Object.entries(params).forEach(([k, v]) => {
        val = val.replaceAll(`{${k}}`, String(v));
      });
    }
    return val;
  };

  // 取双语数据字段：tr({ zh: '…', en: '…' }) 或纯字符串
  const tr = (v) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return isEn.value ? (v.en ?? v.zh ?? "") : (v.zh ?? v.en ?? "");
    }
    return v ?? "";
  };

  return { t, tr, isEn, lang };
};

export { zh, en };
