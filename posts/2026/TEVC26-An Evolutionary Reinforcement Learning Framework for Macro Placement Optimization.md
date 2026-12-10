---
title: "TEVC26：宏单元布局优化的进化强化学习框架（ERLPlace）"
titleEn: "IEEE TEVC 2026: An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization (ERLPlace)"
readingNote: true
tags: [强化学习, 进化算法, PPO, 宏单元布局, EDA]
categories: [强化学习交叉应用]
date: 2026-12-10
description: "朱庆灵、胡子洋、林秋镇、Carlos A. Coello Coello、毛军发、李坚强等（IEEE TEVC 2026）深度阅读笔记：EDA 宏单元布局问题建模、四级评价体系（HPWL / PositionMask / WireMask / Critic）、进化算法与 PPO-Clip 核心原理、ERLPlace 同构种群精英交叉与双分区共享池五子算法拆解，以及 ISPD2005 基准实验与消融分析。"
descriptionEn: "In-depth study note on Zhu et al. (IEEE Trans. Evolutionary Computation, 2026): VLSI macro placement formulation, 4-level evaluation hierarchy (HPWL / PositionMask / WireMask / Critic), EA & PPO-Clip foundations, ERLPlace homogeneous-population elite element-wise crossover with rollback and dual-partition shared-buffer PPO (Algorithms 1–5), plus ISPD2005 benchmarks and ablations."
articleGPT: "本文为深圳大学李坚强、毛军发、朱庆灵及 Carlos A. Coello Coello 团队发表于 IEEE Transactions on Evolutionary Computation (2026) 的论文《An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization》的逐节深度阅读笔记。笔记系统梳理了超大规模集成电路后端物理设计中宏单元布局的问题定义、半周线长（HPWL）与双掩码（PositionMask / WireMask）评价体系，回顾了进化算法（EA）与 PPO-Clip 的核心机理，完整拆解了 ERLPlace 的同构 U-Net 种群、精英逐元素权重交叉与退化回滚（Algorithm 1）、双分区统一共享经验回放池（Algorithm 3）及全员 PPO 局部梯度开发（Algorithm 2）五大子算法，并复现解析了 ISPD2005 六大基准电路的实验与消融结果。"
references:
  - title: "An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization"
    author: "Qingling Zhu, Ziyang Hu, Qiuzhen Lin, Carlos A. Coello Coello, Junfa Mao, Jianqiang Li"
    journal: "IEEE Transactions on Evolutionary Computation, 2026"
    url: "https://doi.org/10.1109/TEVC.2026.3740954"
---

# An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization

> *An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization*（宏单元布局优化的进化强化学习框架 ERLPlace）个人学习笔记 · 发表期刊：**IEEE Transactions on Evolutionary Computation**, 2026（DOI: [10.1109/TEVC.2026.3740954](https://doi.org/10.1109/TEVC.2026.3740954)）

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *An Evolutionary Reinforcement Learning Framework for Macro Placement Optimization* |
| **作　　者** | Qingling Zhu, Ziyang Hu, Qiuzhen Lin, Carlos A. Coello Coello (Fellow, IEEE), Junfa Mao (Fellow, IEEE), Jianqiang Li\* (Fellow, IEEE) |
| **研究机构** | 深圳大学、墨西哥 CINVESTAV-IPN 等 |
| **发表期刊** | **IEEE Transactions on Evolutionary Computation** (IEEE TEVC), Accepted 2026 |
| **DOI 链接** | [10.1109/TEVC.2026.3740954](https://doi.org/10.1109/TEVC.2026.3740954) |

::: tex-theorem 论文核心概要
- <strong>研究问题</strong>：现代超大规模集成电路（VLSI）后端物理设计中的宏单元布局（Macro Placement）需要在严格零重叠与布线拥塞受控约束下最小化总半周线长（HPWL），离散组合空间可达 $10^{2500}$ 量级；单智能体强化学习（如 MaskPlace、EfficientPlace）受限于单一策略权重采样的经验同质化，样本效率有限且易陷入局部次优解。
- <strong>核心方法</strong>：提出统一同构种群进化强化学习框架 <strong>ERLPlace</strong>：维护 $n$ 个结构完全一致的 U-Net Actor-Critic 策略种群 $P=\{\pi_{	heta_1},\dots,\pi_{	heta_n}\}$，周期性交替执行<strong>全局精英逐元素权重交叉与退化回滚</strong>（Algorithm 1 & 4，概率 $0.2$ 复制精英标量权重，次轮性能下降则回滚）以及<strong>基于双分区共享经验池的全员 PPO-Clip 局部梯度开发</strong>（Algorithm 2 & 3，50% 历史最优轨迹 + 50% FIFO 近期轨迹），在不增加总环境交互次数的条件下兼顾全局探索与局部精修。
- <strong>主要结论</strong>：在 ISPD2005 六个公开基准电路（规模最高达 1,329 个宏单元、112 万条互连网）上，1,000 次环境交互预算下 ERLPlace 在 5/6 电路上取得最低 HPWL（Adaptec2 较 EfficientPlace 降低 $10.39\%$，Bigblue3 降低 $6.20\%$）；在严格等时间截断条件下仍在 4/6 电路上保持领先，消融实验验证了 EA 早期快速探索与 RL 后期梯度精细化的互补作用。
:::

## 导读：原文逐节精读地图、技术脉络与全局符号词典

芯片宏单元布局是典型的<strong>“高维离散几何约束 + 长程序贯决策 + 延迟全局收益”</strong>交叉优化问题。单靠进化算法（EA）在百万维神经网络或千宏坐标空间中随机变异效率较低；单靠单智能体强化学习（RL）则因固定策略权重导致的经验同质化而较易陷入局部次优解。图 1 概括了原文 ERLPlace 从问题定义到双通道进化–强化学习闭环的五阶流程；表 1 给出原文章节、公式、算法、图表与本笔记的对应索引；表 2 汇总全文 EDA 布局、进化计算与强化学习符号定义，便于对照查阅。

![图 1：ERLPlace 宏单元布局优化框架“问题形式化 → 掩码评价 → 精英权重交叉与回滚 → 双分区共享池 PPO → 基准实证”五阶全景研究脉络图。](/images/reading-notes/erl-mp/fig01_roadmap.png)

<strong>表 1：原文章节、公式、算法及图表与本阅读笔记的精确对应索引表</strong>

| <strong>原文位置</strong> | <strong>原文核心内容 / 元素</strong> | <strong>笔记章节</strong> | <strong>本笔记深度拆解、配图与教学算例安排</strong> |
| :--- | :--- | :--- | :--- |
| Abstract, Sec. I, II-A, II-E (pp. 1–4) | 摘要、芯片宏单元布局定义、PPA、式 (4)、布图规划区分 | 第 1.1–1.4 节 | 中英文完整摘要；EDA 物理设计全流程图；宏/引脚/网表画布映射图；零重叠/拥塞对比图；$10^{2500}$ 组合爆炸与人工对齐偏见解析 |
| Sec. II-B–II-E, Table I, Fig. 1 (pp. 3–4) | 优化类方法、学习类方法、ERL 综述、CORE 对比 | 第 2.1–2.3 节 | 技术路线全景图；Table I 完整复现与扩展；DREAMPlace 弹簧–静电算例、SA 退火手算、WireMask-BBO 流程、EfficientPlace 树搜索局限、CORE vs. ERLPlace 架构图 |
| Sec. II-A, III-B–III-C, Eqs. 1–4, Fig. 3 | HPWL 公式 (1)–(3)、PositionMask、WireMask、即时奖励与状态价值 | 第 3.1–3.3 节 | 四级评价体系全景图；多引脚包围盒 vs 真实走线图；原文 Fig. 3 精读；$5\times 4$ 全网格逐格手算图；伸缩求和证明；两步短视反例证明 Critic 不可替代性 |
| 前置算法基础（脱离芯片独立拆解） | 进化算法（EA）通用机理与 PPO-Clip 核心精要 | 第 4.1–4.2 节 | 纯 EA 五要素与代际闭环图；4 维实向量手算演化（含正向重组与破坏性交叉）；块级 vs 逐元素交叉对比；PPO-Clip 简明回顾与截断曲线图 |
| Sec. III-A–III-C, Fig. 2, Eq. 5, Tables II–III, Algs. 1–5 | MDP 建模、U-Net 架构、双通道框架与五个子算法 | 第 5.1–5.4 节 | MDP 与变量总表；U-Net Actor-Critic 数据流图；原文 Fig. 2 精读 + 双通道机理图；Algs. 1–5 完整伪代码、逐行拆解、状态机图、经验池演进图、分布偏移深度辨析与双智能体两轮手算推演 |
| Sec. IV–V, Figs. 4–6, Tables IV–VIII (pp. 10–15) | ISPD2005 基准、主实验、等时分析、消融、超参数与局限 | 第 6.1–6.6 节 | 复现 Tables IV–VIII；整理 Figs. 4–6 实验现象；分析 Bigblue3 消融差异与五项超参数规律；总结局限边界 |

<strong>表 2：全篇核心 EDA 布局、评价工具、进化算法与强化学习符号速查词典</strong>

| <strong>符号 / 记号</strong> | <strong>所属模块</strong> | <strong>精确定义与工程含义</strong> |
| :--- | :--- | :--- |
| $M_i = (w_i, h_i)$ | EDA 布局对象 | 第 $i$ 个宏单元（Macro Module），宽为 $w_i$、高为 $h_i$，共有 $K$ 个待放宏 $\{M_0,\dots,M_{K-1}\}$ |
| $P^i = (P_x^i, P_y^i)$ | EDA 几何引脚 | 某条互连网 $\mathrm{net}$ 中第 $i$ 个引脚（Pin）在芯片画布上的二维坐标；宏移位时其全部引脚刚性平移 |
| $\mathrm{net}, \mathrm{netlist}, C_{ij}$ | EDA 拓扑连接 | $\mathrm{net}$ 为需电气互连的一组引脚集合；$\mathrm{netlist}$ 为全部网的集合；$C_{ij}$ 表征模块间连接关系 |
| $W_{\mathrm{net}}, H_{\mathrm{net}}, \mathrm{HPWL}$ | 物理评价代理 | 单条网最小轴对齐包围盒的宽与高（原文式 1–2），总半周线长 $\mathrm{HPWL}=\sum_{\mathrm{net}}(W_{\mathrm{net}}+H_{\mathrm{net}})$（式 3） |
| $\mathrm{Overlap}, \mathrm{Congestion}$ | 布局硬约束 | 宏单元重叠面积（必须严格为 $0$）与布线拥塞度（须不超过阈值 $\epsilon$，原文式 4） |
| $E$ | RL 交互环境 | 芯片宏单元布局 MDP 环境（沿用 EfficientPlace 设定，见 Alg. 5） |
| $\mathrm{PositionMask}_t$ | 状态 / 约束工具 | 与画布网格同尺寸的二值矩阵：$1$ 表示待放宏 $M_t$ 锚定此处不越界且无重叠，$0$ 表示非法 |
| $\mathrm{WireMask}_t$ | 状态 / 代价工具 | 与画布网格同尺寸的连续矩阵：每个网格元素值等于将 $M_t$ 放于此处引起的总 HPWL 增量 $\Delta L_t$ |
| $s_t, a_t, r_t$ | MDP 轨迹要素 | 第 $t$ 步状态 $s_t=(\mathrm{WireMask}_t,\mathrm{PositionMask}_t)$、落点动作 $a_t=(x_t,y_t)$ 与即时奖励 $r_t=-\mathrm{WireMask}_t[a_t]$ |
| $R, r, s^*$ | 轨迹与适应度 | 一整局放置轨迹 $R=[(s_1,a_1,r_1),\dots,(s_K,a_K,r_K)]$；整局累计得分 $r=\sum_t r_t$；历史最优布局解 $s^*$ |
| $P = \{\pi_{\theta_1},\dots,\pi_{\theta_n}\}$ | 统一同构种群 | 由 $n=\lvert P\rvert$ 个网络结构完全一致、仅权重 $\theta_i$ 不同的 Actor-Critic 策略智能体组成的共享种群 |
| $\pi_\theta^*, \mathrm{CrossoverProb}$ | 全局搜索（EA） | 当前轮适应度最高的精英策略（不参与被覆盖）；逐元素权重交叉概率（默认 $0.2$） |
| $\hat{\theta},\; \theta_{\mathrm{iter}-1},\; \mathrm{Global\_Flag}$ | 回滚保护机制 | 交叉前备份的策略参数快照与上一轮是否刚执行全局交叉的布尔标志，用于性能退化时撤销交叉 |
| $B = \{B_{\mathrm{best}}, B_{\mathrm{new}}\}$ | 双分区经验池 | 全体个体共享的统一回放池（总容量 $2\lvert P\rvert$）：优质区 $B_{\mathrm{best}}$（50%）与 FIFO 近期区 $B_{\mathrm{new}}$（50%） |
| $V_\phi(s_t), \hat{A}_t$ | 长期价值评价 | Critic 网络输出的状态价值标量估计与优势函数估计，用于衡量当前落点相对状态基线的超额优劣 |
| $r_t(\theta), L^{\mathrm{CLIP}}(\theta), \epsilon$ | 局部搜索（PPO） | 重要性采样概率比 $\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}$、PPO 截断代理目标（原文式 5）与裁剪超参数（默认 $\epsilon=0.2$） |

## 1. 论文完整摘要与芯片宏单元布局问题背景深度拆解

### 1.1 论文完整摘要（对应原文 Abstract）

::: math-deriv 原文英文摘要（Abstract）

In modern electronic design automation systems, macro placement optimization is critical for improving chip performance while reducing manufacturing costs. Reinforcement Learning (RL) has shown promising potential in automating macro placement without human intervention, but its inherently low sample efficiency restricts effective exploration in large state spaces and increases the risk of convergence to local optima. To overcome these limitations, this paper presents <strong>ERLPlace</strong>, a novel framework that integrates the global exploration capability of Evolutionary Algorithms (EAs) with the local exploitation strength of RL to automatically generate high-quality overlap-free macro placements. ERLPlace provides several distinct advantages compared to previous approaches. First, global search capacity is enhanced by performing crossover between the population and elite agents, which introduces diverse candidate solutions for RL and facilitates broader exploration to avoid local optima. Underperforming individuals are eliminated and rolled back to the prior states, mitigating randomness and improving robustness. Second, local search capacity is enhanced by RL, which leverages gradient-based updates to iteratively refine agent policies. Third, EA and RL are tightly coupled through a shared replay buffer and update mechanism. This way, agents in RL can effectively leverage collective experience from the EA during the training process, facilitating that it can escape from suboptimal solutions. Comprehensive experimental evaluations conducted on public benchmarks demonstrate that ERLPlace outperforms existing RL and EA-based methods in macro placement optimization.
:::

::: tex-amber 摘要中文译文
在现代电子设计自动化（EDA）系统中，宏单元布局（Macro Placement）优化对于提升芯片性能同时降低制造成本至关重要。强化学习（RL）已在无需人工干预的前提下展现出实现自动化宏单元布局的良好潜力，但其固有的<strong>低样本效率</strong>制约了在超大规模状态空间中的有效探索，并增加了收敛至局部最优解的风险。为克服上述局限，本文提出了 <strong>ERLPlace</strong>——一种将进化算法（EA）的全局探索能力与强化学习（RL）的局部开发优势深度融合的新型框架，用于自动生成高质量、无重叠的宏单元布局方案。与已有方法相比，ERLPlace 具备三项显著优势：

1. <strong>全局搜索增强与回滚防护</strong>：通过在种群个体与精英智能体之间执行参数交叉，为 RL 引入多样化的候选策略与广域探索能力以规避局部最优；对于交叉后表现退化的个体，予以淘汰并回滚至交叉前的历史状态，从而抑制随机性带来的负面冲击并提升鲁棒性；
2. <strong>局部梯度开发增强</strong>：借助 RL 基于策略梯度的迭代更新机制，对智能体策略进行精细化局部改进；
3. <strong>共享经验池紧密耦合</strong>：EA 与 RL 通过统一共享的经验回放池与交替更新机制深度耦合，使 RL 智能体在训练过程中能够充分复用整个 EA 种群积累的群体经验，从而有效跳出次优解。

在公开标准基准数据集（ISPD2005）上的全面实验表明，ERLPlace 在宏单元布局优化任务中优于现有基于 RL 与基于 EA 的代表性方法。
:::

### 1.2 宏观学科背景：从超大规模集成电路与 EDA 物理设计流程讲起

本节从电子设计自动化（EDA）物理设计流程出发，明确宏单元布局在芯片设计链条中的层级定位、输入条件与输出目标。

现代超大规模集成电路（VLSI）如高端 CPU、GPU、AI 加速器与手机 SoC，单颗芯片已集成数十亿（billions-node）晶体管与异构功能模块，已无法依靠人工绘制版图连线，而必须依赖<strong>电子设计自动化（Electronic Design Automation, EDA）</strong>软件工具链完成从算法逻辑到硅片光刻版图的全流程转换。整个芯片后端物理设计（Physical Design）的核心步骤如图 2 所示。

![图 2：现代集成电路后端物理设计（Physical Design）五阶段流程及“宏单元布局”的关键承上启下定位示意图。](/images/reading-notes/erl-mp/fig02_eda_flow.png)

原文第 II-E 节专门区分了<strong>“布图规划（Floorplanning）”</strong>与<strong>“宏单元布局（Macro Placement）”</strong>的定位差异（近期工作 CORE [48] 同样结合了 EA 与 RL，但其针对的是上一层的布图规划）。表 3 汇总了三个相邻设计环节的区别。

<strong>表 3：芯片物理设计三大相邻环节的核心区别（依据原文 Sec. II-A 与 Sec. II-E 整理）</strong>

| <strong>物理设计阶段</strong> | <strong>设计对象与尺寸尺度</strong> | <strong>核心决策内容</strong> | <strong>核心目标及与本文的层级关系</strong> |
| :--- | :--- | :--- | :--- |
| <strong>布图规划</strong><br>（Floorplanning） | 芯片整体外框、子系统功能模块 | 确定芯片总长宽尺寸、供电网络规划、I/O 端口位置及各子模块面积分配 | 更高层的宏观规划阶段（如 CORE [48] 在 MCNC/GSRC 上采用 B*-Tree 编码优化面积与线长）；为宏单元布局提供“既定画布”。 |
| <strong>宏单元布局</strong><br>（Macro Placement） | 数百至上千个<strong>大尺寸异构宏</strong>（如 SRAM 存储体、DSP、硬核 IP），长宽比差异较大 | 在<strong>已划定的固定二维画布区域内</strong>，确定每一块宏单元的精确二维坐标 $(x_i, y_i)$ | <strong>本文唯一核心研究阶段</strong>。宏单元尺寸较大且存在显著的全局耦合效应，位置确定后通常保持固定，直接决定全局互连线长、拥塞分布及剩余给标准单元的布放通道。 |
| <strong>标准单元布局</strong><br>（Standard Cell Placement） | 数十万至数百万个<strong>微小且等高</strong>的基础逻辑门（与非门、触发器等） | 在宏单元落定后的空白硅片区域内，成行排布全部标准单元 | 承接宏单元布局之后的细粒度阶段（在 ISPD2005 基准中每个电路含 21 万至 110 万个单元）；宏布局质量直接决定本阶段的收敛下限。 |

### 1.3 问题核心要素拆解：芯片画布、宏单元、引脚与网表

结合原文 Sec. II-A，宏单元布局的输入与几何对象包含四个基础要素（图 3）：

1. <strong>二维芯片画布（Chip Canvas）</strong>：一块给定长宽尺寸的矩形平面区域（在基于视觉网格的 RL 算法如 MaskPlace、EfficientPlace、ERLPlace 中，画布被离散化为 $G \times G$ 的网格矩阵，例如 $128\times 128$、$256\times 256$ 或 $512\times 512$），左下角为坐标原点 $(0,0)$。所有宏单元必须完整落在画布边界之内，不得伸出画布外。
2. <strong>宏单元（Macro Module）</strong>：记为 $M_i = (w_i, h_i)$（$i \in \{0, 1, \dots, K-1\}$），表示第 $i$ 块大尺寸电路模块的宽度 $w_i$ 与高度 $h_i$。在芯片中，宏单元通常是片上静态随机存储器（SRAM）、锁相环（PLL）或专用加速器硬核，它们尺寸远大于标准逻辑单元，且彼此大小形状各异。一旦决定宏单元的参考锚点坐标（例如左下角坐标 $(x_i, y_i)$），它在画布上占据的闭矩形区域 $[x_i, x_i+w_i]\times[y_i, y_i+h_i]$ 即被完全锁定。
3. <strong>引脚（Pin）</strong>：记为 $P^k = (P_x^k, P_y^k)$，是宏单元表面用于对外传输电信号的接线端子。每个宏单元上通常分布着数个至数十个引脚（例如 ISPD2005 的 Bigblue3 中 1,293 块宏上共有 43,111 个宏引脚）。<strong>关键几何刚体性质</strong>：引脚相对所属宏单元的局部偏移量是固化的，当宏单元在画布上平移 $(\Delta x, \Delta y)$ 时，其上所有引脚随之刚性平移 $(\Delta x, \Delta y)$。
4. <strong>网表（Netlist）与连接关系 $C_{ij}$</strong>：网表 $\mathrm{netlist}$ 由逻辑综合阶段输出，包含大量互连网（$\mathrm{net} \in \mathrm{netlist}$）。每一条 $\mathrm{net}$ 是一个引脚集合，规定这些引脚须通过金属导线连成同一电气节点（可为 2 引脚网或多引脚网）。网表仅规定模块间的连接拓扑，不包含几何坐标；宏单元布局的任务即是在画布上为各宏确定满足约束的几何位置。

![图 3：芯片宏单元布局核心要素拆解与全局耦合效应教学算例：（a）输入网表仅定义引脚连接拓扑；（b）在 5× 4 芯片画布上固定 A(0,0)、B(4,2) 后，将 C 从 (1,1) 移至 (2,1) 会导致 C 的红/蓝引脚刚性平移，一条网变长而另一条网变短。](/images/reading-notes/erl-mp/fig03_problem_elements.png)

### 1.4 优化目标、两大硬约束与组合爆炸本质（对应原文式 4）

芯片设计的核心工程目标是 <strong>PPA 三大指标</strong>——即<strong>功耗（Power）、性能/时序（Performance/Timing）与面积（Area）</strong>。在宏单元布局阶段，<strong>总互连线长（Wire Length）</strong>之所以成为最核心的优化目标，源于一条清晰的半导体物理因果链：

- <strong>线长 $\to$ 性能（时序延迟）</strong>：芯片内金属导线存在寄生电阻 $R$ 与寄生电容 $C$，互连越长，$RC$ 信号传播延迟越大，芯片最高工作主频越低；
- <strong>线长 $\to$ 功耗</strong>：更长的导线意味着更大的负载电容，每次数字信号 0/1 翻转充放电消耗的动态功耗 $P_{\mathrm{dyn}} \propto C V^2 f$ 随之显著增加；
- <strong>线长 $\to$ 拥塞与面积成本</strong>：导线整体越短，单位面积上需要穿行的金属走线通道越少，布线拥塞越轻，芯片良率越高、制造成本越低。

由于精确金属线长必须等到最后一步“详细布线”完成才能测出，布局阶段普遍采用<strong>半周线长（Half-Perimeter Wire Length, HPWL）</strong>作为高速代理目标（详见第 3.1 节）。据此，原文 Sec. II-A 将宏单元布局严格形式化为如下<strong>带硬约束的组合优化问题（原文式 4）</strong>：

$$
\begin{aligned}
\min_{\{(x_i, y_i)\}_{i=0}^{K-1}} &\quad \sum_{\mathrm{net} \in \mathrm{netlist}} \mathrm{HPWL}(\mathrm{net}) \\
\text{s.t.} &\quad \mathrm{Overlap}\big(M_i \in \{M_0, M_1, \dots, M_{K-1}\}\big) = 0, \\
&\quad \mathrm{Congestion}\big(M_i \in \{M_0, M_1, \dots, M_{K-1}\}\big) \le \epsilon.
\end{aligned}
\tag{4}
$$

式 (4) 中的两条硬约束具有严格的物理要求（图 4 展示了四类空间状态）：

1. <strong>零重叠约束（$\mathrm{Overlap} = 0$）</strong>：同一硅片平面上任意两块宏单元的内部矩形面积交集必须为零（边缘允许相接），且所有宏均须完整位于芯片画布边界之内。
2. <strong>布线拥塞约束（$\mathrm{Congestion} \le \epsilon$）</strong>：局部区域内所需穿过的互连导线数量（布线需求）不能超过该区域金属层所能提供的物理走线轨道上限（布线资源）。若多个宏单元过度聚集导致局部通道阻塞，即使总 HPWL 很小，后续布线器也会因布线资源不足而出现违规或布线失败，导致芯片无法流片。

![图 4：芯片宏单元布局四类空间状态直观对比：（a）越界与（b）宏间重叠直接违背物理合法性，由 PositionMask 严格剔除；（c）局部狭窄通道易诱发走线拥塞；（d）理想布局兼顾零重叠、短线长与均匀空间通道。](/images/reading-notes/erl-mp/fig04_constraints.png)

::: tex-amber 问题复杂度特征：$10^{2500}$ 级状态空间与人工对齐偏好
原文第 I 节概括了芯片宏单元布局的两项基本特征：

1. <strong>超大规模离散状态空间</strong>：现代芯片包含数百至数千个异构宏模块，网格画布上的合法布局组合数可达 $10^{2500}$ 或更高，远高于围棋的约 $10^{360}$，无法依赖穷举搜索求解。
2. <strong>人工对齐偏好（Cognitive Bias）</strong>：人类物理设计工程师通常倾向于将宏模块按规则正交对齐方式对齐排列，较少尝试不规则错位；而自动化布局方法不受该习惯限制，往往生成相对圆润、不规则的排布，将高互联度宏更紧密地聚集，从而获得更短的总线长。

:::

## 2. 芯片宏单元布局现有研究方法全景与直观算例解析

为明确 ERLPlace 的技术定位，原文第 II-B 至 II-E 节及 Table I 将当前主流宏单元布局技术系统划分为<strong>“基于优化（Optimization-based）”、“基于学习（Learning-based）”与“混合进化强化学习（ERL）”</strong>三大阵营。理解各类方法的两个核心切入点在于：<strong>（1）它在搜索空间中直接维护的对象是什么？（一组坐标、一个布局序列，还是一套可复用的神经网络权重？）（2）它靠什么机制生成下一个更好的布局？</strong>

图 5 给出了领域技术路线全景演进图，表 4 完整复现了原文 Table I 并补充了各类方法的核心原理与主要局限。

![图 5：芯片宏单元布局三大研究技术路线全景对比与本文 ERLPlace 演进定位图。](/images/reading-notes/erl-mp/fig05_methods_tree.png)

<strong>表 4：芯片宏单元布局代表性方法汇总对比（完整复现原文 Table I 并补充工作原理与核心局限）</strong>

| <strong>方法名称</strong> | <strong>年份</strong> | <strong>学习类</strong> | <strong>优化类</strong> | <strong>核心工作机理（搜索对象）</strong> | <strong>主要局限</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GraphPlacement [6] | 2021 | $\checkmark$ | $\times$ | GNN 编码网表 + 序贯 RL 落子 | 密度作软约束易重叠；需 5 万次交互，样本效率偏低 |
| DeepPR [14] | 2021 | $\checkmark$ | $\times$ | 联合布局布线端到端 RL | 软密度约束易违规，线长优化表现偏弱 |
| PRNet [36] | 2022 | $\checkmark$ | $\times$ | 策略梯度布局 + 生成式布线网络 | 同样存在软约束重叠与高采样成本问题 |
| MaskPlace [12] | 2022 | $\checkmark$ | $\times$ | 视觉网格 + PositionMask/WireMask | 消除重叠问题，但单智能体在线 RL 易早熟收敛 |
| ChiPFormer [11] | 2023 | $\checkmark$ | $\times$ | 离线 Decision Transformer 序列预测 | 强依赖离线示范轨迹，在线状态探索受限 |
| EfficientPlace [13] | 2024 | $\checkmark$ | $\times$ | 聚焦当前宏视图 + 全局搜索树 $T$ | 搜索树全部基于单一固定权重，探索多样性仍受限 |
| DREAMPlace [10] | 2019 | $\times$ | $\checkmark$ | GPU 加速静电类比连续梯度下降 | 必须后处理合法化消重叠，导致线长明显恶化 |
| SA [8, 49] | 2023 | $\times$ | $\checkmark$ | 随机坐标扰动/交换 + 模拟退火 | 无法复用历史知识，超大规模下收敛极慢 |
| WireMask-BBO [9] | 2024 | $\times$ | $\checkmark$ | 黑箱寻优（坐标交换 EA）+ WireMask 贪心 | 不能处理未见状态，缺乏跨实例/状态泛化能力 |
| CORE [48] | 2025 | $\checkmark$ | $\checkmark$ | 聚类 EA + B*-Tree RL 协同（布图规划） | 面向高层布图规划；隔离式种群且保留随机变异 |
| <strong>ERLPlace（本文）</strong> | <strong>2026</strong> | $\checkmark$ | $\checkmark$ | <strong>统一同构种群 + 精英权重交叉 + 共享池 PPO</strong> | <strong>等交互预算下运行时间略增（质量–效率权衡）</strong> |

### 2.1 基于优化的方法（Optimization-based Methods，对应原文 Sec. II-B）

优化类方法把宏单元布局直接看成<strong>以模块坐标 $\{(x_i,y_i)\}$ 为决策变量的数学最优化问题</strong>，不训练神经网络策略，而是针对当前这一张电路从头搜索最优坐标。它又细分为解析优化法与黑箱优化法两大分支。

#### 2.1.1 分支一：解析优化法（Analytical Methods）——以 DREAMPlace 为例

解析优化法（涵盖二次规划 [22]–[28] 与直接梯度下降 [10, 29]–[31]）的核心思路在于<strong>“先松弛连续化，再借梯度高速求解”</strong>。原问题式 (4) 中的绝对值 $\mathrm{HPWL}$ 不可微、零重叠约束又是高度非凸的离散硬约束。以 GPU 加速的标志性算法 <strong>DREAMPlace [10]</strong> 为例，其物理机制可类比为<strong>“弹簧–静电平衡系统”</strong>：

1. <strong>连续松弛建模</strong>：把每条网的连线近似为光滑可微的“弹性弹簧势能”（如 Log-Sum-Exp 光滑线长 $\widetilde{W}(\boldsymbol{x},\boldsymbol{y})$），引脚拉得越远，弹簧拉力越大；把画布上的模块重叠密度类比为“同性静电荷排斥势能” $D(\boldsymbol{x},\boldsymbol{y})$，模块重叠越严重，静电斥力越强。于是硬约束问题被松弛为无约束光滑目标：

$$
\min_{\boldsymbol{x},\boldsymbol{y}}\; \widetilde{W}(\boldsymbol{x},\boldsymbol{y}) + \lambda \, D(\boldsymbol{x},\boldsymbol{y}).
$$

2. <strong>梯度下降求解</strong>：将 $(\boldsymbol{x},\boldsymbol{y})$ 视作神经网络参数，调用深度学习框架的自动微分在 GPU 上高速迭代下降，迅速得到一个线长很短、宏观分布较均匀的连续布局。
3. <strong>主要局限——后处理合法化（Legalization）引发线长反弹</strong>：由于密度项仅为软惩罚而非硬约束，梯度下降结束时大尺寸宏单元之间仍可能残留重叠。随后须借助额外的合法化算法或人工调整将重叠宏推开，这一位移往往破坏连续优化阶段的连线长度，使最终 HPWL 明显增大，并增加寻找可行解的难度。

![图 6：解析优化法（如 DREAMPlace）工作原理与局限示意：连续松弛通过线长拉力与密度斥力快速收敛，但对大尺寸宏单元进行后处理合法化消除重叠时，常伴随线长反弹。](/images/reading-notes/erl-mp/fig06_analytical_demo.png)

#### 2.1.2 分支二：黑箱优化法（Black-box Optimization）——模拟退火 SA 与 WireMask-BBO

黑箱优化法不要求目标函数可微，直接把布局评价看作一个输入坐标、输出线长的“黑箱打分器”，通过反复试探改进方案：

- <strong>模拟退火（Simulated Annealing, SA）[8, 32, 49]</strong>：

  - <strong>工作原理</strong>：从一张初始完整布局 $S_{\mathrm{curr}}$（线长 $L_{\mathrm{curr}}$）出发，随机执行微小扰动（例如平移一块宏，或互换两块宏的坐标）得到候选布局 $S_{\mathrm{new}}$（线长 $L_{\mathrm{new}}$），记变化量 $\Delta L = L_{\mathrm{new}} - L_{\mathrm{curr}}$。若 $\Delta L \le 0$（线长更短），直接接受；若 $\Delta L > 0$（线长暂时变差），则以 Metropolis 概率 $P_{\mathrm{accept}} = \exp(-\Delta L / T)$ 概率性接受该较差解，以避免陷入局部极值。随着迭代推进，温度 $T$ 逐步冷却降温，后期几乎只接受更优解。
  - <strong>数值示例</strong>：假设当前移动宏 $C$ 使总线长暂时增加 $\Delta L = +2$。在早期高温 $T = 10$ 时，接受概率为 $e^{-2/10} \approx 81.9\%$，允许暂时接受较差解以跳出局部极值；到后期低温 $T = 0.5$ 时，接受概率降至 $e^{-2/0.5} = e^{-4} \approx 1.8\%$，搜索逐步收敛于当前邻域。
  - <strong>主要局限</strong>：SA 的随机扰动缺乏历史经验指导，在大规模网表下收敛较慢、计算效率偏低（在 Table VI 的 1k 预算下，SA 的 HPWL 为 $102.84\times 10^5$ 至 $270.46\times 10^5$，明显高于学习类方法）。
- <strong>WireMask-BBO（线长掩码引导的黑箱优化）[9]</strong>：

  - <strong>工作原理</strong>：NeurIPS 2024 提出的黑箱优化框架。外层采用黑箱优化器（原文指出<strong>坐标交换进化算法 Coordinate Exchange EA</strong> 在该框架下表现较好，优于部分早期 RL 算法）生成宏单元顺序或坐标候选；内层放置每块宏时，调用类似 MaskPlace 的 <strong>WireMask 执行贪心后处理</strong>，直接选取合法且当前增量线长最小的网格落位。
  - <strong>特点与局限</strong>：结合 WireMask 贪心后处理减少了纯 SA 的无先验随机试放，显著提升了黑箱搜索效率；但该方法仍针对单一电路直接搜索坐标，难以泛化至未见状态（unseen states），且内层贪心策略易受局部短视影响。

### 2.2 基于学习的方法（Learning-based Methods，对应原文 Sec. II-C）

与优化类方法“一次摆好全部宏再微调”截然不同，基于强化学习的方法将芯片宏单元布局建模为一个<strong>序贯决策过程（Markov Decision Process, MDP）</strong>：先由启发式规则固定宏单元的放置顺序（例如按面积从大到小或按互连度排序），然后让神经网络智能体从一张<strong>空画布（Empty Canvas）</strong>开始，每一步决定<strong>当前这一块宏</strong>放在画布的哪个坐标，直到全部 $K$ 块宏落位完成（原论文 Fig. 1，见图 7）。

![图 7：原论文 Figure 1：芯片宏单元布局的马尔可夫决策过程（MDP）序贯落子示意。从空画布开始，智能体在每个时间步观察当前已放宏格局，按预设顺序依次为下一块宏选择坐标落点，直至所有宏放置完毕形成完整布局方案。](/images/reading-notes/erl-mp/fig07_orig_fig1_mdp.png)

学习类方法演进经历了三个清晰阶段：

1. <strong>早期图神经网络与联合布线 RL（GraphPlacement [6]、DeepPR [14]、PRNet [36]）</strong>：Google 发表在 <em>Nature</em> (2021) 的 GraphPlacement 首次用图神经网络编码电路网表并结合 RL 实现自动布局；随后的 DeepPR 与 PRNet 进一步打通布局与布线的联合学习。然而，它们在训练中将密度作为<strong>软奖励惩罚项</strong>，生成的布局仍可能违背零重叠硬约束，且策略训练开销较大（如 GraphPlacement 需 5 万次环境交互）。
2. <strong>像素级视觉掩码 RL（MaskPlace [12] 与 EfficientPlace [13]）</strong>：

  - <strong>MaskPlace</strong> 将芯片画布转换为像素图像网格，首次引入<strong>位置掩码（PositionMask）</strong>在动作采样前直接屏蔽所有越界与重叠格子，从数学机制上 100% 根除了宏重叠问题，并利用<strong>线长掩码（WireMask）</strong>显式提供逐格线长增量视觉特征，大幅缩短生成时间；
  - <strong>EfficientPlace</strong>（ICML 2024，本文最核心的直接对比 SOTA 基线）在 MaskPlace 基础上做出两项关键升级：（i）精简视觉输入，只向网络展示与当前待放宏强相关的局部画布掩码；（ii）引入<strong>全局搜索树 $T$（Global Search Tree）</strong>，在若干关键步骤展开多条前瞻推演分支，寻找更有潜力的解空间。
3. <strong>离线序列决策模型（ChiPFormer [11]）</strong>：借鉴 Decision Transformer 思路，从离线收集的布局轨迹数据集中学习状态–动作–回报序列上下文，预测后续落点，可在一定程度上降低在线试错成本，但探索边界高度受限于离线数据集本身。

::: tex-amber 单策略探索局限：为何引入全局搜索树的 EfficientPlace 仍易受限于局部最优
对照图 8 可以看出，EfficientPlace 虽通过全局搜索树 $T$ 对部分布局状态展开多条推演分支，但整棵搜索树的所有落点采样仍依赖<strong>同一套固定的神经网络权重 $\theta$</strong>。当权重 $\theta$ 形成特定布局偏好时，不同分支采集的轨迹往往较为相似，进而限制了状态空间覆盖度，使策略较难脱离局部最优盆地。

<strong>ERLPlace 的改进思路</strong>是维护包含 $n$ 套<strong>不同参数权重 $\{\theta_1, \dots, \theta_n\}$ 的策略种群</strong>：各策略并行与环境交互、共享经验池并定期通过交叉交换参数，在保持相同总环境交互次数的前提下扩展状态空间探索范围。
:::

![图 8：单策略 RL（EfficientPlace）与多种群协同框架（ERLPlace）的状态空间探索机制本质对比图。](/images/reading-notes/erl-mp/fig08_single_vs_pop.png)

### 2.3 进化强化学习混合范式与研究动机（对应原文 Sec. II-D, II-E）

<strong>进化强化学习（Evolutionary Reinforcement Learning, ERL）</strong>旨在将 EA 的无梯度全局群体搜索与 RL 的有梯度高效策略开发结合起来。按融合方式，文献 [37] 将其划分为三大分支：EA 辅助 RL、RL 辅助 EA 以及 EA 与 RL 协同优化，诞生了 ERL [38]、CERL [39]、PDERL [40]、CEM-RL [41]、ERL-Re2 [42]、VEB-RL [43]、EvoRainbow [44] 等一系列在游戏、运动控制与机器人操作中表现优异的通用算法，也有研究将其用于奖励函数自动设计（Evo-Reward [45]、Eureka [46]、R* [47]）。

在芯片物理设计领域，与本文最接近的相关工作是 Li 等人于 NeurIPS 2025 提出的 <strong>CORE [48]</strong>。原文 Sec. II-E 对比了 CORE（代表经典隔离式 ERL 架构）与 ERLPlace（统一同构种群架构）的四项差异，如图 9 所示：

1. <strong>任务层级不同</strong>：CORE 针对更高层的<strong>布图规划（Floorplanning）</strong>（在 MCNC/GSRC 上基于 B*-Tree 树结构编码模块相对空间关系）；ERLPlace 是<strong>首个成功应用于复杂宏单元布局（Macro Placement）的 ERL 框架</strong>（在百万网级 ISPD2005 固定画布上基于像素视觉掩码操作）。
2. <strong>种群组织形式不同（隔离双轨 vs. 统一单池）</strong>：传统 ERL 与 CORE 区分“EA 进化种群”与“独立 RL 智能体”——EA 种群生成经验供 RL 训练，RL 个体定期插入 EA 种群；而 <strong>ERLPlace 不区分 EA 个体与 RL 个体</strong>，所有成员均为携带完整 Actor-Critic 网络的同构策略，既参与精英权重交叉，又全部接受 PPO 梯度更新。
3. <strong>扰动探索方式不同（随机变异 vs. 梯度取代变异）</strong>：传统 ERL 在 EA 侧依赖随机参数变异，在超大规模芯片状态空间中探索效率较低；ERLPlace <strong>以有方向的 PPO 梯度更新替代传统 EA 随机变异</strong>，并保留带回滚保护的精英逐元素交叉实现跨区域跳变。
4. <strong>经验回放机制不同（普通池 vs. 双分区统一池）</strong>：ERLPlace 专门设计了 50% 历史精英区 $B_{\mathrm{best}}$ + 50% 近期滚动区 $B_{\mathrm{new}}$ 的双分区共享池，防止普通 FIFO 池被大量陷入局部最优的旧经验淹没，持续牵引整个种群朝全局最优演进。

![图 9：传统隔离式 ERL（含 CORE [48]）与本文 ERLPlace 统一同构双通道架构的机制对比图。](/images/reading-notes/erl-mp/fig09_core_vs_erlplace.png)

## 3. 宏单元布局与强化学习评价工具拆解

在强化学习与工程优化的交叉问题中，<strong>评价工具（Evaluation Tools）</strong>承担着关键桥梁作用：既需要准确度量工程物理目标，又需要将其转化为强化学习可用的<strong>状态代价场、单步即时反馈、整局进化适应度与长期状态价值</strong>。若评价计算过慢，强化学习难以完成千次级交互；若评价仅关注局部眼前增量，智能体则可能因追求当前最小线长增量而挤占后续宏的布放空间。

图 10 展示了 ERLPlace 构建的<strong>四级递进评价工具链</strong>，表 5 梳理了每一级评价工具的计算主体、触发时机与下游用途。下面逐层拆解各工具的数学定义与工作方式。

![图 10：ERLPlace 交叉评价工具的四级递进架构：从物理几何包围盒（HPWL）逐级转化为视觉代价场、环境即时奖励、进化适应度与 Critic 长期状态价值。](/images/reading-notes/erl-mp/fig10_eval_hierarchy.png)

<strong>表 5：ERLPlace 全部核心评价工具的计算公式、执行主体、触发时机与下游用途总览</strong>

| <strong>评价工具 / 指标</strong> | <strong>数学定义 / 形态</strong> | <strong>谁在何时计算</strong> | <strong>在 ERLPlace 中的核心用途</strong> |
| :--- | :--- | :--- | :--- |
| 部分/终局线长 $L_t$ | $\sum_{\mathrm{net}}(W_{\mathrm{net}}+H_{\mathrm{net}})$ | 环境在每次落子后增量更新 | 度量当前部分或完整布局的总半周线长，作为最终质量评判基准（Table VI–VIII）。 |
| PositionMask$_t$ | $\{0,1\}^{G\times G}$ 二值矩阵 | 环境在放置第 $t$ 块宏之前扫描 | 作为硬约束掩码，在 Actor 输出概率前屏蔽重叠与越界位置，保证 $\mathrm{Overlap}=0$。 |
| WireMask$_t$ | $\mathbb{R}_{\ge 0}^{G\times G}$ 连续代价矩阵 | 环境在放置第 $t$ 块宏之前扫描 | （1）作为视觉状态输入告知网络逐格线长代价；（2）落子后直接查表读取即时奖励。 |
| 即时奖励 $r_t$ | $-\mathrm{WireMask}_t[a_t] = -(L_t - L_{t-1})$ | 环境在执行动作 $a_t$ 之后立刻返回 | 写入单步经验元组 $(s_t, a_t, r_t)$，提供稠密逐步反馈（相比仅终局给分的稀疏奖励更易学习）。 |
| 整局总回报 $r$ | $\sum_{t=1}^K r_t = L_0 - L_K$ | Alg. 5 一局放完全部宏后累加 | （1）Alg. 1 选拔精英个体 $\pi_\theta^*$ 的适应度；（2）Alg. 3 经验池 $B_{\mathrm{best}}$ 准入门槛；（3）Alg. 4 交叉后退化回滚判定标准。 |
| 状态价值 $V_\phi(s_t)$ | Critic 网络输出的标量值 | Critic 在观察状态 $s_t$ 时前向预测 | 估计从当前残局 $s_t$ 继续放完剩余所有宏的期望累积回报，充当方差削减基线与长期前瞻评价器。 |
| 优势估计 $\hat{A}_t$ | 基于轨迹回报与 $V_\phi(s_t)$ 构造 | Alg. 2 在 PPO 更新前针对缓冲池计算 | 判断历史动作 $a_t$ 比状态 $s_t$ 的平均水平好多少（$\hat{A}_t>0$ 鼓励增大概率，$\hat{A}_t<0$ 压低概率）。 |

### 3.1 第一级评价工具：半周线长（HPWL，原文式 1–3）

#### 3.1.1 为什么用“最小包围盒半周长”作为布线长度的物理代理？

在芯片制造中，金属走线通常沿水平（$x$ 轴）与垂直（$y$ 轴）两个正交方向布设（曼哈顿几何）。精确计算多引脚网的真实走线长度需考虑直角最小斯坦纳树（RMST）、金属层通孔及绕障问题；对于包含上百万条网的电路（如 Bigblue3 有 $1{,}123{,}170$ 条网），在布局迭代中反复调用真实布线器的计算开销过高，无法支撑强化学习高频交互。

因此，EDA 领域广泛采用<strong>半周线长（Half-Perimeter Wire Length, HPWL）</strong>作为极速、精准的一阶几何代理。对网表中的任意一条网 $\mathrm{net} \in \mathrm{netlist}$，取其当前所有已落地引脚的横、纵坐标极值，围成一个能包住该网全部引脚的<strong>最小轴对齐矩形包围盒（Minimum Axis-Aligned Bounding Box）</strong>。原文式 (1)–(3) 严格定义为：

$$
W_{\mathrm{net}} = \max_{P^i \in \mathrm{net}} P_x^i - \min_{P^i \in \mathrm{net}} P_x^i, \tag{1}
$$

$$
H_{\mathrm{net}} = \max_{P^i \in \mathrm{net}} P_y^i - \min_{P^i \in \mathrm{net}} P_y^i, \tag{2}
$$

$$
\mathrm{HPWL} = \sum_{\forall \mathrm{net} \in \mathrm{netlist}} \big(W_{\mathrm{net}} + H_{\mathrm{net}}\big), \tag{3}
$$

其中 $P^i = (P_x^i, P_y^i)$ 表示该网第 $i$ 个引脚的二维坐标。由于矩形的完整周长是 $2(W_{\mathrm{net}} + H_{\mathrm{net}})$，取其一半 $W_{\mathrm{net}} + H_{\mathrm{net}}$ 故称<strong>“半周线长”</strong>。

::: math-toolbox HPWL 的三条核心几何性质（结合图 11 理解）

1. <strong>2 引脚与 3 引脚网的精确性</strong>：当一条网仅有 2 个引脚时，HPWL 等于两点的曼哈顿距离 $|x_1-x_2|+|y_1-y_2|$；当仅有 3 个引脚时，直角最小斯坦纳树长度也严格等于包围盒半周长 $W_{\mathrm{net}} + H_{\mathrm{net}}$。
2. <strong>多引脚网的下界性与“内部引脚不敏感性”</strong>：当网包含 4 个及以上引脚时，HPWL 是真实最小斯坦纳树长度的严格下界（真实布线往往需要额外的内部支线与绕障增量）。且只要极值引脚 $(\min x, \max x, \min y, \max y)$ 不动，在包围盒内部随意移动其余引脚<strong>不会改变该网的 HPWL</strong>。
3. <strong>增量更新效率</strong>：放置或移动一块宏 $M_t$ 时，只需重算<strong>包含 $M_t$ 引脚的局部网集合</strong>的边界极值变化，无需遍历整张百万网表，单步计算耗时较短。

:::

![图 11：半周线长（HPWL）几何特性示意图：（a）2 引脚与（b）3 引脚网中 HPWL 严格等于直角最小斯坦纳树长度；（c）4 引脚及以上网中 HPWL 是真实布线长度的严格下界，且包围盒内部引脚微调不改变极值。](/images/reading-notes/erl-mp/fig11_hpwl_geom.png)

::: tex-amber 教学算例复算：结合图 3(b) 手算 HPWL
回顾第 1.3 节的 $5\times 4$ 微缩芯片画布：$A$ 固定在 $(0,0)$（红引脚在 $(1,0)$），$B$ 固定在 $(4,2)$（两个蓝引脚在 $(4,2)$ 和 $(4,3)$）；待放宏 $C$ 尺寸为 $2\times 2$，当其左下角锚点位于 $(x,y)$ 时，红引脚在 $(x,y)$、蓝引脚在 $(x+1, y+1)$：

- <strong>当 $C$ 放在 $(1,1)$ 时</strong>：红网引脚为 $\{(1,0),(1,1)\}$，故 $W_{\mathrm{red}}=1-1=0,\; H_{\mathrm{red}}=1-0=1$，红网贡献 $0+1=1$；蓝网引脚为 $\{(4,2),(4,3),(2,2)\}$，故 $W_{\mathrm{blue}}=4-2=2,\; H_{\mathrm{blue}}=3-2=1$，蓝网贡献 $2+1=3$。总 $\mathrm{HPWL} = 1 + 3 = \mathbf{4}$。
- <strong>当 $C$ 右移到 $(2,1)$ 时</strong>：红网引脚变为 $\{(1,0),(2,1)\}$，贡献 $(2-1)+(1-0)=2$；蓝网引脚变为 $\{(4,2),(4,3),(3,2)\}$，贡献 $(4-3)+(3-2)=2$。总 $\mathrm{HPWL} = 2 + 2 = \mathbf{4}$。可见同一移动对不同网产生反向拉扯，评价必须汇总与该宏相连的<strong>全部网</strong>。

:::

### 3.2 第二级评价工具：PositionMask 与 WireMask（对应原文 Fig. 3）

在宏单元布局的 MDP 建模中，每放置一块新宏 $M_t$ 之前，环境不以裸坐标列表作为状态，而是构造两张与芯片画布网格同尺寸的二维矩阵——<strong>位置掩码（PositionMask）</strong>与<strong>线长掩码（WireMask）</strong>——将几何约束与逐格线长增量表示为双通道图像输入（最初由 MaskPlace [12] 提出，经 EfficientPlace [13] 精简为仅面向当前待放宏的视图，并被 ERLPlace 沿用）。

原论文 Fig. 3（图 12）给出了 $10\times 10$ 网格上放置第 3 块宏 $M_3$ 时的双掩码示意。由于原图未标注坐标系、各宏锚点与引脚归属，图 12 在原图之上叠加了<strong>左下角网格坐标、$M_1/M_2/M_3$ 锚点、红/绿两网全部待连引脚及右图对应网格高亮</strong>：

![图 12：原论文 Figure 3 叠加精解标注版：PositionMask（左）与 WireMask（右）的网格坐标、宏锚点与双网引脚对应关系。原点 (0,0) 位于画布左下角；M_1(4× 1)、M_2(3× 5) 为已放置宏，M_3(3× 2) 为待放宏（左图用虚线同时展示了候选位 A 与候选位 B 两个示例）。](/images/reading-notes/erl-mp/fig12_orig_fig3_masks.png)

::: tex-amber 图 12 坐标与数值对应说明
以画布左下角为原点 $(0,0)$（$x\in\{0,\dots,9\}$ 向右、$y\in\{0,\dots,9\}$ 向上），图 12 中各宏尺寸、锚点、引脚及增量数值的对应关系如下：

1. <strong>锚点约定（左下角格子）</strong>：所有宏均以<strong>左下角格子 $(x,y)$</strong>（等价于矩形左下顶点 $(x,y)$）作为放置锚点：

  - 已放 $M_1$（宽 $4$、高 $1$）：锚点 $(1,8)$，占据 $[1,5]\times[8,9]$；
  - 已放 $M_2$（宽 $3$、高 $5$）：锚点 $(6,3)$，占据 $[6,9]\times[3,8]$；
  - 待放 $M_3$（宽 $3$、高 $2$）：若锚点选 $(x,y)$，则占据 $[x,x+3]\times[y,y+2]$。检验 PositionMask：第 $y=9$ 行（顶行）全白，因 $y+2=11>10$ 向上越界；$M_1$ 右侧的 $(5,8),(6,8),(7,8)$ 三格为绿色合法，因 $M_3$ 占据 $y\in[8,10]$ 位于 $M_2$ 上方且无重叠；$(8,8)$ 为白，因 $x+3=11>10$ 向右越界。<em>（注：原图底两行 $x=8$ 处的 $(8,0),(8,1)$ 两格被原图误涂为浅绿，按宽度 $3$ 检验实际向右越界。）</em>
2. <strong>两条互连网的全部待连引脚</strong>：

  - <strong>红网（3 引脚）</strong>：连接 $M_1$ 上边引脚 红1 $(2,9)$、$M_2$ 内部引脚 红2 $(7,5)$ 以及 $M_3$ <strong>右上角</strong>引脚 红3 $(x+3,\, y+2)$。放 $M_3$ 前，红1 与红2 围出<strong>红实线框</strong> $[2,7]\times[5,9]$（半周长 $5+4=9$）；
  - <strong>绿网（3 引脚）</strong>：连接 $M_1$ 右下引脚 绿1 $(5,8)$、$M_2$ 右边引脚 绿2 $(9,4)$ 以及 $M_3$ <strong>右下角</strong>引脚 绿3 $(x+3,\, y)$。放 $M_3$ 前，绿1 与绿2 围出<strong>绿实线框</strong> $[5,9]\times[4,8]$（半周长 $4+4=8$）。
3. <strong>对照右图 WireMask 验算两个 $M_3$ 候选位（与全图 100 格数值逐一吻合）</strong>：

  - <strong>候选位 $A$（上方虚线 $M_3$，锚点 $(2,5)$）</strong>：红3 落于 $(5,7)$（位于红实线框 $[2,7]\times[5,9]$ 内，$\Delta L_{\mathrm{red}}=0$），绿3 落于 $(5,5)$（位于绿实线框 $[5,9]\times[4,8]$ 左边界，$\Delta L_{\mathrm{green}}=0$），总增量 $\Delta L = \mathbf{0}$，与右图青框格 $(2,5)$ 的数值 <strong>0</strong> 一致；
  - <strong>候选位 $B$（下方虚线 $M_3$，锚点 $(1,1)$）</strong>：红3 落于 $(4,3)$（低于红框下界 $y=5$ 达 $2$ 格，红虚线框向下扩张 $\Delta L_{\mathrm{red}}=2$），绿3 落于 $(4,1)$（超出绿框左界 $x=5$ 达 $1$ 格、低于下界 $y=4$ 达 $3$ 格，绿虚线框向左下扩张 $\Delta L_{\mathrm{green}}=1+3=4$），总增量 $\Delta L = 2 + 4 = \mathbf{6}$，与右图橙框格 $(1,1)$ 的数值 <strong>6</strong> 一致。

:::

1. <strong>PositionMask（二值合法性掩码矩阵）</strong>：尺寸为 $G\times G$，矩阵元素取值为 $0$ 或 $1$。网格 $(x,y)$ 处为 $1$（图 12 左图绿色格）当且仅当以 $(x,y)$ 为锚点放置待放宏 $M_t=(w_t, h_t)$ 的整个矩形区域既不超出画布边界，也不与任何已放宏 $M_1, \dots, M_{t-1}$ 发生内部面积重叠。

  - <strong>判定边界说明</strong>：格子 $(x,y)$ 本身空闲并不等价于 $\mathrm{PositionMask}_t[x,y]=1$。若 $(x,y)$ 靠近已放宏左侧/下侧或画布右/上边界，宏的宽度 $w_t$ 或高度 $h_t$ 延伸后仍会重叠或越界，因此对应区域均标记为 $0$（几何上等价于按待放宏尺寸对已占区域做形态学膨胀）。
2. <strong>WireMask（连续增量线长代价矩阵）</strong>：同样是尺寸为 $G\times G$ 的二维矩阵。网格 $(x,y)$ 处的数值严格定义为<strong>“假设把当前宏 $M_t$ 放在 $(x,y)$，相比放之前所引发的总 HPWL 增量”</strong>：

$$
\mathrm{WireMask}_t[x, y] = L_t(x, y) - L_{t-1}
= \sum_{\mathrm{net} \ni M_t} \Big[\mathrm{HPWL}_{\mathrm{after}(x,y)}(\mathrm{net}) - \mathrm{HPWL}_{\mathrm{before}}(\mathrm{net})\Big].
$$

  说明：放置新宏只会往已有网中新增引脚，包围盒保持不变或向外扩张，不会缩小，因此 $\mathrm{WireMask}_t[x,y] \ge 0$ 恒成立。如图 12 右图所示，黄色标 $0$ 的网格恰好位于红、绿两网原有包围盒内部，新引脚落入后不改变包围盒极值；越向右下角偏离，增量代价越大（最高为 $15$）。

为进一步说明逐格计算过程，图 13 对 $5\times 4$ 三宏教学算例给出当前布局、各宏尺寸与引脚位置，以及放置 $C$ 时的完整 $\mathrm{PositionMask}_3$ 与 $\mathrm{WireMask}_3$ 数值。

![图 13：5× 4 教学算例放置 C(2× 2) 时的布局条件与双掩码逐格计算图。（a）已放宏 A(2× 1) 位于 (0,0)（红引脚 (1,0)）、B(1× 2) 位于 (4,2)（蓝引脚 (4,2),(4,3)，放前 L_2=1），待放宏 C(2× 2) 锚点为 (x,y) 时红引脚在 (x,y)、蓝引脚在 (x+1,y+1)；（b）逐格检验无越界且无重叠得 8 个合法格；（c）逐格代入 Δ L = (|x-1|+y) + (|x-3|+max{1-y,0,y-2}) 得到增量矩阵。](/images/reading-notes/erl-mp/fig13_hand_masks.png)

<strong>逐格验算示例</strong>：在已放完 $A(2\times 1)$ 与 $B(1\times 2)$ 时，红网仅有 1 个引脚 $(1,0)$（贡献 $0$），蓝网有 2 个引脚 $(4,2),(4,3)$（宽 $0$、高 $1$，贡献 $1$），放 $C$ 前总线长 $L_2 = 1$。若将 $C(2\times 2)$ 左下角锚点放于 $(x,y)$，其红引脚 $(x,y)$ 使红网新增 $|x-1|+|y-0|$，其蓝引脚 $(x+1,y+1)$ 到旧蓝网横区间 $[4,4]$ 与纵区间 $[2,3]$ 的扩张增量为 $|(x+1)-4| + \max\{2-(y+1),\, 0,\, (y+1)-3\} = |x-3|+\max\{1-y, 0, y-2\}$。核对图 13(c) 中几个典型网格：

- 格子 $(1,0)$：按公式算得增量为 $0 + 0 + 2 + 1 = 3$，但此时 $C$ 占 $[1,3]\times[0,2]$ 与 $A([0,2]\times[0,1])$ 重叠，故图 13(b) 中 $\mathrm{PositionMask}_3=0$，该位置被屏蔽；
- 格子 $(0,1)$：合法（$\mathrm{PositionMask}_3=1$），增量为 $(1+1) + (3+0) = 5$；
- 格子 $(1,1),(2,1),(2,0),(3,0)$：均合法且增量同为 $3$（分别为 $1+2$、$2+1$、$1+2$、$2+1$），为全部合法位置中的最低单步增量。

### 3.3 第三、四级评价工具：即时奖励、整局适应度与 Critic 状态价值

基于每步的 $\mathrm{WireMask}_t$，可以依次定义强化学习与进化搜索所需的单步奖励、整局回报与长期状态价值。

#### 3.3.1 工具一与工具二：单步即时奖励 $r_t$ 与整局伸缩适应度 $r$

在 Algorithm 5 第 10 行中，当策略为当前宏 $M_t$ 选定合法落点 $a_t = (x_t, y_t)$ 后，环境直接查表给出<strong>单步即时奖励（Immediate Reward）</strong>：

$$
r_t = -\mathrm{WireMask}_t[a_t] = -\big(L_t - L_{t-1}\big) \le 0.
$$

这一做法将原本需待全部宏放完才可计算的终局稀疏目标，等价分解为每步均有明确几何含义的稠密即时反馈。整局累计回报满足伸缩求和（Telescoping Sum）恒等式：

::: tex-theorem 整局累计回报与终局总 HPWL 的等价性
设空画布初始无引脚，即 $L_0 = 0$。当策略按顺序放置完所有 $K$ 块宏生成完整布局后，Algorithm 5 累加得到的整局总奖励 $r$ 严格等于终局总半周线长的相反数：

@@PH_47@@
:::

由此，最大化整局累计回报 $r$ 在数学上等价于最小化原问题式 (4) 的最终总半周线长 $\mathrm{HPWL}_{\mathrm{final}}$。在 ERLPlace 框架中，标量 $r$ 同时承担三项功能：

1. 在 <strong>EA 全局搜索（Algorithm 1）</strong>中，作为各策略个体的适应度，用于选拔当轮精英策略 $\pi_\theta^*$；
2. 在 <strong>回滚判断（Algorithm 4 第 7 行）</strong>中，通过比较交叉前后两轮的 $r_{\mathrm{iter}-1}$ 与 $r_{\mathrm{iter}}$，判断是否出现性能退化；
3. 在 <strong>双分区经验池（Algorithm 3 第 6 行）</strong>中，通过比较 $r$ 与 $B_{\mathrm{best}}$ 中的最低分，决定新轨迹是否替换进入精英区。

#### 3.3.2 工具三：Critic 状态价值 $V_\phi(s_t)$ 与优势 $\hat{A}_t$——为何不能仅按 WireMask 单步贪心

既然 $\mathrm{WireMask}_t$ 已给出每个合法网格的即时线长增量，为何不每步直接贪心选取其最小值点 $(x^*, y^*) = \operatorname*{arg\,min}_{(x,y)} \mathrm{WireMask}_t[x,y]$，而需要训练 Actor 与 Critic 网络？原因在于 $\mathrm{WireMask}_t$ 仅反映当前单步的局部线长增量，无法预判当前落子对后续未放置宏的可用空间与连线长度造成的影响。图 14 以两步决策算例说明了这一差异。

![图 14：两步决策对比算例：单步 WireMask 无法区分第 2 步的两个候选位置，而长期回报存在差异。图中标出了各宏全部引脚坐标与每步线长增量：放完 A 后，将 B 放于 (4,2) 或 (3,1) 时，蓝网两引脚均相距 1 格，故第 2 步即时奖励均为 r_2=-1；但选择二为第 3 步的 C 保留了紧邻位置，使第 3 步最优奖励由 -3 提升至 -2（总回报由 -4 提升至 -3）。](/images/reading-notes/erl-mp/fig14_myopic_example.png)

基于上述差异，Critic 价值网络 $V_\phi(s_t)$ 与优势估计 $\hat{A}_t$ 的作用可以概括为两点：

- <strong>状态价值函数 $V_\phi(s_t)$</strong>：在观察到第 $t$ 步双掩码图像（$\mathrm{WireMask}_t$ 与 $\mathrm{PositionMask}_t$ 组成的状态 $s_t$）后，Critic 经 4 层卷积与 2 层全连接（表 7）输出标量 $V_\phi(s_t) \approx \mathbb{E}_{\pi_\theta}\!\left[\sum_{k=t}^{K} \gamma^{k-t} r_k \mid s_t\right]$，用于估计从当前残局出发、按当前策略放完剩余所有宏的期望累计回报。例如图 14 中，选择二进入的后继状态 $s_3'$ 在最优后续策略下的价值为 $-2$，高于选择一的 $-3$。
- <strong>优势函数 $\hat{A}_t$</strong>：在局部 PPO 更新（Algorithm 2）中，直接以轨迹回报更新策略方差较大；用实际轨迹回报（或时序差分回报）减去状态价值基线 $V_\phi(s_t)$ 构造优势估计 $\hat{A}_t$，可以衡量动作 $a_t$ 相对该状态平均水平的超额收益，从而在更新时提高 $\hat{A}_t > 0$ 动作的概率并降低 $\hat{A}_t < 0$ 动作的概率。

::: math-deriv 原文细节说明：拥塞约束 $\mathrm{Congestion}\le\epsilon$ 在实际评价工具中的处理方式
对照原文式 (4) 与算法伪代码，两项硬约束的实际实现方式有所区别：

- 原文式 (4) 在问题定义中同时列出了<strong>零重叠（$\mathrm{Overlap}=0$）</strong>与<strong>拥塞受控（$\mathrm{Congestion}\le\epsilon$）</strong>两项约束；
- 在实际运行的环境交互（Algorithm 5）中，零重叠由 PositionMask 在动作选择前以硬屏蔽严格保证；而单步奖励 $r_t = -\mathrm{WireMask}_t[a_t]$ 仅显式计入 HPWL 增量，未直接包含详细布线拥塞数值。原文 Sec. II-A 与 Sec. IV-B 指出，HPWL 与布线拥塞具有较强相关性，缩短总 HPWL 并结合较均匀的宏空间分布有助于缓解拥塞；原文 Sec. V 亦明确将“未直接优化和评估时序、功耗与详细布线质量”列为当前工作的局限之一。

:::

## 4. 核心算法数学基础独立拆解：进化算法（EA）与 PPO 精要

本节暂时抽离芯片宏单元布局背景，先从通用算法原理出发，梳理本文所依托的两类算法基础——<strong>进化算法（Evolutionary Algorithm, EA）</strong>与<strong>近端策略优化（PPO-Clip）</strong>。考虑到此前笔记已对 PPO 做过完整推导，本节重点拆解<strong>进化算法的基本工作机制、交叉粒度与数值演化算例</strong>，随后对 PPO-Clip 中与本文直接相关的三个要点作简明回顾。

### 4.1 进化算法（EA）算法原理拆解

#### 4.1.1 基本概念：无梯度黑箱全局搜索

考虑最大化一个非凸、多峰且不可微的黑箱目标函数：

$$
\max_{\boldsymbol{x} \in \mathcal{X}} \; f(\boldsymbol{x}),
$$

其中 $\boldsymbol{x}$ 可以是二进制串、实数向量，也可以是神经网络的全部权重参数。基于单点梯度的优化方法每次仅依据局部梯度更新当前解，一旦进入局部极值区域便难以跳出；而<strong>进化算法（EA）</strong>借鉴生物演化中的选择、重组与变异机制，同时维护由多个候选解构成的种群，在搜索空间中并行评估多个位置，定期将高适应度个体（精英）的基因片段重组至其他个体，并通过扰动引入新的候选解。

标准进化算法通常包含五个核心步骤（代际闭环流程见图 15）：

1. <strong>个体编码与种群初始化（Representation & Population Initialization）</strong>：

  - 每个候选解 $\boldsymbol{x}_i$ 称为一个<strong>个体（Individual / 染色体）</strong>，其内部各分量称为<strong>基因（Gene）</strong>；同时维护的 $n$ 个个体组成第 $g$ 代<strong>种群（Population）</strong> $P^{(g)} = \{\boldsymbol{x}_1^{(g)}, \boldsymbol{x}_2^{(g)}, \dots, \boldsymbol{x}_n^{(g)}\}$。
  - 初始种群 $P^{(0)}$ 通常在搜索空间 $\mathcal{X}$ 内随机均匀采样生成，从而在初始阶段具备多点覆盖能力。
2. <strong>适应度评价（Fitness Evaluation）</strong>：

  - 将每个个体送入目标函数（或仿真环境）评估，得到标量<strong>适应度（Fitness）</strong> $F_i = f(\boldsymbol{x}_i)$。EA 对 $f(\cdot)$ 的连续性和可微性没有要求，仅依赖个体间适应度的相对排序。
3. <strong>选择与精英保留（Selection & Elitism）</strong>：

  - 常见选择算子包括轮盘赌选择（适应度越高被选为父代的概率越大）、锦标赛选择（随机抽取 $k$ 个个体比较取胜者）以及<strong>精英保留策略（Elitism）</strong>——直接锁定当前种群中适应度最高的个体 $\boldsymbol{x}^* = \operatorname*{arg\,max}_{\boldsymbol{x}\in P^{(g)}} f(\boldsymbol{x})$，使其原封不动进入下一代，防止随机交叉或变异破坏已有最优解。
4. <strong>交叉重组（Crossover / Recombination）</strong>：

  - 交叉是 EA 区别于多起点随机搜索的核心算子。通过交换或复制两个父代个体（如精英 $\boldsymbol{x}^*$ 与普通受体 $\boldsymbol{x}_b$）的部分基因片段，构造兼具双方特征的新子代 $\boldsymbol{x}'$。按操作粒度可分为：

  - <strong>单点/块级交叉（Block-wise / Layer-wise Crossover）</strong>：将一整段连续基因（例如神经网络的整层权重矩阵）整体替换；
  - <strong>逐元素均匀交叉（Element-wise / Uniform Crossover）</strong>：对每个分量独立以概率 $p_c$ 决定是否用精英对应分量 $x_j^*$ 覆盖受体的 $x_{b,j}$，未命中时保留受体原值。
5. <strong>变异（Mutation）与环境生存选择（Survival Selection）</strong>：

  - 经典 EA 通过对基因施加小概率随机扰动（如二进制位翻转或实数加高斯噪声 $\boldsymbol{x}' \leftarrow \boldsymbol{x}' + \mathcal{N}(\boldsymbol{0}, \sigma^2 I)$）引入新基因，避免种群过早趋同（早熟收敛）。
  - 随后对子代重新评估适应度，按优胜劣汰或回滚规则决定保留哪些个体进入下一代 $P^{(g+1)}$。

![图 15：通用进化算法（EA）代际演化闭环流程图。注：在本文 ERLPlace 中，第 5 步无方向随机变异被有方向的 PPO 策略梯度更新所替代，第 6 步则具体化为“交叉前后对比退化回滚”机制。](/images/reading-notes/erl-mp/fig15_ea_loop.png)

#### 4.1.2 手算示例：逐元素交叉的正向重组与性能退化

为在不涉及具体芯片应用的前提下说明逐元素交叉的双向作用（既可能改善适应度，也可能引发退化并需要回滚保护），下面给出一个 4 维实数向量寻优算例：

::: tex-amber 算法手算例：4 维实向量进化与逐元素交叉的正/负重组对比
<strong>任务设定</strong>：寻找目标向量 $\boldsymbol{u} = (2.0,\; -1.0,\; 3.0,\; 0.5)$，适应度函数定义为负平方误差（越大越好，理论最高分为 $0$）：

$$
f(\boldsymbol{w}) = -\sum_{j=1}^{4} (w_j - u_j)^2.
$$

<strong>第 1 步（当前种群与适应度评价）</strong>：设种群含 3 个个体：

- 个体 $\boldsymbol{e} = (2.0,\; -1.0,\; 2.0,\; 0.5)$：仅第 3 维偏差 $1$，适应度 $f(\boldsymbol{e}) = -(0^2 + 0^2 + (-1)^2 + 0^2) = \mathbf{-1.0}$（当前最高，选为精英）；
- 个体 $\boldsymbol{b} = (0.0,\; -3.0,\; 3.0,\; 0.5)$：第 1、2 维偏差较大，但第 3 维恰好等于 $3.0$，适应度 $f(\boldsymbol{b}) = -(4 + 4 + 0 + 0) = \mathbf{-8.0}$；
- 个体 $\boldsymbol{c} = (2.0,\; 1.0,\; 1.0,\; -0.5)$：适应度 $f(\boldsymbol{c}) = -(0 + 4 + 4 + 1) = \mathbf{-9.0}$。

<strong>第 2 步（精英保留 + 逐元素均匀交叉，设交叉概率 $p_c = 0.25$）</strong>：精英 $\boldsymbol{e}$ 原封不动保留。以受体 $\boldsymbol{b}$ 为例，对每个分量 $j\in\{1,2,3,4\}$ 独立抽取 $u_j\sim\mathrm{Uniform}(0,1)$，若 $u_j < 0.25$ 则用精英分量 $e_j$ 覆盖 $b_j$，否则保留原值。对比两种抽样结果（图 16）：

- <strong>情景 A（正向重组，命中第 1、2 维）</strong>：抽得 $(0.12, 0.18, 0.65, 0.80)$，第 1、2 维被精英覆盖，第 3、4 维保留受体 $\boldsymbol{b}$ 原值 $\implies$ 子代 $\boldsymbol{b}' = (\mathbf{2.0}, \mathbf{-1.0}, 3.0, 0.5)$。重新评价适应度：

$$
f(\boldsymbol{b}') = -(0^2 + 0^2 + 0^2 + 0^2) = \mathbf{0.0}
$$

   该结果高于原精英 $\boldsymbol{e}$，达到全局最优。
- <strong>情景 B（破坏性交叉，命中第 3 维）</strong>：抽得 $(0.71, 0.54, 0.09, 0.42)$，仅第 3 维被精英的 $2.0$ 覆盖，受体原本准确的 $3.0$ 被替换 $\implies$ 子代 $\boldsymbol{b}'' = (0.0, -3.0, \mathbf{2.0}, 0.5)$。重新评价适应度：

$$
f(\boldsymbol{b}'') = -(4 + 4 + 1 + 0) = \mathbf{-9.0} < -8.0
$$

   该结果低于交叉前的适应度，发生性能退化。

<strong>小结（与第 5 节 ERLPlace 设计的对应关系）</strong>：

1. <strong>交叉可整合不同个体的局部优势</strong>：精英总分最高，但并非每一维都最优；非精英个体总分较低，仍可能包含较优的局部基因分量（如 $\boldsymbol{b}$ 的第 3 维）。逐元素交叉将两者组合，有助于跨出局部极值。
2. <strong>交叉需要配套“评估 + 退化回滚”</strong>：随机覆盖也可能破坏受体原有的优良分量（情景 B）。对交叉后的子代重新评估并在退化（$-9.0 < -8.0$）时回滚恢复原值，可保留正向改进并抑制随机退化。
3. <strong>高维参数空间需要梯度更新辅助</strong>：当参数维度扩大到深度神经网络的 $D \sim 10^5\text{-}10^6$ 维时，仅依靠随机高斯变异难以找到上升方向，因此需要引入基于反向传播的局部梯度优化（PPO）替代无方向随机变异。

:::

![图 16：脱离具体应用的 4 维实向量逐元素交叉算例图解：同一交叉算子既可能整合双方优势产生全局最优解（情景 A），也可能覆盖受体优良分量导致退化（情景 B），说明了评估与回滚保护机制的必要性。](/images/reading-notes/erl-mp/fig16_ea_example.png)

### 4.2 近端策略优化（PPO-Clip）核心要点回顾（简明版）

由于 PPO 算法已在先前笔记中完成推导，此处仅梳理与本文 ERLPlace 直接相关的三个要点：

1. <strong>Actor-Critic 架构与优势函数</strong>：策略网络（Actor $\pi_\theta(a\mid s)$）根据当前状态输出动作概率分布；价值网络（Critic $V_\phi(s)$）估计状态价值以降低策略梯度方差，并构造优势估计 $\hat{A}_t$——$\hat{A}_t > 0$ 表示动作 $a_t$ 优于该状态平均表现（应提高其采样概率），$\hat{A}_t < 0$ 表示劣于平均表现（应降低其采样概率）。
2. <strong>重要性采样比率与 PPO-Clip 截断目标（对应原文式 5）</strong>：为了复用一批采样轨迹执行多轮（本文为 10 个 epoch）小批量梯度上升，同时限制单次策略更新幅度以防训练不稳定，定义新旧策略在同一状态–动作对上的概率比（重要性权重）：

$$
r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)},
$$

  最大化如下截断代理目标函数（原文式 5）：

$$
L^{\mathrm{CLIP}}(\theta) = \mathbb{E}_t\!\Big[\min\big(r_t(\theta)\hat{A}_t,\; \mathrm{clip}(r_t(\theta),\, 1-\epsilon,\, 1+\epsilon)\hat{A}_t\big)\Big],
\tag{5}
$$

  其中裁剪超参数取默认 $\epsilon = 0.2$（信任区间 $[0.8, 1.2]$）。截断曲线如图 17 所示：

  - <strong>当 $\hat{A}_t > 0$（正优势动作）</strong>：允许增大 $r_t(\theta)$，但超过 $1+\epsilon = 1.2$ 后目标函数变平（梯度为零），避免过度更新；例如旧概率 $0.4$、新概率 $0.6$（$r_t=1.5$）、$\hat{A}_t=+2$ 时，$\min(1.5\times 2, 1.2\times 2) = 2.4$，超出区间部分不再提供额外激励。
  - <strong>当 $\hat{A}_t < 0$（负优势动作）</strong>：允许压低 $r_t(\theta)$，但低于 $1-\epsilon = 0.8$ 后停止进一步降低；而若负优势动作的概率反被推高（如 $r_t = 1.5$、$\hat{A}_t=-2$），$\min(-3.0, -2.4) = -3.0$ 不予截断，保留完整梯度将其拉回。
3. <strong>与多种群共享经验池结合时的分布偏移问题</strong>：标准 PPO 假设训练样本由当前策略 $\pi_{\theta_{\mathrm{old}}}$ 自身采样（On-policy）；而在 ERLPlace 中，种群内多个不同权重的策略将各自轨迹统一写入共享经验池 $B$。当个体甲使用个体乙采样的轨迹执行 PPO 更新时，$r_t(\theta)$ 可能偏离 $1$。原文 Sec. III-B 对该混合样本更新的数学合法性与稳定机制给出了专门解释，详见第 5.3.5 节。

![图 17：PPO-Clip 截断代理目标函数几何示意图：通过 [1−ε, 1+ε] 信任区间限制单样本的最大正向更新步幅，该性质也是 ERLPlace 能在多策略共享经验池上稳定运行 PPO 的关键机制之一。](/images/reading-notes/erl-mp/fig17_ppo_clip.png)

## 5. ERLPlace 方法解析：强化学习建模与五个子算法拆解

在明确问题背景、评价工具及 EA/PPO 各自原理后，本节进入原文第 III 节的核心内容：ERLPlace 如何将芯片宏单元布局建模为强化学习任务、如何通过双通道框架结合进化计算与策略梯度，以及五个子算法（Algorithms 1–5）的具体执行逻辑。

### 5.1 强化学习建模：MDP 五元组与 U-Net 双网络架构

#### 5.1.1 宏单元布局的 MDP 映射与连续/离散变量总表

ERLPlace 沿用 EfficientPlace [13] 的环境封装，将放置 $K$ 块宏单元的组合优化问题展开为一个长度为 $K$ 步的<strong>有限视界确定性状态转移 MDP</strong>：

- <strong>固定排序前提</strong>：进入 MDP 前，先由启发式规则确定宏单元的放置顺序 $(M_1, M_2, \dots, M_K)$，智能体每一步不决定“选择哪块宏”，仅决定“将当前宏 $M_t$ 放置在画布的哪个网格”；
- <strong>状态空间 $\mathcal{S}$</strong>：第 $t$ 步环境返回当前待放宏对应的双通道二维视觉掩码 $s_t = (\mathrm{WireMask}_t,\, \mathrm{PositionMask}_t)$，其中 $\mathrm{WireMask}_t \in \mathbb{R}_{\ge 0}^{G\times G}$、$\mathrm{PositionMask}_t \in \{0,1\}^{G\times G}$；原文 Sec. III-B 同时指出编码器还融合了网表连接信息与时间步嵌入（time step embeddings）以增强上下文表征；
- <strong>动作空间 $\mathcal{A}$</strong>：离散二维网格坐标 $a_t = (x_t, y_t) \in \{0,\dots,G-1\}^2$（按电路规模设定网格分辨率 $G \in \{128, 256, 512\}$，单步候选格最多达 $512\times 512 = 262{,}144$ 个），受 $\mathrm{PositionMask}_t[x_t, y_t] = 1$ 的硬约束限制；
- <strong>状态转移 $\mathcal{P}$</strong>：执行动作 $a_t$ 后，环境将 $M_t$ 固定在 $(x_t, y_t)$，同步更新相连网的引脚包围盒，并为下一块宏 $M_{t+1}$ 重新生成双掩码 $s_{t+1}$；
- <strong>即时奖励 $\mathcal{R}$</strong>：$r_t = -\mathrm{WireMask}_t[a_t] = -(L_t - L_{t-1})$，放完全部 $K$ 块宏即回合结束（done）。

为避免混淆“画布物理空间”与“策略权重空间”两套不同维度的决策对象，表 6 对 ERLPlace 全流程中的所有连续与离散变量进行了系统分类。

<strong>表 6：ERLPlace 全流程核心决策对象、状态与参数的连续/离散属性分类总表</strong>

| <strong>变量 / 对象名称</strong> | <strong>数学属性</strong> | <strong>典型取值范围 / 维度</strong> | <strong>所处空间与更新驱动机制</strong> |
| :--- | :--- | :--- | :--- |
| 宏落点动作 $a_t=(x_t,y_t)$ | <strong>离散网格</strong> | $\{0,\dots,G-1\}^2$（$G=128/256/512$） | <strong>芯片画布空间</strong>：由 Actor 网络在 PositionMask 过滤后按概率分布采样产生。 |
| 位置掩码 $\mathrm{PositionMask}_t$ | <strong>二值离散</strong> | $\{0,1\}^{G\times G}$ | <strong>环境状态输入</strong>：环境几何碰撞检测生成，作为动作空间硬屏障。 |
| 线长掩码 $\mathrm{WireMask}_t$ | <strong>非负实值</strong> | $\mathbb{R}_{\ge 0}^{G\times G}$ | <strong>环境状态输入</strong>：逐格扫描 HPWL 增量生成，兼具视觉特征与奖励查表功能。 |
| 即时奖励 $r_t$ / 整局得分 $r$ | <strong>连续实数</strong> | $r_t \le 0,\; r = -\mathrm{HPWL}_{\text{final}}$ | <strong>评价反馈空间</strong>：驱动 PPO 优势估计、经验池准入、精英选择与回滚判定。 |
| Actor / Critic 权重 $\theta_i, \phi_i$ | <strong>高维连续</strong> | $\mathbb{R}^D$（百万级浮点参数） | <strong>策略参数空间</strong>：同时接受 <strong>EA 精英逐元素交叉</strong>（跨个体跳跃）与 <strong>PPO 梯度上升</strong>（局部精修）。 |

#### 5.1.2 同构 U-Net Actor-Critic 网络架构（完整复现原文 Tables II–III）

为了保证公平对比，ERLPlace 为种群中的每一个策略个体 $\pi_{\theta_i} \in P$ 配备了与基准模型 EfficientPlace [13] <strong>完全一致的同构网络架构</strong>（每个个体均独立维护一套 Actor 策略网络与 Critic 价值网络，确保全体成员都能执行 PPO 梯度更新，也能在任意相同位置互换权重参数）。

原文 Sec. III-B 指出策略网络基于 <strong>U-Net 编解码结构</strong>：

- <strong>编码器（Encoder）</strong>：接收视觉输入（$\mathrm{WireMask}_t$、$\mathrm{PositionMask}_t$）并融合网表信息与时间步嵌入，由 4 个卷积块构成，每块包含一个 $3\times 3$ 卷积层、批归一化（Batch Normalization, BN）、ReLU 激活函数以及用于空间下采样的最大池化层（Max-Pooling）；
- <strong>解码器（Decoder）与跳跃连接（Skip Connections）</strong>：对称地执行空间上采样，并通过跳跃连接将编码器各尺度的精细空间特征拼接回解码器（每块同样含 $3\times 3$ 卷积 + BN + ReLU），从而既捕获全局画布宏观拥挤态势，又保留像素级精确落点定位能力；最后施加 PositionMask 与 WireMask 掩蔽非法位置并输出合法落点概率分布；
- <strong>价值头（Critic）</strong>：采用对称的 4 层卷积骨干提取全局残局语义特征，再经两层全连接（FC）映射为单个标量状态价值 $V_\phi(s_t) \in \mathbb{R}$。

表 7 完整复现了原文 Table II（Actor）与 Table III（Critic）披露的各层规格，图 18 直观绘制了双网络的数据前向流。

<strong>表 7：ERLPlace 同构 Actor 与 Critic 网络结构参数表（完整复现原文 Table II 与 Table III）</strong>

| <strong>网络分支</strong> | <strong>层序与类型</strong> | <strong>卷积核 / 通道数</strong> | <strong>输出特征张量形状</strong> | <strong>核心功能说明（结合原文 Sec. III-B）</strong> |
| :--- | :--- | :--- | :--- | :--- |
| <strong>Actor</strong><br>（原文 Table II） | Conv Block 1 | $3\times 3,\; 8$ | $(8,\; 256,\; 256)$ | 提取浅层像素边缘、局部占位边界与细粒度线长梯度 |
|  | Conv Block 2 | $3\times 3,\; 16$ | $(16,\; 128,\; 128)$ | 下采样扩大感受野，整合中尺度宏邻域关系 |
|  | Conv Block 3 | $3\times 3,\; 32$ | $(32,\; 16,\; 16)$ | 聚合大区域画布空旷度与网表聚类密度特征 |
|  | Conv Block 4 | $3\times 3,\; 32$ | $(32,\; 4,\; 4)$ | 压缩至全局高层语义表征（共 $32\times 4\times 4 = 512$ 特征） |
|  | FC Layer | – | $(512,)$ | 展平全连接映射，衔接 U-Net 对称解码与掩码动作分布输出 |
| <strong>Critic</strong><br>（原文 Table III） | Conv Block 1 | $3\times 3,\; 8$ | $(8,\; 256,\; 256)$ | 与 Actor 同构的 4 级编码骨干，提取全局残局空间表征 |
|  | Conv Block 2 | $3\times 3,\; 16$ | $(16,\; 128,\; 128)$ | 逐级下采样汇聚中尺度布局紧凑特征 |
|  | Conv Block 3 | $3\times 3,\; 32$ | $(32,\; 16,\; 16)$ | 捕获跨区域布线压力与剩余空间碎片化程度 |
|  | Conv Block 4 | $3\times 3,\; 32$ | $(32,\; 4,\; 4)$ | 形成 $512$ 维全局残局特征图 |
|  | FC Layer 1 | – | $(512,)$ | 非线性特征整合层 |
|  | FC Layer 2 | – | $(1,)$ | 输出标量状态价值估值 $V_\phi(s_t)$，用于构造 PPO 优势 $\hat{A}_t$ |

::: math-deriv 细节说明：Table II 中的 FC $(512,)$ 与 U-Net 解码器的关系
原文 Table II 末尾列出的是 `FC: (512,)`，而芯片画布网格分辨率为 $128\times 128$、$256\times 256$ 或 $512\times 512$，动作空间维度远大于 $512$。此处的 `(512,)` 并非动作空间大小；对照原文 Sec. III-B 正文（“<em>The U-Net consists of an encoder and a decoder... The decoder symmetrically upsamples the features and concatenates corresponding encoder features via skip connections</em>”），Table II 列出的仅是编码器主干及其瓶颈全连接层（对应 $32\times 4\times 4 = 512$ 维特征）的规格。该瓶颈特征随后经对称上采样解码器与跳跃连接还原至画布空间分辨率，再由 PositionMask 屏蔽非法格并经 Softmax 生成合法动作概率分布 $\pi_\theta(a_t\mid s_t)$。
:::

![图 18：ERLPlace 个体策略 π_θi 内部同构 Actor（U-Net 编解码）与 Critic（CNN+FC）双网络前向数据流图。种群中所有 n 个个体完全共享此拓扑结构，确保任意层级参数均可精确对齐执行逐元素交叉。](/images/reading-notes/erl-mp/fig18_unet_arch.png)

### 5.2 ERLPlace 总体协同框架与双通道演化机理（对应原文 Fig. 2）

在单智能体 MDP 环境之上，ERLPlace 通过种群级协同机制整合进化算法与强化学习。图 19 为原论文 Fig. 2 的整体运行流程，图 20 进一步将其抽象为双通道协同演化闭环。

![图 19：原论文 Figure 2：ERLPlace 整体工作流程图。顶部初始化同构策略种群 P；蓝色主框内逐个评估全部个体、执行交叉后的退化回滚（Rollback）并写入双分区经验池（Buffer Update）；轮末按 mod(iter, 5) = 0 在“全局搜索（EA：备份 + 精英交叉）”与“局部搜索（RL：共享池 PPO 更新）”之间交替切换，直至达到最大迭代轮数输出全局最优布局 s^*。](/images/reading-notes/erl-mp/fig19_orig_fig2_workflow.png)

整套框架的设计可概括为<strong>“一个统一同构种群、两条互补知识传递通道、周期为 5 的交替调度”</strong>：

1. <strong>为什么在神经网络权重空间而非画布坐标空间执行 EA？</strong>

  - 若在画布上直接交换宏坐标，容易产生大量矩形重叠并需要额外的合法化修复，且单次交叉只作用于一张静态布局，难以沉淀可泛化的序贯选址策略；
  - 将 EA 移至同构策略网络权重空间 $\theta_i \in \mathbb{R}^D$ 后，每个个体对应一套完整的布局策略网络。交叉传递的是网络提取视觉掩码特征与权衡长远线长的策略参数，采样阶段仍通过 PositionMask 保证零重叠合法布局。
2. <strong>通道一（参数权重通道：Global Search EA）</strong>：每 5 轮触发一次。锁定精英 $\pi_\theta^*$，将其部分标量权重以 $0.2$ 的概率复制到其余个体，使陷入不同局部最优区域的个体发生参数跃迁；配合<strong>备份 + 下轮评估回滚</strong>机制，保留改进后的参数，撤销退化结果。
3. <strong>通道二（共享样本/梯度通道：Local Search RL）</strong>：其余 4 轮触发。用有方向的梯度更新取代纯 EA 在高维权重空间中效率较低的随机变异，使所有个体共享同一个双分区经验回放池 $B = \{B_{\mathrm{best}}, B_{\mathrm{new}}\}$，各自执行 10 个 epoch 的 PPO-Clip 更新，形成双向互补：

  - <strong>EA 对 RL 的作用</strong>：多种群异构权重与精英交叉为共享池持续提供单策略较难探索到的高多样性轨迹（隐式探索奖励），协助 RL 跳出局部极值；
  - <strong>RL 对 EA 的作用</strong>：策略梯度在每轮中持续提升种群整体表现，为下一轮精英交叉提供质量更高的父代参数。

![图 20：ERLPlace“参数权重迁移（EA）+ 共享样本梯度开发（RL）”双通道协同演化闭环机理图。](/images/reading-notes/erl-mp/fig20_dual_channel.png)

### 5.3 五个子算法逐一拆解（Algorithms 1–5 全流程解析）

原文第 III 节给出了五个模块化伪代码算法。为便于沿执行顺序追踪数据流，下面按<strong>主控调度（Alg. 4）$\to$ 环境交互（Alg. 5）$\to$ 经验入池（Alg. 3）$\to$ 全局交叉（Alg. 1）$\to$ 局部 PPO（Alg. 2）</strong>的调用链顺次拆解。

#### 5.3.1 子算法一：主控调度框架——Algorithm 4（`ERLPlace`）

Algorithm 4 是整套框架的主循环入口，负责串联初始化、全员评估、经验入池、交叉后回滚、全局/局部交替调度与最优解记录。

::: math-deriv 算法 1：ERLPlace 主控框架（对应原文 Algorithm 4）

- <strong>输入</strong>：芯片宏单元布局环境 $E$，最大迭代轮数 $\mathrm{max\_iter}$
- <strong>输出</strong>：搜索全程发现的最优宏单元布局解 $s^*$
1. $\mathrm{Global\_Flag} \leftarrow \mathrm{False}$；随机初始化同构策略种群 $P \leftarrow \{\pi_{\theta_1}, \pi_{\theta_2}, \dots, \pi_{\theta_n}\}$
2. 初始化空的双分区统一经验池 $B \leftarrow \{\mathrm{best}: [],\; \mathrm{new}: []\}$
3. <strong>for</strong> $\mathrm{iter} = 1$ <strong>to</strong> $\mathrm{max\_iter}$ <strong>do</strong>
4. &nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> <strong>each</strong> 策略个体 $\pi_\theta \in P$ <strong>do</strong>
5. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$R_{\mathrm{iter}},\, r_{\mathrm{iter}} \leftarrow \mathrm{Evaluation}(E,\, \pi_\theta)$ &nbsp;&nbsp;<em>// 调用算法 2（原文 Alg. 5）</em>
6. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$B \leftarrow \mathrm{Update\_Replay\_Buffer}(B,\, R_{\mathrm{iter}},\, r_{\mathrm{iter}})$ &nbsp;&nbsp;<em>// 调用算法 3（原文 Alg. 3）</em>
7. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $r_{\mathrm{iter}-1} \ge r_{\mathrm{iter}}$ <strong>and</strong> $\mathrm{Global\_Flag}$ 为真 <strong>then</strong>
8. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;将当前交叉后权重 $\theta_{\mathrm{iter}}$ 完整回滚为交叉前备份权重 $\theta_{\mathrm{iter}-1}$ &nbsp;&nbsp;<em>// 退化回滚防护</em>
9. &nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $\bmod(\mathrm{iter}, 5) == 0$ <strong>then</strong>
10. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$P \leftarrow \mathrm{Global\_Search\_EA}(P)$ &nbsp;&nbsp;<em>// 调用算法 4（原文 Alg. 1，前先备份 $\hat{\theta}$）</em>
11. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$\mathrm{Global\_Flag} \leftarrow \mathrm{True}$ &nbsp;&nbsp;<em>// 标记本轮刚做过交叉，下轮评估须验收</em>
12. &nbsp;&nbsp;&nbsp;&nbsp;<strong>else</strong>
13. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$P \leftarrow \mathrm{Local\_Search\_RL}(P,\, B)$ &nbsp;&nbsp;<em>// 调用算法 5（原文 Alg. 2）</em>
14. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;$\mathrm{Global\_Flag} \leftarrow \mathrm{False}$
15. &nbsp;&nbsp;&nbsp;&nbsp;若本轮出现更短终局线长布局，刷新全局历史最优解 $s^*$
16. <strong>return</strong> 最优宏单元布局解 $s^*$
:::

<strong>逐行核心机制拆解</strong>：

1. <strong>第 1–2 行（多点初始化）</strong>：种群 $P$ 中 $n$ 个个体网络结构一致，但初始权重 $\theta_1,\dots,\theta_n$ 相互独立随机初始化，在第一轮即可从不同初始点探索状态空间；布尔标志 `Global_Flag` 初始化为 `False`（表示上一轮未发生交叉）。
2. <strong>第 4–9 行（先评估入池，再验收回滚）</strong>：每轮先让所有个体各自完成一局布局（第 5 行），并将新轨迹送入双分区缓冲池更新（第 6 行）。第 7–8 行控制回滚时序：仅当 `Global_Flag == True`（上一轮末尾执行过精英交叉）且新得分未严格优于交叉前得分（$r_{\mathrm{iter}-1} \ge r_{\mathrm{iter}}$）时，按个体独立将权重回滚至备份值。同时，第 6 行已处理的轨迹不会从经验池撤回（若得分较低则不会进入 $B_{\mathrm{best}}$，至多进入 $B_{\mathrm{new}}$）。
3. <strong>第 10–16 行（周期 5 互斥交替调度）</strong>：全局搜索与局部搜索在同一轮内互斥执行——每 5 轮中有 4 轮执行全员 PPO 梯度更新（`Global_Flag` 置为 `False`），第 5 轮跳过 PPO、执行精英逐元素交叉（备份原权重 $\hat{\theta}$ 并将 `Global_Flag` 置为 `True`），由下一轮开头完成回滚检验。跨轮时间轴见图 21。

![图 21：Algorithm 4 跨迭代时间轴与 Global_Flag 验收回滚状态机示意图（按原文 Table V 实验配置 EA begin = 10、EA frequency = 5 绘制）。](/images/reading-notes/erl-mp/fig21_alg4_timeline.png)

::: math-deriv 原文伪代码与实验实现的几处细微差异辨析
精读原文 Sec. III-C、Algorithm 4 与 Sec. IV-A（Table V）可发现三处值得留意的工程实现细节：

1. <strong>EA 首次启动轮次</strong>：Algorithm 4 第 10 行简写为 `mod(iter, 5) == 0`，而 Table V 与 Sec. IV-A 明确说明实验中设置 `EA begin = 10`——即前 9 轮先让各策略通过纯 PPO 预热形成初步布局能力，从第 10 轮起才每 5 轮触发一次 EA 交叉，避免在完全随机的初始权重间无效交叉；
2. <strong>回滚触发条件与阈值</strong>：Algorithm 4 第 7 行写成非严格不等号 $r_{\mathrm{iter}-1} \ge r_{\mathrm{iter}}$（只要未变好就回滚），而 Sec. IV-A 正文同时报告了一项超参数“<em>The rollback threshold is set as 10000</em>”（即允许轻微随机波动，仅当 HPWL 恶化幅度超过阈值 $10{,}000$ 才强制回滚），伪代码层面未将该阈值显式写入第 7 行；
3. <strong>总迭代轮数换算</strong>：由于每一轮迭代种群中 $|P|$ 个个体各跑 1 局（共消耗 $|P|$ 次环境交互），因此固定总预算 1,000 局对应 $\mathrm{max\_iter} = \lceil 1000 / |P| \rceil$（$|P|=5$ 时跑 200 轮，Adaptec2 $|P|=10$ 时跑 100 轮）。

:::

#### 5.3.2 子算法二：环境交互与轨迹采样——Algorithm 5（`Evaluation`）

Algorithm 5 负责让单个策略 $\pi_\theta$ 从空画布出发，按既定宏顺序一步步落子直至整张芯片全部摆完，输出完整轨迹 $R$ 与整局总回报 $r$。

::: math-deriv 算法 2：宏单元布局环境交互与评估（对应原文 Algorithm 5）

- <strong>输入</strong>：芯片布局环境 $E$，待评估策略智能体 $\pi_\theta$
- <strong>输出</strong>：完整交互轨迹 $R$，整局累计总奖励 $r$
1. 初始化总奖励 $r \leftarrow 0$，空轨迹 $R \leftarrow []$，宏序号 $t \leftarrow 0$（重置画布为空）
2. <strong>while</strong> 环境 $E$ 未终止（尚有未放置的宏单元） <strong>do</strong>
3. &nbsp;&nbsp;&nbsp;&nbsp;$t \leftarrow t + 1$
4. &nbsp;&nbsp;&nbsp;&nbsp;根据当前画布与第 $t$ 块宏尺寸/网表，计算 $\mathrm{WireMask}_t$ 与 $\mathrm{PositionMask}_t$
5. &nbsp;&nbsp;&nbsp;&nbsp;组装当前状态 $s_t \leftarrow (\mathrm{WireMask}_t,\, \mathrm{PositionMask}_t)$
6. &nbsp;&nbsp;&nbsp;&nbsp;由策略网络在合法掩码内采样落点动作 $a_t \leftarrow \pi_\theta(\mathrm{WireMask}_t,\, \mathrm{PositionMask}_t)$
7. &nbsp;&nbsp;&nbsp;&nbsp;在画布上将宏 $M_t$ 放置于坐标 $a_t$，更新已放宏占位与相连网的包围盒极值
8. &nbsp;&nbsp;&nbsp;&nbsp;查表读取即时奖励 $r_t \leftarrow -\mathrm{WireMask}_t[a_t]$
9. &nbsp;&nbsp;&nbsp;&nbsp;将本步交互元组追加至轨迹：$R.\mathrm{append}\big((s_t, a_t, r_t)\big)$
10. &nbsp;&nbsp;&nbsp;&nbsp;累加整局得分：$r \leftarrow r + r_t$
11. <strong>return</strong> 完整轨迹 $R$，整局累计总奖励 $r$
:::

<strong>轨迹示例</strong>：承接第 3.2 节的 $5\times 4$ 三宏（$A,B,C$）画布算例。第 1 步在空画布将 $A$ 放于 $(0,0)$，无完整连线，$r_1 = 0$；第 2 步将 $B$ 放于 $(4,2)$，蓝网两引脚拉开 1 格，$r_2 = -1$；第 3 步状态 $s_3$ 即为图 13 中的两张 $5\times 4$ 矩阵，Actor 选择合法点 $a_3 = (1,1)$，查表得 $r_3 = -\mathrm{WireMask}_3[1,1] = -3$。Algorithm 5 返回含 3 步的轨迹 $R = [(s_1,(0,0),0),\, (s_2,(4,2),-1),\, (s_3,(1,1),-3)]$ 与总分 $r = 0 + (-1) + (-3) = -4$（等于终局 $\mathrm{HPWL} = 4$ 的相反数）。

#### 5.3.3 子算法三：双分区统一经验回放池——Algorithm 3（`Update_Replay_Buffer`）

经验回放池设计需要兼顾两类问题：（1）若各策略各自维护私有缓冲池，陷入局部最优的个体无法利用其他个体发现的较优轨迹；（2）若统一共享池仅采用普通先进先出（FIFO）队列，后期若多数个体陷入次优循环，历史高分轨迹容易被后续平庸轨迹覆盖。

为此，ERLPlace 设计了总容量为 `Buffer_Size` $= 2|P|$ 条轨迹的<strong>双分区统一经验池（Partitioned Unified Replay Buffer）</strong>，按 $50\% : 50\%$ 对半划分为<strong>历史精英区 $B_{\mathrm{best}}$</strong> 与<strong>近期滚动区 $B_{\mathrm{new}}$</strong>，更新规则见 Algorithm 3。

::: math-deriv 算法 3：双分区统一经验回放池更新（对应原文 Algorithm 3）

- <strong>输入</strong>：当前共享缓冲池 $B$，新采集轨迹 $R$，该轨迹整局得分 $r$
- <strong>输出</strong>：更新后的双分区共享缓冲池 $B$
1. 取出精英区 $B_{\mathrm{best}} \leftarrow B.\mathrm{best}$，近期区 $B_{\mathrm{new}} \leftarrow B.\mathrm{new}$
2. <strong>if</strong> $|B_{\mathrm{best}}| < 0.5 \times \mathrm{Buffer\_Size}$ <strong>then</strong>
3. &nbsp;&nbsp;&nbsp;&nbsp;直接将轨迹 $R$ 加入精英区 $B_{\mathrm{best}}$ &nbsp;&nbsp;<em>// 精英区未满，优先填满</em>
4. <strong>else</strong>
5. &nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $r > \mathrm{Minimum\_Reward}(B_{\mathrm{best}})$ <strong>then</strong>
6. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;从 $B_{\mathrm{best}}$ 中移除得分最低（最差）的那条轨迹
7. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;将新轨迹 $R$ 写入 $B_{\mathrm{best}}$ &nbsp;&nbsp;<em>// 严进优胜劣汰，拉高精英下限</em>
8. &nbsp;&nbsp;&nbsp;&nbsp;<strong>else</strong>
9. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $|B_{\mathrm{new}}| < 0.5 \times \mathrm{Buffer\_Size}$ <strong>then</strong>
10. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;直接将轨迹 $R$ 加入近期区 $B_{\mathrm{new}}$
11. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>else</strong>
12. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;从 $B_{\mathrm{new}}$ 中移除最早入队（最陈旧）的那条轨迹 &nbsp;&nbsp;<em>// FIFO 滚动淘汰</em>
13. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;将新轨迹 $R$ 写入 $B_{\mathrm{new}}$
14. 重新打包 $B \leftarrow \{\mathrm{best}: B_{\mathrm{best}},\; \mathrm{new}: B_{\mathrm{new}}\}$
15. <strong>return</strong> 更新后的缓冲池 $B$
:::

<strong>手算演进图解（图 22）</strong>：设总容量 $\mathrm{Buffer\_Size} = 4$（$B_{\mathrm{best}}$ 与 $B_{\mathrm{new}}$ 各装 2 条轨迹），依次到达 6 条得分分别为 $-6,\; -4,\; -8,\; -5,\; -5,\; -7$ 的轨迹：

- 第 1、2 条（$-6, -4$）：$B_{\mathrm{best}}$ 未满，直接装入 $\to B_{\mathrm{best}}=\{-4,-6\},\; B_{\mathrm{new}}=[]$；
- 第 3 条（$-8$）：$-8 \not> -6$，未达精英门槛，落入未满的 $B_{\mathrm{new}} \to B_{\mathrm{new}}=[-8]$；
- 第 4 条（$-5$）：$-5 > -6$，严格高于精英区最低分，<strong>直接替换淘汰 $-6$</strong>（注意伪代码中被踢出的 $-6$ 直接丢弃，不降级去 $B_{\mathrm{new}}$）$\to B_{\mathrm{best}}=\{-4,-5\}$；
- 第 5 条（$-5$）：与精英区最低分相等（不满足严格大于号 $>$），转入 $B_{\mathrm{new}} \to B_{\mathrm{new}}=[-8,-5]$；
- 第 6 条（$-7$）：不进精英区且 $B_{\mathrm{new}}$ 已满，FIFO 淘汰最早的 $-8$ 并写入 $-7 \to B_{\mathrm{new}}=[-5,-7]$。

因此，从 $B$ 中采样执行 PPO 更新时，样本一半来自历史高分轨迹（$B_{\mathrm{best}}$，提供向优牵引），一半来自近期探索轨迹（$B_{\mathrm{new}}$，维持分布新鲜度并防止仅在旧样本上过拟合）。

![图 22：双分区统一经验回放池（Algorithm 3）动态演化手算图解（总容量 4 = 2 + 2，依次处理 6 条轨迹）。](/images/reading-notes/erl-mp/fig22_buffer_demo.png)

#### 5.3.4 子算法四：全局搜索与精英逐元素交叉——Algorithm 1（`Global_Search_EA`）

Algorithm 1 承担了 ERLPlace 中<strong>“打破单策略权重固化、传播精英布局特征、激发全局跃迁”</strong>的重任。

::: math-deriv 算法 4：基于精英逐元素交叉的全局搜索（对应原文 Algorithm 1）

- <strong>输入</strong>：当前已评分种群 $P$，逐元素交叉概率 $\mathrm{CrossoverProb}$（默认 $0.2$）
- <strong>输出</strong>：交叉重组后的下一代种群 $P$（执行前在主控端备份各非精英个体的原权重 $\hat{\theta}$）
1. 从种群 $P$ 中选出当前轮适应度（整局得分 $r$）最高的精英智能体 $\pi_\theta^* \leftarrow \mathrm{Select\_Best\_Agent}(P)$
2. <strong>for</strong> <strong>each</strong> 策略智能体 $\pi_\theta \in P$ <strong>do</strong>
3. &nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $\pi_\theta \neq \pi_\theta^*$ <strong>then</strong> &nbsp;&nbsp;<em>// 显式保护精英个体免受覆盖破坏</em>
4. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> <strong>each</strong> 网络层 $L$ in $\pi_\theta$（遍历 PyTorch `named_parameters()`） <strong>do</strong>
5. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> <strong>each</strong> 标量权重元素 $e$ in 层 $L$ <strong>do</strong>
6. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>if</strong> $\mathrm{rand}(0, 1) < \mathrm{CrossoverProb}$ <strong>then</strong>
7. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;用精英 $\pi_\theta^*$ 中对应层、对应坐标位置的标量权重覆盖 $e$
8. <strong>return</strong> 更新后的种群 $P$
:::

<strong>三项设计要点分析</strong>（见图 23）：

1. <strong>为什么显式排除精英个体 $\pi_\theta^*$ 不参与交叉（第 3 行）？</strong> 精英个体当前处于相对较优的参数区域，适合通过后续 4 轮 PPO 梯度更新继续局部优化；若直接混入其他表现较差个体的权重，可能破坏其已有跨层特征协同。相对地，非精英个体更容易滞留在局部极值附近，以 $20\%$ 概率吸收精英标量权重可在保留自身 $80\%$ 原有结构多样性的同时引入跃迁动力。
2. <strong>为什么采用细粒度“逐元素交叉（Element-wise）”而非粗粒度“整层交叉（Layer-wise）”？</strong> U-Net 编解码器层间存在紧密的特征通道耦合（例如编码器某层的通道特征通过跳跃连接直接拼接至解码器对应层）。整层替换会破坏相邻层间已建立的通道对齐关系；逐元素交叉以单个浮点数权重为操作单位（如单独替换 `agent.conv1.weight[k,c,i,j]`），能减轻对层间耦合结构的扰动（原文 Sec. IV-F-3 消融表明逐元素交叉在 5/6 电路上优于整层交叉）。
3. <strong>回滚机制与高交叉频率（周期 5）的联动</strong>：如第 4.1.2 节算例情景 B 所示，随机权重覆盖存在导致性能退化的可能。ERLPlace 通过<strong>交叉前备份 $\hat{\theta}$ $\to$ 下轮评估对比 $\to$ 退化则恢复 $\hat{\theta}$</strong>来控制交叉风险。原文 Sec. III-A 同时指出，由于部分个体会被回滚，种群有效吸收新基因的平均间隔被拉长，因此需要配合相对更频繁的交叉周期（每 5 轮一次）来维持演化推进。

![图 23：同构策略网络逐元素权重交叉（Algorithm 1）与下轮评估退化回滚防护（Algorithm 4 第 7–8 行）全机理图解。](/images/reading-notes/erl-mp/fig23_element_crossover.png)

#### 5.3.5 子算法五：基于共享经验池的局部搜索——Algorithm 2（`Local_Search_RL`）

Algorithm 2 用有方向的 PPO-Clip 策略梯度替代传统 EA 中的随机变异，使种群中的每个策略个体均基于统一的双分区共享经验池 $B$ 更新自身权重。

::: math-deriv 算法 5：基于统一共享经验池的 PPO 局部搜索（对应原文 Algorithm 2）

- <strong>输入</strong>：当前策略种群 $P$，双分区统一共享经验池 $B = \{B_{\mathrm{best}}, B_{\mathrm{new}}\}$
- <strong>输出</strong>：经 PPO 梯度更新后的策略种群 $P$
1. <strong>for</strong> <strong>each</strong> 策略个体 $\pi_\theta \in P$ <strong>do</strong> &nbsp;&nbsp;<em>// 种群内全部个体逐一执行梯度更新</em>
2. &nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> <strong>each</strong> 状态转移样本 $t$ in 共享缓冲池 $B$ <strong>do</strong>
3. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;利用当前个体 Critic 计算优势函数估计 $\hat{A}_t$
4. &nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> PPO 更新轮次 $e = 1$ <strong>to</strong> $10$ <strong>do</strong>
5. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;保存更新快照：$\theta_{\mathrm{old}} \leftarrow \theta$
6. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>for</strong> <strong>each</strong> 小批量样本 $\mathrm{Minibatch}\; b \subset B$ <strong>do</strong>
7. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;计算重要性采样比率：$r_t(\theta) \leftarrow \dfrac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}$
8. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;计算截断比率：$\mathrm{Clip} \leftarrow \mathrm{clip}\big(r_t(\theta),\, 1-\epsilon,\, 1+\epsilon\big)$（默认 $\epsilon = 0.2$）
9. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;计算代理目标：$L^{\mathrm{CLIP}}(\theta) \leftarrow \mathbb{E}_t\!\left[\min\big(r_t(\theta)\hat{A}_t,\; \mathrm{Clip}\cdot \hat{A}_t\big)\right]$
10. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;沿梯度方向优化更新策略参数 $\theta$（同时同步更新 Critic 参数）
11. <strong>return</strong> 更新后的种群 $P$
:::

::: math-toolbox 理论分析：共享经验池是否违背 PPO 同策略（On-policy）假设？（原文 Sec. III-B）
Algorithm 2 的一个关键理论问题是：标准 PPO 要求样本来自当前策略自身（On-policy），而 ERLPlace 让每个个体都使用包含其他个体历史轨迹的共享缓冲池 $B$（混合异策略数据）。原文从数学合法性与稳定机制两方面给出了解释：

1. <strong>数学结构的良定义性（混合分布期望）</strong>：只要在采样入池时同步记录生成该条经验的行为策略动作概率 $\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)$，重要性采样权重 $r_t(\theta) = \frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}$ 在数学上依然有效；式 (5) 中的期望 $\mathbb{E}_t$ 从单一策略轨迹分布拓展为<strong>种群策略集合的混合分布（Mixture Distribution）</strong>。
2. <strong>抑制分布偏移（Distribution Shift）的双重机制</strong>：

  - <strong>机制一（同构网络与精英交叉促使分布接近）</strong>：所有个体网络拓扑相同，且每 5 轮通过精英逐元素交叉融合权重，种群内各策略的概率分布随训练逐渐靠近，收窄了混合池与当前策略间的 KL 散度偏移；
  - <strong>机制二（PPO-Clip 样本级信任域限幅）</strong>：即使池中混入来自其他策略、与当前策略差异较大的样本，$\mathrm{clip}(r_t(\theta), 1-\epsilon, 1+\epsilon)$ 也会限制单样本的梯度贡献，防止异常梯度干扰更新方向（原文 Sec. IV-C 指出补充材料 Fig. S-2 的 Clip Fraction 与 KL 散度曲线验证了训练稳定性）。
3. <strong>隐式探索奖励（Implicit Exploration Bonus）</strong>：早期异构策略在画布上形成不同的布局模式，使单个策略可通过梯度学习到自身较难探索到的高收益状态–动作对，有助于跳出局部最优。

:::

::: math-deriv 实现细节辨析：原文式 (5) 正文解释与 Algorithm 2 第 5 行的分母差异
对照原文第 7 页正文理论描述与 Algorithm 2 伪代码，存在一处实现细节差异：

- <strong>正文理论表述</strong>指出：实现时需保存每条轨迹<strong>生成该经验的原始行为策略概率</strong> $\pi_{\theta_{\mathrm{gen}}}(a_t\mid s_t)$ 作为重要性比率分母；
- <strong>Algorithm 2 第 5、7 行伪代码</strong>则写作在每个 epoch 开头取<strong>当前被更新个体的旧快照</strong> $\theta_{\mathrm{old}} \leftarrow \theta$ 作为分母（且 Algorithm 5 第 9 行轨迹元组 $(s_t, a_t, r_t)$ 未显式列出动作概率）。

<strong>数值对照</strong>：假设策略甲以 $0.30$ 的概率选出某落点入池；轮到策略乙学习该样本时，乙更新前给该落点概率 $0.40$、更新一步后变为 $0.45$（设 $\hat{A}_t > 0,\; \epsilon=0.2$）。按正文用原始生成概率作分母时，比率为 $0.45/0.30 = \mathbf{1.50 > 1.20}$（触发截断）；按伪代码第 5 行用乙自身快照作分母时，比率为 $0.45/0.40 = \mathbf{1.125 < 1.20}$（不触发截断）。尽管同构交叉与裁剪在实践中控制了偏移，复现代码时按正文理论在轨迹元组中显式缓存采样时的 $\log\pi_{\mathrm{behavior}}(a_t\mid s_t)$ 更符合重要性采样定义。
:::

### 5.4 端到端微缩数值推演：两智能体横跨第 10–11 轮流程示例

为了串联五个子算法（Algs. 1–5）中的状态、得分、缓冲池与权重流向，下面给出一个<strong>2 个策略个体（$\pi_{\theta_1}, \pi_{\theta_2}$）、$5\times 4$ 三宏画布、缓冲池容量 $4=2+2$、横跨第 10 轮（交叉）与第 11 轮（评估+回滚+PPO）</strong>的完整数值演练。

::: tex-amber 端到端手算全流程：追踪一次宏落子如何触发入池、交叉、回滚与 PPO 梯度
<strong>初始设定（第 10 轮开始前）</strong>：设 $\mathrm{Global\_Flag} = \mathrm{False}$，双分区经验池当前状态为 $B_{\mathrm{best}}=\{R_a(-3),\, R_b(-4)\}$、$B_{\mathrm{new}}=[R_c(-6),\, R_d(-5)]$；两策略某关键卷积核权重切片为 $\theta_1 = (1.0,\, 2.0,\, 3.0,\, 0.5)$、$\theta_2 = (0.2,\, 2.0,\, 1.0,\, 0.5)$。

<strong>阶段一：第 10 轮（$\bmod(10,5)=0$）——全员评估 $\to$ 入池 $\to$ 精英逐元素交叉</strong>

1. <strong>调用 Alg. 5 评估两策略</strong>：

  - $\pi_{\theta_1}$ 在第 3 步将 $B$ 放于 $(3,1)$、$C$ 放于 $(1,1)$，单步奖励 $0, -1, -2$，得轨迹 $R_1^{(10)}$，总分 $r_1^{(10)} = \mathbf{-3}$（终局 $\mathrm{HPWL}=3$）；
  - $\pi_{\theta_2}$ 将 $B$ 放于 $(4,2)$、$C$ 放于 $(1,1)$，单步奖励 $0, -1, -3$，得轨迹 $R_2^{(10)}$，总分 $r_2^{(10)} = \mathbf{-4}$（终局 $\mathrm{HPWL}=4$）。
2. <strong>调用 Alg. 3 更新双分区经验池</strong>：

  - 处理 $R_1^{(10)}(-3)$：$-3 > \min(-3,-4)=-4$，踢出 $R_b(-4)$ 并写入 $R_1^{(10)}(-3)$ $\implies B_{\mathrm{best}} = \{R_a(-3),\, R_1^{(10)}(-3)\}$；
  - 处理 $R_2^{(10)}(-4)$：$-4 \not> -3$，进近期区 FIFO 踢出最早的 $R_c(-6)$ $\implies B_{\mathrm{new}} = [R_d(-5),\, R_2^{(10)}(-4)]$。
3. <strong>触发 Alg. 1 全局搜索（EA）</strong>：因 `Global_Flag` 为假，本轮跳过回滚检查。轮末 $\bmod(10,5)=0$：

  - 备份交叉前权重 $\hat{\theta}_2 = (0.2, 2.0, 1.0, 0.5)$ 及原成绩 $r_2^{(10)} = -4$；
  - 评选精英 $\pi_\theta^* = \pi_{\theta_1}$（得分 $-3 > -4$），<strong>保护 $\theta_1$ 原封不动</strong>；
  - 对非精英 $\theta_2$ 的 4 个权重逐一抽 $u \sim U(0,1)$ 与 $p_c=0.2$ 比较：假设仅第 3 维抽得 $u_3=0.14 < 0.2$ 命中，用精英的 $3.0$ 覆盖原 $1.0$ $\implies$ 交叉后新权重 $\theta_2^{\mathrm{cross}} = (0.2,\, 2.0,\, \mathbf{3.0},\, 0.5)$；
  - 置位 $\mathrm{Global\_Flag} \leftarrow \mathrm{True}$。

<strong>阶段二：第 11 轮（$\bmod(11,5)\neq 0$）——验收评估 $\to$ 退化回滚 $\to$ 共享池全员 PPO</strong>

1. <strong>调用 Alg. 5 重新评估，并用 Alg. 3 入池</strong>：

  - 精英 $\pi_{\theta_1}$ 稳定跑出总分 $r_1^{(11)} = -3$（与上轮持平，未交叉无需回滚）；
  - 交叉后的 $\pi_{\theta_2^{\mathrm{cross}}}$ 发生权重失配，将 $C$ 放至 $(0,1)$（图 13 中该格增量代价为 $5$），总分降至 $r_2^{(11)} = \mathbf{-6}$。该轨迹先按 Alg. 3 写入 $B_{\mathrm{new}}$（淘汰 $R_d(-5)$），此时 $B_{\mathrm{new}} = [R_2^{(10)}(-4),\, R_2^{(11)}(-6)]$。
2. <strong>Alg. 4 第 7–8 行退化回滚检查</strong>：此时 $\mathrm{Global\_Flag} = \mathrm{True}$，检查 $\pi_{\theta_2}$：$r_2^{(10)} = -4 \ge r_2^{(11)} = -6$ 成立，因此撤销交叉，恢复 $\theta_2 \leftarrow \hat{\theta}_2 = (0.2, 2.0, 1.0, 0.5)$，消除此次随机交叉带来的退化。
3. <strong>触发 Alg. 2 局部 PPO 更新</strong>：轮末 $\bmod(11,5)=1 \neq 0$，全员利用统一池 $B = \{R_a(-3), R_1^{(10)}(-3)\} \cup [R_2^{(10)}(-4), R_2^{(11)}(-6)]$ 执行 10 个 epoch 的 PPO-Clip 梯度更新。其中已回滚恢复的 $\pi_{\theta_2}$ 可从精英区 $R_1^{(10)}(-3)$ 中学习“将 $B$ 放于 $(3,1)$”的高优势样本（例如设行为概率 $0.35$、$\pi_{\theta_2}$ 当前概率 $0.40$、优势 $\hat{A}=+1.2$），在 $\mathrm{clip}(\cdot, 0.8, 1.2)$ 限制下平稳提高该落点概率；更新结束后置 $\mathrm{Global\_Flag} \leftarrow \mathrm{False}$，进入下一轮。

:::

## 6. 基准实验、消融分析、超参数敏感性与局限边界

### 6.1 ISPD2005 基准电路、硬件环境与实验超参数（对应原文 Tables IV–V）

原文第 IV 节在公开基准数据集 <strong>ISPD2005 [50]</strong> 上开展了评测。该数据集共包含 8 个工业级规模电路（Adaptec1–4 与 Bigblue1–4），原文选取其中 6 个进行测试，并说明 <strong>Bigblue2 与 Bigblue4 因模块总数超出实验服务器硬件能力（NVIDIA RTX 4090(D) GPU）而被排除</strong>。开源代码地址为 [https://github.com/Aurora211/ERLPlace](https://github.com/Aurora211/ERLPlace)。

表 8 复现了原文 Table IV（电路规模统计）与 Table V（超参数配置）。对比 Table IV 可见，<strong>宏数量</strong>与<strong>互连网数量</strong>是两个不同的复杂度维度：Adaptec4 的宏单元数量最多（1,329 块），而 Bigblue3 的互连网总数达到 <strong>1,123,170 条</strong>（超过 Adaptec4 的两倍，宏引脚 43,111 个、总单元超 109 万个），这一结构特征与第 6.4 节消融实验中的性能分化直接相关。

<strong>表 8：ISPD2005 六大测试电路规模统计与 ERLPlace 实验超参数配置（完整复现原文 Tables IV–V）</strong>

| <strong>电路名称（Table IV）</strong> | <strong>宏数</strong> | <strong>网数</strong> | <strong>宏引脚数</strong> | <strong>总单元数</strong> | <strong>超参数名（Table V）</strong> | <strong>设定值与配置说明</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Adaptec1 | 543 | 221,142 | 20,540 | 210,904 | 总交互局数（Episodes） | $1{,}000$（与 EfficientPlace 对齐） |
| Adaptec2 | 566 | 266,009 | 23,783 | 254,457 | 总迭代轮数（Iterations） | $\lceil 1000 / \mathrm{PopSize} \rceil$（$200$ 轮或 $100$ 轮） |
| Adaptec3 | 723 | 466,758 | 31,187 | 450,927 | 种群规模（PopSize） | 默认 $5$（Adaptec2 设 $10$ 以对齐基线） |
| Adaptec4 | <strong>1,329</strong> | 515,951 | 35,857 | 494,716 | EA 频率 / 起始轮次 | 每 $5$ 轮 1 次；第 $10$ 轮起启动 EA |
| Bigblue1 | 560 | 284,479 | 12,835 | 277,604 | 缓冲池容量 / 交叉概率 | $2\times\mathrm{PopSize}$（各占 50%）；$p_c = 0.2$ |
| Bigblue3 | 1,293 | <strong>1,123,170</strong> | <strong>43,111</strong> | <strong>1,095,519</strong> | 网格 / 回滚阈值 / 裁剪 | 网格 $128/256/512$；阈值 $10000$；$\epsilon=0.2$ |

### 6.2 主实验对比结果与版图可视化深度解读（对应原文 Table VI, Figs. 4–5）

原文将 ERLPlace（分别报告 0.5k 与 1k 交互预算）与 8 种主流 SOTA 算法展开全面横向对比，涵盖黑箱优化类（SA、WireMask-EA）、经典混合类（适配至宏布局 U-Net 的传统 ERL [38]）以及学习类（GraphPlace、DeepPR、MaskPlace、ChiPFormer、EfficientPlace）。所有方法均基于 5 次独立随机种子报告 均值 $\pm$ 标准差（表 9 完整复现了原文 Table VI）。

<strong>表 9：ISPD2005 六大电路宏单元布局 HPWL 全面对比（完整复现原文 Table VI，单位：$\times 10^5$，越低越好；括号内为交互次数与实测耗时）</strong>

| <strong>方法（交互预算）</strong> | <strong>Adaptec1</strong> | <strong>Adaptec2</strong> | <strong>Adaptec3</strong> | <strong>Adaptec4</strong> | <strong>Bigblue1</strong> | <strong>Bigblue3</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SA (1k) | $19.24\pm 1.42$ | $102.84\pm 5.83$ | $140.34\pm 7.48$ | $148.57\pm 23.08$ | $5.92\pm 0.98$ | $270.46\pm 43.76$ |
| WireMask-EA (1k) | $6.15\pm 0.15$ | $64.38\pm 4.43$ | $58.18\pm 1.04$ | $59.52\pm 1.71$ | $2.15\pm 0.01$ | $59.85\pm 3.39$ |
| 传统 ERL (1k) | $6.23\pm 0.10$ | $54.23\pm 1.51$ | $59.61\pm 0.96$ | $60.29\pm 0.84$ | $2.35\pm 0.04$ | $67.26\pm 4.20$ |
| GraphPlace (50k) | $30.01\pm 2.98$ | $351.71\pm 38.20$ | $358.18\pm 13.95$ | $151.42\pm 9.72$ | $10.58\pm 1.29$ | $357.48\pm 47.83$ |
| DeepPR (3k) | $19.91\pm 2.13$ | $203.51\pm 6.27$ | $347.16\pm 4.32$ | $311.86\pm 56.74$ | $23.33\pm 3.65$ | $430.48\pm 12.18$ |
| MaskPlace (3k) | $7.62\pm 0.67$ | $75.16\pm 4.97$ | $100.24\pm 13.54$ | $87.99\pm 3.25$ | $3.04\pm 0.06$ | $90.04\pm 4.83$ |
| ChiPFormer (2k) | $6.62\pm 0.05$ | $67.10\pm 5.46$ | $76.70\pm 1.15$ | $68.80\pm 1.59$ | $2.95\pm 0.04$ | $72.92\pm 2.56$ |
| EfficientPlace (1k) | $5.94\pm 0.04$<br>(0.54h) | $46.79\pm 1.60$<br>(0.60h) | $56.35\pm 0.99$<br>(1.32h) | $58.47\pm 1.61$<br>(2.73h) | $\mathbf{2.14\pm 0.01}$<br>(0.71h) | $58.38\pm 0.54$<br>(2.18h) |
| ERLPlace (0.5k) | $5.94\pm 0.05$<br>(0.44h) | $46.15\pm 1.30$<br>(0.44h) | $56.79\pm 1.04$<br>(1.24h) | $58.77\pm 1.34$<br>(1.66h) | $2.29\pm 0.02$<br>(0.80h) | $56.29\pm 3.66$<br>(1.10h) |
| <strong>ERLPlace (1k)</strong> | $\mathbf{5.88\pm 0.04}$<br>(0.80h) | $\mathbf{41.93\pm 1.33}$<br>(0.83h) | $\mathbf{55.14\pm 0.77}$<br>(2.19h) | $\mathbf{57.51\pm 0.72}$<br>(3.14h) | $2.29\pm 0.02$<br>(1.42h) | $\mathbf{54.76\pm 3.21}$<br>(2.11h) |
| <strong>相对 EfficientPlace 降幅</strong> | <strong>1.01%</strong> | <strong>10.39%</strong> | <strong>2.15%</strong> | <strong>1.64%</strong> | $-7.01\%$ | <strong>6.20%</strong> |

<strong>主要实验结果</strong>：

1. <strong>同等 1k 交互预算下在 5/6 电路上取得最低 HPWL</strong>：ERLPlace (1k) 在 Adaptec1–4 与 Bigblue3 上均为最优，其中在 <strong>Adaptec2 上较 EfficientPlace 降低 $10.39\%$（$46.79\to 41.93$）</strong>，在 <strong>Bigblue3 上降低 $6.20\%$（$58.38\to 54.76$）</strong>；在预算减半的 ERLPlace (0.5k) 配置下，其在 Adaptec1、Adaptec2、Bigblue3 上已持平或优于运行 1k 局的 EfficientPlace。仅在规模相对较小的 Bigblue1 上略逊于 EfficientPlace 与 WireMask-EA（$2.29$ vs. $2.14$）。
2. <strong>显著优于直接迁移的传统 ERL (1k)</strong>：即使为传统 ERL [38] 配备相同的 U-Net、奖励函数与 1k 预算，其结果（如 Adaptec2 为 $54.23$、Bigblue3 为 $67.26$）仍明显落后于 ERLPlace（$41.93$ 与 $54.76$），表明统一同构种群、逐元素交叉回滚与双分区经验池组合在宏布局任务上具有针对性作用。
3. <strong>版图可视化特征（图 24）</strong>：原文 Fig. 4 对比了 MaskPlace、EfficientPlace 与 ERLPlace 的实际画布版图（仅绘制 1% 连线以保持可读性）。ERLPlace 的布局在宏观上空间分布更均匀，在微观上高互联宏模块的聚集更紧凑。
4. <strong>柱状图量级说明（图 25）</strong>：原文 Fig. 5 横轴下方的数量级并不统一——Adaptec1 与 Bigblue1 为 $\times 10^4$，其余四个电路为 $\times 10^5$，不宜直接跨电路比较柱高。（注：Fig. 5 标注的 ERLPlace 均值与 Table VI 存在个别小数位差异，定量对比以 Table VI 五次运行统计为准。）

![图 24：原论文 Figure 4：MaskPlace、EfficientPlace 与 ERLPlace 在 ISPD2005 六大电路上的实际宏单元版图可视化对比（每列固定电路，每行对应方法，仅展示 1% 连线）。ERLPlace 的宏分布更均匀且高互联模块聚类更紧凑。](/images/reading-notes/erl-mp/fig24_orig_fig4_canvas.png)

![图 25：原论文 Figure 5：ERLPlace 与三种视觉/序列学习基线在六个电路上的 HPWL 柱状对比图（注意 Adaptec1 与 Bigblue1 的量级为 × 10^4，其余为 × 10^5）。](/images/reading-notes/erl-mp/fig25_orig_fig5_hpwl_bar.png)

### 6.3 等时间预算对比：质量–效率权衡分析（对应原文 Table VII）

对比 Table VI 的耗时括号可见：在同样跑满 1,000 次环境交互时，ERLPlace 在 5 个电路上的实际墙钟时间（Wall-clock Time）略长于 EfficientPlace（如 Adaptec3 为 $2.19\,\mathrm{h}$ vs. $1.32\,\mathrm{h}$，仅 Bigblue3 上反而更快：$2.11\,\mathrm{h}$ vs. $2.18\,\mathrm{h}$），这是因为多种群维护、逐元素交叉及全员 PPO 更新引入了额外计算开销。

为此，原文 Sec. IV-D 设计了<strong>等时间截断实验（Table VII，复现见表 10）</strong>：以 EfficientPlace 完成 1k 局的实际耗时为截止时间，提前终止 ERLPlace 并记录当前最优 HPWL。结果显示，在相同运行时间内，ERLPlace 在 6 个电路中的 4 个（Adaptec1、Adaptec2、Adaptec4、Bigblue3）仍取得更低 HPWL（Adaptec3 变为略高 $56.98$ vs. $56.35$，Bigblue3 均值降至 $52.70$ 但标准差较大 $\pm 5.93$）。原文将其定位为<strong>“质量–效率权衡（Quality–Efficiency Trade-off）”</strong>，适用于对布局质量要求高于数十分钟额外计算开销的 EDA 场景。

<strong>表 10：严格等时间预算截断对比实验（完整复现原文 Table VII，HPWL 单位 $\times 10^5$，均值 $\pm$ 标准差）</strong>

| <strong>测试电路</strong> | <strong>统一截止时间</strong> | <strong>EfficientPlace</strong> | <strong>ERLPlace（截断）</strong> | <strong>等时对比结论</strong> |
| :--- | :--- | :--- | :--- | :--- |
| Adaptec1 | $0.54\,\mathrm{h}$ | $5.94\pm 0.04$ | $\mathbf{5.87\pm 0.04}$ | ERLPlace 等时仍占优 |
| Adaptec2 | $0.60\,\mathrm{h}$ | $46.79\pm 1.60$ | $\mathbf{44.70\pm 0.43}$ | ERLPlace 领先且跨种子方差明显收窄 |
| Adaptec3 | $1.32\,\mathrm{h}$ | $\mathbf{56.35\pm 0.99}$ | $56.98\pm 1.45$ | 时间截断过早，ERLPlace 未跑完 1k 局略落后 |
| Adaptec4 | $2.73\,\mathrm{h}$ | $58.47\pm 1.61$ | $\mathbf{58.21\pm 0.82}$ | ERLPlace 等时均值更低、稳定性更强 |
| Bigblue1 | $0.71\,\mathrm{h}$ | $\mathbf{2.14\pm 0.01}$ | $2.29\pm 0.03$ | EfficientPlace 占优 |
| Bigblue3 | $2.18\,\mathrm{h}$ | $58.38\pm 0.54$ | $\mathbf{52.70\pm 5.93}$ | ERLPlace 均值明显占优，但跨种子波动偏大 |

### 6.4 消融实验与 Bigblue3 反常现象分析（对应原文 Fig. 6 & Table VIII）

为评估各组件的独立贡献，原文 Sec. IV-E 构建了两组共四种删改变体，并与完整 <strong>Full ERL</strong> 在六个电路上对比（图 26 与表 11）：

1. <strong>组件剥离组（EA Only vs. RL Only vs. Full ERL）</strong>：

  - <strong>EA Only（绿线，以随机参数扰动取代 RL）</strong>：在迭代早期依靠多种群探索下降较快，但在 Adaptec1–4 与 Bigblue1 的中后期趋于停滞（如 Adaptec2 退化 $-10.88\%$），说明无梯度搜索在局部微调阶段效率不足；
  - <strong>RL Only（蓝线，移除 EA 交叉，仅保留多智能体共享池 PPO）</strong>：前期探索速度慢于 Full ERL，在全部六个电路上均未超过完整版（Adaptec3 差 $-4.08\%$、Bigblue3 差 $-5.22\%$），表明单靠梯度更新缺少跨盆地跃迁能力；
  - <strong>Full ERL（红线）</strong>：结合了前期 EA 快速搜索与后期 RL 梯度局部优化两阶段特性。
2. <strong>协作机制剥离组（No Rollback vs. No Unified Buffer）</strong>：

  - <strong>No Rollback（黄线，取消退化回滚）</strong>与 <strong>No Unified Buffer（紫线，关闭共享池）</strong>在多数基准电路上出现明显退化（如 Adaptec2 分别退化 $-2.36\%$ 与 $-4.03\%$，Adaptec3 分别退化 $-3.37\%$ 与 $-3.46\%$），验证了这两项协作机制的有效性。

![图 26：原论文 Figure 6：ERLPlace 完整框架（红线）与四大消融变体在六个 ISPD2005 电路上随交互回合（0–1000 Episode）演化的 HPWL 收敛曲线（5 次独立运行均值与阴影方差带，右上角为 800–1000 局局部放大图）。](/images/reading-notes/erl-mp/fig26_orig_fig6_ablation.png)

<strong>表 11：ERLPlace 四大消融变体终局 HPWL 数值对照表（完整复现原文 Table VIII，单位 $\times 10^5$；括号内为相对 Full ERL 的变化率，负号表示变差，正号表示反超）</strong>

| <strong>消融配置</strong> | <strong>Adaptec1</strong> | <strong>Adaptec2</strong> | <strong>Adaptec3</strong> | <strong>Adaptec4</strong> | <strong>Bigblue1</strong> | <strong>Bigblue3</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| <strong>Full ERL（完整）</strong> | $5.88\;(-)$ | $\mathbf{41.93\;(-)}$ | $\mathbf{55.14\;(-)}$ | $\mathbf{57.51\;(-)}$ | $\mathbf{2.29\;(-)}$ | $54.76\;(-)$ |
| EA Only | $6.02\;(-2.38\%)$ | $46.49\;(-10.88\%)$ | $57.49\;(-4.26\%)$ | $59.90\;(-4.16\%)$ | $2.34\;(-2.18\%)$ | $\mathbf{51.11\;(+6.67\%)}$ |
| RL Only | $5.92\;(-0.68\%)$ | $43.16\;(-2.93\%)$ | $57.39\;(-4.08\%)$ | $57.70\;(-0.33\%)$ | $2.29\;(-0.00\%)$ | $57.62\;(-5.22\%)$ |
| No Rollback | $\mathbf{5.85\;(+0.51\%)}$ | $42.92\;(-2.36\%)$ | $57.00\;(-3.37\%)$ | $58.73\;(-2.12\%)$ | $2.31\;(-0.87\%)$ | $54.34\;(+0.77\%)$ |
| No Unified Buffer | $5.90\;(-0.34\%)$ | $43.62\;(-4.03\%)$ | $57.05\;(-3.46\%)$ | $58.24\;(-1.27\%)$ | $2.32\;(-1.31\%)$ | $53.37\;(+2.54\%)$ |

::: tex-amber 机理分析：为什么在 Bigblue3 上 EA Only 与 No Unified Buffer 优于完整版？
原文 Sec. IV-E 针对 Table VIII 中 Bigblue3 的反常结果（EA Only 提高 $+6.67\%$、No Unified Buffer 提高 $+2.54\%$、No Rollback 提高 $+0.77\%$）作了进一步分析，表明 ERL 框架各组件的净收益具有<strong>电路复杂度依赖性（Benchmark-dependent）</strong>：

- <strong>原因一（网数规模提升全局探索权重）</strong>：Bigblue3 互连网总数达 $112$ 万条（为 Adaptec2 的 4.2 倍），目标地形高度多峰，纯 EA 的大跨度参数跳跃相比局部梯度爬坡更容易发现较优解；
- <strong>原因二（共享池与强探索之间的分布偏移张力）</strong>：在 Bigblue3 上，EA 强探索引入较高比例的异策略（Off-policy）轨迹，增大了共享池上 PPO-Clip 的分布偏移与截断压力。数据上亦呈现一致对应：在纯 EA 收益最高的 Bigblue3（$+6.67\%$），关闭共享池同样获益（$+2.54\%$）；而在纯 EA 退化最显著的 Adaptec2（$-10.88\%$），关闭共享池的退化也最大（$-4.03\%$）。这提示后续研究可依据电路特征自适应调节 EA 频率与共享池权重。

:::

### 6.5 核心超参数敏感性规律总结（对应原文 Sec. IV-F）

原文 Sec. IV-F 通过单因素实验测试了五个关键超参数，整体呈现探索与稳定、收益与算力之间的折中关系，汇总于表 12。

<strong>表 12：ERLPlace 五个核心超参数敏感性分析规律、鲁棒区间与默认取值汇总（原文 Sec. IV-F）</strong>

| <strong>超参数名称</strong> | <strong>测试范围</strong> | <strong>默认值</strong> | <strong>鲁棒区间</strong> | <strong>过高 / 过低的影响机制</strong> |
| :--- | :--- | :--- | :--- | :--- |
| <strong>交叉频率 $f$</strong> | $\{2,3,5,7,10\}$ | $5$ | $[3, 7]$ | 过低（$f=10$）多样性注入不足；过高（$f=2$）频繁打断 PPO 梯度积累，引发波动。 |
| <strong>交叉概率 $p_c$</strong> | $\{0.1,0.2,0.5,0.7\}$ | $0.2$ | $[0.2, 0.5]$ | 过低（$0.1$）精英参数扩散偏慢；过高（$0.7$）大面积覆盖破坏受体原有耦合结构，方差增大。 |
| <strong>交叉粒度</strong> | Element vs. Layer | Element | – | 逐元素交叉在 5/6 电路上更优；整层替换保留单层结构但易破坏层间特征对齐，表现不够稳定。 |
| <strong>缓冲池配比</strong> $\lvert B_{\mathrm{best}}\rvert : \lvert B_{\mathrm{new}}\rvert$ | $10:0 \sim 0:10$ | $5:5$ | 中间配比 | 纯精英（$10:0$）重复学习旧轨迹易早熟收敛；纯近期（$0:10$）缺少历史高分样本易漂移；$5:5$ 较均衡。 |
| <strong>种群规模 $\lvert P\rvert$</strong> | $\{3,5,7,10\}$ | $5$ | 适度偏大 | 过小（$3$）探索覆盖窄、易早熟；过大（$10$）在固定交互预算下迭代轮数减少，边际收益下降。 |

### 6.6 原文局限性、未来工作与方法论小结（对应原文 Sec. V）

原文第 V 节总结了当前 ERLPlace 框架的三项主要局限及后续工作方向：

1. <strong>超大规模电路泛化边界</strong>：受硬件显存与算力限制，目前仅在 ISPD2005 的 6 个电路上完成验证（未包含 Bigblue2 与 Bigblue4），在更大规模、更多样化工业网表上的可扩展性尚待验证；
2. <strong>单一 HPWL 代理目标的局限</strong>：当前优化目标聚焦于半周线长 HPWL，尚未将<strong>时序（Timing）、功耗（Power）以及详细布线质量（Detailed Routing Quality）</strong>直接纳入联合多目标优化或评估体系；未来计划引入时序/功耗代理模型构建多维 PPA 优化框架，并探索三维集成电路（3D IC）布局及与工业 EDA 工具链的集成；
3. <strong>缺乏跨电路迁移能力（Zero-shot / Few-shot Transfer）</strong>：当前更换新芯片网表时仍需从零重新训练策略种群，跨电路泛化能力尚未验证。

::: tex-amber 方法论小结：ERLPlace 对强化学习交叉优化任务的可借鉴设计
就“高维离散组合 + 物理硬约束 + 单策略 RL 易陷局部最优”这类工程优化问题而言，ERLPlace 提供了四项可迁移的设计思路：

1. <strong>硬约束掩码化与稠密增量奖励</strong>：利用 PositionMask 类动作屏蔽避免非法解，利用 WireMask 类增量代价场将稀疏终局目标拆解为可伸缩的稠密逐步奖励；
2. <strong>在同构神经网络权重空间执行进化操作</strong>：避开物理空间直接交叉引发的非法解问题，采用细粒度逐元素权重交叉传播策略特征，并配套“备份 + 验收回滚”控制退化风险；
3. <strong>以 PPO 策略梯度替代随机变异</strong>：在高维参数空间中由梯度提供局部优化方向，与周期性精英交叉形成全局跳跃与局部优化的互补；
4. <strong>双分区共享经验池</strong>：由精英区提供跨个体高分样本、由 FIFO 近期区维持样本新鲜度，并借助 PPO-Clip 的信任域截断控制异策略更新偏移。

:::
