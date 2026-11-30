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
    { zh: "强化学习辅助光学设计", en: "RL-Assisted Optical Design" },
    { zh: "全景环带系统自动化设计", en: "Automated PAL Design" },
    { zh: "智能像差感知", en: "Intelligent Aberration Sensing" },
    { zh: "几何像差理论与优化", en: "Aberration Theory & Optimization" },
  ],
  bio: {
    zh: [
      "你好，我是<strong>张笑通</strong>，现为浙江大学光电信息工程专业硕士研究生，2025 年入学，预计 2028 年毕业。我本科毕业于电子科技大学（UESTC）光电信息科学与工程专业，曾在现代光电测控与仪器实验室（MOMILE LAB）开展科研实践。",
      "目前，我在<a href=\"https://person.zju.edu.cn/baijian\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"academic-link\"><strong>白剑教授</strong></a>的指导下开展研究，主要方向包括<strong>强化学习辅助光学设计、全景环带光学系统的自动化设计和智能像差感知</strong>。我日常使用 Ansys Zemax OpticStudio、MATLAB 和 Python 进行光学建模、仿真与算法分析。",
      "我在本站分享个人学术成果，并记录光学像差理论、Zemax 建模实践和全景环带成像领域的学习与研究心得。欢迎阅读本站的<a href=\"/reading-notes\"><strong>论文阅读笔记</strong></a>和<a href=\"/blog\"><strong>技术博客</strong></a>，也欢迎交流与指正。",
    ],
    en: [
      "Hi, I am <strong>Xiaotong Zhang</strong>, an M.Eng. student in Optical & Electronic Information Engineering at <strong>Zhejiang University (ZJU)</strong> (enrolled in 2025, expected graduation in 2028). I received my B.Eng. in Optoelectronic Information Science and Engineering from the <strong>University of Electronic Science and Technology of China (UESTC)</strong>, where I conducted undergraduate research at the Modern Optoelectronic Measurement and Instrument Lab (MOMILE LAB).",
      "Currently, I conduct research under the supervision of <a href=\"https://person.zju.edu.cn/baijian\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"academic-link\"><strong>Prof. Jian Bai</strong></a>, focusing on <strong>reinforcement-learning-assisted optical design, automated design of panoramic annular lens (PAL) systems, and intelligent aberration sensing</strong>. In my daily work, I use Ansys Zemax OpticStudio, MATLAB, and Python for optical modeling, simulation, and algorithmic analysis.",
      "On this site, I share my academic publications and document study notes on optical aberration theory, Zemax modeling practice, and panoramic annular imaging. Welcome to explore my <a href=\"/en/reading-notes\"><strong>Paper Reading Notes</strong></a> and <a href=\"/en/blog\"><strong>Technical Blog</strong></a>, and feel free to reach out for discussion or collaboration.",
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
