import { computed } from "vue";
import { useData, useRoute } from "vitepress";
import { mainStore } from "@/store";
import zh from "./zh.mjs";
import en from "./en.mjs";

const dict = {
  "zh-CN": zh,
  "en-US": en,
};

// 分类与标签英文显示映射（保留原始 URL 路径不变）
const categoryEnMap = {
  "光设软件基础-Zemax": "Zemax OpticStudio",
  光设理论基础: "Optical Design Theory",
  基础成像系统设计: "Fundamental Imaging Systems",
  光学系统设计: "Optical System Design",
  基础理论: "Fundamentals",
  强化学习的数学原理: "Mathematical Foundations of RL",
  强化学习: "Reinforcement Learning",
  强化学习经典论文: "Classic RL Papers",
  AI光学设计论文: "AI Optical Design Papers",
  光学设计: "Optical Design",
  深度强化学习: "Deep RL",
  策略优化: "Policy Optimization",
  信赖域: "Trust Region",
  自然策略梯度: "Natural Policy Gradient",
  截断代理目标: "Clipped Surrogate Objective",
  广义优势估计: "Generalized Advantage Estimation",
  强化学习交叉应用: "Cross-Disciplinary RL Applications",
  粒子群优化: "Particle Swarm Optimization",
  混合动作空间: "Mixed Action Space",
  代理模型: "Surrogate Model",
  电磁吸波涂层: "EM Absorbing Coatings",
  传输矩阵法: "Transfer Matrix Method",
  热光伏滤波器: "TPV Filter",
  进化算法: "Evolutionary Algorithm",
  宏单元布局: "Macro Placement",
  EDA: "EDA",
};

export const useI18n = () => {
  const { lang } = useData();
  const route = useRoute();
  const store = mainStore();
  // 文章页（/posts/...）仅挂载在根 locale 下，切换语言时优先读取 store.preferredLang 以就地切换界面语言而不跳转离开文章
  const isEn = computed(() => {
    const p = route?.path || "";
    if (p.includes("/posts/") && store.preferredLang) {
      return store.preferredLang.toLowerCase().startsWith("en");
    }
    return (lang.value || "zh-CN").toLowerCase().startsWith("en");
  });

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

  // 英文模式下翻译文章标题、描述与分类/标签展示名
  const trPostTitle = (post) =>
    isEn.value && post?.titleEn ? post.titleEn : post?.title || "";

  const trPostDesc = (post) =>
    isEn.value && post?.descriptionEn ? post.descriptionEn : post?.description || "";

  const trCat = (name) => (isEn.value && categoryEnMap[name] ? categoryEnMap[name] : name);

  return { t, tr, trPostTitle, trPostDesc, trCat, isEn, lang };
};

export { zh, en };
