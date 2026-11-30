// 论文、专利与预印本数据（中英双语共用）
// `me` 用于在作者列表中自动加粗并高亮下划线显示自己的名字
// TODO: 请将下面的示例条目替换为你的真实论文/专利；每篇可放置 800px 宽的 webp 框图到 public/images/pubs/
export const me = ["Xiaotong Zhang", "StarBling"];

export const publications = [
  {
    id: "zhang2026pal-compact",
    type: "journal", // journal | conference | patent | preprint | thesis
    status: "under-review", // published | accepted | under-review
    selected: true,
    highlight: false,
    year: 2026,
    badge: "Optics Express (Demo)",
    venue: {
      en: "Manuscript in Preparation / Under Review — Replace with your actual publication",
      zh: "示例条目（请替换为你的真实论文信息）· Optics Express / Applied Optics",
    },
    title: {
      en: "Compact Wide-FoV Panoramic Annular Lens Architecture with Petzval Curvature Balancing",
      zh: "面向大视场成像的紧凑型全景环带镜头架构与场曲平衡设计（示例）",
    },
    authors: [
      { name: "Xiaotong Zhang", equal: true },
      { name: "Co-Author", equal: true },
      { name: "Advisor Name", corresponding: true },
    ],
    // 省略 image 字段时自动降级为纯文字卡片（paper-box-text-only）；填入 "/images/pubs/xxx.webp" 即可显示框图
    image: "",
    award: null,
    links: {
      pdf: "",
      doi: "",
      code: "https://github.com/Restar-xt",
      project: "",
      slides: "",
      video: "",
      // 直接关联到本站已有的 PAL 论文解读与设计参数笔记，打通学术主页与博客
      post: "/posts/2025/全景环带光学系统—面临的挑战与设计参数",
    },
    bibtex: `@article{zhang2026pal,
  title   = {Compact Wide-FoV Panoramic Annular Lens Architecture with Petzval Curvature Balancing},
  author  = {Zhang, Xiaotong and Co-Author and Advisor},
  journal = {Manuscript Under Review},
  year    = {2026}
}`,
    abstract: {
      en: "Template entry demonstrating the PaperCard component (under-review status badge, BibTeX modal, collapsible abstract, and integrated link to on-site blog notes). Replace with your actual research abstract in .vitepress/theme/data/publications.mjs.",
      zh: "此为论文卡片演示条目，展示了审稿状态角标、BibTeX 弹窗复制、摘要折叠展开，以及与本站技术博客解读文章的联动。请在 .vitepress/theme/data/publications.mjs 中替换为你的真实成果。",
    },
  },
  {
    id: "note2025oe22-pal",
    type: "preprint",
    status: "published",
    selected: true,
    highlight: false,
    year: 2025,
    badge: "Reading Note",
    venue: {
      en: "Featured Paper Study · Optics Express, 30(17): 29940, 2022 (Gao et al.)",
      zh: "精读笔记 · Optics Express, 30(17): 29940, 2022（Gao et al.）",
    },
    title: {
      en: "Study Note: Compact and Lightweight Panoramic Annular Lens for Computer Vision Tasks",
      zh: "论文精读：面向计算机视觉任务的紧凑轻型全景环带镜头（OE 2022）",
    },
    authors: [
      { name: "Shaohua Gao" },
      { name: "Lei Sun" },
      { name: "Qi Jiang" },
      { name: "Hao Shi" },
      { name: "Kaiwei Wang" },
      { name: "Jian Bai" },
    ],
    image: "",
    award: null,
    links: {
      pdf: "",
      doi: "10.1364/OE.465888",
      code: "",
      project: "",
      slides: "",
      video: "",
      post: "/posts/2025/OE22：Compact and lightweight panoramic annular lens for computer vision tasks",
    },
    bibtex: `@article{gao2022compact,
  title   = {Compact and lightweight panoramic annular lens for computer vision tasks},
  author  = {Gao, Shaohua and Sun, Lei and Jiang, Qi and Shi, Hao and Wang, Jia and Wang, Kaiwei and Bai, Jian},
  journal = {Optics Express},
  volume  = {30},
  number  = {17},
  pages   = {29940--29954},
  year    = {2022},
  doi     = {10.1364/OE.465888}
}`,
    abstract: {
      en: "Structured reading note summarizing the Petzval-sum focal power distribution theory, optical specifications (360° × (25°–100°) FoV, 29.2 mm total length, 20 g weight), and PAL-Restormer enhancement pipeline.",
      zh: "梳理了基于匹兹凡和校正的光焦度分配理论、光学系统指标（360°×(25°–100°) 视场、总长 29.2 mm、重 20 g）及配套图像增强模型 PAL-Restormer 的核心思路。",
    },
  },
];

export default publications;
