// 论文阅读笔记（独立于个人 Publications 板块；期刊名不带年份，IEEE Trans 使用简写）
export const readingNotes = [
  {
    id: "note-arxiv2017-ppo",
    year: 2017,
    venue: "arXiv 2017",
    badge: "arXiv 2017",
    title: {
      en: "Proximal Policy Optimization Algorithms",
      zh: "近端策略优化算法",
    },
    authors: "John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford, Oleg Klimov",
    image: "/images/reading-notes/ppo/fig05_ppo_fig1.png",
    tags: [
      { en: "Reinforcement Learning", zh: "强化学习" },
      { en: "PPO", zh: "PPO" },
      { en: "Clipped Surrogate", zh: "截断代理目标" },
      { en: "GAE", zh: "广义优势估计" },
      { en: "Math Derivations", zh: "数学推导" },
    ],
    summary: {
      zh: "衔接 TRPO 梳理 PPO（arXiv:1707.06347v2, 2017）第 1–5 节的理论与工程脉络：剖析 TRPO 在二阶求解、噪声层与参数共享上的局限，逐区间推导截断代理目标 L^CLIP 的悲观下界机制与多样本单峰约束效应，对比自适应 KL 惩罚基线，并完整整理参数共享联合目标、截断 GAE（含原文指数勘误与望远镜相消证明）及多轮小批量一阶优化流程。",
      en: "Study note on Proximal Policy Optimization (Schulman et al., OpenAI, 2017) bridging from TRPO: analyzing TRPO's second-order and architecture limitations, piecewise derivation of the clipped surrogate objective L^CLIP and its pessimistic lower bound, adaptive KL penalty baseline, shared-parameter joint objective, truncated GAE (with typo erratum and telescoping proof), and multi-epoch minibatch Actor-Critic updates.",
    },
    doi: "10.48550/arXiv.1707.06347",
    post: "/posts/2026/arXiv17-Proximal Policy Optimization Algorithms (PPO)",
    noteDate: "2026.12",
  },
  {
    id: "note-icml2015-trpo",
    year: 2015,
    venue: "ICML 2015",
    badge: "ICML 2015",
    title: {
      en: "Trust Region Policy Optimization",
      zh: "信赖域策略优化",
    },
    authors: "John Schulman, Sergey Levine, Philipp Moritz, Michael I. Jordan, Pieter Abbeel",
    image: "/images/reading-notes/trpo/paper_fig01.png",
    tags: [
      { en: "Reinforcement Learning", zh: "强化学习" },
      { en: "TRPO", zh: "TRPO" },
      { en: "Trust Region", zh: "信赖域" },
      { en: "Natural Gradient", zh: "自然策略梯度" },
      { en: "Math Derivations", zh: "数学推导" },
    ],
    summary: {
      zh: "系统梳理 ICML 2015 经典论文 TRPO 的理论与算法脉络：基于性能差异引理与 α-耦合构造单调策略改进下界，通过硬信赖域与平均 KL 松弛、Single Path / Vine 重要性采样估计及解析 Fisher-向量积 + 共轭梯度 + 回溯线性搜索实现大规模非线性策略稳健优化，并在统一视角下沟通自然策略梯度、标准策略梯度与策略迭代。",
      en: "Comprehensive analysis of Trust Region Policy Optimization (ICML 2015): deriving monotonic policy improvement guarantees via the performance difference lemma and α-coupling, relaxing to average KL trust-region constraints, Single Path and Vine importance-sampling estimators, Fisher-vector product + conjugate gradient + backtracking line search, and unified connections to NPG, VPG, and policy iteration.",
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
