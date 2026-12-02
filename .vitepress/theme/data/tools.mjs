// Tools 板块元数据（首页卡片与快捷入口共用）
export const TOOLS_LIST = [
  {
    id: "patent-to-zmx",
    status: "beta", // "beta" | "live" | "planned"
    icon: "🔬",
    enLink: "/tools/patent-to-zmx",
    zhLink: "/zh/tools/patent-to-zmx",
    title: {
      en: "Patent Lens → ZMX",
      zh: "专利镜头数据 → ZMX",
    },
    desc: {
      en: "Parse optical patent tables (text, PDF, OCR, or LLM JSON), verify paraxial EFL/BFL/TTL & 2D layout, and export OpticStudio .zmx / CODE V .seq.",
      zh: "解析光学专利数值表（文本、PDF、OCR 或大模型 JSON），在浏览器内完成近轴光追校验与 2D 截面检查，一键导出 OpticStudio .zmx / CODE V .seq。",
    },
    tags: ["ZMX", "Paraxial", "Asphere", "PDF/OCR"],
  },
  {
    id: "pal-effl",
    status: "live",
    icon: "🌐",
    enLink: "/PAL-EFFL.html",
    zhLink: "/PAL-EFFL.html",
    externalReload: true,
    title: {
      en: "PAL Literature Atlas (EFFL & FoV)",
      zh: "全景环带文献图谱（焦距与视场）",
    },
    desc: {
      en: "Interactive visualization of panoramic annular lens focal lengths, fields of view, and system trends across literature.",
      zh: "交互式全景环带光学系统（PAL）文献焦距、视场角与结构演进对比图表。",
    },
    tags: ["PAL", "Dataset", "Interactive"],
  },
  {
    id: "pal-num",
    status: "live",
    icon: "📊",
    enLink: "/PAL-Num.html",
    zhLink: "/PAL-Num.html",
    externalReload: true,
    title: {
      en: "PAL Publications Timeline",
      zh: "全景环带发表趋势统计",
    },
    desc: {
      en: "Year-by-year publication counts and research topic evolution in panoramic annular imaging.",
      zh: "全景环带成像领域历年发表数量与研究主题演进统计图表。",
    },
    tags: ["PAL", "Trends"],
  },
  {
    id: "zmx-viewer",
    status: "planned",
    icon: "📐",
    title: {
      en: "Online ZMX Viewer",
      zh: "ZMX 在线查看器",
    },
    desc: {
      en: "Drop a .zmx file to inspect lens prescription, 2D cross-section, and paraxial summary without opening desktop software.",
      zh: "拖入 .zmx 文件即可在线查看镜面参数表、2D 截面图与近轴参数（基于同一套核心引擎）。",
    },
    tags: ["Planned", "Paraxial"],
  },
  {
    id: "glass-map",
    status: "planned",
    icon: "💎",
    title: {
      en: "Abbe Glass Map & Substitution",
      zh: "玻璃图与牌号替换查询",
    },
    desc: {
      en: "Interactive nd–νd Abbe diagram across SCHOTT, OHARA, HOYA, CDGM, and optical plastics with nearest-neighbor lookup.",
      zh: "交互式 nd–νd 阿贝图，支持 SCHOTT / OHARA / HOYA / CDGM 与光学塑料牌号对比与近邻替换。",
    },
    tags: ["Planned", "Glass"],
  },
];
