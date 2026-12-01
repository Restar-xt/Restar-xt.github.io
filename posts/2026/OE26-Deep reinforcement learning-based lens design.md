---
title: "OE26：基于深度强化学习的折射式光学镜头自主设计"
titleEn: "Optics Express (2026): Deep Reinforcement Learning-Based Lens Design"
readingNote: true
tags: [光学设计, 深度强化学习, Hybrid-SAC]
categories: [AI光学设计论文]
date: 2026-10-15
description: "Ai Ping Yow 等（Optics Express, 2026）精读解析：无需先验数据库与固定序列，仅凭斯涅尔定律实现自由拓扑折射镜头自主设计的 Hybrid-SAC 框架。"
descriptionEn: "In-depth reading note on Yow et al. (Optics Express, 2026): data-free, topology-free refractive lens design via Hybrid-SAC and a symbolic final-surface NA solver."
articleGPT: "本文精读南洋理工大学与德国蔡司团队发表于 Optics Express (2026) 的论文《Deep reinforcement learning-based lens design》。笔记系统梳理了无需先验镜头数据库与预设镜片序列的 Hybrid-SAC 参数化混合动作空间沙盒框架、末面符号求解器解耦机制、SAC/Hybrid-SAC 数学推导、奖励塑形数值特性、经典光学设计规律的自主涌现，以及高 NA 与大视场角零样本外推的不对称机理。"
references:
  - title: "Deep reinforcement learning-based lens design"
    author: "Ai Ping Yow, Yueqian Zhang, Thomas Nobis, Damon Wong, Christoph Menke, Ralf Wolleschensky, Peter Török"
    journal: "Optics Express, Vol. 34, No. 12, pp. 22785–22807 (2026)"
    url: "https://doi.org/10.1364/OE.599246"
---

# 基于深度强化学习的折射式光学镜头自主设计

> *Deep reinforcement learning-based lens design* 精读解析

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *Deep reinforcement learning-based lens design* |
| **作者** | Ai Ping Yow, Yueqian Zhang, Thomas Nobis, Damon Wong, Christoph Menke, Ralf Wolleschensky, Peter Török\* |
| **研究机构** | 南洋理工大学（NTU） $\times$ 德国蔡司（Carl Zeiss AG / Carl Zeiss Microscopy GmbH） $\times$ 新加坡眼科研究所（SERI） |
| **发表期刊** | **Optics Express**, Vol. 34, No. 12, pp. 22785–22807（15 Jun 2026） |
| **DOI** | [10.1364/OE.599246](https://doi.org/10.1364/OE.599246) |
| **关键词** | 深度强化学习（DRL）、Hybrid-SAC、混合动作空间、无先验数据（Data-Free）、自由拓扑生成、斯涅尔定律 |

::: info 论文核心概要
- **研究问题**：在不提供历史专利镜头数据库、也不预先限定透镜片数与排列序列的条件下，仅依据斯涅尔定律（Snell's law）给出的光线追迹物理反馈，深度强化学习（DRL）智能体能否自主生成结构合理的折射式光学镜头？
- **核心方法**：论文构建了面向折射式镜头自动生成的**参数化混合动作空间无模型强化学习框架（Hybrid-SAC）**。智能体在每个决策步同步输出离散元件类型（玻璃透镜或空气间隔）与连续几何/材料参数（前后表面曲率、中心厚度/间隔距离、折射率）；同时，环境通过 Python 符号求解器解析确定末片玻璃的后表面曲率，以严格满足目标数值孔径（NA），从而将 NA 约束与奖励函数中的像差最小化目标解耦。
- **主要发现**：经过 160,000 回合训练后，智能体可自主生成包含 2–6 片透镜的多样化低像差构型（$\mathrm{TVA}_{\mathrm{on}}+\mathrm{TVA}_{\mathrm{off}} < 10\,\mu\mathrm{m}$）。形态学分析表明，模型在无人工先验灌输的前提下自发呈现出多项经典光学设计规律：多片正光焦度前组分担光线偏折、前组凹面减小入射角以抑制球差、低边缘光线高度处配置负透镜校正场曲，以及光阑附近采用成对厚弯月透镜平衡场曲与光焦度。在零样本分布外评估中，模型对更高 NA（$0.25 \to 0.45$）展现出有序的复杂度自适应能力，而在大视场角（$2^\circ \to 5^\circ$）外推中则暴露出单点规格训练的局限。
:::

### 关键实验设定与基准速览

| 维度 | 设定 / 数值 |
| :--- | :--- |
| **基准光学规格** | 无穷远物距、单色球面折射系统；入瞳/孔径光阑半径 $5\,\mathrm{mm}$（位于首面左侧）；训练基准 $\mathrm{NA}=0.25$、半视场角 $\beta=2^\circ$ |
| **决策沙盒约束** | 每回合最大步数 $T_{\max}=10$；每步插入玻璃透镜（$a_1$）或空气间隔（$a_2$），有效设计含 2–6 片透镜 |
| **核心算法与网络** | Hybrid-SAC（双自动温度系数 $\alpha^d, \alpha^c$ + Clipped Double-Q）；4 层锥形 MLP（`512–256–128–64`） |
| **算力与训练耗时** | 64 核 4.5 GHz CPU + NVIDIA RTX 4090；160k 回合训练耗时约 50.8–54.8 h |
| **像差与推理表现** | 渐进奖励 160k 模型生成总 $\mathrm{TVA}<10\,\mu\mathrm{m}$ 设计的均值为 $7.30 \pm 1.90\,\mu\mathrm{m}$，单设计平均推理耗时 $48.9\,\mathrm{min}$ |

---

## 一、研究背景与 AI 光学镜头设计现状

### 1.1 传统光学镜头设计的流程与局限

光学镜头设计是成像系统研制的核心环节。传统流程通常从明确应用需求与一阶光学指标（有效焦距、数值孔径 NA、半视场角 $\beta$、系统总长 TTL 与工作距 WD 等）起步；随后设计师依据近轴光学原理构建极简初始结构，再结合工程经验逐步增加元件数量与曲面自由度以平衡各级像差；最终借助专业光学设计软件执行多轮参数迭代优化。

这一流程存在三方面固有制约：
1. **局部优化依赖初始构型**：以阻尼最小二乘（DLS）为代表的局部优化方法高度依赖初始结构质量，难以自行跳出局部极小值，也无法在优化中动态改变镜片片数与排列拓扑；
2. **人工试错成本高**：参数调整与多指标权衡涉及大量人工反复迭代，周期长且最终解未必全局最优；
3. **新规格探索受限**：对于缺乏成熟参考专利的新型光学规格，过度依赖既有设计家族往往限制了对潜在新构型的系统探索。

随着算力提升，利用人工智能（AI）实现更大范围的解空间自动化搜索正成为光学设计领域的重要前沿方向。

### 1.2 现有 AI 光学镜头设计方法演进梳理

依据原文第 1.1 与 1.2 节的综述脉络，近三十余年 AI 在光学镜头设计中的应用可归纳为五个主要技术阶段：

#### 1. 基于规则的光学专家系统（1990–2011）
早期工作 [1–4] 尝试将光学设计师的选型经验与像差平衡逻辑形式化为规则库与推理机，例如变焦镜头专家系统 [2] 及计算机辅助设计专家软件 [3, 4]。这类系统依赖显式知识工程，可解释性强，但难以适配规则库之外的新型光学规格，缺乏自主发现新结构的能力。

#### 2. 数据库驱动的深度学习方法（2019–2022）
以 G. Côté 等人的系列研究 [5–8] 为代表，该范式依托已整理的已知镜头数据库，训练神经网络建立“光学规格 $\to$ 初始镜头参数”的非线性映射：
- **全连接深度神经网络（DNN）外推 [5]**：采用 5 个隐藏层、每层 64 个神经元及 SELU 激活函数的全连接网络，根据给定的 $F/\#$、视场角与有效焦距预测玻璃厚度与空气间隔。实验限定于无穷远物距、空气间隔分离的两片式透镜系统，以表征均方根（RMS）弥散斑尺寸的损失函数进行训练，验证了神经网络生成可用初始起点的可行性。
- **动态循环神经网络（RNN）与监督–无监督联合训练 [6, 7]**：为拓展至变长透镜序列，作者引入基于 RNN 的动态模型并采用两阶段联合训练——先通过监督学习拟合数据库参考设计，再以光线追迹性能为损失开展无监督微调，以增强向训练集外规格的泛化能力。该框架随后被应用于高性能胶合与分离双合镜（Cemented / Air-spaced Doublets）的自动推理 [7]。
- **显微物镜解空间的一对多映射 [8]**：在给定光学指标与预设镜片序列（Lens Sequence）的条件下，引入一对多映射机制生成多样化的显微物镜初始设计，并提出基于边缘光线斜率的形态学表征方法（本文第 4.2 节沿用了该分析框架）。

数据库驱动方法推理速度极快，但局限同样明确：一是构建大规模高质量先验数据库成本高昂，对特种镜头往往缺乏现成参考库；二是模型输出在结构上受限于训练集中的光学布局，难以跳出已有设计家族探索全新拓扑。

#### 3. 从头可微仿真与端到端梯度优化（2024–2025）
为消除对先验数据库的依赖，近年发展出基于可微光线追迹的从头（*ab initio*）梯度优化路线：Zhao 等 [9] 通过自动逐次优化循环，在极少人工干预下将全平面初始构型演化为高性能复杂成像系统；Yang 等 [10] 引入课程学习（Curriculum Learning）管道，从随机初始化表面出发自主完成复式镜头优化；Zhang 等 [11] 将可微衍射模型嵌入端到端自动设计闭环；Dai 等 [12] 则将连续梯度优化与公差感知深度光学结合，以兼顾制造可行性。

尽管可微优化实现了无数据依赖且像差收敛精度高，但连续梯度下降天然受限于**固定的拓扑边界**：连续优化器无法原生执行插入、删除或重排物理元件等离散操作，因此元件数量与排列顺序仍需预先人为指定。

#### 4. 离散–连续混合采样优化（2025）
为缓解纯连续优化的拓扑固定约束，Teh 等 [13] 提出将连续梯度下降与定制化马尔可夫链蒙特卡洛（MCMC）采样结合的混合框架，在同一流程中联合实现连续表面参数优化与镜片增删等离散变异。不过，该类方法属于针对单次任务的无记忆搜索，难以沉淀可跨规格复用的通用决策策略。

#### 5. 强化学习（RL）驱动的序贯决策光学设计（2020–2026）
强化学习通过智能体与仿真或物理环境的持续交互，依据状态观测选择动作，并根据环境反馈的奖励或惩罚信号优化决策策略 [14, 15]。下图概括了这一标准闭环交互机制，其核心特征在于不依赖先验训练数据库，并具备在动态序贯决策中发掘非直观策略的能力 [16]。

![图 1：强化学习（RL）标准交互框架（原文 Fig. 1）](/images/reading-notes/drl-lens-design/paper_fig01.png)

在本文之前，RL 已被用于反射式自由曲面成像系统的参数优化 [17] 及基础折射镜头优化引导 [18, 19]。本文研究团队在前期工作 [20] 中曾证明，无需先验数据库，从三片固定平面玻璃出发，利用深度 RL 即可在 $\mathrm{NA}=0.25$、$\beta=2^\circ$ 条件下生成 10 组合理折射设计（通常呈现双凸镜初步折转加正弯月镜汇聚的布局），并初步检验了在 $\mathrm{NA}=0.35$ 与 $0.45$ 下的泛化能力。然而，受限于固定三片拓扑，高 NA 条件下末片透镜第二表面出现了不利的小负曲率，导致像差显著增大。因此，**如何在交互决策循环中同时自主确定元件类型、元件数量与连续面形参数**，仍是亟待突破的关键问题。

### 1.3 主流范式综合对比与本文定位

下表从先验数据依赖性、拓扑自由度、核心机制与主要局限四个方面对各范式进行了横向梳理，并通过五维能力雷达图与二维定位图直观呈现本文切入点。

| 技术范式 | 代表文献 | 先验数据库 | 拓扑自由度 | 核心机制与优势 | 主要局限 |
| :--- | :--- | :---: | :---: | :--- | :--- |
| 规则专家系统 | Chang [1], Weng [2], Livshits [4] | 强依赖（规则库） | 固定模板检索 | 显式编码设计规则，过程透明可解释 | 难以覆盖规则之外的新规格，缺乏结构创新能力 |
| 数据库驱动 DL (DNN / RNN) | Côté 等 [5–8] (2019–2022) | 强依赖（已知设计库） | 固定片数或预设序列 | 监督与无监督联合训练，推理高效，支持一对多初始构型生成 | 缺乏数据库时不可用；解空间受训练集结构分布制约 |
| 从头可微优化 / 课程学习 | Zhao [9], Yang [10], Zhang [11], Dai [12] | 无（物理仿真） | 固定元件数与顺序 | 从全平面或随机面起步，一阶梯度收敛快、像差精度高，易于引入衍射与公差项 | 连续优化无法原生增删或重排物理元件，须预先给定拓扑 |
| 混合梯度 + MCMC 采样 | Teh 等 [13] (2025) | 无（物理仿真） | 支持镜片增删变异 | 连续梯度调参与离散 MCMC 变异结合，兼顾高精度与拓扑可变性 | 逐任务随机采样优化，较难复用跨规格策略经验 |
| 固定结构强化学习 | Yang [17], Fu [18], Yow [20] | 无（仅物理光追） | 固定（如三片平板） | 脱离数据库依赖，具备一定跨孔径外推能力 | 元件数与顺序固定；高 NA 下因自由度受限导致像差恶化 |
| **Hybrid-SAC 沙盒 RL（本文）** | **Yow 等 (2026)** | **无（仅斯涅尔定律）** | **动态插入玻璃/空气** | **参数化混合动作空间联合决定拓扑与参数；末面符号求解器解耦 NA 约束** | **低像差区奖励稀疏、推理耗时较长；当前仅限单色单目标** |

从下方综合对比图可见：数据库驱动方法在推理效率上优势显著，但无数据独立性与拓扑自由度受限；可微优化在像差收敛精度与无数据依赖上表现突出，但在拓扑可变性与跨规格策略复用方面存在不足。本文通过引入混合动作空间突破固定结构强化学习的拓扑束缚，同时延续仅凭物理定律自学习的无数据路线，首次切入“零先验数据库 + 动态自由拓扑生成”的右上角目标区域。

![图 2：AI 光学镜头设计主流范式的综合对比（整理绘制）。(a) 五维定性能力雷达图；(b) 拓扑自由度与先验数据独立性二维演进定位图](/images/reading-notes/drl-lens-design/custom_paradigm_comparison.png)

---

## 二、折射镜头设计问题的物理界定与 MDP 建模

### 2.1 物理系统设定与简化假设

原文第 2 节将研究对象界定为由多片球面折射透镜组成的成像光学系统：物点位于无穷远处（平行光束入射），经透镜组折射后在像方以指定数值孔径（NA）汇聚。下图给出了三片式玻璃透镜系统的几何示意与光追要素定义：左侧入瞳（与孔径光阑重合）分别发射轴上（$\beta=0^\circ$）与轴外（$\beta>0^\circ$）两束光线，依次穿过由曲率 $(c_1, c_2)$、中心厚度 $t$ 与折射率 $n_d$ 表征的玻璃元件及相邻空气间隔，最终在像面（$x\text{-}y$）上形成弥散斑，后截距（BFD）对应末表面顶点到像面的轴向距离。

![图 3：无穷远物距三片式折射镜头系统与轴上/轴外光线追迹示意图（原文 Fig. 2）](/images/reading-notes/drl-lens-design/paper_fig02.png)

为聚焦于验证深度强化学习在自由拓扑生成中的核心可行性，模型作出了三项边界简化：
- **单色球面近似**：仅评估单色像差，不考虑材料色散（阿贝数 $V_d$ 不作为优化变量），所有光学表面均为球面；
- **孔径光阑固定**：入瞳/孔径光阑半径固定为 $5\,\mathrm{mm}$，位置固定于第一光学表面左侧（物方空间）；
- **忽略装配与公差**：暂未引入机械结构限位、热效应及加工装调公差约束。

### 2.2 成像质量评价指标：横向光线像差（TVA）

真实球面系统因存在像差，穿过入瞳的光线在像面上的交点会偏离理想像点。本文严格依据斯涅尔定律执行有限顺序光线追迹，以轴上与轴外视场的**横向光线像差（Transverse Ray Aberration, TVA）**量化成像质量（原文公式 (1)）：

$$
\mathrm{TVA}_{\mathrm{on,off}} = \frac{\sum_{i=0}^{N_{\mathrm{on,off}}-1} \sqrt{(x_i - x_o)^2 + (y_i - y_o)^2}}{N_{\mathrm{on,off}}}
$$

其中，$N_{\mathrm{on,off}}$ 为轴上或轴外到达像面的光线总数，$(x_i, y_i)$ 为第 $i$ 条光线在像面上的落点坐标，$(x_o, y_o)$ 为该视场全部落点的质心坐标。

::: warning 批注 1：公式 (1) 的“RMS”表述与实际计算式差异
原文第 5 页正文将 TVA 描述为各光线落点相对质心的“均方根（RMS）距离”，但公式 (1) 实际给出的是各落点至质心欧氏距离的算术平均值（Mean Radial Distance），即 $\frac{1}{N}\sum r_i$；而标准光学 RMS 弥散斑半径的定义应为 $\sqrt{\frac{1}{N}\sum [(x_i - x_o)^2 + (y_i - y_o)^2]}$。由柯西–施瓦茨不等式可知，算术平均半径恒不大于 RMS 半径（二者通常相差约 10%–20%）。两者在优化单调性上一致，但跨文献进行绝对像差数值对标时应注意此定义差异。
:::

### 2.3 设计沙盒与马尔可夫决策过程（MDP）建模

为使 RL 智能体模拟光学设计师“沿光轴逐步配置元件”的序贯决策行为，原文第 2.1 节引入**设计沙盒（Sandbox）**概念：智能体在初始空白光路中，于每一步自主选择插入玻璃元件或空气间隔并赋予对应参数。该过程被形式化为一个无限期**马尔可夫决策过程（MDP）** [21]，由四元组 $(S, A, P, R)$ 构成：
- $S$ 为状态空间，$A$ 为动作空间；
- $P: S \times S \times A \to [0, 1]$ 为状态转移概率（本文物理光追环境为确定性转移）；
- $R: S \times A \to [R_{\min}, R_{\max}]$ 为标量奖励函数。

为严格满足马尔可夫性（即下一状态仅取决于当前状态 $s_t$ 与动作 $a_t$，与更早历史轨迹条件独立）[22]，状态观测必须包含当前已构建系统的完整几何与光学信息。标准强化学习的优化目标是求解最优策略 $\pi^*(a_t \mid s_t)$，以最大化期望累计折扣回报（原文公式 (2)）：

$$
J(\pi^*) = \mathbb{E}_{\pi} \left[ \sum_{t} \gamma^t r(s_t, a_t) \right]
$$

其中 $\gamma \in [0, 1]$ 为折扣因子。

---

## 三、Hybrid-SAC 沙盒光学设计框架与算法推导

### 3.1 整体闭环框架与末面符号求解器解耦机制

原文第 3 节提出的完整设计与训练闭环如下图（原文 Fig. 3）所示：上方阴影区域对应在线交互与推理流程，下方对应离策略（Off-policy）训练所用的先进先出（FIFO）经验回放缓冲机制。

![图 4：基于深度强化学习的折射镜头自主设计整体框架（原文 Fig. 3）](/images/reading-notes/drl-lens-design/paper_fig03.png)

为更清晰地呈现状态维度构成、几何检验节点、末面解析求解器以及双 Critic 更新路径之间的数据流向，下面对系统内部模块进行结构化拆解：

![图 5：Hybrid-SAC 沙盒镜头设计框架的内部信号流、末面符号求解器解耦路径与离策略双 Critic 训练闭环（绘制）](/images/reading-notes/drl-lens-design/custom_hybrid_sac_arch.svg)

环境仿真包含三项关键工程设计：
1. **步级几何干涉校核**：在每一时间步插入元件后，环境即时检测光学表面重叠与边缘交叉情况，并校验边缘光线追迹是否成功；一旦发生干涉则立即终止当前回合，避免对无效结构继续计算。
2. **末面曲率符号求解器（Python-based Symbolic Solver）**：当智能体确定所有前序光学面、厚度与折射率后，最后一片玻璃后表面的曲率并不由策略网络直接预测，而是依据边缘光线到达末面顶点时的方向余弦、光线高度以及预设目标 NA，由 Python 符号求解器结合斯涅尔定律解析求出使出射边缘光线满足 $\sin\theta' = \mathrm{NA}$ 的末面曲率 $c_{\mathrm{last}}$。该设计将目标 NA 转化为硬性物理约束，彻底避免了奖励函数中 NA 惩罚项与像差优化目标之间的竞争冲突。
3. **六极网格有限光线追迹**：Python 光追模块在入瞳处采用密度为 5 的六极分布（Hexapolar distribution）采样，对轴上与轴外光线束执行有限光线追迹以评估像面性能。

### 3.2 状态观测空间（Section 3.1）

为向智能体同时传递系统几何布局与光线传播表现并满足严格马尔可夫条件，第 $t$ 步状态观测向量由元件状态、焦距状态与光追状态三部分拼接而成（原文公式 (3)–(5)）：

$$
s_t = \left[\, E_s,\; F_{\mathrm{back}},\; RT \,\right]
$$

| 状态分量 | 数学表达 | 物理意义 | 编码说明 |
| :--- | :--- | :---: | :--- |
| **元件状态** | $E_s = [e_1, e_2, \dots, e_k]$，其中 $e_k = [c_1, c_2, t, n_d]$ | 系统几何与材料清单 | $k$ 为当前已插入元件数（工程实现中按最大步数 $T_{\max}=10$ 预分配定长向量并对未填充槽位补零，以适配定长 MLP 输入）。玻璃元件编码前后曲率、厚度与折射率；空气间隔设 $n_d=1.0$，曲率与相邻前/后玻璃面保持一致。 |
| **焦距状态** | $F_{\mathrm{back}}$（标量） | 轴向汇聚指示 | 通过边缘光线追迹确定轴上焦点位置（等价于后截距 BFD）。$F_{\mathrm{back}}>0$ 表示系统汇聚，$F_{\mathrm{back}}<0$ 表示光束发散。 |
| **光追状态** | $RT = [P_{\mathrm{on}}, P_{\mathrm{off}}, \mathrm{TVA}_{\mathrm{on}}, \mathrm{TVA}_{\mathrm{off}}]$ | 渐晕与像差评价 | $P_{\mathrm{on}}, P_{\mathrm{off}} \in [0, 1]$ 为轴上、轴外穿透至像面的光线比例（$=1$ 无渐晕，$<1$ 存在渐晕）；$\mathrm{TVA}_{\mathrm{on}}, \mathrm{TVA}_{\mathrm{off}}$ 对应两视场横向光线像差。 |

由于 $E_s$ 完整记录了当前已插入的全部元件参数，且 $F_{\mathrm{back}}$ 与 $RT$ 实时反映了该布局的聚焦状态与成像质量，下一状态转移仅依赖于当前观测 $s_t$ 与动作 $a_t$，从而保证了 MDP 的马尔可夫性。

### 3.3 参数化混合动作空间与物理边界约束（Section 3.2）

为在同一时间步联合完成“元件类别选择”与“连续参数配置”，框架采用**参数化混合动作空间**，每步动作定义为二元组 $a_t = (a_d, a_c)$。如下图所示，智能体依据当前状态输出离散动作 $a_d \in \{a_1, a_2\}$（分别对应玻璃元件 $a_1$ 与空气间隔 $a_2$），并同步输出 4 维连续参数向量 $a_c = (x_1, x_2, x_3, x_4)$：
- 选择**玻璃元件**（$a_1$）时，$(x_1, x_2)$ 决定前后表面曲率，$x_3$ 决定中心厚度，$x_4$ 决定折射率；
- 选择**空气间隔**（$a_2$）时，仅 $x_3$ 生效以控制空气间隔距离，曲率设为 $0$ 或匹配相邻表面曲率，折射率固定为 $1.0$。

![图 6：参数化混合动作空间结构示意图（原文 Fig. 4）](/images/reading-notes/drl-lens-design/paper_fig04.png)

除直接取值于 $[-0.1, 0.1]\,\mathrm{mm}^{-1}$ 的正负曲率外，策略网络在 $[0, 1]$ 区间输出的连续变量 $x_{\mathrm{val}}$ 按线性重缩放公式（原文公式 (6)）映射至物理允许区间：

$$
v_{\mathrm{rescale}} = v_{\min} + x_{\mathrm{val}}(v_{\max} - v_{\min})
$$

全部连续参数的允许范围如下表所示（对应原文 Table 1）：

| 元件类型 | 参数 | 允许范围（min, max） | 单位 |
| :--- | :--- | :---: | :---: |
| 空气间隔（Air gap） | 间隔距离（Distance） | $[0,\; 5]$ | $\mathrm{mm}$ |
| 玻璃元件（Glass） | 表面曲率（Curvature） | $[-0.1,\; 0.1]$ | $\mathrm{mm}^{-1}$ |
| 玻璃元件（Glass） | 中心厚度（Thickness） | $[2,\; 10]$ | $\mathrm{mm}$ |
| 玻璃元件（Glass） | 折射率（Refractive index, $n_d$） | $[1.48749,\; 1.75513]$ | – |

上述边界约束在物理可实现性与训练数值稳定性两方面均具明确依据：
1. **中心厚度范围与边缘厚度动态检测**：空气间隔 $\le 5\,\mathrm{mm}$、玻璃中心厚度限定在 $2\text{--}10\,\mathrm{mm}$ 以符合常规加工尺度；同时光追模块每步动态校验各镜片外缘的物理厚度，一旦发生面形干涉或边缘交叉即判定追迹失败，作为严格几何约束引导智能体规避不可行结构。
2. **曲率范围 $\pm 0.1\,\mathrm{mm}^{-1}$ 的双重作用**：对应最小曲率半径 $|R| \ge 10\,\mathrm{mm}$（与入瞳半径 $5\,\mathrm{mm}$ 匹配，避免半球以上极端陡曲面），既保证可加工性，又在数值优化层面抑制极大折射角引发的梯度爆炸与训练不稳定。
3. **真实肖特玻璃目录边界**：折射率区间精确锚定在标准肖特（Schott）阿贝图两个典型商用牌号端点——N-FK5（$n_d = 1.48749, V_d = 70.41$）与 N-SF4（$n_d = 1.75513, V_d = 27.38$），使生成的光学材料参数完全落在真实商用玻璃覆盖范围内。

### 3.4 奖励塑形机制及其数学特性分析（Section 3.3）

镜头设计涉及几何合法性、无渐晕条件、汇聚性以及像差最小化等多层子目标。原文采用分层奖励塑形（Reward Shaping）策略，设定每回合最大步数 $T_{\max} = 10$，其完整判定与赋值逻辑如下图所示（原文 Fig. 5）：

![图 7：单训练回合内的分层奖励分配流程图（原文 Fig. 5）](/images/reading-notes/drl-lens-design/paper_fig05.png)

具体奖励项按以下四级顺序逐层结算：
1. **步级光线追迹检测**：每步插入元件后校验边缘光线追迹，若因透镜干涉或边缘交叉而失败，立即赋予负惩罚并提前终止回合；
2. **基础可用性奖励 $r_p$**：当回合运行至 $T = T_{\max}$ 时，若系统包含至少两片玻璃透镜（$g \ge 2$）且无渐晕（$P_{\mathrm{on,off}} = 1$），给予基础奖励 $r_p = 5$；否则扣除 5 分并结束回合；
3. **汇聚性与连续像差奖励 $r_t$**：满足基础条件后，若系统不汇聚（$F_{\mathrm{back}} \le 0$），扣除 1 分并终止；若汇聚（$F_{\mathrm{back}} > 0$），则按原文公式 (7)–(8) 将两视场的 TVA 经指数函数映射后等权加权（$b = 5,\, w_1 = w_2 = 0.5$）：

$$
\begin{aligned}
\mathrm{tva}_{\mathrm{on,off}} &= \frac{5}{e^{b|\mathrm{TVA}_{\mathrm{on,off}}|}} + 5, \qquad (b = 5) \\
r_t &= w_1 (\mathrm{tva}_{\mathrm{on}}) + w_2 (\mathrm{tva}_{\mathrm{off}})
\end{aligned}
$$

4. **阈值额外奖励 $r_{\mathrm{add}}$**：若总像差满足 $\mathrm{TVA}_{\mathrm{on}} + \mathrm{TVA}_{\mathrm{off}} < V_{\mathrm{thres}}$，额外赋予 $r_{\mathrm{add}} = 10$。成功回合的总回报为（原文公式 (9)）：

$$
R = r_p + r_t + r_{\mathrm{add}}
$$

为定量检验该奖励函数的优化梯度特性，下图绘制了指数映射函数的数值响应曲线以及单阈值/渐进式阶梯奖励下的总回报分布。

![图 8：奖励函数响应特性与塑形机制对比（绘制）。(a) 原文式 (7) 在 0–1 mm 范围及 0–60 μm 局部区间的响应曲线；(b) 单阈值奖励与渐进式阶梯奖励的总回报结构示意](/images/reading-notes/drl-lens-design/custom_reward_analysis.png)

::: warning 批注 2：奖励函数中的数值细节与解耦机理
1. **正文与流程图的惩罚值差异**：原文第 8 页正文表述边缘光线追迹失败时赋予 $-1$ 惩罚，而第 9 页流程图（原文 Fig. 5）中对应节点标注为 $R = -10$。考虑到无渐晕条件未满足时惩罚已为 $-5$，对更严重的几何干涉失败施加 $-10$ 惩罚在奖励层级设计上更为合理。
2. **映射函数的实际值域与低像差区灵敏度**：正文称指数映射将 TVA 映射至 $[0, 10]$，但由于存在常数项 $+5$，当 $|\mathrm{TVA}| \to \infty$ 时映射值趋近于 $5$ 而非 $0$，故其严格值域为 $(5, 10]$（图 8(a) 浅红区域不可达）。此外，当 TVA 处于微米级区间（$5\text{--}50\,\mu\mathrm{m}$，即 $0.005\text{--}0.05\,\mathrm{mm}$）时，局部放大插图显示 $\mathrm{tva}$ 仅在 $8.89$ 至 $9.88$ 之间微弱变化（$15\,\mu\mathrm{m}$ 与 $5\,\mu\mathrm{m}$ 对应的差值仅约 $0.24$）。这一平缓斜率直接解释了第 4.1 节中单一阈值 $V_{\mathrm{thres}} = 5\,\mu\mathrm{m}$ 难以收敛的原因：在极低像差区域，连续项 $r_t$ 缺乏足够区分度，致使单阈值形成难以跨越的稀疏奖励悬崖（图 8(b) 虚线），必须依靠多级渐进式阶梯奖励提供中间梯度引导。
3. **目标 NA 从奖励函数中的显式剔除**：若将 NA 几何约束与像差最小化项共同置入单一标量奖励，两个非正交目标间的竞争易导致策略收敛停滞。借助末面符号求解器硬性保证 NA、奖励函数专注于像差最小化，能够保持正交探索路径并显著提升生成拓扑的多样性。
:::

### 3.5 软演员–评论家算法（SAC）原理与混合动作空间推导（Section 3.4）

原文第 3.4 节选择离策略最大熵强化学习算法——**软演员–评论家算法（Soft Actor-Critic, SAC）** [23, 26] 作为底层优化器，并将其扩展至参数化混合动作空间 [25]。由于原文仅简要给出了目标函数与熵分解式，本节系统补充标准连续 SAC 的核心理论推导及其向 Hybrid-SAC 的数学推广。

#### 1. 最大熵强化学习目标函数
传统强化学习目标仅最大化期望累计奖励，通常收敛至确定性策略；而在光学镜头设计这类高度非凸、存在大量局部极小值与多模态等效构型的问题中，过早收敛至确定性策略极易丧失拓扑多样性。SAC 引入**最大熵正则化（Maximum Entropy Regularization）** [24]，要求最优策略在最大化期望回报的同时最大化每步动作分布的香农熵（原文公式 (10)）：

$$
J(\pi) = \sum_{t=0}^{\infty} \mathbb{E}_{(s_t, a_t) \sim \rho_\pi} \left[ \gamma^t \left( r(s_t, a_t) + \alpha \mathcal{H}(\pi(\cdot \mid s_t)) \right) \right]
$$

其中，策略熵定义为 $\mathcal{H}(\pi(\cdot \mid s_t)) = \mathbb{E}_{a_t \sim \pi(\cdot \mid s_t)}[-\log \pi(a_t \mid s_t)]$，温度系数 $\alpha > 0$ 控制熵项相对于奖励项的权重。从概率图模型视角看，最大化该目标等价于使策略分布逼近基于能量的玻尔兹曼分布 $\pi^*(a_t \mid s_t) \propto \exp\left(\frac{1}{\alpha} Q^*(s_t, a_t)\right)$，从而在保持高回报的同时按概率覆盖所有具有潜力的多模态光学构型。

#### 2. 软策略迭代（Soft Policy Iteration）与网络更新推导
SAC 在 Actor-Critic 架构下定义了**软状态价值函数** $V(s_t)$ 与**软动作价值函数** $Q(s_t, a_t)$：

$$
\begin{aligned}
V(s_t) &= \mathbb{E}_{a_t \sim \pi} \left[ Q(s_t, a_t) - \alpha \log \pi(a_t \mid s_t) \right] \\
Q(s_t, a_t) &= r(s_t, a_t) + \gamma \mathbb{E}_{s_{t+1} \sim P(\cdot \mid s_t, a_t)} \left[ V(s_{t+1}) \right]
\end{aligned}
$$

基于上述定义，软贝尔曼备份算子 $\mathcal{T}^\pi$ 满足压缩映射性质，迭代应用可收敛至当前策略 $\pi$ 的真实软 Q 值 [23]。在深度强化学习实现中，SAC 利用 FIFO 经验回放池 $\mathcal{D}$ 进行离策略更新，包含三个耦合步骤：

1. **软策略评估（Critic 更新与 Clipped Double-Q）**：为抑制高维非线性光学评价中的 Q 值正向过估计偏差，SAC 维护两套独立参数化的 Critic 网络 $Q_{\phi_1}, Q_{\phi_2}$ 及其目标网络 $Q_{\bar{\phi}_1}, Q_{\bar{\phi}_2}$。从回放池采样 $(s_t, a_t, r_t, s_{t+1}) \sim \mathcal{D}$ 后，构造带熵修正的截断双 Q 目标值 $y_t$：

$$
y_t = r_t + \gamma \left( \min_{i \in \{1, 2\}} Q_{\bar{\phi}_i}(s_{t+1}, \tilde{a}_{t+1}) - \alpha \log \pi_\theta(\tilde{a}_{t+1} \mid s_{t+1}) \right), \quad \tilde{a}_{t+1} \sim \pi_\theta(\cdot \mid s_{t+1})
$$

两套 Critic 网络通过最小化软贝尔曼均方残差独立更新（$i = 1, 2$）：

$$
J_Q(\phi_i) = \mathbb{E}_{(s_t, a_t, r_t, s_{t+1}) \sim \mathcal{D}} \left[ \frac{1}{2} \left( Q_{\phi_i}(s_t, a_t) - y_t \right)^2 \right]
$$

目标网络参数采用指数移动平均（EMA）平滑跟踪：$\bar{\phi}_i \leftarrow \tau \phi_i + (1 - \tau)\bar{\phi}_i$（通常 $\tau \ll 1$），以滤除回合末段结构复杂度增加带来的价值估计方差。

2. **软策略改进（Actor 更新与重参数化技巧）**：SAC 将参数化策略 $\pi_\theta \in \Pi$ 按 KL 散度投影至当前软 Q 函数的指数分布：

$$
\pi_{\mathrm{new}} = \arg\min_{\pi' \in \Pi} D_{\mathrm{KL}} \left( \pi'(\cdot \mid s_t) \;\middle\|\; \frac{\exp\left(\frac{1}{\alpha} Q^{\pi_{\mathrm{old}}}(s_t, \cdot)\right)}{Z^{\pi_{\mathrm{old}}}(s_t)} \right)
$$

展开 KL 散度并舍去与策略参数无关的归一化配分函数 $\log Z(s_t)$，代入双 Q 最小值后得到 Actor 的最小化目标函数：

$$
J_\pi(\theta) = \mathbb{E}_{s_t \sim \mathcal{D},\, a_t \sim \pi_\theta} \left[ \alpha \log \pi_\theta(a_t \mid s_t) - \min_{i \in \{1, 2\}} Q_{\phi_i}(s_t, a_t) \right]
$$

对连续动作空间，为使梯度穿透随机采样过程并降低方差，SAC 引入**重参数化技巧（Reparameterization Trick）**：网络输出高斯分布均值 $\mu_\theta(s_t)$ 与标准差 $\sigma_\theta(s_t)$，从标准正态分布采样 $\epsilon_t \sim \mathcal{N}(0, I)$ 构造无界样本 $u_t = \mu_\theta(s_t) + \sigma_\theta(s_t) \odot \epsilon_t$，再经双曲正切函数压缩至有界区间 $a_t = \tanh(u_t)$。根据概率密度变量替换定理，有界动作的对数似然须计入雅可比行列式修正：

$$
\log \pi_\theta(a_t \mid s_t) = \log \mathcal{N}\left(u_t;\, \mu_\theta(s_t), \sigma_\theta^2(s_t)\right) - \sum_{j=1}^{d_c} \log\left(1 - \tanh^2(u_{t,j})\right)
$$

3. **自动温度系数调节（Auto-Tuning $\alpha$）[26]**：固定温度系数对奖励尺度高度敏感，而在镜头设计中不同训练阶段的回报量级变化显著。Haarnoja 等 [26] 引入最小期望熵约束 $\mathcal{H}(\pi_t) \ge \bar{\mathcal{H}}$，借助拉格朗日对偶优化推导出温度系数 $\alpha$ 的自适应损失函数：

$$
J(\alpha) = \mathbb{E}_{a_t \sim \pi_\theta(\cdot \mid s_t)} \left[ -\alpha \log \pi_\theta(a_t \mid s_t) - \alpha \bar{\mathcal{H}} \right]
$$

当当前策略熵低于目标熵 $\bar{\mathcal{H}}$ 时，$\alpha$ 自动增大以增强探索；反之则自动衰减以促进向低像差解收敛。

#### 3. 向混合动作空间的推广：Hybrid-SAC（Delalleau 等 [25]）
在本文沙盒环境中，动作由离散元件选择 $a_d \in \{a_1, a_2\}$ 与 4 维连续参数 $a_c \in \mathbb{R}^4$ 联合构成。按照条件概率分解，混合策略可写为：

$$
\pi_\theta(a_d, a_c \mid s) = \pi_\theta(a_d \mid s)\, \pi_\theta(a_c \mid s, a_d)
$$

其中离散分支 $\pi_\theta(a_d \mid s)$ 输出分类概率分布（Categorical distribution），连续分支 $\pi_\theta(a_c \mid s, a_d)$ 输出条件高斯分布。根据信息论条件熵链式法则，联合策略的熵严格分解为离散边缘熵与连续条件熵的期望之和：

$$
\mathcal{H}\left(\pi(a_d, a_c \mid s)\right) = \mathcal{H}\left(\pi(a_d \mid s)\right) + \sum_{a_d} \pi(a_d \mid s)\, \mathcal{H}\left(\pi(a_c \mid s, a_d)\right)
$$

由于离散动作的香农熵（二元选择有界于 $[0, \ln 2]$）与高维连续动作的微分熵（无界且可为负）在量级与尺度上差异显著，若共用单一温度系数 $\alpha$，容易出现一类熵主导并“遮蔽（Overshadowing）”另一类熵的现象。为此，Delalleau 等 [25] 引入**双独立温度系数** $\alpha^d$ 与 $\alpha^c$，分别加权离散熵与连续条件熵：

$$
\mathcal{H}_{\alpha}\left(\pi(a_d, a_c \mid s)\right) = \alpha^d \mathcal{H}\left(\pi(a_d \mid s)\right) + \alpha^c \sum_{a_d} \pi(a_d \mid s)\, \mathcal{H}\left(\pi(a_c \mid s, a_d)\right)
$$

::: warning 批注 3：原文公式 (11) 的排版差异勘正
原文第 10 页公式 (11) 写作：

$$
H\left(\pi(a_d, a_c \mid s)\right) = \alpha^d H\left(\pi(a_d \mid s)\right) + \alpha^c \sum_{a_d} \pi(a_d \mid s) + H\left(\pi(a_c \mid s, a_d)\right)
$$

对比条件熵链式法则可见，原文在 $\pi(a_d \mid s)$ 与 $H(\pi(a_c \mid s, a_d))$ 之间多印了一个加号“$+$”（若为相加关系，鉴于 $\sum_{a_d}\pi(a_d \mid s) \equiv 1$，该求和项将退化为与策略无关的常数 $\alpha^c$）。该处属于排版笔误，在理论与代码实现中应采用上述条件期望乘积形式。
:::

相应地，在 Hybrid-SAC 工程实现中，对有限离散动作集合直接解析求和（避免离散采样的梯度估计方差），即可得到混合动作下的软状态价值函数与 Actor 优化目标：

$$
\begin{aligned}
V(s_t) &= \sum_{a_d} \pi_\theta(a_d \mid s_t) \left[ \mathbb{E}_{a_c \sim \pi_\theta(\cdot \mid s_t, a_d)} \left( \min_{i=1,2} Q_{\bar{\phi}_i}(s_t, a_d, a_c) - \alpha^c \log \pi_\theta(a_c \mid s_t, a_d) \right) - \alpha^d \log \pi_\theta(a_d \mid s_t) \right] \\
J_\pi(\theta) &= \mathbb{E}_{s_t \sim \mathcal{D}} \left[ \sum_{a_d} \pi_\theta(a_d \mid s_t) \left( \alpha^d \log \pi_\theta(a_d \mid s_t) + \alpha^c \log \pi_\theta(\tilde{a}_c \mid s_t, a_d) - \min_{i=1,2} Q_{\phi_i}(s_t, a_d, \tilde{a}_c) \right) \right]
\end{aligned}
$$

两个温度系数则依据各自的目标熵 $\bar{\mathcal{H}}_d$ 与 $\bar{\mathcal{H}}_c$ 分别独立更新：

$$
\begin{aligned}
J(\alpha^d) &= \mathbb{E}_{s_t \sim \mathcal{D}} \left[ -\alpha^d \left( \sum_{a_d} \pi_\theta(a_d \mid s_t) \log \pi_\theta(a_d \mid s_t) + \bar{\mathcal{H}}_d \right) \right] \\
J(\alpha^c) &= \mathbb{E}_{s_t \sim \mathcal{D},\, a_d \sim \pi_\theta,\, a_c \sim \pi_\theta} \left[ -\alpha^c \left(\log \pi_\theta(a_c \mid s_t, a_d) + \bar{\mathcal{H}}_c\right) \right]
\end{aligned}
$$

上述公式体系构成完整的 Hybrid-SAC 闭环：离散分支的精确期望求和平滑地引导玻璃与空气间隔的拓扑组合搜索，连续分支的重参数化梯度精细调节曲率、厚度与折射率，而双自动温度系数确保了拓扑探索与参数收敛之间的动态平衡。

### 3.6 工程实现与网络结构选型（Section 3.5）

设计环境基于 OpenAI Gym [27] 构建，Hybrid-SAC 智能体依托 PyTorch [28] 在既有开源代码 [29–31] 基础上适配实现。全部训练与推理实验均运行于配备 64 核 4.5 GHz CPU 与 NVIDIA GeForce RTX 4090 GPU 的计算平台。

在网络结构对比实验中，作者系统评估了等宽多层感知机与逐层收窄的锥形架构（Tapered Architecture）[32]。结果表明，虽然三层等宽网络（每层 512 神经元）获得了最高的平均回报，但**四层锥形网络（`512–256–128–64`）**在取得相当回报水平的同时有效缩短了训练时间并降低了过拟合风险，因此被选定为后续全部实验的统一网络配置。

---

## 四、实验评估、结构形态分析与跨规格泛化

### 4.1 训练规模、像差阈值与计算代价关系（Section 4）

采用 `512–256–128–64` 锥形网络，作者在 **20,000、40,000、80,000、160,000** 四个递增回合规模下训练智能体。评估阶段固定光学指标为 $\mathrm{NA} = 0.25$、半视场角 $\beta = 2^\circ$，要求每个模型连续生成 100 个满足像差阈值的有效设计，以考察不同训练条件对设计多样性（以镜片片数分布衡量）、训练时长及单设计平均推理耗时的影响。

#### 1. 宽松阈值（$V_{\mathrm{thres}} = 50\,\mu\mathrm{m}$）下的收敛饱和现象
初期实验设定额外奖励阈值为 $V_{\mathrm{thres}} = 50\,\mu\mathrm{m}$。统计结果（下图，原文 Fig. 6）表明，四个回合规模下的智能体均能生成包含 2–5 片透镜的多样化构型，但分布结构几乎完全重合：2 片（36–39 例）与 3 片（38–39 例）合计占约四分之三，4 片占 18–22 例，5 片仅占 3–5 例。

![图 9：V_thres = 50 μm 时不同训练回合数生成 100 个设计的镜片片数分布（原文 Fig. 6）](/images/reading-notes/drl-lens-design/paper_fig06.png)

结合下表的耗时数据可知，$50\,\mu\mathrm{m}$ 对球面折射系统而言属于较宽松的评价标准，智能体较易以简单结构达成阈值并获得额外奖励。因此，40,000 回合模型（训练 11.7 h）已取得最短的单设计推理耗时（0.51 min）；继续延长训练至 160,000 回合（53.3 h）既未提升结构多样性，也未进一步加快推理速度（0.75 min）。

#### 2. 收紧阈值（$V_{\mathrm{thres}} = 25\,\mu\mathrm{m} \to 15\,\mu\mathrm{m}$）对拓扑分布与推理效率的影响
当阈值进一步收紧至 $25\,\mu\mathrm{m}$ 与 $15\,\mu\mathrm{m}$ 后，生成设计的结构分布发生系统性右移（下图，原文 Fig. 7）。以 160k 模型为例，2 片透镜占比从 $50\,\mu\mathrm{m}$ 时的 39% 依次下降至 $25\,\mu\mathrm{m}$ 时的 21% 与 $15\,\mu\mathrm{m}$ 时的 8%；3 片保持在 50%–51% 的主导地位，4 片占比由 19% 提升至 34%，5 片增至 7%–8%，并在 $25\,\mu\mathrm{m}$ 与部分 $15\,\mu\mathrm{m}$ 配置下出现了 6 片透镜设计。这表明更严格的像差约束客观上要求智能体启用更多光学表面自由度以平衡像差。

![图 10：阈值收紧至 V_thres = 25 μm（上）与 V_thres = 15 μm（下）后的镜片片数分布变化（原文 Fig. 7）](/images/reading-notes/drl-lens-design/paper_fig07.png)

下表整合了原文 Table 2、Table 3 与 Table 4 的全部训练总耗时与单设计平均推理耗时数据：

| 训练回合数 | 训练耗时 $50\,\mu\mathrm{m}$ (h) | 训练耗时 $25\,\mu\mathrm{m}$ (h) | 训练耗时 $15\,\mu\mathrm{m}$ (h) | 训练耗时 渐进 $5\,\mu\mathrm{m}$ (h) | 推理耗时 $50\,\mu\mathrm{m}$ (min) | 推理耗时 $25\,\mu\mathrm{m}$ (min) | 推理耗时 $15\,\mu\mathrm{m}$ (min) | 推理耗时 渐进 $<10\,\mu\mathrm{m}$ (min) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 20,000 | 5.7 | 5.7 | 5.8 | 欠训练 | 0.66 | 3.2 | 16.5 | 欠训练 |
| 40,000 | 11.7 | 11.6 | 11.5 | 11.6 | **0.51** | **2.9** | **16.1** | 55.7 |
| 80,000 | 24.2 | 24.7 | 24.8 | 25.2 | 0.77 | 3.5 | 16.3 | 52.8 |
| 160,000 | 53.3 | 53.1 | 54.8 | 50.8 | 0.75 | 3.6 | 17.6 | **48.9** |

由下方定量权衡图可见：各阈值条件下的训练总时长几乎完全重合，仅与训练回合数呈线性关系（每 40k 回合需约 11.5–11.7 h，160k 回合约 51–55 h）；但单设计平均推理耗时随阈值收紧呈近似指数增长，从 $50\,\mu\mathrm{m}$ 的 0.51–0.77 min 增至 $25\,\mu\mathrm{m}$ 的 2.9–3.6 min，再升至 $15\,\mu\mathrm{m}$ 的 16.1–17.6 min。这一增长趋势直观反映了可行解在高维设计空间中体积占比的急剧收缩。

![图 11：训练代价、推理耗时与结构复杂度的定量权衡分析。(a) 训练耗时随回合数线性增长；(b) 推理耗时（对数坐标）随像差阈值收紧显著增加；(c) 160k 模型在不同评估门槛下的镜片片数占比演进](/images/reading-notes/drl-lens-design/custom_training_tradeoff.png)

### 4.2 更严格像差条件下的渐进式奖励改进（Section 4.1）

当作者尝试将单一阈值直接下调至 $V_{\mathrm{thres}} = 5\,\mu\mathrm{m}$ 时，训练后的模型无法生成满足 $\mathrm{TVA}_{\mathrm{on}} + \mathrm{TVA}_{\mathrm{off}} < 5\,\mu\mathrm{m}$ 的设计。结合前文奖励响应分析，其根源在于既有奖励函数在低像差区缺乏足够的连续梯度引导。为此，作者将单阈值 $r_{\mathrm{add}}$ 替换为**渐进式阶梯奖励（Progressive Rewarding）**，随着总像差逐步降低分段递增额外奖励，使智能体能够按像差下降幅度持续获得正反馈。

在渐进式奖励机制下，20k 回合模型仍处于欠训练状态，故原文仅报告 40k、80k 与 160k 模型在评估筛选标准 $\mathrm{TVA}_{\mathrm{on}} + \mathrm{TVA}_{\mathrm{off}} < 10\,\mu\mathrm{m}$ 下的结果（见上表右列与下图，原文 Fig. 8）。结果呈现两项关键变化：
1. **高难度任务中充分训练带来正向加速**：与宽松阈值下增加训练回合反而令推理略慢不同，在更严苛的 $<10\,\mu\mathrm{m}$ 任务中，训练规模从 40k 增至 160k 使单设计平均推理时间由 55.7 min 单调降至 48.9 min（缩短约 12.2%）；
2. **结构分布进一步向高片数迁移**：160k 模型中 2 片设计降至仅 2 例，4 片占 36 例，5 片显著增至 15 例（40k 时为 5 例、80k 时为 11 例），并产生 1 例 6 片设计。

![图 12：采用渐进式阶梯奖励在 40k、80k、160k 回合下生成 100 个满足总 TVA < 10 μm 设计的镜片片数分布（原文 Fig. 8）](/images/reading-notes/drl-lens-design/paper_fig08.png)

### 4.3 生成镜头的结构形态学与经典光学设计规律分析（Section 4.2）

#### 1. 几何包络分布（TTL 与 WD）及相关性统计
为评估生成构型的宏观几何特征，下图（原文 Fig. 9）将 160k 渐进奖励模型生成的 100 个高精度设计投影至总长（TTL）与工作距（WD）二维平面，其中气泡面积编码镜片数量，颜色深浅编码总像差 $\mathrm{TVA}_{\mathrm{on}}+\mathrm{TVA}_{\mathrm{off}}$。整体而言，多数构型分布于较短总长与较小工作距区间。

![图 13：160k 回合模型全部 100 个生成设计的 TTL–WD 气泡分布图（原文 Fig. 9）。阴影区域对应典型显微物镜包络（TTL ∈ [45, 60] mm, WD ≥ 10 mm）](/images/reading-notes/drl-lens-design/paper_fig09.png)

下表给出了 40k、80k 与 160k 模型生成集的总 TVA 均值与标准差（$7.30\text{--}8.65\,\mu\mathrm{m}$），以及总 TVA 与 TTL、WD、镜片数之间的 Pearson 相关系数（对应原文 Table 5，$p < 0.01$ 为显著）：

| 训练回合数 | 总 TVA 均值 (SD) [$\mu\mathrm{m}$] | TTL 相关性 | WD 相关性 | 镜片数相关性 |
| :---: | :---: | :---: | :---: | :---: |
| 40,000 | 7.43 (1.61) | $-0.16$ ($p>0.01$) | $0.03$ ($p>0.01$) | $-0.24$ ($p>0.01$) |
| 80,000 | 8.65 (1.45) | $0.08$ ($p>0.01$) | $0.00$ ($p>0.01$) | $0.04$ ($p>0.01$) |
| 160,000 | **7.30 (1.90)** | $-0.14$ ($p>0.01$) | $0.02$ ($p>0.01$) | $-0.14$ ($p>0.01$) |

所有变量的相关系数均未达到统计显著性（$p > 0.01$）。这一无相关性结果与训练设定高度一致：由于奖励函数未引入任何总长或工作距惩罚项，智能体仅以最小化横向光线像差为目标，从而在不同几何包络尺度下均独立寻获了低像差构型。

参照显微物镜的典型工程约束（$\mathrm{TTL} \in [45, 60]\,\mathrm{mm}$ 且 $\mathrm{WD} \ge 10\,\mathrm{mm}$），图 13 的灰色阴影区筛选出约 20% 的实用构型，作者重点针对其中包含 4 片及以上透镜的设计开展进一步形态学分析。

#### 2. 基于边缘光线斜率与余弦相似度的形态学聚类
人工比对大批量镜头的逐面参数难以直观反映光束的全局传输机制。边缘光线在系统内的折转轨迹直接映射了底层光学布局的物理行为，因此作者沿用 Côté 等 [8] 提出的结构表征方法，按下图所示流水线提取每个设计的方向斜率剖面，并利用核宽 $\sigma = 3$ 的一维高斯滤波器（原文公式 (12)）平滑离散插值噪声：

$$
G(x, \sigma) = \frac{1}{\sqrt{2\pi}\sigma} e^{-\frac{x^2}{2\sigma^2}}
$$

![图 14：基于边缘光线斜率剖面与余弦相似度的镜头形态学表征流水线（依据 Côté 等 [8] 及原文 Section 4.2 绘制）](/images/reading-notes/drl-lens-design/custom_morphology_pipeline.svg)

相比对向量幅值敏感的欧氏距离，余弦相似度 [33] 仅度量两个斜率剖面向量之间的方向夹角，因而更适合表征光线传播的宏观形态相似性——即便两个设计的局部厚度或曲率符号存在差异，只要光束调控策略等价，仍可获得高相似度。下图（原文 Fig. 10）给出了 160k 模型阴影区 11 个设计的成对余弦相似度矩阵及典型光路对照：ID12 与 ID47 的余弦相似度高达 $0.96$，二者在光路上均表现为“光阑侧负透镜配合后续正透镜群”的同构布局；相反，ID12 与 ID33 的相似度仅 $0.63$，对应光路显示 ID33 采用了差异明显的“正–正–负–正”光焦度排列，证明该形态学度量能够有效聚类和区分不同的全局光学设计策略。

![图 15：显微物镜包络内 11 个生成设计的成对余弦相似度矩阵（上）及高相似对（ID12 与 ID47）与低相似对（ID12 与 ID33）光路对比（原文 Fig. 10）](/images/reading-notes/drl-lens-design/paper_fig10.png)

#### 3. 经典光学设计原理的自主涌现
下图（原文 Fig. 11）汇总了 40k、80k 与 160k 三个训练阶段生成的 6 个代表性 4 片与 5 片镜头光路（遵循原文方向约定：右侧靠近像面/样品侧为前组 Front group，左侧靠近孔径光阑为后组 Rear group）。对这些光路结构的逐一拆解表明，尽管训练过程从未向智能体灌输任何光学设计先验准则，其策略仍跨阶段稳定呈现出五项与经典显微物镜设计文献高度一致的结构特征。

![图 16：40k、80k 与 160k 训练阶段生成的代表性 4 片与 5 片设计及其总像差值（原文 Fig. 11）](/images/reading-notes/drl-lens-design/paper_fig11.png)

::: tip 光学机制分析：生成结构中自发呈现的五项经典光学设计原理
1. **多片正光焦度前组渐进折转大 NA 光线**：在 ID23、ID59、ID47、ID93 与 ID03 中，靠近像面（样品侧）的前组均由多片正透镜构成，将大孔径发散光束逐步偏折至近似准直状态。由于初级球差对表面偏折角呈高度非线性增长，将总光焦度拆分至多片正透镜可显著缓和单片强偏折产生的高阶球差。
2. **前组首面采用凹面以减小入射角（AOI）**：ID59、ID47、ID48 与 ID03 的前组面向像面一侧均采用凹面结构，使大孔径光线以较小入射角进入第一表面，从源头有效抑制首面球差贡献。
3. **低边缘光线高度处配置负透镜校正场曲**：在 ID59（第 2 片）与 ID93（第 2 片）中，负透镜被置于边缘光线高度较小的区域。由于佩兹瓦尔场曲贡献 $\sum \phi_i / n_i$ 仅取决于光焦度与折射率而与光线高度无关，而元件对总系统光焦度的贡献与光线高度成正比，在低光线高度处放置负透镜可在引入负佩兹瓦尔贡献以平场的同时，避免大幅削弱系统总正光焦度。
4. **光阑侧成对厚弯月透镜（Thick Meniscus Pairs）**：ID48 与 ID03 在左侧孔径光阑附近形成了成对厚弯月透镜。借助厚透镜光焦度公式 $\phi = \phi_1 + \phi_2 - \frac{d}{n}\phi_1\phi_2$，通过前后异号曲率与较大中心厚度 $d$ 的配合，厚弯月镜可实现“零光焦度但具备非零场曲校正能力”或“正光焦度但零场曲贡献”，是经典平场显微物镜中的标志性校正元件。
5. **光焦度拆分策略**：对比 4 片的 ID59（总 TVA $= 7.568\,\mu\mathrm{m}$）与 5 片的 ID93（总 TVA $= 8.412\,\mu\mathrm{m}$）可见，二者整体布局相近且总像差相当，ID59 第 3、4 片正透镜的总光焦度与 ID93 第 3、4、5 片正透镜基本一致，体现出通过增加镜片分担光焦度以减小各表面入射角的经典设计思路。
:::

关于上述结构特征的归因，原文特别澄清了智能体与后端末面符号求解器之间的分工边界：Python 符号求解器仅执行被动的确定性解析计算，针对输入的任意光线束强行求解末面曲率以满足目标 NA；若智能体未在前序镜片中合理整形并预校正光线束，末面求解必然导致高额像差。因此，上述光学设计策略确系 RL 策略在最小化像差过程中自主习得。

### 4.4 训练条件之外的零样本泛化评估（Section 4.3）

鉴于 SAC 算法在参数化环境中通常具备较强的策略鲁棒性 [26, 34]，作者直接采用 160k 回合渐进奖励模型（仅在单点规格 $\mathrm{NA}=0.25, \beta=2^\circ$ 上训练），在不重新训练的条件下，将评估筛选门槛放宽至 $\mathrm{TVA}_{\mathrm{on}}+\mathrm{TVA}_{\mathrm{off}}<50\,\mu\mathrm{m}$，分别检验高 NA 外推与大视场角外推两项分布外（OOD）任务。

#### 1. 高 NA 外推（固定 $\beta=2^\circ$，$\mathrm{NA} = 0.25 \to 0.45$）
如下图所示（原文 Fig. 12）与表内统计，随着目标 NA 从 $0.25$ 递增至 $0.45$，生成构型的复杂度呈现出清晰的自适应迁移趋势：2 片透镜占比由 37% 单调递减至 24%、11%、1% 直至 $\mathrm{NA}=0.45$ 时的 0%；相应地，4 片（最高 41%）与 5 片（$\mathrm{NA}=0.45$ 时达 20%）占比显著提升，且在 $\mathrm{NA}=0.35$ 与 $0.40$ 下产生了 6 片透镜设计。

![图 17：160k 渐进奖励模型在固定 β = 2°、不同目标 NA 下的零样本外推镜片片数分布（原文 Fig. 12）](/images/reading-notes/drl-lens-design/paper_fig12.png)

下表为不同目标 NA 条件下各镜片片数生成设计的平均总 TVA 与标准差（单位：$\mu\mathrm{m}$，对应原文 Table 6；“–”表示该片数下无生成样本）：

| 目标 NA | 3 片 | 4 片 | 5 片 | 6 片 |
| :---: | :---: | :---: | :---: | :---: |
| 0.25（训练值） | 33.61 (9.95) | **28.35 (9.87)** | 39.41 (5.85) | – |
| 0.30 | 35.46 (10.11) | 34.57 (14.62) | **31.17 (10.62)** | – |
| 0.35 | 39.05 (9.63) | 36.98 (10.44) | 36.39 (8.27) | **30.87 (4.90)** |
| 0.40 | 41.83 (8.07) | 39.29 (9.79) | 38.32 (14.62) | **31.93 (4.69)** |
| 0.45 | 41.37 (7.28) | 37.03 (11.31) | **36.11 (11.32)** | – |

表格数据进一步表明，在高 NA 区间增加片数可有效降低平均像差（如 $\mathrm{NA}=0.35$ 时 6 片均值 $30.87\,\mu\mathrm{m}$ 明显低于 3 片的 $39.05\,\mu\mathrm{m}$；$\mathrm{NA}=0.40$ 时 6 片均值 $31.93\,\mu\mathrm{m}$ 低于 3 片的 $41.83\,\mu\mathrm{m}$）。下图（原文 Fig. 14）展示的代表性光路在定性上保持了良好的光线汇聚性与负透镜场曲校正特征。

![图 18：高 NA 外推条件下零样本生成的 4 片、5 片与 6 片代表性光学构型（原文 Fig. 14）](/images/reading-notes/drl-lens-design/paper_fig14.png)

#### 2. 大视场角外推（固定 $\mathrm{NA} = 0.25$，$\beta = 2^\circ \to 5^\circ$）
与之相对，当固定 $\mathrm{NA}=0.25$ 并将半视场角 $\beta$ 从 $2^\circ$ 扩大至 $5^\circ$ 时，生成分布不再呈现单调的结构复杂度演进（下图，原文 Fig. 13）：在 $\beta = 2^\circ \to 4^\circ$ 阶段 2 片占比虽由 37% 降至 26%，但至 $\beta = 5^\circ$ 时 2 片占比反常回升至 52%，而 5 片仅剩 1 例（表中无标准差）。

![图 19：160k 渐进奖励模型在固定 NA = 0.25、不同半视场角 β 下的零样本外推镜片片数分布（原文 Fig. 13）](/images/reading-notes/drl-lens-design/paper_fig13.png)

下表为不同半视场角 $\beta$ 条件下各镜片片数生成设计的平均总 TVA 与标准差（单位：$\mu\mathrm{m}$，对应原文 Table 7；括号内“–”表示样本量为 1）：

| 半视场角 $\beta$ | 3 片 | 4 片 | 5 片 |
| :---: | :---: | :---: | :---: |
| $2^\circ$（训练值） | 33.61 (9.95) | **28.35 (9.87)** | 39.41 (5.85) |
| $3^\circ$ | 37.27 (9.93) | 36.54 (10.86) | **35.26 (12.83)** |
| $4^\circ$ | 39.34 (7.48) | **37.64 (8.21)** | 39.52 (5.51) |
| $5^\circ$ | 42.92 (6.63) | **37.83 (9.97)** | 42.21 (–) |

与此同时，3 片与 4 片构型的平均总像差随视场角增大呈单调上升趋势（3 片由 $33.61\,\mu\mathrm{m}$ 增至 $42.92\,\mu\mathrm{m}$）。尽管筛选出的 4–5 片代表性设计在光路形态上仍较为合理并保留负透镜校正场曲（下图，原文 Fig. 15），但统计分布表明单点训练策略难以系统应对大视场变化。

![图 20：大视场角外推条件下零样本生成的 4 片与 5 片代表性光学构型（原文 Fig. 15）](/images/reading-notes/drl-lens-design/paper_fig15.png)

将两项外推实验的片数分布与像差均值并置对比于下图，两种外推行为的不对称性一目了然：

![图 21：高 NA 外推与大视场角 β 外推的结构分布及平均像差对比。(a) NA 增大引起 2 片占比单调归零与高片数像差优势显现；(b) 视场角增大导致结构分布非单调波动且像差持续升高](/images/reading-notes/drl-lens-design/custom_generalization_analysis.png)

::: tip 光学机制分析：高 NA 外推与大视场角外推行为不对称的物理成因
- **高 NA 条件下的筛选耦合**：目标 NA 直接进入末面符号求解器。随着 NA 增大，球差（与 $\mathrm{NA}^3$ 成正比）急剧放大，2 片构型迅速失去满足 $\mathrm{TVA} < 50\,\mu\mathrm{m}$ 的能力；具备多片分担偏折角能力的 4–6 片结构在评估筛选中自然胜出，从而呈现出有序的复杂度自适应增长。
- **大视场角条件下的渐晕淘汰效应**：当半视场角增至 $5^\circ$ 时，斜入射离轴光束在较长光路与较多透镜界面上极易发生边缘拦截（渐晕）。由于模型在训练阶段从未接触过 $\beta > 2^\circ$ 的离轴光线，其习得的多片长光路结构在 $\beta = 5^\circ$ 下大量因渐晕被淘汰，反而使光路更短的 2 片结构在通过“无渐晕 + $\mathrm{TVA} < 50\,\mu\mathrm{m}$”筛选的样本中占比反常回升至 52%。这印证了原文结论：要实现面向任意规格的稳健优化，必须在训练期将 NA 与视场角变化范围显式纳入任务条件。
:::

---

## 五、全文总结、现存局限与后续演进方向

### 5.1 主要研究结论

该研究系统验证了仅依赖斯涅尔定律、无需先验镜头数据库与预设元件序列的深度强化学习折射镜头生成框架。通过构建包含玻璃元件与空气间隔的参数化混合动作空间沙盒，结合双温度自动调节 Hybrid-SAC 与末面曲率符号求解器，智能体不仅能够从零生成 2–6 片的多样化低像差折射构型，还在无先验理论引导下自主习得了多片正前组分担偏折、凹面前表面抑球差、低光高负透镜校场曲及成对厚弯月镜平衡像面等经典光学设计原理，并在超出训练条件的较高 NA 与较大视场角下展现出一定的零样本生成能力。

### 5.2 核心局限性分析

结合原文第 5 节的讨论与实验数据，当前框架在迈向实用化光学设计工具的过程中仍存在四项主要制约：
1. **奖励函数设计与极低像差收敛效率**：即便是引入渐进式阶梯奖励后，采集单个总 $\mathrm{TVA} < 10\,\mu\mathrm{m}$ 的设计仍需 48.9–55.7 min，难以高效逼近衍射极限像差。无模型 RL 依赖黑箱采样，在低像差极值邻域缺乏一阶梯度所提供的局部精细收敛能力。
2. **单目标标量奖励的表达局限**：实际光学设计是成像质量、系统总长、工作距、元件数量、制造成本与公差敏感度等多维指标的综合权衡。单一标量奖励难以充分刻画此类多目标耦合约束。
3. **物理模型的理想化简化**：当前仅考虑单色球面折射系统（未计入色差与阿贝数离散选材），且未包含胶合面、非球面以及实际机械装配与加工公差约束。
4. **单点规格训练限制泛化范围**：固定在单一 $(\mathrm{NA}, \beta)$ 条件下的训练策略在大幅扩展视场角时表现退化，尚不具备通用规格条件化生成能力。

### 5.3 后续演进方向

::: info 四项潜在扩展路径
- **多目标强化学习（MORL）与帕累托前沿搜索**：原文明确指出，采用 MORL 同时优化像差、TTL、WD、片数及公差灵敏度，在多目标性能空间中直接求取帕累托前沿（Pareto Front），能够更真实地反映工程设计权衡需求。
- **“RL 拓扑生成 + 可微光追 / DLS 局部精修”两阶段协同**：结合无模型 RL 的自由拓扑探索优势与梯度优化的高精度局部收敛优势——先由 Hybrid-SAC 在较宽松阈值（如 $<25\,\mu\mathrm{m}$ 或 $<50\,\mu\mathrm{m}$，单设计耗时仅 0.5–3 min）下快速生成多样化初始拓扑，再移交可微光线追迹或商业 DLS 引擎进行秒级连续参数精调，有望彻底缓解当前近 50 min 的推理效率瓶颈。
- **目标条件化（Goal-Conditioned）多规格联合训练**：将目标 $\mathrm{NA}$、半视场角 $\beta$ 及包络指标作为条件向量显式编码入状态观测 $s_t$，在训练期对多规格组合随机采样，以克服单点训练在大视场外推中的分布失序问题。
- **多色系统与扩展光学元件库**：在动作空间中纳入真实玻璃目录 $(n_d, V_d)$ 与多波长色差评价，并将离散元件类型扩展至胶合双合镜、非球面及衍射光学元件，逐步推进至复消色差复杂光学系统的自动化设计。
:::

---

## 参考文献（对应原文索引 [1]–[34]）

1. R. S. Chang and D. C. Chen, *Optical design by artificial intelligence techniques*, Proc. SPIE 1319 (1990).
2. Z. Weng, Z. Chen, Y.-H. Yang, et al., "Attempt to develop a zoom-lens-design expert system," Proc. SPIE 1527 (1991).
3. I. Anitropova, *Simple method for computer-aided lens design with the elements of artificial intelligence*, Proc. SPIE 1780 (1993).
4. I. Livshits and V. S. Vasilev, *Expert system software for lens design*, SPIE Newsroom (2011).
5. G. Côté, J.-F. Lalonde, and S. Thibault, "Extrapolating from lens design databases using deep learning," *Opt. Express* **27**(20), 28279–28292 (2019).
6. G. Côté, J.-F. Lalonde, and S. Thibault, "Introducing a dynamic deep neural network to infer lens design starting points," Proc. SPIE 11104, 1110403 (2019).
7. G. Côté, J.-F. Lalonde, and S. Thibault, "Deep learning-enabled framework for automatic lens design starting point generation," *Opt. Express* **29**(3), 3841–3854 (2021).
8. G. Côté, Y. Zhang, C. Menke, et al., "Inferring the solution space of microscope objective lenses using deep learning," *Opt. Express* **30**(5), 6531–6545 (2022).
9. F. Zhao, S. Chang, T. Yang, et al., "Design of high-performance complex imaging systems enabled by automatic successive optimization," *Opt. Express* **33**(16), 33920 (2025).
10. X. Yang, Q. Fu, and W. Heidrich, "Curriculum learning for ab initio deep learned refractive optics," *Nat. Commun.* **15**(1), 6572 (2024).
11. W. Zhang, Z. Ren, J. Zhou, et al., "End-to-end automatic lens design with a differentiable diffraction model," *Opt. Express* **32**(25), 44328–44345 (2024).
12. J. Dai, L. Chen, X. Yang, et al., "Tolerance-aware deep optics," arXiv (2025).
13. C. Teh, D. Jeon, X. Dun, et al., "Automated design of compound lenses with discrete-continuous optimization," *ACM Trans. Graph.* **44**, 12–28 (2025).
14. A. P. Yow, D. Wong, Y. Zhang, et al., "Artificial intelligence in optical lens design," *Artif. Intell. Rev.* **57**(8), 193 (2024).
15. R. S. Sutton and A. G. Barto, *Reinforcement Learning: An Introduction*, 2nd ed. (MIT Press, 2018).
16. A. Shaheen, A. Badr, A. Abohendy, et al., "Reinforcement learning in strategy-based and Atari games: A review of Google DeepMind's innovations," (2026).
17. T. Yang, D. Cheng, and Y. Wang, "Designing freeform imaging systems based on reinforcement learning," *Opt. Express* **28**(20), 30309–30323 (2020).
18. C. Fu, J. Stollenwerk, and C. Holly, "Reinforcement learning for guiding optimization processes in optical design," Proc. SPIE 12227 (2022).
19. D. Onyszkiewicz, C. Maslowski, A. Bonhoff, et al., "Exploration of observation space extensions for reinforcement learning in automated optics design," Proc. SPIE 13375, 133750T (2025).
20. A. P. Yow, Y. Zhang, C. Menke, et al., "Microscope objective lens design generation with reinforcement learning," Proc. SPIE 13019, 130191H (2024).
21. R. Bellman, "A Markovian decision process," *J. Math. Mech.*, pp. 679–684 (1957).
22. M. van Otterlo and M. Wiering, *Reinforcement Learning and Markov Decision Processes* (Springer, 2012), pp. 3–42.
23. T. Haarnoja, A. Zhou, P. Abbeel, et al., "Soft actor-critic: Off-policy maximum entropy deep reinforcement learning with a stochastic actor," *ICML (PMLR)* **80**, 1861–1870 (2018).
24. T. Haarnoja, H. Tang, P. Abbeel, et al., "Reinforcement learning with deep energy-based policies," *ICML (PMLR)* **70**, 1870 (2017).
25. O. Delalleau, M. Peter, E. Alonso, et al., "Discrete and continuous action representation for practical RL in video games," (2019).
26. T. Haarnoja, A. Zhou, A. Hartikainen, et al., "Soft actor-critic algorithms and applications," (2019).
27. G. Brockman, V. Cheung, L. Pettersson, et al., "OpenAI Gym," (2016).
28. A. Paszke, S. Gross, F. Massa, et al., "PyTorch: An imperative style, high-performance deep learning library," (2019).
29. F. Tabor, "Actor-critic-methods-paper-to-code," (2020).
30. D. Yarats and I. Kostrikov, "Soft actor-critic (SAC) implementation in PyTorch," (2020).
31. N. Golakiya, "Hybrid-SAC," (2021).
32. I. Ullah and A. Petrosino, "About pyramid structure in convolutional neural networks," *IJCNN* (2016).
33. G. Salton and M. J. McGill, *Introduction to Modern Information Retrieval* (McGraw-Hill, 1986).
34. M. Aleksandrowicz and J. Jaworek-Korjakowska, "Metrics for assessing generalization of deep reinforcement learning in parameterized environments," *J. Artif. Intell. Soft Comput. Res.* **14**(1), 45–61 (2023).
