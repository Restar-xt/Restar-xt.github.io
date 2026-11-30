// 教育与科研/实践经历（同时用于 AcademicHome.vue 和 About.vue）
export const education = [
  {
    period: "2025.09 – 2028.06 (Expected)",
    institution: {
      zh: "浙江大学（ZJU）",
      en: "Zhejiang University (ZJU)",
    },
    degree: {
      zh: "光电信息工程 · 工学硕士（在读）",
      en: "M.Eng. in Optical & Electronic Information Engineering",
    },
    location: {
      zh: "浙江杭州",
      en: "Hangzhou, China",
    },
    description: {
      zh: "研究方向：大视场光学系统架构、全景环带凝视成像系统（PAL）设计与像差优化。",
      en: "Research focus: wide-FoV optical architectures, panoramic annular lens (PAL) design, and aberration optimization.",
    },
    color: "#1f5f9e",
  },
  {
    period: "2021.09 – 2025.06",
    institution: {
      zh: "电子科技大学（UESTC）",
      en: "University of Electronic Science and Technology of China (UESTC)",
    },
    degree: {
      zh: "光电信息科学与工程 · 工学学士",
      en: "B.Eng. in Optoelectronic Information Science and Engineering",
    },
    location: {
      zh: "四川成都",
      en: "Chengdu, China",
    },
    description: {
      zh: "系统学习工程光学、物理光学、光电检测与光学系统设计基础。",
      en: "Undergraduate training in engineering optics, physical optics, optoelectronic measurement, and optical design.",
    },
    color: "#0f7b6c",
  },
];

export const experience = [
  {
    period: "2022 – 2024",
    institution: {
      zh: "电子科技大学 · 现代光电测控与仪器实验室（MOMILE LAB）",
      en: "Modern Optoelectronic Measurement and Instrument Lab (MOMILE LAB), UESTC",
    },
    role: {
      zh: "本科生科研助理",
      en: "Undergraduate Research Assistant",
    },
    location: {
      zh: "四川成都",
      en: "Chengdu, China",
    },
    description: {
      zh: "参与光电测控与光学仪器相关实验、光学系统仿真与数据处理工作。",
      en: "Conducted optical simulation, experimental instrumentation, and data analysis in optoelectronic measurement.",
    },
    color: "#c98a12",
  },
];

export default { education, experience };
