// 论文阅读笔记（独立于个人 Publications 板块；期刊名不带年份，IEEE Trans 使用简写）
export const readingNotes = [
  {
    id: "note-icml2015-trpo",
    year: 2015,
    venue: "ICML",
    badge: "ICML",
    title: {
      en: "Trust Region Policy Optimization (TRPO) — Detailed Mathematical Guide (Sec. 1–7)",
      zh: "信赖域策略优化（TRPO）第 1–7 节入门级详细数学导读",
    },
    authors: "John Schulman, Sergey Levine, Philipp Moritz, Michael I. Jordan, Pieter Abbeel",
    image: "/images/reading-notes/trpo/fig08_l2_kl.png",
    tags: [
      { en: "Reinforcement Learning", zh: "强化学习" },
      { en: "TRPO", zh: "TRPO" },
      { en: "Trust Region", zh: "信赖域" },
      { en: "Natural Gradient", zh: "自然策略梯度" },
      { en: "Math Derivations", zh: "数学推导" },
    ],
    summary: {
      zh: "面向初学者的 TRPO 第 1–7 节及附录 A/C 详细数学讲义：内置 20 个可折叠数学工具箱与 19 处逐步推导/证明，完整打通性能差异引理、α-耦合单调改进下界、Single Path / Vine 重要性采样估计、Fisher 信息矩阵 + 共轭梯度 + 回溯线性搜索实用算法，以及与 NPG/VPG/PI 的统一视角。",
      en: "Step-by-step mathematical reading guide to TRPO (ICML 2015, Sec. 1–7 & App. A/C) with collapsible math toolboxes and derivations covering performance difference lemma, α-coupled monotonic improvement, Single Path/Vine sampling, Fisher-vector product + CG + backtracking line search, and unified connections to NPG/VPG/PI.",
    },
    doi: "10.48550/arXiv.1502.05477",
    post: "/posts/2026/ICML15-Trust Region Policy Optimization (TRPO)",
    noteDate: "2026.12",
  },
  {
    id: "note-oe2026-drl-lens-design",
    year: 2026,
    venue: "Optics Express",
    badge: "Optics Express",
    title: {
      en: "Deep reinforcement learning-based lens design",
      zh: "基于深度强化学习的镜头设计",
    },
    authors:
      "Ai Ping Yow, Yueqian Zhang, Thomas Nobis, Damon Wong, Christoph Menke, Ralf Wolleschensky, Peter Török",
    image: "/images/reading-notes/drl-lens-design/paper_fig03.png",
    tags: [
      { en: "Deep RL", zh: "深度强化学习" },
      { en: "Hybrid-SAC", zh: "Hybrid-SAC" },
      { en: "Data-Free", zh: "无先验数据" },
      { en: "Free Topology", zh: "自由拓扑" },
      { en: "Ray Tracing", zh: "光线追迹" },
    ],
    summary: {
      zh: "系统解析基于 Hybrid-SAC 混合动作空间与末面符号求解器的无先验数据自由拓扑折射镜头生成框架，梳理 SAC 数学推导、奖励塑形特性、经典光学规律自主涌现与跨规格零样本泛化机理。",
      en: "In-depth analysis of a data-free, topology-free refractive lens design framework using Hybrid-SAC and a symbolic final-surface NA solver, covering SAC derivations, reward shaping, emergent optical principles, and OOD generalization.",
    },
    doi: "10.1364/OE.599246",
    post: "/posts/2026/OE26-Deep reinforcement learning-based lens design",
    noteDate: "2026.10",
  },
  {
    id: "note-oe2022-compact-pal",
    year: 2022,
    venue: "Optics Express",
    badge: "Optics Express",
    title: {
      en: "Compact and lightweight panoramic annular lens for computer vision tasks",
      zh: "面向计算机视觉任务的紧凑轻型全景环带镜头",
    },
    authors: "Shaohua Gao, Lei Sun, Qi Jiang, Hao Shi, Jia Wang, Kaiwei Wang, Jian Bai",
    image: "/images/pubs/oe2022-compact-pal.png",
    tags: [
      { en: "Compact PAL", zh: "紧凑型 PAL" },
      { en: "Petzval Sum", zh: "匹兹瓦尔和" },
      { en: "PAL-Restormer", zh: "PAL-Restormer" },
      { en: "Computer Vision", zh: "计算机视觉" },
    ],
    summary: {
      zh: "梳理基于匹兹瓦尔和校正的光焦度分配理论、光学指标（360°×(25°–100°) 视场、总长 29.2 mm、重 20 g）与 PAL-Restormer 图像增强思路。",
      en: "Structured notes on Petzval-sum focal power distribution theory, optical specs (360° × (25°–100°) FoV, 29.2 mm length, 20 g weight), and PAL-Restormer.",
    },
    doi: "10.1364/OE.465888",
    post: "/posts/2025/OE22：Compact and lightweight panoramic annular lens for computer vision tasks",
    noteDate: "2025.10",
  },
  {
    id: "note-tim2022-pal-review",
    year: 2022,
    venue: "IEEE TIM",
    badge: "IEEE TIM",
    title: {
      en: "Review on panoramic imaging and its applications in scene understanding",
      zh: "全景成像及其在场景理解中的应用综述",
    },
    authors: "Shaohua Gao, Kailun Yang, Hao Shi, Kaiwei Wang, Jian Bai",
    image: "/images/pubs/tim2022-pal-review.png",
    tags: [
      { en: "Panoramic Imaging", zh: "全景成像" },
      { en: "Review", zh: "综述" },
      { en: "Design Parameters", zh: "设计参数" },
      { en: "Scene Understanding", zh: "场景理解" },
    ],
    summary: {
      zh: "总结全景环带光学系统的核心设计参数（FoV、F/#、焦距、畸变、盲区比等）与系统设计面临的关键挑战。",
      en: "Summary of key panoramic annular optical design parameters, system trade-offs, and open challenges in panoramic imaging.",
    },
    doi: "10.1109/TIM.2022.3216675",
    post: "/posts/2025/全景环带光学系统—面临的挑战与设计参数",
    noteDate: "2025.10",
  },
];

export default readingNotes;
