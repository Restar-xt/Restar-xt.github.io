// 个人学术资料（中英双语共用同一份数据）
// TODO: 可按需补充个人头像、Google Scholar、ORCID、简历 PDF 等链接
export const profile = {
  name: {
    zh: "张笑通",
    en: "Xiaotong Zhang",
  },
  avatar: "/images/logo/logo.webp", // TODO: 建议替换为正方形个人头像（≥400px，webp）
  role: {
    zh: "光电信息工程在读硕士研究生",
    en: "M.Eng. Student in Optical & Electronic Information Engineering",
  },
  affiliation: {
    zh: "浙江大学（ZJU）",
    en: "Zhejiang University (ZJU)",
  },
  location: {
    zh: "中国 · 浙江杭州",
    en: "Hangzhou, Zhejiang, China",
  },
  born: "2003",
  motto: "Chasing the Light, and Control it.",
  email: "xiaotongzhang.zxt@gmail.com",
  links: {
    email: "mailto:xiaotongzhang.zxt@gmail.com",
    github: "https://github.com/Restar-xt",
    // TODO: 如有以下学术档案，填入链接即可自动在个人卡片与论文页展示
    scholar: "", // 例如 "https://scholar.google.com/citations?user=YOUR_ID"
    orcid: "", // 例如 "https://orcid.org/0000-0000-0000-0000"
    cv: {
      zh: "", // 例如 "/files/CV_zh.pdf"
      en: "", // 例如 "/files/CV_en.pdf"
    },
  },
  researchInterests: [
    { zh: "光学系统设计", en: "Optical System Design" },
    { zh: "全景环带成像（PAL）", en: "Panoramic Annular Imaging (PAL)" },
    { zh: "大视场光学架构", en: "Wide-FoV Optical Architectures" },
    { zh: "几何像差理论与优化", en: "Aberration Theory & Optimization" },
  ],
  bio: {
    zh: [
      "你好！我是<strong>张笑通</strong>，目前为浙江大学光电信息工程专业在读硕士研究生（2025–2028 预计），本科毕业于电子科技大学（UESTC）光电信息科学与工程专业，曾于现代光电测控与仪器实验室（MOMILE LAB）开展科研实践。",
      "我的主要研究兴趣集中在<strong>大视场光学系统架构</strong>与<strong>全景环带凝视成像系统（Panoramic Annular Lens, PAL）</strong>的设计、像差校正与智能优化方法，日常使用 Ansys Zemax OpticStudio、MATLAB 和 Python 进行光学建模与算法分析。",
      "除了展示个人学术成果外，本站也设有<a href=\"/reading-notes\">论文阅读笔记</a>与<a href=\"/blog\">技术博客</a>板块，长期记录光学像差理论、Zemax 实战及全景环带成像领域的前沿文献研读笔记，欢迎交流与指正。",
    ],
    en: [
      "Hi! I am <strong>Xiaotong Zhang</strong>, an M.Eng. student in Optical & Electronic Information Engineering at <strong>Zhejiang University (ZJU)</strong> (expected 2028). Prior to ZJU, I received my B.Eng. in Optoelectronic Information Science and Engineering from the <strong>University of Electronic Science and Technology of China (UESTC)</strong>, where I conducted undergraduate research at the Modern Optoelectronic Measurement and Instrument Lab (MOMILE LAB).",
      "My research focuses on <strong>wide field-of-view optical system architectures</strong> and <strong>panoramic annular lens (PAL)</strong> design, aberration analysis, and optimization algorithms, using Ansys Zemax OpticStudio, MATLAB, and Python.",
      "Alongside my publications, I maintain dedicated sections for <a href=\"/en/reading-notes\">paper reading notes</a> and a <a href=\"/en/blog\">technical blog</a> on geometrical aberrations and Zemax workflows. Feel free to reach out via email or GitHub.",
    ],
  },
  skills: [
    {
      name: "Ansys Zemax OpticStudio",
      color: "#1f5f9e",
      icon: "opticstudio",
    },
    {
      name: "MATLAB",
      color: "#0f7b6c",
      icon: "matlab",
    },
    {
      name: "Python",
      color: "#3776AB",
      icon: "python",
      link: "https://www.python.org/",
    },
    {
      name: "Git",
      color: "#c9510c",
      icon: "git",
      link: "https://git-scm.com/",
    },
    {
      name: "HTML5",
      color: "#e34f26",
      icon: "html5",
      link: "https://developer.mozilla.org/zh-CN/docs/Web/HTML",
    },
    {
      name: "CSS3",
      color: "#6b4fbb",
      icon: "css3",
      link: "https://developer.mozilla.org/zh-CN/docs/Web/CSS",
    },
  ],
};

export default profile;
