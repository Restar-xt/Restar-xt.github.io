---
title: "ACSML26：宽带电磁波吸收超表面涂层的深度强化学习设计（PSO-PPO）"
titleEn: "ACS Mater. Lett. 2026: Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings"
readingNote: true
tags: [强化学习, PPO, 粒子群优化, 混合动作空间, 代理模型, 电磁吸波涂层]
categories: [强化学习交叉应用]
date: 2026-12-09
description: "Sirui Fan 等（北京航空航天大学, ACS Materials Letters 2026）正文与 34 页 SI 整合阅读笔记：双代理高速仿真环境（PFF 与 ResNet 过滤器）、三分支条件独立混合动作 PSO-PPO 协同优化推导、三大设计任务验证及面向光学镜头设计的迁移思路。"
descriptionEn: "Comprehensive study note integrating the main text and 34-page Supporting Information of Fan et al. (ACS Materials Letters, 2026): PFF surrogate and ResNet pattern pre-filter, three-branch mixed-action PSO-PPO in weight space, three absorber design tasks, and methodology transfer to optical lens design."
articleGPT: "本文为北京航空航天大学郭洪波、郑磊、康鹏团队发表于 ACS Materials Letters (2026) 的论文《Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings》的正文与 34 页支撑材料（SI Sections I–XI）整合学习笔记。笔记系统梳理了雷达/红外兼容吸波超表面的物理基础与三级材料库构建，逐层拆解了渐进式特征融合（PFF）光谱预测代理与 ResNet 退化图案前置过滤器（完整复现 Tables S1–S10），推导了“高斯绝对值 + 9 类 Softmax + 25 维伯努利异或翻转”三分支混合动作 PPO-Clip 及 5 智能体神经网络权重空间 PSO 协同机制，给出了完整算法流程与手算数值推演，并结合正文与 SI 全部实验结果探讨了该方法向复杂混合变量光学镜头设计的迁移路径。"
references:
  - title: "Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings"
    author: "Sirui Fan, Da Wan, Qi Zou, Peng Kang, Lei Zheng, Hong-Bo Guo, Huibin Xu"
    journal: "ACS Materials Letters, 2026, 8, 2595–2602 (with 34-page Supporting Information)"
    url: "https://doi.org/10.1021/acsmaterialslett.6c00473"
---

# Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings

> *Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings*（宽带电磁波吸收超表面涂层的强化学习设计）个人学习笔记 · 发表期刊：**ACS Materials Letters** 2026, 8, 2595–2602（DOI: [10.1021/acsmaterialslett.6c00473](https://doi.org/10.1021/acsmaterialslett.6c00473)）

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *Deep Reinforcement Learning-Guided Design of Broadband Electromagnetic Wave Absorbing Coatings* |
| **作　　者** | Sirui Fan, Da Wan, Qi Zou, …, Peng Kang\*, Lei Zheng\*, Hong-Bo Guo\*, Huibin Xu |
| **研究机构** | 北京航空航天大学（Beihang University） |
| **发表期刊** | **ACS Materials Letters**, 2026, 8, 2595–2602（含 34 页支撑材料 SI, Sections I–XI） |
| **DOI 链接** | [10.1021/acsmaterialslett.6c00473](https://doi.org/10.1021/acsmaterialslett.6c00473) · 相关前置笔记：[PPO 论文阅读笔记](/posts/2026/arXiv17-Proximal%20Policy%20Optimization%20Algorithms%20(PPO)) |

::: tex-theorem 论文核心概要
- <strong>研究问题</strong>：传统人工智能辅助吸波涂层设计大多局限于单一固定基底材料内的几何调参或拓扑优化，难以在“多层架构—离散材料—连续尺寸—二维超表面拓扑”强耦合混合空间中联合寻优，且三维全波电磁仿真（如 CST）耗时高昂，难以直接支撑数万步强化学习交互。
- <strong>核心方法</strong>：构建模块化 <strong>PSO–PPO</strong> 协同设计框架，包含三个解耦组件：（1）基于 25 种材料约 30,000 组全波样本训练的<strong>渐进式特征融合（PFF）代理模型</strong>，毫秒级预测 $8\text{--}18\,\mathrm{GHz}$ 共 501 频点反射损耗谱（$R^2=0.965$，$\mathrm{MAE}=0.156\,\mathrm{dB}$）；（2）基于仿真统计量 `near_zero_ratio >= 0.95` 训练的 <strong>ResNet 退化图案前置过滤器</strong>（测试准确率 $97.67\%$），在不损失寻优精度的前提下将总运行时间削减 $65.8\%$；（3）<strong>5 智能体并行三分支混合动作 Actor-Critic</strong>（高斯绝对值头 + Softmax 材料头 + 25 维伯努利异或翻转头），结合周期性神经网络权重空间粒子群（PSO）协同更新。
- <strong>主要结论</strong>：在单层宽带优化中识别出 $1.30\,\mathrm{mm}$ 厚的 $\mathrm{M2/Pt}$ 超表面吸波体，经 CST 全波验证有效吸收带宽（EAB）达 $6.32\,\mathrm{GHz}$（$RL_{\min}=-17.63\,\mathrm{dB}$）且具备良好斜入射稳定性；拓展至三层单峰高斯目标谱逆向设计，在 $10/12/16\,\mathrm{GHz}$ 处取得 $1.64\text{--}2.19\,\mathrm{dB}$ 的 MAE；在无代理纯解析传输线基准任务中，自主复现了三层梯度 MXene–PVA 吸波涂层（$RL_{\min}=-79.17\,\mathrm{dB}$）。
:::

## 导读：正文与 34 页 SI 整合地图及全局符号词典

由于 *ACS Materials Letters* 体裁为快报（Letter），大量关键的网络层结构、损失函数配置、数据增广策略、材料混合权重与消融实验均置于 34 页支撑材料（Supporting Information, Sections I–XI，含 Tables S1–S13 与 Figures S1–S20）中。仅阅读 8 页正文难以完整把握算法工程细节，因此本笔记将正文与 SI 全部 11 个章节系统整合，整体技术脉络如图 1 所示，正文与 SI 对照索引见表 1，全局核心符号见表 2。

![图 1：宽带电磁波吸收超表面涂层“高速双代理环境 + 三分支混合动作 PSO-PPO”五阶全景脉络图](/images/reading-notes/drl-emwa/fig01_roadmap.png)

**表 1：正文（pp. 2595–2600）与 34 页支撑材料（SI Sections I–XI，Tables S1–S13）整合精读索引表**

| 正文 / SI 位置 | 核心图表编号 | 笔记章节 | 本笔记整合解析与复现内容 |
| :--- | :--- | :--- | :--- |
| 正文 pp. 2595–2596 + SI Sec. I–VI | 图 2–9、表 3–4 | 第 1 节 | 原文完整中英文摘要；背景方法综述与对比图；总体方案、三大任务范围、研究对象参数与定量奖励设定 |
| 正文 pp. 2595–2596 + SI Sec. IV–VI | Fig. 1, Table S11, Figs. S12–S15 | 第 2 节 | Rozanov 极限、Pt 雷达/红外双隐身机理、双轴镜像降维、TLT 阻抗递推与 4→9→25 三级材料库 |
| 正文 p. 2595 + SI Sec. IV, VIII | Figs. S11c, S19 | 第 3、8.3 节 | 七种优化策略等预算定量对比，分析纯 PSO 早熟停滞与离散 DQN 震荡成因 |
| 正文 p. 2596 + SI Sec. I (S3–S10) | Fig. 1c, 2a, S1–S7, Tables S1–S8 | 第 4.1 节 | 关键术语速解；完整复现 PFF 六大模块层表、Optuna 调参表、测试集五指标与 MC-Dropout 不确定度 |
| 正文 p. 2597 + SI Sec. II (S11–S13) | Fig. 2b–c, S8–S10, Tables S9–S10 | 第 4.2 节 | 辨析 `near_zero_ratio >= 0.95` 统计标签本质，复现 ResNet 层表与欧拉示性数相关性分析 |
| 正文 p. 2597 + SI Sec. III (S14–S16) | Fig. 1a, 3a | 第 5、6、7 节 | RL/PSO 术语速解；推导三分支混合似然、混合熵与权重空间 PSO 方程，并给出微缩手算推演 |
| 正文 pp. 2597–2600 + SI Sec. VII–XI | Figs. 3–4, S16–S20, Tables S12–S13 | 第 8、9 节 | 场点迁移机理、三层高斯逆向设计、MXene 复现、3 种子复现性、斜入射稳定性与光学镜头设计迁移 |

**表 2：全篇核心电磁吸波物理符号、代理网络符号与混合动作 PSO-PPO 符号速查表**

| 符号 | 单位 / 维度 | 物理或算法定义（含正文与 SI 设定值） |
| :--- | :--- | :--- |
| $f,\, \lambda_0,\, \eta_0$ | $\mathrm{GHz},\, \mathrm{mm},\, \Omega$ | 微波频率 $f \in [8, 18]\,\mathrm{GHz}$（X–Ku 波段，步长 $0.02\,\mathrm{GHz}$ 共 $501$ 点），自由空间波阻抗 $377\,\Omega$ |
| $\varepsilon_r(f) = \varepsilon' - j\varepsilon''$ | 无量纲复数 | 相对复介电常数：实部 $\varepsilon' \ge 0.1$ 表征电极化储能，虚部 $\varepsilon'' \ge 0.01$ 表征介电损耗耗散 |
| $Z_i,\, \eta_i,\, \gamma_i$ | $\Omega,\, \Omega,\, \mathrm{m}^{-1}$ | 多层传输线理论第 $i$ 层输入阻抗、本征波阻抗与复传播常数（金属背板 $Z_{N+1}=0$，SI 第 IV 节） |
| $RL(f),\, RL_{\min},\, \mathrm{EAB}$ | $\mathrm{dB},\, \mathrm{dB},\, \mathrm{GHz}$ | 反射损耗 $20\log_{10}\lvert S_{11}(f)\rvert$、频带内最深吸收谷值及满足 $RL(f) \le -10\,\mathrm{dB}$ 的有效吸收总带宽 |
| $d$（或 $T$）,\, $P$ | $\mathrm{mm},\, \mathrm{mm}$ | 吸波介质层物理厚度（任务 1 寻优上限 $1.30\,\mathrm{mm}$）与超表面单胞二维周期（$P \in [0.30, 0.90]\,\mathrm{mm}$） |
| $\boldsymbol{p} \in \{0, 1\}^{25},\, C_{\mathrm{pt}}$ | 二值向量, $[0,1]$ | 左上象限 $5\times 5$ 铂金属编码（双向镜像还原 $10\times 10$）及金属表面覆盖率 $C_{\mathrm{pt}} = \frac{1}{25}\sum_{k=1}^{25} p_k$ |
| $\boldsymbol{e}_g, \boldsymbol{e}_p, \boldsymbol{e}_m;\, \boldsymbol{f}_{\mathrm{mid}}, \boldsymbol{f}_{\mathrm{all}}$ | $32\mathrm{D},\, 64\mathrm{D},\, 128\mathrm{D}$ | PFF 代理网络中的几何、图案、介电独立嵌入向量及中层融合、全局融合特征向量（SI 第 I 节） |
| $\mathrm{near\_zero\_ratio}$ | $[0, 1]$ 统计量 | 某图案跨不同材料/厚度产生近零退化 $S_{11}$ 谱的比例（$\ge 0.95$ 标为 Class 0 劣质图案，SI 第 II 节） |
| $\boldsymbol{s}_t \in \mathbb{R}^{28}$ | 28 维连续/二值 | 单层任务紧凑状态：$[\tilde{d}_t, \tilde{P}_t, \tilde{m}_t, p_{t,1}, \dots, p_{t,25}]^\top$ |
| $(\boldsymbol{\mu}, \log\boldsymbol{\sigma}), \boldsymbol{p}_{\mathrm{mat}}, \boldsymbol{q}_{\mathrm{bit}}$ | $2\mathrm{D}+2\mathrm{D}, 9\mathrm{D}, 25\mathrm{D}$ | Actor 三分支输出参数：高斯绝对值均值/对数标准差、9 类材料概率、25 维逐位翻转伯努利概率 |
| $\boldsymbol{x}_i^t, \boldsymbol{v}_i^t, \boldsymbol{p}_{\mathrm{best},i}, \boldsymbol{g}_{\mathrm{best}}$ | $\mathbb{R}^D$ 神经网络权重 | 第 $i$ 个智能体（$i=1\dots 5$）展平策略网络参数位置、更新速度、个体历史最优权重与群体全局最优权重 |

---

## 1. 论文完整摘要与文献研究背景综述

### 1.1 论文完整摘要

::: math-deriv 原文完整摘要（Original Abstract，正文 p. 2595）
**ABSTRACT:** Artificial intelligence-assisted design of electromagnetic wave absorbing coatings is often restricted to geometry or topology optimization within fixed materials. Here, we present a modular particle swarm optimization–proximal policy optimization (PSO–PPO) framework for radar-absorbing metastructures that combines a progressive feature fusion surrogate for 8–18 GHz reflection-loss prediction, a ResNet-based empirical filter for low-performance patterns, and reinforcement learning optimization in a mixed discrete-continuous design space. For broadband single-layer optimization, the framework identifies a generated-material M2/Pt metasurface absorber with a 1.30 mm thickness and a CST-validated effective bandwidth of 6.32 GHz, with field simulations indicating absorption from multiple localized resonances and dielectric loss. The same strategy is extended to multilayer inverse design for prescribed single-peak Gaussian spectra, yielding target responses at 10, 12, and 16 GHz with mean absolute errors (MAEs) of 1.64–2.19 dB. This work demonstrates an efficient route for automated absorber optimization and customized spectral regulation.
:::

::: tex-amber 摘要完整中文译文
人工智能辅助的电磁波吸收涂层设计通常局限于在固定材料体系内开展几何尺寸或拓扑图案优化。本文提出了一种面向雷达吸波超构结构的模块化粒子群优化–近端策略优化（PSO–PPO）框架，该框架集成了用于预测 $8\text{--}18\,\mathrm{GHz}$ 反射损耗谱的渐进式特征融合（PFF）代理模型、用于筛除低性能图案的基于 ResNet 的经验过滤器，以及在离散–连续混合设计空间中运行的强化学习优化器。在宽带单层吸波优化任务中，该框架识别出一种基于生成材料的 $\mathrm{M2/Pt}$ 超表面吸波体，在 $1.30\,\mathrm{mm}$ 的厚度下获得了经 CST 全波仿真验证的 $6.32\,\mathrm{GHz}$ 有效吸收带宽；电磁场仿真表明，其宽带吸收源于多重局域谐振与介电损耗的协同作用。将同一策略拓展至针对指定单峰高斯光谱的多层逆向设计任务时，在 $10$、$12$ 与 $16\,\mathrm{GHz}$ 目标频点处取得了 $1.64\text{--}2.19\,\mathrm{dB}$ 的平均绝对误差（MAE）。该研究为自动化吸波体优化与定制化光谱调控提供了一条高效路径。
:::

### 1.2 研究背景与现有物理结构路线

随着现代电磁探测技术的发展，降低目标的电磁可探测性已成为隐身技术研究的核心问题。在各类隐身策略中，缩减目标的雷达散射截面（Radar Cross Section, RCS）具有突出的工程实用性。雷达吸波涂层（Radar-Absorbing Coatings, RACs）因能够与飞行器等复杂曲面共形集成且便于规模化制备，在隐身装备中受到广泛关注。围绕宽带高效吸波需求，该领域主要形成了两类物理与结构技术路线：

1. **传统雷达吸波涂层（Conventional RACs）**：主要依靠材料自身的**本征介电损耗或磁损耗**机制，将进入涂层内部的入射电磁波能量耗散并转化为热能；为减少电磁波在空气–涂层界面的直接反射并拓宽吸收频带，工程上常辅以**多层阻抗匹配设计**（如 Salisbury 屏或多层渐变介电/磁导结构），通过由表及里的阻抗过渡引导电磁波深入介质内部并逐层衰减。尽管上述手段能够在一定程度上展宽吸收带宽，但其电磁衰减与干涉相消高度依赖足够的传播路径，因此往往需要**较大的物理厚度**（通常达数毫米量级），由此带来的附加质量与外形增厚与现代隐身平台对“薄、轻、宽带”涂层的需求存在矛盾（构型与局限见图 2）。

![图 2：传统多层雷达吸波涂层（Conventional RACs）的典型分层构型、吸波机制及核心工程局限示意图](/images/reading-notes/drl-emwa/fig02_conventional_rac.png)

2. **超表面吸波结构（Metasurfaces）**：为突破传统均匀涂层的厚度–带宽制约，超表面通过在介质层表面引入人工设计的亚波长周期性微结构，利用单个**单元胞（unit-cell）的几何构型**与**二维空间排布（拓扑图案）**，在亚波长尺度上对电磁波的传播、散射及界面能量耗散实施调控，从而在较薄厚度下激发多重局域谐振并提升宽带吸收能力。然而，这种高自由度带来了两项突出的工程与计算瓶颈：一方面，基底材料选型、涂层厚度、单元胞周期与二维图案拓扑彼此强耦合，导致**“材料–几何–拓扑”联合设计空间维度急剧膨胀**；另一方面，精确评估候选结构的电磁反射损耗仍高度依赖数值求解麦克斯韦方程组的**全波电磁仿真**（如 CST），单次仿真计算代价较高，难以对庞大的多维组合空间开展穷举探索（构型与瓶颈见图 3）。

![图 3：亚波长超表面吸波结构（Metasurface Absorber）的剖面构型、单元胞二维拓扑排布及核心设计瓶颈示意图](/images/reading-notes/drl-emwa/fig03_metasurface_absorber.png)

### 1.3 领域内人工智能设计方法与核心研究空白

为应对超表面设计中的高维组合空间与全波仿真算力瓶颈，人工智能方法已被广泛引入电磁结构设计领域。既有研究主要沿三条代表性技术路径展开：

1. **数据驱动代理模型（Data-Driven Surrogate Models）**：预先借助全波电磁仿真软件构建“结构参数–电磁响应”样本库，利用深度神经网络（如 MLP、CNN 等）拟合从几何尺寸、表面拓扑或材料属性到反射损耗谱（$S_{11}$ 曲线）的非线性映射。代理模型可将单次电磁评估由分钟级全波仿真压缩至毫秒级前向推理，大幅降低计算成本；但其预测精度依赖训练样本覆盖度，在处理维度悬殊的多模态输入时易出现特征淹没，且本身仅提供正向快速评估能力，仍需配合寻优算法完成设计。
2. **强化学习（Reinforcement Learning, RL）**：将吸波结构设计或动态超表面调控建模为序贯决策过程，由智能体在设计环境中迭代调整参数，并依据电磁性能奖励信号（如有效吸收带宽或目标光谱误差）更新策略，实现高维空间内的自主寻优。该方法摆脱了对人工经验试错的依赖，但通常需要数万次环境交互方可收敛，难以直接耦合耗时的全波仿真器，且传统单一动作空间算法难以直接处理“连续尺寸 + 离散材料 + 二值拓扑”的混合决策空间。
3. **物理信息代理建模（Physics-Informed Surrogate Modeling）**：在神经网络结构或损失函数中显式嵌入电磁学物理约束（如波动方程残差、边界条件或等效传输规律），以增强预测结果的物理一致性、抑制非物理解并引导逆向设计；但面对多层异质材料与复杂二维超表面强耦合体系时，显式物理方程约束的解析构造与求解复杂度显著增加。

表 3 从核心定位、主要优势、固有局限及本文的借鉴改进四个维度对上述三类路径进行了横向对比。

**表 3：电磁吸波结构设计领域三类主流人工智能技术路线的横向对比**

| AI 技术路线 | 核心定位 | 主要优势 | 固有局限与短板 | 本文的借鉴与改进 |
| :--- | :--- | :--- | :--- | :--- |
| **数据驱动代理模型**（MLP / CNN 等） | 正向快速评估（替代全波仿真） | 将单次评估由分钟级压缩至毫秒级，降低计算成本，易于并行调用 | 依赖训练样本覆盖度；直接拼接异构特征易失真；本身无自主寻优能力 | 设计分层 **PFF** 避免低维几何被高维谱淹没，并串联 **ResNet** 提前拦截退化图案 |
| **强化学习（RL）** | 自主序贯寻优与动态调控 | 减少对人工经验试错的依赖，具备在高维非线性空间中端到端探索最优解的潜力 | 收敛需数万次交互，难以直连全波仿真器；单一动作空间难处理混合变量 | 以 PFF 毫秒级闭环替代全波仿真，提出三分支混合动作 **PSO–PPO** 协同寻优 |
| **物理信息代理建模**（PINN / 物理约束网络） | 物理保真预测与逆向设计引导 | 显式嵌入电磁先验约束，提升物理一致性、抑制非物理解，降低样本依赖 | 面对多层异质材料与非规则二维超表面强耦合时，显式物理方程约束较难构造 | 施加 $\varepsilon'\ge 0.1,\; \varepsilon''\ge 0.01$ 物理下界、双轴对称编码与 TLT/CST 双重物理验证 |

尽管上述三类方法在各自环节取得了进展，既有文献普遍存在一项共性局限：绝大多数研究仅聚焦于设计链条中的单一局部子问题，例如在**固定材料体系**的前提下单独开展几何尺寸微调或表面拓扑图案优化，未能兼顾材料色散特性、层数结构与微结构拓扑之间的强耦合关系。因此，面向复杂微波吸波材料，仍需构建能够对**多层架构、材料选择、结构尺寸与超表面拓扑**四类变量实施联合协同优化的统一设计框架。本文提出的模块化 PSO–PPO 框架即针对这一研究空白而构建，整体技术路线对比见图 4。

![图 4：宽带电磁波吸收涂层设计技术路线全景对比：从传统物理手段与现有三类人工智能方法及其共性局限，到本文四维联合协同优化框架的研究定位](/images/reading-notes/drl-emwa/fig04_tech_roadmap.png)

### 1.4 总体方案与研究任务范围（对应正文第 3 段及 SI 第 I–IV 节）

#### 1.4.1 模块化智能协同优化总体方案（三大核心组件）

本文构建的设计系统由“高速正向评估 + 经验退化拦截 + 混合变量寻优”三个解耦且协同的模块组成（总体闭环工作流见图 5，对应原论文 Figure 1(a)）：

1. **渐进式特征融合（PFF）代理模型（SI 第 I 节，Tables S1–S8）**：用于替代耗时的 CST 三维全波仿真器，实现 $8\text{--}18\,\mathrm{GHz}$ 频段内 501 个频点反射损耗谱 $S_{11}(f)$ 的毫秒级预测。为避免 1002 维复介电谱淹没 2 维几何参数，网络采用“独立编码 $\to$ 几何–拓扑中层融合 $\to$ 材料介电全局融合 $\to$ 光谱解码”的分层架构；基于 25 种材料、约 30,000 组 CST 全波样本训练后，独立测试集 $\mathrm{MAE}=0.156\,\mathrm{dB}$、$\mathrm{RMSE}=0.457\,\mathrm{dB}$、$R^2=0.965$，单次推理较全波仿真提速约 $10^3$ 倍。
2. **基于 ResNet 的经验低性能图案过滤器（SI 第 II 节，Tables S9–S10）**：原文第 3 段与 SI 第 II 节均明确澄清——**该分类器并非工艺可制造性校验器（not a manufacturability validator），而是基于仿真电磁响应统计构建的退化图案过滤器**。在 CST 仿真数据集中，部分表面图案在绝大多数材料与厚度组合下均产生近零反射损耗曲线（即几乎无吸波能力的退化解）。SI 第 II 节统计每种图案跨多种材料/厚度组合产生近零退化谱的比例 $\mathrm{near\_zero\_ratio}$：将 $\mathrm{near\_zero\_ratio} \ge 0.95$ 标定为低性能劣质图案（Class 0），$<0.95$ 标定为有效图案（Class 1）。该 ResNet 二分类器以 $5\times 5$ 二值矩阵为输入，在独立测试集（129 个样本：89 劣质 + 40 优质）上取得 $97.67\%$ 准确率（正文约记 $98\%$）；SI 第 VIII 节消融实验表明，前置该过滤器可在不损失寻优精度的前提下将总运行耗时由 $8365\,\mathrm{s}$ 削减 $65.8\%$ 至 $2864\,\mathrm{s}$。
3. **混合变量 PSO–PPO 协同优化器（SI 第 III 节）**：采用 5 智能体并行 Actor-Critic 架构。每个智能体接收 28 维紧凑状态，经三分支条件独立策略头同步输出连续尺寸（高斯绝对值预测，支持跨材料大步跳变）、离散材料（Softmax 分类采样）与二值图案（25 维伯努利逐位异或翻转，保护已有优良谐振结构），并周期性将 5 套策略网络权重在参数空间内实施粒子群（PSO）协同更新，兼顾局部策略梯度精修与跨智能体全局经验共享。

![图 5：原论文 Figure 1(a)——模块化智能协同优化总体工作流。智能体基于当前涂层状态经 Actor-Critic 策略网络输出混合动作，交由传输线理论/PFF 代理环境快速评估并经经验回放池与粒子群（PSO）权重协同实现闭环迭代](/images/reading-notes/drl-emwa/fig05_fig1a_overall_workflow.png)

#### 1.4.2 论文界定的研究任务范围与验证边界

围绕上述统一框架，正文界定了**两大核心任务**，并在支撑材料（SI 第 IV 节）中补充了一项**纯解析物理环境下的算法复现基准任务**（三者变量空间与环境对比汇总于表 4）：

1. **任务一（正向性能优化）：宽带单层超表面吸波体自主优化**
   在薄层约束下，以最大化 $8\text{--}18\,\mathrm{GHz}$ 频段宽带吸波性能并维持红外低发射率所需的金属覆盖率为目标开展自主寻优（工作流程见图 6），最终寻得生成材料 $\mathrm{M2/Pt}$ 超表面，在 $1.30\,\mathrm{mm}$ 厚度下经 CST 全波验证实现 $6.32\,\mathrm{GHz}$ 有效吸收带宽（$RL_{\min}=-17.63\,\mathrm{dB}$）。该任务的**优化变量（共 28 维混合空间）**包括：
   - **连续几何变量（2 维）**：单层吸波介质厚度 $d \in [1.00, 1.30]\,\mathrm{mm}$（寻优上限收紧至 $1.30\,\mathrm{mm}$）；超表面单胞周期 $P \in [0.30, 0.90]\,\mathrm{mm}$；
   - **离散材料变量（1 维）**：单层基底材料编号 $m \in \{1,\dots,9\}$（从 4 种实测母体与 5 种生成材料中 9 选 1）；
   - **二值拓扑变量（25 维）**：左上象限 $5\times 5$ 二值金属图案矩阵 $\boldsymbol{p} \in \{0,1\}^{25}$（经双轴镜像展开为 $10\times 10$ 单胞，受 $C_{\mathrm{pt}} \ge 40\%$ 软约束）。

![图 6：原论文 Figure 3(a)——任务一（宽带单层超表面吸波体自主优化）工作流程图。PSO–PPO 输出候选结构后，由预训练 PFF 代理评估反射损耗，并经超表面图案分类器前置过滤](/images/reading-notes/drl-emwa/fig06_fig3a_task1_workflow.png)

2. **任务二（按需逆向设计）：目标光谱驱动的多层超构结构逆向设计**
   面向预设单峰高斯吸收目标谱（中心频率分别位于 $10.0\,\mathrm{GHz}$、$12.0\,\mathrm{GHz}$ 与 $16.0\,\mathrm{GHz}$，目标最低反射损耗约 $-20\,\mathrm{dB}$），借助传输线理论将三层基底等效后接入 PFF 代理环境完成闭环逆向寻优（工作流程见图 7），实现 $1.64\text{--}2.19\,\mathrm{dB}$ 的光谱 MAE。原文明确界定了该任务的适用边界：当前工作定位于**单峰目标吸收谱的概念验证（proof-of-concept）**，更复杂的双频段或平坦超宽带逆向设计目标留待后续拓展。该任务的**优化变量（共 32 维混合空间）**包括：
   - **连续几何变量（4 维）**：三层介质各自厚度 $d_1, d_2, d_3$（总厚度 $d = d_1+d_2+d_3 \approx 1.50\,\mathrm{mm}$）；顶面超表面单胞周期 $P \in [0.30, 0.90]\,\mathrm{mm}$；
   - **离散材料变量（3 维）**：三层介质有序材料序列 $(m_1, m_2, m_3)$；
   - **二值拓扑变量（25 维）**：顶面超表面 $5\times 5$ 二值金属图案矩阵 $\boldsymbol{p} \in \{0,1\}^{25}$。

![图 7：原论文 Figure 4(a)——任务二（目标光谱驱动的多层超构结构逆向设计）工作流程图。三层介质先经传输线理论等效为等效介质与总厚，再输入 PSO–PPO 与 PFF 代理环境依据目标谱偏差反馈迭代](/images/reading-notes/drl-emwa/fig07_fig4a_task2_workflow.png)

3. **补充验证基准（SI 第 IV 节）：三层梯度 MXene–PVA 吸波结构无代理复现**
   为在剥离代理模型误差的纯解析物理环境中检验 PSO–PPO 的收敛稳定性与物理一致性，SI 第 IV 节采用多层传输线理论（TLT）直接作为评估环境（工作流程见图 8），对文献报道的三层梯度 $\mathrm{Ti_3C_2T_x}$ MXene–PVA 涂层从零寻优，并与离散 DQN 基线对比，最终自发重构出“由表及里梯度阻抗匹配”物理构型（有效带宽 $4.00\,\mathrm{GHz}$ 覆盖整个 X 波段，$RL_{\min}=-79.17\,\mathrm{dB}$）。该任务的**优化变量（共 6 维混合空间，无表面图案）**包括：
   - **连续几何变量（3 维）**：三层均匀介质各自厚度 $d_1, d_2, d_3$（离散动作对比组以 $20\,\mu\mathrm{m}$ 精细步长与 $100\,\mu\mathrm{m}$ 粗调步长调节，连续动作组直接连续寻优；最优复现解为 $4.00 / 3.56 / 2.46\,\mathrm{mm}$）；
   - **离散材料变量（3 维）**：三层介质材料编号 $(m_1, m_2, m_3) \in \{1,\dots,6\}^3$（从 PVA、1M、3M、5M、7M、10M 六种配比中独立选取）。

![图 8：支撑材料 Figure S11(a)——SI 基准任务（三层梯度 MXene–PVA 涂层无代理复现）工作流程图。智能体直接与多层传输线理论（TLT）解析环境交互，不引入神经网络代理误差](/images/reading-notes/drl-emwa/fig08_figs11a_mxene_workflow.png)

**表 4：两大核心研究任务与 SI 基准验证任务的范围、变量空间及评估环境对照表**

| 任务类别与出处 | 结构层级与约束 | 联合优化的决策变量 | 评估环境与频段 | 核心优化目标与范围界定 |
| :--- | :--- | :--- | :--- | :--- |
| **任务一：单层宽带正向优化**（正文 pp. 2596–2598） | 单层介质 + 表面 Pt 图案；寻优总厚 $\le 1.30\,\mathrm{mm}$ | 1 类材料（9 选 1）+ 厚度 $d$ + 周期 $P \in [0.3,0.9]\,\mathrm{mm}$ + 25 位二值图案 | PFF 代理 + ResNet 过滤 + CST 终验（$8\text{--}18\,\mathrm{GHz}$） | 最大化 EAB 与吸收深度，同时施加 $C_{\mathrm{pt}} \ge 40\%$ 软约束（最优 $\mathrm{EAB}=6.32\,\mathrm{GHz}$） |
| **任务二：多层光谱逆向设计**（正文 pp. 2599–2600） | 三层介质 + 表面 Pt 图案；总厚约 $1.50\,\mathrm{mm}$ | 3 层材料序列 + 3 层厚度分配 + 周期 $P$ + 25 位二值图案 | TLT 等效 + PFF 代理 + ResNet 过滤 + CST 终验（$8\text{--}18\,\mathrm{GHz}$） | 最小化预测谱与 $10/12/16\,\mathrm{GHz}$ 单峰高斯目标谱偏差（概念验证，$\mathrm{MAE}=1.64\text{--}2.19\,\mathrm{dB}$） |
| **SI 基准：MXene–PVA 复现**（SI 第 IV 节） | 三层均匀梯度涂层（无表面图案） | 3 层材料浓度配比 + 3 层连续厚度 | 多层传输线理论 TLT 解析计算（X 波段） | 在无代理误差环境下对比 DQN 验证混合寻优稳定性（$RL_{\min}=-79.17\,\mathrm{dB}$） |

### 1.5 研究对象参数范围与两类定量优化目标（对应正文第 4 段）

#### 1.5.1 具体研究对象与参数范围总览

- **工作频段与光谱表征**：聚焦 X–Ku 波段（$8\text{--}18\,\mathrm{GHz}$），以 $0.02\,\mathrm{GHz}$ 为步长离散采样为 **501 个频点**的反射损耗曲线 $RL(f)$（即 $S_{11}(f)$，单位 $\mathrm{dB}$），并以行业通用标准 $RL(f) \le -10\,\mathrm{dB}$（对应电磁能量吸收率 $\ge 90\%$）定义有效吸收带宽 $\mathrm{EAB}$。
- **物理构型与双轴镜像对称编码（SI 第 I、II、XI 节）**：研究对象为背面贴合理想导电金属基底的非磁性（$\mu_r=1$）介电吸波涂层，顶面周期性排布金属铂（Pt）微结构图案。完整单胞划分为 $10\times 10$ 二值像素网格；利用单胞沿水平轴与垂直轴的双轴镜像对称性，仅以左上四分之一象限的 **$5\times 5$ 二值矩阵 $\boldsymbol{p} \in \{0,1\}^{25}$** 编码，将拓扑空间维度由 $2^{100}$ 压缩 $2^{75}$ 倍至 $2^{25}$，并在代理网络与 CST 仿真内部经双重镜像还原为 $10\times 10$ 物理单胞。
- **几何尺寸与材料库范围（SI 第 I、V、VI 节）**：代理训练样本库覆盖 25 种材料（由 4 种实测母体扩展至 9 种寻优候选、再扩增至 25 种训练材料，详见第 2.2 节）、涂层厚度 $T \in [1.0, 1.5]\,\mathrm{mm}$（任务一收紧至 $\le 1.30\,\mathrm{mm}$）与单胞周期 $P \in [0.30, 0.90]\,\mathrm{mm}$（微像素宽 $30\text{--}90\,\mu\mathrm{m}$），共采集约 30,000 组 CST 全波样本。上述工作频段、物理构型与对称编码综合示于图 9。

![图 9：研究对象的核心设定示意——（a）8–18 GHz 工作频段、501 频点采样及 EAB / RL_min 定义；（b）金属背板–介质层–Pt 图案物理构型与厚度 T、周期 P 设定范围；（c）5×5 → 10×10 双轴镜像对称降维编码机制（图中编码对应最优单层图案）](/images/reading-notes/drl-emwa/fig09_research_object.png)

#### 1.5.2 两类任务的定量优化目标（奖励函数设定）

针对“正向宽带最大化”与“逆向光谱定制”两类任务，论文分别构建了定量复合奖励函数：

- **任务一（宽带单层正向优化）复合奖励函数（正文 p. 2596）**：

$$
R = \alpha \cdot \mathrm{EAB} - \beta \cdot RL_{\min} - \gamma \cdot \max\bigl(0,\; C_{\min} - C_{\mathrm{pt}}\bigr)^2, \tag{1}
$$

其中权重系数设定为 $\alpha = 1.0$、$\beta = 0.1$、$\gamma = 30.0$、$C_{\min} = 0.40$，$C_{\mathrm{pt}}=\frac{1}{25}\sum_{i=1}^{25} p_i$ 为表面 Pt 金属覆盖率。由于反射损耗谷值 $RL_{\min} < 0$，故 $-\beta \cdot RL_{\min} > 0$ 用于激励更深的谐振吸收谷；主项 $\alpha \cdot \mathrm{EAB}$ 驱动拓展有效吸收带宽；单边二次惩罚项在 $C_{\mathrm{pt}} < 0.40$ 时施加惩罚以维持红外低发射率兼容潜力（物理机理详见第 2.1 节）。

- **任务二（多层目标光谱逆向设计）误差最小化奖励函数（正文 p. 2599）**：

$$
R_{\mathrm{inv}} = -\alpha_{\mathrm{MAE}} \cdot \mathrm{MAE}\bigl(RL_{\mathrm{pred}},\, RL_{\mathrm{tar}}\bigr) - \beta_{\mathrm{peak}} \cdot \bigl\lvert RL_{\min}^{\mathrm{pred}} - RL_{\min}^{\mathrm{tar}}\bigr\rvert - \gamma_{\mathrm{EAB}} \cdot \bigl\lvert\mathrm{EAB}_{\mathrm{pred}} - \mathrm{EAB}_{\mathrm{tar}}\bigr\rvert, \tag{2}
$$

其中 $\alpha_{\mathrm{MAE}} = 1.0$、$\beta_{\mathrm{peak}} = 0.1$、$\gamma_{\mathrm{EAB}} = 0.5$。该目标以全频段平均绝对误差为主导，辅以吸收峰谷值误差与 $-10\,\mathrm{dB}$ 带宽偏差约束，引导结构拟合指定单峰高斯光谱；当候选图案被 ResNet 过滤器判定为低性能退化图案时，奖励直接置为 $-30$，阻断策略向无效区域探索。

---

## 2. 电磁物理基础、器件工程设计与分层材料库构建

::: math-toolbox 数学工具箱：复介电损耗角正切、罗扎诺夫薄层带宽极限与传输线输入阻抗递推
理解正文第 1–2 页与 SI 第 IV–VI 节，需要明确以下三项微波电磁学基础关系：

1. **复介电常数损耗机理与能量吸收分贝换算**：
   非磁性吸波介质（相对磁导率 $\mu_r = 1$）的电磁响应由频变相对复介电常数 $\varepsilon_r(f) = \varepsilon'(f) - j\varepsilon''(f)$ 决定（损耗角正切 $\tan\delta_e = \varepsilon''/\varepsilon'$）。由于吸波涂层背面紧贴高导电金属蒙皮（透射率 $\mathcal{T} \equiv 0$），电磁能量吸收率严格等于 $\mathcal{A}(f) = 1 - \lvert\Gamma(f)\rvert^2 = 1 - 10^{RL(f)/10}$：
   - 当反射损耗 $RL(f) = -10\,\mathrm{dB}$ 时：$\lvert\Gamma\rvert^2 = 0.10 \Longleftrightarrow 90\%$ 入射雷达波能量转化为热能耗散（行业标准“有效吸收”门槛，满足 $RL(f) \le -10\,\mathrm{dB}$ 的频率跨度即定义为**有效吸收带宽 $\mathrm{EAB}$**）；
   - 当 $RL(f) = -20\,\mathrm{dB}$ 时：$\lvert\Gamma\rvert^2 = 0.01 \Longleftrightarrow 99\%$ 吸收；当 $RL(f) = -79.17\,\mathrm{dB}$（SI 任务 3 峰值）时，对应超过 $99.99999\%$ 的近完全吸收。

2. **罗扎诺夫（Rozanov, 2000，正文文献 [3]）非磁性吸波体厚度–带宽积分不等式**：
   对于背面金属短路的任意多层无源非磁性（$\mu_{s,i} = 1$）均匀平板涂层（总物理厚度 $d_{\mathrm{tot}} = \sum_i d_i$），因果律（Kramers–Kronig 关系）约束了全波长反射系数对数积分的物理上限：

$$
\left\lvert \int_{0}^{\infty} \ln\lvert\Gamma(\lambda)\rvert \,\mathrm{d}\lambda \right\rvert \le 2 \pi^2 \sum_{i} \mu_{s,i} d_i = 2 \pi^2 d_{\mathrm{tot}}. \tag{3}
$$

   式 (3) 从物理原理上解释了传统均匀涂层的制约：若不引入人工亚波长超表面谐振模式调制等效电磁边界，在 $d_{\mathrm{tot}} \le 1.30\,\mathrm{mm}$ 的薄层约束下，仅靠均匀本征介质损耗难以获得数 $\mathrm{GHz}$ 宽度的有效吸收带。

3. **金属背板 $N$ 层传输线理论（Transmission Line Theory, TLT，SI 第 S18 页）递推式**：
   设从空气入射侧向金属底板依次编号第 $i = 1, 2, \dots, N$ 层（厚度 $d_i$，复介电 $\varepsilon_{ri}$，$\mu_{ri}=1$），第 $i$ 层的本征波阻抗与复传播常数分别为 $\eta_i(f) = \frac{\eta_0}{\sqrt{\varepsilon_{ri}(f)}}$ 与 $\gamma_i(f) = j\frac{2\pi f}{c}\sqrt{\varepsilon_{ri}(f)}$。以理想金属背板短路阻抗 $Z_{N+1} = 0$ 为终点，自底向上逐层递推输入阻抗至表面 $Z_1(f)$：

$$
\begin{aligned}
Z_i(f) &= \eta_i \frac{Z_{i+1} + \eta_i \tanh(\gamma_i d_i)}{\eta_i + Z_{i+1} \tanh(\gamma_i d_i)} \quad (i = N, N-1, \dots, 1), \\
RL(f) &= 20 \log_{10} \left\lvert \frac{Z_1(f) - \eta_0}{Z_1(f) + \eta_0} \right\rvert.
\end{aligned} \tag{4}
$$

   （注：SI 第 S18 页公式已将 $Z_1$ 除以 $\eta_0$ 记为归一化阻抗 $\tilde{Z}_1 = Z_1/\eta_0$，故写作 $20\log_{10}\lvert\frac{\tilde{Z}_1 - 1}{\tilde{Z}_1 + 1}\rvert$，二者等价。）
:::

### 2.1 器件工程设计：微波/红外跨波段隐身机理、铂（Pt）选材与对称性优势

现代隐身飞行器通常同时面临**主动雷达探测（微波波段）**与**被动红外热成像探测（热红外波段）**两类探测手段。理解本文为何选用耐高温贵金属铂（Pt）并施加 $40\%$ 覆盖率约束，需要先明确吸波涂层在这两个波段上相反的电磁调控需求（见表 5）。

**表 5：雷达/红外多波段兼容隐身涂层在微波与热红外两个波段的物理需求对比**

| 工作波段与波长 | 探测机制 | 涂层所需电磁响应 | 隐身物理目的 |
| :--- | :--- | :--- | :--- |
| **微波雷达波段**（$8\text{--}18\,\mathrm{GHz}$，波长 $1.67\text{--}3.75\,\mathrm{cm}$） | 雷达主动发射微波，接收目标表面的**反射回波** | **高吸收、低反射**（$RL \le -10\,\mathrm{dB}$，吸收率 $\ge 90\%$） | 将入射雷达波引入涂层内部转化为热能耗散，降低雷达散射截面（RCS） |
| **热红外波段**（大气窗口 $3\text{--}5\,\mu\mathrm{m}$、$8\text{--}14\,\mu\mathrm{m}$） | 热像仪被动接收目标自身发热向外**辐射的红外波** | **高反射、低吸收（低发射率）** | 由基尔霍夫热辐射定律（不透明体发射率 $\epsilon = A = 1 - R$），须提高红外反射率以压低对外热辐射 |

由此可见，雷达/红外兼容隐身的核心物理矛盾在于：**涂层需要“吸收微波、低微波反射”，同时又要“反射热红外、低红外发射”**。围绕这一矛盾，本文在器件构型上采用了两项工程设计：

1. **耐高温贵金属铂（Pt）微结构图案与 $C_{\mathrm{pt}} \ge 40\%$ 软约束（正文 p. 2596，文献 [28–31]）**：
   - **选材依据**：传统氧化物吸波陶瓷在热红外波段往往具有较高的红外发射率，易在热像仪下暴露热特征；而贵金属铂（Pt）兼具抗氧化、耐高温特性，且作为良导体在热红外波段具有**高红外反射率与低红外发射率**，有利于抑制目标对外热辐射。
   - **离散图案与 $40\%$ 下限机理**：若将 Pt 铺成 $100\%$ 连续整片金属膜，虽可压低红外发射率，但也会将微波近乎完全反射。本文利用**微波波长（厘米级）与热红外波长（微米级）相差约三个数量级的尺度差异**，将 Pt 刻蚀为离散亚波长微像素（单像素宽 $30\text{--}90\,\mu\mathrm{m}$）。对于 $3\text{--}14\,\mu\mathrm{m}$ 的热红外波而言，像素尺寸大于波长，表面等效红外发射率近似服从金属与介质的面积加权平均——Pt 面积覆盖率 $C_{\mathrm{pt}}$ 越高，红外反射越强、发射率越低；而对于 $1.67\text{--}3.75\,\mathrm{cm}$ 的微波而言，离散 Pt 图案与底层损耗介质协同激发局域电磁谐振，将微波能量耦合进入介质内部耗散。
   - **边界说明**：原文明确指出，本研究**未直接测量或计算涂层的红外发射率**，而是以金属覆盖率 $C_{\mathrm{pt}} = \frac{1}{25}\sum_{k=1}^{25} p_k$ 作为低红外发射率潜力的结构代理指标，在任务一奖励函数式 (1) 中引入单边二次惩罚项 $-\gamma\cdot\max(0,\, 0.40 - C_{\mathrm{pt}})^2$，防止优化器为片面追求微波带宽而将表面 Pt 覆盖率压低至 $40\%$ 以下。
2. **$5\times 5 \to 10\times 10$ 双轴镜像对称的电磁优势（SI 第 S4、S32 页）**：
   如图 9(c) 所示，水平与垂直双轴镜像对称编码不仅将拓扑搜索空间压缩 $2^{75}$ 倍至 $2^{25}$，在电磁特性上还赋予单胞中心对称结构（$C_{2v}/C_{4v}$ 对称性），有利于降低对入射波极化方向的敏感性，并在斜入射条件下维持较稳定的宽角吸波性能（详见第 8.3 节图 26 的 $0^\circ\text{--}90^\circ$ CST 验证）。

### 2.2 三级分层材料库的构建细节：从 4 种实测母体到 9 种候选再到 25 种训练材料（SI 第 V–VI 节）

为突破既有 AI 超表面研究“固定单一基底材料”的限制，SI 第 V 节（`Table S11`, `Figs. S12–S13`）与第 VI 节（`Figs. S14–S15`）详细给出了三级复介电常数材料库的构建流程：

1. **第一级：4 种实验室实测母体吸波材料（`LF`、`CFPU`、`GF`、`YSZY`）**：
   实验测定了 $8\text{--}18\,\mathrm{GHz}$（步长 $0.02\,\mathrm{GHz}$，共 501 个频点）下的相对复介电常数谱 $\varepsilon_r(f) = \varepsilon'(f) - j\varepsilon''(f)$，覆盖从低介电低损（`GF`：$\varepsilon'\approx 3,\, \varepsilon''\approx 1.3$；`CFPU`：$\varepsilon'\approx 7,\, \varepsilon''\approx 1\sim 4.7$）到中高介电高损（`YSZY`：$\varepsilon'\approx 22\sim 24,\, \varepsilon''\approx 4.3\sim 6.5$；`LF`：$\varepsilon'\approx 27\sim 37,\, \varepsilon''\approx 2\sim 11$）的较宽区间（见图 10）。
   > 注：图 10 中 `LF` 曲线在 $12.0\,\mathrm{GHz}$ 处存在垂直台阶跳变，这是由于微波矢量网络分析仪波导法测试在 X 波段矩形波导（$8\text{--}12\,\mathrm{GHz}$）与 Ku 波段波导（$12\text{--}18\,\mathrm{GHz}$）切换夹具接口时产生的实测拼接特征。

![图 10：原文支撑材料 Figure S12——4 种实验室实测母体吸波材料（LF、YSZY、CFPU、GF）在 8–18 GHz 频段内的相对复介电常数色散谱：（a）实部 ε'(f)；（b）虚部 ε''(f)](/images/reading-notes/drl-emwa/fig10_figs12_real_perm.png)

2. **第二级：供 PSO-PPO 在线寻优的 9 种候选材料库（4 种实测 + 5 种生成材料 `M1–M5`）**：
   在施加无源物理下界约束 **$\varepsilon'(f) \ge 0.1$ 且 $\varepsilon''(f) \ge 0.01$**（保证正电储能与正介电耗散）的前提下，通过对 2–3 种母体材料执行线性加权或谱缩放生成 `M1–M5`（完整复现 `Table S11` 见表 6，色散曲线见图 11），填补母体之间的介电参数空白。其中单层宽带任务中的最优材料 **`M2` 精确配比为 $0.78\,\mathrm{YSZY} + 0.18\,\mathrm{LF} + 0.04\,\mathrm{GF}$**（$\varepsilon' \approx 19\sim 27,\, \varepsilon'' \approx 5\sim 9$，兼具适中波长压缩率与较高介电损耗）。SI 第 V 节强调，`M1–M5` 并非脱离物理约束的抽象参数，而是受物理下界约束的扩展候选介电谱。

**表 6：原文支撑材料 Table S11 复现——生成候选材料 M1–M5 的母体混合权重与谱构造规则**

| 生成材料编号 | 母体材料与精确有效谱权重（Table S11） | 在 $8\text{--}18\,\mathrm{GHz}$ 频段内的等效介电特征与应用表现 |
| :--- | :--- | :--- |
| **M1** | $0.95\,\mathrm{GF} + 0.05\,\mathrm{YSZY}$ | 低介电低损微调材料（$\varepsilon' \approx 3.8,\, \varepsilon'' \approx 1.2$），适宜表层波阻抗过渡 |
| **M2（单层最优）** | $\mathbf{0.78\,\mathrm{YSZY} + 0.18\,\mathrm{LF} + 0.04\,\mathrm{GF}}$ | 中高介电强损耗均衡区间（$\varepsilon'\approx 20\sim 27,\, \varepsilon''\approx 5\sim 9$），在全部 3 组随机种子中均被一致选中 |
| **M3** | 主要源自 $\mathrm{LF}$，并施加额外谱缩放 | 高介电高损耗材料（$\varepsilon'\approx 37\sim 50,\, \varepsilon''\approx 5\sim 20$），入选 $12\,\mathrm{GHz}$ 三层逆向设计表层 |
| **M4** | $0.85\,\mathrm{GF} + 0.15\,\mathrm{CFPU}$ | 低介电渐变损耗材料（$\varepsilon'\approx 3\sim 4,\, \varepsilon''\approx 2\sim 3$），入选 $12\,\mathrm{GHz}$ 三层逆向设计底层 |
| **M5** | 主要源自 $\mathrm{LF}$，并施加额外谱缩放 | 高介电谐振压缩材料（$\varepsilon'\approx 40\sim 55,\, \varepsilon''\approx 4\sim 14$），入选 $10\,\mathrm{GHz}$ 低频逆向设计底层 |

![图 11：原文支撑材料 Figure S13——在物理下界约束（ε' ≥ 0.1, ε'' ≥ 0.01）下生成的 5 种扩展候选材料（M1–M5）在 8–18 GHz 内的相对复介电常数谱：（a）实部 ε'(f)；（b）虚部 ε''(f)（红线为最优宽带吸波材料 M2）](/images/reading-notes/drl-emwa/fig11_figs13_m1_m5_perm.png)

3. **第三级：供 PFF 代理网络离线训练的 25 种扩增材料库（9 种候选 + 16 种稀疏凸组合材料 `material_1..16`）**：
   仅靠 9 种离散材料在 $(\varepsilon', \varepsilon'')$ 特征空间中覆盖较为稀疏，会限制代理模型的泛化能力。SI 第 VI 节进一步以 9 种材料为基，采用稀疏非负凸组合（每次主要由 2–3 种材料主导）：

$$
\varepsilon_{\mathrm{syn}}(f) = \sum_{k=1}^{9} w_k \, \varepsilon_k(f), \qquad \sum_{k=1}^{9} w_k = 1,\;\; w_k \ge 0, \tag{5}
$$

   并在合成后施加**低通平滑滤波器（Low-pass Smoothing Filter）**滤除高频测量噪声，额外生成 16 种平滑谱（PCA 空间分布见图 12）。最终对全部 **25 种材料**在厚度 $T \in [1.0, 1.5]\,\mathrm{mm}$、周期 $P \in [0.3, 0.9]\,\mathrm{mm}$ 及随机二值图案下运行 CST Microwave Studio 全波仿真，构建了总规模约 **30,000 条**的全波反射损耗谱数据集。

![图 12：原文支撑材料 Figure S15——25 种材料在复介电特征空间中的主成分分析（PCA）投影分布。红星代表 9 种初始候选材料，蓝菱形代表由稀疏非负凸组合扩增的 16 种合成材料（Mat-1 至 Mat-16）](/images/reading-notes/drl-emwa/fig12_figs15_material_pca.png)

---

## 3. 传统吸波设计与优化方法瓶颈分析

结合正文第 2595 页、SI 第 IV 节（三层涂层 DQN 对比）与 SI 第 VIII 节（七种优化策略等预算消融实验），表 7 定量对比了各类传统物理方法与单模态优化器在本研究异构混合空间（“2 维连续几何 + 9 类无序离散材料 + 25 维二值像素拓扑”）中的表现差异，阐明了引入三分支混合动作 PSO–PPO 与前置图案过滤器的动机。

**表 7：宽带吸波超表面设计中传统物理方法、启发式算法与强化学习基线综合对比（据正文与 SI 第 IV、VIII 节）**

| 方法类别 | 混合变量处理 | 最高分 | 收敛回合 / 耗时 | 在“连续 + 多分类 + 25 维二值”耦合空间中的表现分析 |
| :--- | :--- | :--- | :--- | :--- |
| 传统阻抗匹配厚涂层 | 人工试配 | — | 周期较长 | 受制于式 (3) 厚度–带宽极限，通常需数毫米至 $10\,\mathrm{mm}$ 厚度，难以满足薄轻化要求 |
| 纯粒子群（PSO） | 连续化近似 | $3.55$ | 第 69 回合早熟停滞 | 无梯度引导，连续速度截断无法协调无序离散材料切换与 25 位拓扑翻转 |
| 遗传算法（GA） | 混合编码 | $5.68$ | $19{,}703$ 回合仍偏低 | 交叉操作容易破坏连续周期 $P$ 与金属图案边缘的谐振匹配关系，表现不及随机搜索 |
| 随机搜索（Random） | 原生支持 | $6.92$ | 无策略收敛能力 | 仅依赖大样本随机抽样，缺乏对 25 位二值边缘结构的定向微调能力 |
| 离散 DQN 基线（SI IV） | 厚度离散化 | 基准组 | $\sim 26{,}800$ 步震荡 | 以 $20/100\,\mu\mathrm{m}$ 切分连续厚度导致动作维度膨胀，训练过程波动明显 |
| 贝叶斯优化（BO） | 混合核函数 | $8.16$ | $\sim 12{,}318$ 回合（较慢） | 在 28 维混合空间中采样效率下降，达到同等最优解所需交互数比本文多 $42.8\%$ |
| 单独 PPO（无 PSO） | 三分支头 | $8.15$ | $\sim 8{,}726$ 回合 | 局部策略梯度微调稳健，但缺少跨智能体权重级全局经验共享 |
| **PSO-PPO（无过滤器）** | **三分支原生** | **8.16** | $8{,}628$ 回合 / $8{,}365\,\mathrm{s}$ | 寻优精度高，但大量近零吸波退化图案消耗了较多 PFF 前向推理算力 |
| **本文 PSO-PPO + 过滤** | **三分支原生** | **8.16** | **8,628 回合 / 2,864 s** | **无精度损失下将总运行耗时降低 65.8%，兼具局部梯度精修与群体全局协同** |

---

## 4. 双代理高速仿真环境逐层拆解（PFF 与 ResNet，Tables S1–S10）

::: math-toolbox 数学工具箱：本章核心深度学习与电磁术语速解
本章涉及深度学习架构算子与电磁数据表征术语，为便于跨学科阅读，统一界定以下七组概念：

1. **连续频变谱（Frequency-Dependent Continuous Spectrum）**：吸波材料的相对复介电常数 $\varepsilon_r(f) = \varepsilon'(f) - j\varepsilon''(f)$ 随电磁波频率 $f$ 连续变化（即电磁色散特性）。在 $8\text{--}18\,\mathrm{GHz}$ 频段按 $0.02\,\mathrm{GHz}$ 间隔采样，得到实部 $501$ 点与虚部 $501$ 点，拼接为 $2\times 501 = 1002$ 维输入谱。
2. **多层感知机（MLP）与全连接层（FC / Linear）**：由若干全连接层（执行仿射变换 $\boldsymbol{y}=\boldsymbol{W}\boldsymbol{x}+\boldsymbol{b}$）与非线性激活函数交替堆叠构成。适合处理低维数值向量（如 2 维几何尺寸 $[P, T]$），但缺乏二维空间邻域感知能力，且若直接拼接维度悬殊的多模态向量，高维冗余特征容易淹没低维关键特征。
3. **卷积神经网络（Conv1d / Conv2d）与池化（MaxPool / GAP）**：一维卷积（`Conv1d`）沿频率轴滑动，用于压缩 $501$ 频点介电谱；二维卷积（`Conv2d`）在 $10\times 10$ 或 $5\times 5$ 像素网格上滑动，提取金属贴片边缘、连通块与谐振缝隙等空间拓扑特征；最大池化（`MaxPool2d`）与全局平均池化（`GAP`）用于压缩空间维度并增强平移鲁棒性。
4. **自编码器（Autoencoder, AE）、潜在向量与权重冻结（Freeze）**：AE 由编码器与解码器组成，通过最小化重构误差无监督学习数据的紧凑表示。本文先独立训练 1D-CNN 自编码器将 $1002$ 维复介电谱压缩为 $32$ 维紧凑潜在向量，再**冻结**编码器权重（训练 PFF 时不再更新其参数）以提供稳定的材料表征。
5. **批归一化（BN）、激活函数（GELU / ReLU）与残差块（ResidualBlock / ResNet）**：`BN` 对小批量特征做标准化以稳定梯度；`GELU`（平滑高斯误差线性单元，常用于连续回归）与 `ReLU` 为网络提供非线性表达；`ResidualBlock` 引入跳跃连接（$\boldsymbol{y} = F(\boldsymbol{x}) + \boldsymbol{x}$），缓解深层网络梯度消失与退化问题。
6. **Dropout、MC-Dropout 与 Optuna 超参数寻优**：`Dropout` 在训练时随机置零部分神经元以抑制过拟合；测试推理阶段保持 Dropout 开启并多次前向采样（**MC-Dropout**），其采样方差可用于量化模型认知不确定度。**Optuna** 是基于贝叶斯采样的自动化超参数调优框架。
7. **SmoothL1Loss（Huber 损失）与欧拉示性数（Euler Number）**：`SmoothL1Loss` 在误差较小时呈二次平滑（类似 MSE），误差较大时呈线性增长（类似 L1），有助于缓解尖锐谐振深谷处大残差引起的梯度波动。**欧拉示性数**是二维二值图像的拓扑不变量，定义为 $\chi = \text{连通分量数 } C - \text{内部孔洞数 } H$，用于刻画超表面金属图案的连通规整度。
:::

### 4.1 PFF 渐进式特征融合代理网络完整拆解（复现 SI Tables S1–S8）

由于输入特征 `[P, T]`（2 维连续标量）、`Pattern`（25 维二值拓扑）与 `Permittivity`（$2\times 501 = 1002$ 维频变谱）的维度跨度达到 $2 : 25 : 1002$，SI 第 S3 页明确指出：若直接拼接送入普通全连接网络，1002 维介电谱会淹没仅 2 维的关键几何参数 `[P, T]`。为此，作者按照电磁物理层次设计了四阶段渐进融合网络 **PFF**（“独立等长编码 $\to$ 几何–拓扑中层结构耦合 $\to$ 材料介电全局调制 $\to$ 501 频点光谱解码”）。6 张逐层架构表（`Tables S1–S6`）合并复现于表 8，训练配置（`Table S7`）与测试精度（`Table S8`）复现于表 9，训练收敛历史见图 13。

**表 8：原文支撑材料 Tables S1–S6 合并复现——PFF 渐进式特征融合代理网络六大子模块逐层张量结构**

| 所属阶段与子表 | 网络层名称 | 精确算子结构（激活函数统一采用 GELU） | 输出张量形状 |
| :--- | :--- | :--- | :--- |
| **Table S1: 几何分支** ($\boldsymbol{e}_g$) | Input Concat | $\mathrm{cat}(P, T)$ 拼接单胞周期与介质层厚度 | $(B, 2)$ |
| **Table S1: 几何分支** ($\boldsymbol{e}_g$) | FC Layers 1–2 | $2 \times [\mathrm{Linear}(2\to 64 \to 64) + \mathrm{BN} + \mathrm{GELU} + \mathrm{Dropout}]$ | $(B, 64)$ |
| **Table S1: 几何分支** ($\boldsymbol{e}_g$) | Geom Embedding | $\mathrm{Linear}(64 \to 32) + \mathrm{BN}$ | $(B, 32)$ |
| **Table S2: 拓扑图案分支** ($\boldsymbol{e}_p$) | Reshape & Mirror | $25\mathrm{D} \to (B,1,5,5) \xrightarrow{\text{水平+垂直双轴镜像展开}} (B, 1, 10, 10)$ | $(B, 1, 10, 10)$ |
| **Table S2: 拓扑图案分支** ($\boldsymbol{e}_p$) | Conv Layers 1–2 | $\mathrm{Conv2d}(1\to 16, 3\times 3, p=1) \to \mathrm{Conv2d}(16\to 32, 3\times 3, p=1)$（+BN+GELU） | $(B, 32, 10, 10)$ |
| **Table S2: 拓扑图案分支** ($\boldsymbol{e}_p$) | Pool & Conv 3 | $\mathrm{MaxPool2d}(2\times 2) \to (B,32,5,5) \to \mathrm{Conv2d}(32\to 64, 3\times 3, p=1)$ | $(B, 64, 5, 5)$ |
| **Table S2: 拓扑图案分支** ($\boldsymbol{e}_p$) | Flatten & FC 1 | $\mathrm{Flatten}(64\times 5\times 5 = 1600) \to \mathrm{Linear}(1600 \to 128) + \mathrm{BN} + \mathrm{GELU} + \mathrm{Dropout}$ | $(B, 128)$ |
| **Table S2: 拓扑图案分支** ($\boldsymbol{e}_p$) | Pattern Embedding | $\mathrm{Linear}(128 \to 32) + \mathrm{BN}$ | $(B, 32)$ |
| **Table S3: 介电谱分支** ($\boldsymbol{e}_m$) | **预训练冻结 AE 编码器** | 4 层 $\mathrm{Conv1d}(2\to 16\to 32\to 64\to 128)$ + 全局平均池化 GAP + $\mathrm{Linear}(128\to 32)$ | $(B, 32)$ |
| **Table S3: 介电谱分支** ($\boldsymbol{e}_m$) | FC 1 & Embedding | $\mathrm{Linear}(32\to 64) + \mathrm{BN} + \mathrm{GELU} + \mathrm{Dropout} \to \mathrm{Linear}(64\to 32) + \mathrm{BN}$ | $(B, 32)$ |
| **Table S4: Stage B 中层融合** | Structural Concat | $\mathrm{cat}(\boldsymbol{e}_g, \boldsymbol{e}_p)$ 先融合强相关的结构尺寸与二维拓扑图案 | $(B, 64)$ |
| **Table S4: Stage B 中层融合** | Fusion + ResBlock | $\mathrm{Linear}(64\to 64)$ + $\mathrm{ResidualBlock}(64)$（双线性层+BN+GELU+Dropout+恒等跳连） | $(B, 64)$ |
| **Table S5: Stage C 全局融合** | Global Concat | $\mathrm{cat}(\boldsymbol{f}_{\mathrm{mid}}, \boldsymbol{e}_m)$ 引入材料复介电特征对结构谐振作频率调制 | $(B, 96)$ |
| **Table S5: Stage C 全局融合** | Fusion + ResBlock | $\mathrm{Linear}(96\to 128) + \mathrm{BN} + \mathrm{GELU} + \mathrm{Dropout}$ + $\mathrm{ResidualBlock}(128)$ | $(B, 128)$ |
| **Table S6: 光谱解码器** | Decoder FC 1–2 | $\mathrm{Linear}(128\to 512) \to \mathrm{Linear}(512\to 512)$（均含 BN + GELU + Dropout） | $(B, 512)$ |
| **Table S6: 光谱解码器** | Spectral Output | $\mathrm{Linear}(512 \to 501)$ 直接输出 $8\text{--}18\,\mathrm{GHz}$ 共 $501$ 个频点的 $S_{11}(f)$ (dB) | $(B, 501)$ |

**表 9：原文支撑材料 Table S7（PFF 训练与 Optuna 调优配置）与 Table S8（独立测试集评估指标）复现**

| Table S7 超参数项 | 默认配置 | Optuna 最佳配置 | Table S8 测试集评估指标 | 实测精度 |
| :--- | :--- | :--- | :--- | :--- |
| 优化器与权重衰减 | AdamW ($\mathrm{lr}=5\text{e-}4, \mathrm{wd}=1\text{e-}4$) | AdamW ($\mathrm{lr}\approx 2.94\text{e-}3, \mathrm{wd}\approx 1.89\text{e-}4$) | 均方根误差 RMSE | **0.457 dB** |
| 回归损失函数 | MSELoss | **SmoothL1Loss (Huber)** | 平均绝对误差 MAE | **0.156 dB** |
| 学习率调度器 | ReduceLROnPlateau ($p=10, 0.5$) | ReduceLROnPlateau ($p=7, \approx 0.478$) | 平均决定系数 $R^2$ | **0.965** |
| 训练轮数与早停 | 300 Epochs ($p=20$) | $\sim 120$ Epochs 早停 ($p=25$) | 平均谐振谷峰值误差 | $1.907\,\mathrm{dB}$ |
| Batch / 梯度裁剪 / Dropout | $64$ / $1.0$ / $0.20$ | $64$ / $2.0$ / $\approx 0.102$ | EAB 相对预测误差 | $8.41\%$ |
| 物理数据增广与划分 | $50\%$ 概率施加 $P/T$ $\pm 2\%$ 噪声 + 介电高斯噪声 | 按材料分层 $80\%/10\%/10\%$ | 单次前向推理速度 | **毫秒级（提速约 $10^3\times$）** |

![图 13：原文支撑材料 Figure S1——PFF 代理网络在 Optuna 最优 Huber 损失配置下的训练历史。（左）训练集与验证集 Huber Loss 收敛曲线；（右）训练集与验证集逐点 RMSE（dB）收敛曲线（因训练集开启了 50% 物理噪声增广与 Dropout，验证集曲线低于训练集且无过拟合）](/images/reading-notes/drl-emwa/fig13_figs1_pff_loss.png)

> **补充细节（不确定度量化）**：SI 第 S8–S10 页 `Figs. S4, S6, S7` 进一步给出了测试阶段开启 Dropout 的 **MC-Dropout 贝叶斯认知不确定度分析**——MC-Dropout 标准差与真实绝对预测误差呈显著正相关，95% 置信带较好地包络了尖锐谐振深谷处的局部残差。

### 4.2 ResNet 退化图案前置过滤器拆解与欧拉示性数物理关联（SI 第 II 节，Tables S9–S10）

在 30,000 次 CST 全波仿真统计中，作者发现大量二值超表面图案无论搭配何种基底材料与厚度，输出的反射损耗曲线均贴近 $0\,\mathrm{dB}$ 水平直线（几乎无吸波能力的退化解）。为在优化闭环中提前筛除此类无效结构、减少不必要的代理推理开销，本文构建了轻量级 **ResNet 二分类前置过滤器**。

#### 4.2.1 输入输出张量、监督标签定义与数据集划分细节

- **定位澄清（非可制造性校验器）**：正文两处明确声明（*“This classifier is not a manufacturability validator”*），该分类器并非工艺加工规范校验器，而是基于 1,000 种超表面跨材料/厚度的 CST 电磁响应统计量 `near_zero_ratio` 构建的**退化吸波图案过滤器**：
  - **Class 0（Bad Pattern，低性能退化图案）**：$\mathrm{near\_zero\_ratio} \ge 0.95$，表示该图案在超过 $95\%$ 的材料/厚度组合下均产生近零退化 $S_{11}$ 谱；
  - **Class 1（Good Pattern，有效吸波图案）**：$\mathrm{near\_zero\_ratio} < 0.95$，表示该图案至少在部分材料/厚度组合下能够激发有效电磁吸收。
- **输入输出维度**：网络**输入**为单通道 $5\times 5$ 二值图案矩阵，张量形状 $(B, 1, 5, 5)$（直接输入紧凑的左上象限编码，无需先镜像展开为 $10\times 10$）；**输出**为 2 维实数 logits，形状 $(B, 2)$，经 $\mathrm{Softmax}$ 归一化后得到 $[P(\text{Bad}),\, P(\text{Good})]$。
- **数据集划分与在线拦截机制**：采用 `train_test_split` 分层抽样（固定随机种子 `seed = 42`），按 **70% / 15% / 15%** 划分为训练集、验证集与独立测试集；测试集包含 **129 个样本（89 例 Bad Pattern + 40 例 Good Pattern）**，存在明显类别不平衡。在 PSO–PPO 在线寻优中，若候选图案被判为 Class 0，系统直接跳过 PFF 光谱推理并赋予低奖励（任务一直接判 $\mathrm{Reward}=0$，任务二直接判 $\mathrm{Reward}=-30$），在不损失寻优精度的前提下将总运行时间削减 $65.8\%$（$8365\,\mathrm{s}\to 2864\,\mathrm{s}$）。

#### 4.2.2 ResNet 逐层网络架构与残差块内部算子拆解（Table S9）

由于输入网格尺寸仅为 $5\times 5$，常规图像分类网络中的多次最大池化下采样会迅速破坏像素级拓扑位置信息。因此，SI `Table S9` 设计了**“全程保持 $5\times 5$ 空间分辨率 + 通道数三级倍增（$1\to 32\to 64\to 128\to 256$）+ 末端全局平均池化”**的紧凑 ResNet 架构（见图 14 与表 10）：

1. **输入特征提取层**：$\mathrm{Conv2d}(1\to 32,\, 3\times 3,\, \mathrm{pad}=1) + \mathrm{BN} + \mathrm{ReLU}$，通过 $\mathrm{padding}=1$ 保持输出张量形状为 $(B, 32, 5, 5)$。
2. **三级残差块堆叠（ResidualBlock 1–3）**：通道数依次由 $32\to 64\to 128\to 256$ 逐级翻倍，空间尺寸始终维持 $5\times 5$。每个 `ResidualBlock` 包含主分支（双 $3\times 3$ 卷积 + BN + ReLU）与捷径跳连分支（采用 **$1\times 1$ 卷积**完成通道维度线性对齐），两支路逐元素相加后再经 $\mathrm{ReLU}$ 激活。
3. **全局聚合与二分类决策头**：经 $\mathrm{AdaptiveAvgPool2d}(1)$ 将 $(B, 256, 5, 5)$ 压缩展平为 256 维全局形态向量，施加 $\mathrm{Dropout}(\text{rate}=0.3)$ 抑制小样本过拟合，最后经 $\mathrm{Linear}(256\to 2)$ 与 $\mathrm{Softmax}$ 输出二分类概率。

![图 14：ResNet 退化图案前置过滤器端到端张量流架构图（上）及单个残差块内部双支路算子展开图（下），对应支撑材料 Table S9](/images/reading-notes/drl-emwa/fig14_resnet_arch.png)

#### 4.2.3 分类性能验证与五大形态学特征的物理关联（Table S10，Fig. 2，SI Fig. S8）

表 10 与图 15 汇总了独立测试集（129 样本）的完整分类指标：89 例 Bad Pattern 中正确拦截 88 例（仅 1 例漏判），40 例 Good Pattern 中正确放行 38 例（仅 2 例误判），总误判 3 例，测试准确率达 $97.67\%$（正文约记 $98\%$），ROC-AUC 达 $99.72\%$。

**表 10：原文支撑材料 Table S9（ResNet 过滤器逐层架构）与 Table S10（测试集 129 样本分类性能）复现**

| Table S9 层名称 | 算子结构 | 输出形状 | Table S10 分类评价指标 | 实测数值（总误判 3 例） |
| :--- | :--- | :--- | :--- | :--- |
| Input Layer | $\mathrm{Conv2d}(1\to 32, 3\times 3, p=1) + \mathrm{BN} + \mathrm{ReLU}$ | $(B, 32, 5, 5)$ | 测试准确率 Accuracy | **97.67%**（正文约记 98%） |
| ResBlock 1 | $\mathrm{ResidualBlock}(32 \to 64)$（含 $1\times 1$ 跳连） | $(B, 64, 5, 5)$ | 精确率 Precision | **97.44%**（$38 / (38+1)$） |
| ResBlock 2 | $\mathrm{ResidualBlock}(64 \to 128)$（含 $1\times 1$ 跳连） | $(B, 128, 5, 5)$ | 召回率 Recall | **95.00%**（$38 / (38+2)$） |
| ResBlock 3 | $\mathrm{ResidualBlock}(128 \to 256)$（含 $1\times 1$ 跳连） | $(B, 256, 5, 5)$ | F1 分数 F1-Score | **96.20%** |
| GAP + Drop + FC | $\mathrm{AdaptiveAvgPool2d}(1) \to \mathrm{Drop}(0.3) \to \mathrm{Linear}(256\to 2)$ | $(B, 2)$ | **ROC-AUC** / Loss | **99.72%** / $0.092$ |

![图 15：原文支撑材料 Figure S8——ResNet 图案分类器在独立测试集（129 样本：89 个 Bad Pattern + 40 个 Good Pattern）上的混淆矩阵（88 例劣质图案被拦截，38 例有效图案被放行）](/images/reading-notes/drl-emwa/fig16_figs8_confusion_matrix.png)

为阐明分类器背后的电磁物理规律，作者将 $5\times 5$ 矩阵双轴镜像展开为 $10\times 10$ 完整单胞，提取几何形态描述符并经 $\lvert r\rvert\ge 0.7$ 去冗余筛选保留 5 项特征：`euler_number`（欧拉拓扑示性数 $\chi = C - H$）、`fill_factor`（金属覆盖填充率）、`path_length`（导电区域骨架路径长）、`anisotropy`（各向异性）与 `num_clusters`（金属簇数）。皮尔逊相关性分析（图 16b 与 SI Fig. S10）表明：**`euler_number` 与有效吸波标签（$y=1$）呈最强正相关，而 `fill_factor` 与 `path_length` 呈显著负相关**。其物理机制较为清晰：金属填充率过高、导电路径连片会使超表面趋近于连续金属反射面，将入射微波大量反射（导致近零吸波）；相反，较高的欧拉示性数对应边界规整、内部闭合孔洞较少的分立金属谐振单元，更易激发局域偶极与边缘电容–电感谐振，将雷达波能量耦合进入介质层耗散。

![图 16：原文 Figure 2——PFF 代理网络与 ResNet 图案分类器的验证表现。（a）PFF 在全部 501 频点逐点预测值及样本均值与 CST 真值的散点吻合度；（b）五大形态学特征间皮尔逊相关矩阵及与吸波有效性标签（y=1）的相关系数；（c）降维特征平面上的 ResNet 决策概率曲面](/images/reading-notes/drl-emwa/fig15_fig2_surrogate_classifier.png)

---

## 5. 混合动作 PSO–PPO 协同优化算法完整数学推导（SI 第 III 节）

::: math-toolbox 数学工具箱：本章核心强化学习与群体智能术语速解
在展开混合动作 PSO–PPO 的数学推导之前，先统一界定本章使用的六组强化学习与群体智能概念：

1. **Actor-Critic 架构（策略网络与价值网络）**：智能体由两个协同神经网络构成——**Actor（策略网络 $\pi_\theta$）**根据当前状态 $\boldsymbol{s}_t$ 输出修改结构的动作概率分布；**Critic（价值网络 $V_\phi$）**估计当前状态的期望累计回报，用于评估动作优劣并提供优势估计 $\hat{A}_t$。
2. **混合动作空间与三分支条件独立策略**：当一次决策同时包含连续变量（厚度 $d$、周期 $P$）、无序离散分类变量（9 类材料）与高维二值变量（25 位像素）时，即构成混合动作空间。共享特征主干分出三个条件独立动作头，因此联合动作概率等于三分支概率之积，联合对数似然等于三者对数似然之和。
3. **高斯绝对值策略、Softmax 分类分布与伯努利异或翻转（XOR Flip）**：连续头输出高斯分布均值 $\boldsymbol{\mu}$ 与对数标准差 $\log\boldsymbol{\sigma}$，直接采样目标参数的归一化**绝对值**（支持跨材料大步跳变）；材料头经 `Softmax` 输出概率向量并按分类分布采样；图案头对 25 个像素分别输出翻转概率 $q_k$，按伯努利分布独立决定是否执行 $0\leftrightarrow 1$ 异或翻转，以局部微调保护已有优良谐振结构。
4. **优势函数（Advantage $A_t$）、GAE 与 PPO-Clip 截断比率**：优势函数 $A_t$ 衡量某次动作回报相对当前状态平均期望的增益；**GAE（广义优势估计）**通过折扣因子 $\lambda$ 平衡估计的偏差与方差。**PPO-Clip** 将新旧策略概率比 $r_t(\theta)=\pi_\theta/\pi_{\theta_{\mathrm{old}}}$ 截断在 $[1-\epsilon, 1+\epsilon]$ 区间内，防止单步策略更新幅度过大（详见 [PPO 论文阅读笔记](/posts/2026/arXiv17-Proximal%20Policy%20Optimization%20Algorithms%20(PPO))）。
5. **策略熵（Policy Entropy）与熵退火（Entropy Annealing）**：策略熵度量动作分布的随机性；在损失函数中加入熵正则项可鼓励智能体前期广泛探索不同材料与图案，随后逐步衰减熵权重（**熵退火**），使策略平滑收敛至较确定性的高性能设计。
6. **粒子群优化（PSO）、惯性权重与权重空间协同**：PSO 按“惯性项 + 个体历史最优牵引 $\boldsymbol{p}_{\mathrm{best},i}$ + 群体全局最优牵引 $\boldsymbol{g}_{\mathrm{best}}$”更新粒子速度与位置。本文不在离散结构空间直接运行 PSO，而是将 5 个并行智能体的**策略网络权重展平为连续高维粒子**，在神经网络权重空间中实施跨智能体协同演化。
:::

### 5.1 粒子群优化算法（PSO）数学原理及其在混合设计空间中的局限

在介绍核心求解器 **PSO–PPO** 之前，先回顾经典**粒子群优化算法（Particle Swarm Optimization, PSO）**的数学形式，并通过数值算例说明：为何直接作用于物理结构参数空间的传统 PSO 在“连续尺寸 + 无序分类材料 + 二值拓扑”混合问题中容易陷入早熟停滞（对应正文与 SI 消融实验中纯 PSO 在第 69 回合即停滞在 $3.55$ 分的现象）。

#### 5.1.1 经典粒子群算法（Kennedy & Eberhart, 1995）的三力合成模型

设在 $D$ 维连续实数搜索空间 $\mathbb{R}^D$ 中有 $N_p$ 个粒子组成的种群，目标为最大化适应度函数 $J(\boldsymbol{x})$。在第 $u$ 轮迭代时，粒子 $i \in \{1, 2, \dots, N_p\}$ 维护三个状态量：当前位置向量 $\boldsymbol{x}_i^{(u)} \in \mathbb{R}^D$、当前速度向量 $\boldsymbol{v}_i^{(u)} \in \mathbb{R}^D$ 以及个体历史最优位置 $\boldsymbol{p}_{\mathrm{best}, i}^{(u)} = \operatorname*{arg\,max}_{\tau \in \{0,\dots,u\}} J(\boldsymbol{x}_i^{(\tau)})$；整个种群共享全局历史最优位置 $\boldsymbol{g}_{\mathrm{best}}^{(u)} = \operatorname*{arg\,max}_{j} J(\boldsymbol{p}_{\mathrm{best}, j}^{(u)})$。每轮迭代按如下三项线性合成法则更新速度与位置：

$$
\begin{align}
\boldsymbol{v}_i^{(u+1)} &= \underbrace{w(u)\, \boldsymbol{v}_i^{(u)}}_{\text{[1] 惯性项}}
                         + \underbrace{c_1 \boldsymbol{r}_1 \odot \bigl(\boldsymbol{p}_{\mathrm{best}, i}^{(u)} - \boldsymbol{x}_i^{(u)}\bigr)}_{\text{[2] 个体认知牵引项}}
                         + \underbrace{c_2 \boldsymbol{r}_2 \odot \bigl(\boldsymbol{g}_{\mathrm{best}}^{(u)} - \boldsymbol{x}_i^{(u)}\bigr)}_{\text{[3] 社会群体牵引项}}, \tag{6} \\
\boldsymbol{x}_i^{(u+1)} &= \boldsymbol{x}_i^{(u)} + \boldsymbol{v}_i^{(u+1)}, \tag{7}
\end{align}
$$

其中 $\odot$ 表示逐元素哈达玛积（或采用标量随机数 $r_1, r_2 \sim \mathcal{U}(0,1)$）：

1. **线性递减惯性权重 $w(u)$**：

$$
w(u) = w_{\max} - \frac{u}{U_{\max}}\bigl(w_{\max} - w_{\min}\bigr), \tag{8}
$$

   前期 $w(u)$ 较大（如 $0.9$），赋予粒子较强动能进行全局勘探（Exploration）；后期 $w(u)$ 线性衰减（如 $0.4$），令粒子聚拢于局部盆地中心进行精细开发（Exploitation）。
2. **认知加速常数 $c_1 > 0$ 与社会加速常数 $c_2 > 0$**：分别平衡个体经验与群体最优信息的拉力权重。
3. **均匀随机扰动 $\boldsymbol{r}_1, \boldsymbol{r}_2 \sim \mathcal{U}(0, 1)^D$**：引入随机系数使粒子在两吸引子附近形成随机探索包络，避免确定性周期振荡。

::: tex-amber 数值算例一：为何传统“设计空间 PSO”在超表面混合参数上容易早熟停滞？
假设将标准 PSO 直接应用于 28 维物理设计空间 $\boldsymbol{z} = [d, P, m, p_1, \dots, p_{25}]^\top$：
- 粒子 1 当前位于次优解 $\boldsymbol{z}_1$：厚度 $d_1 = 1.10\,\mathrm{mm}$，材料编号 $m_1 = 1$（`CFPU`，$\varepsilon'\approx 7$），前 4 位金属贴片为 $\boldsymbol{p}_1 = [1, 0, 1, 0]$；
- 全局最优粒子 2 位于高分解 $\boldsymbol{z}_{\mathrm{gbest}}$：厚度 $d_2 = 0.90\,\mathrm{mm}$，材料编号 $m_2 = 7$（`M3`，$\varepsilon'\approx 37\sim 50$），前 4 位贴片为互补构型 $\boldsymbol{p}_2 = [0, 1, 0, 1]$。

若粒子 1 朝 $\boldsymbol{z}_{\mathrm{gbest}}$ 移动一半步长（取中点 $\boldsymbol{z}_{\mathrm{mid}} = 0.5\boldsymbol{z}_1 + 0.5\boldsymbol{z}_{\mathrm{gbest}}$ 并离散取整）：
1. **连续几何维（物理意义合理）**：$d_{\mathrm{mid}} = 0.5(1.10 + 0.90) = 1.00\,\mathrm{mm}$，仍为有效中间厚度；
2. **无序分类材料维（语义失真）**：$m_{\mathrm{mid}} = \mathrm{round}(0.5 \times 1 + 0.5 \times 7) = 4$。材料索引 $\{0, 1, \dots, 8\}$ 属于**名义分类标签（Nominal Categories）**，并不存在与复介电常数对应的线性排序关系，对索引做线性平均可能映射到与 `CFPU` 和 `M3` 电磁色散特征均不匹配的无关材料，使原厚度与新材料立即失配；
3. **25 维二值拓扑维（谐振结构破坏）**：$0.5 \times [1, 0, 1, 0] + 0.5 \times [0, 1, 0, 1] = [0.5, 0.5, 0.5, 0.5]$，按 $\ge 0.5$ 阈值二值化后变为 $[1, 1, 1, 1]$（连续全金属面，微波反射率极高，易被 ResNet 判定为低性能退化图案）。

**小结**：直接对物理参数执行欧氏矢量插值会破坏无序离散材料与二值拓扑的结构语义，这是独立 PSO 在本任务中第 69 回合即停滞在 $3.55$ 分的主要数学原因。
:::

### 5.2 三分支条件独立混合策略 PPO-Clip 拆解与梯度流解析（SI 第 III 节）

由于难以在物理设计空间直接对异构变量执行矢量平均，本文借助深度强化学习的**参数化概率策略**进行协同决策。下面依次拆解状态/动作空间、三分支前向采样公式、联合损失函数以及反向传播梯度分配机制。

#### 5.2.1 Actor-Critic 架构分工、状态空间与动作空间

在单智能体 PPO 框架中，每个智能体采用共享特征主干的多头 Actor-Critic 架构：
- **共享特征主干（Shared MLP Backbone，参数 $\theta_{\mathrm{shared}}$）**：接收当前状态向量 $\boldsymbol{s}_t$，经全连接隐藏层与非线性激活提取统一隐特征 $\boldsymbol{h}_t = f_{\mathrm{shared}}(\boldsymbol{s}_t)$，并行送入下游 4 个输出头。
- **Critic 价值头（参数 $\phi_{\mathrm{val}}$）**：输出标量状态价值 $V_\phi(\boldsymbol{s}_t) \in \mathbb{R}$，用于计算广义优势估计（GAE）$\hat{A}_t$，为三个 Actor 分支提供统一的奖惩评估基准。
- **Actor 策略网络（参数 $\theta_{\mathrm{cont}}, \theta_{\mathrm{mat}}, \theta_{\mathrm{bit}}$）**：并行分出三个条件独立的概率分布输出头，分别负责连续几何尺寸、离散基底材料与二值金属图案，每步输出复合动作 $a_t$ 以生成下一代候选结构 $\boldsymbol{s}_{t+1}$。

以任务 1（单层超表面吸波体）为标准原型，状态空间 $\mathcal{S}$ 与动作空间 $\mathcal{A}$ 定义如下（四输出头对照见表 11）：

1. **28 维紧凑状态空间 $\mathcal{S} \subset [0,1]^{28}$**：

$$
\boldsymbol{s}_t = \bigl[\underbrace{\tilde{d}_t}_{\text{厚度}},\;\; \underbrace{\tilde{P}_t}_{\text{周期}},\;\; \underbrace{\tilde{m}_t}_{\text{材料号}},\;\; \underbrace{p_{t,1}, p_{t,2}, \dots, p_{t,25}}_{\text{第 4–28 维：}5\times 5\text{ 二值金属图案}}\bigr]^\top \in \mathbb{R}^{28},
$$

   其中 $\tilde{d}_t, \tilde{P}_t \in [0,1]$ 为归一化厚度与周期，$\tilde{m}_t = m_t/8 \in [0,1]$ 对应 9 种候选材料编号 $m_t \in \{0,1,\dots,8\}$，$p_{t,k}\in\{0,1\}$ 表示左上象限第 $k$ 个像素的金属覆盖状态。
2. **三分支混合动作空间 $\mathcal{A} = \mathcal{A}_{\mathrm{cont}} \times \mathcal{A}_{\mathrm{mat}} \times \mathcal{A}_{\mathrm{bit}}$**：每步并行采样复合动作 $a_t = (\tilde{\boldsymbol{a}}_t^{\mathrm{cont}},\; a_t^{\mathrm{mat}},\; \boldsymbol{f}_t)$：
   - **连续几何动作 $\tilde{\boldsymbol{a}}_t^{\mathrm{cont}} = [\tilde{d}_{t+1}, \tilde{P}_{t+1}]^\top \in \mathbb{R}^2$**：直接给出下一步的新厚度与新周期（绝对值覆盖）；
   - **离散材料动作 $a_t^{\mathrm{mat}} \in \{0,1,\dots,8\}$**：从 9 种候选材料中抽取新材料索引（类别替换）；
   - **二值翻转动作 $\boldsymbol{f}_t \in \{0,1\}^{25}$**：给出 25 位翻转掩码，与旧图案 $\boldsymbol{p}_t$ 执行逐位异或得到新图案 $\boldsymbol{p}_{t+1} = \boldsymbol{p}_t \oplus \boldsymbol{f}_t$。

**表 11：Actor-Critic 四个并行输出头的职责、动作空间、状态更新方式与专属参数对照表**

| 网络分支头 | 统一输入与专属参数 | 负责的物理变量 | 网络输出与采样分布 | 动作如何生成新结构 $\boldsymbol{s}_{t+1}$ |
| :--- | :--- | :--- | :--- | :--- |
| **分支一：连续高斯头** | 隐特征 $\boldsymbol{h}_t$ / 参数 $\theta_{\mathrm{cont}}$ | 厚度 $d$ 与周期 $P$（2 维连续） | 输出均值 $\boldsymbol{\mu}\in\mathbb{R}^2$、对数标准差 $\log\boldsymbol{\sigma}\in\mathbb{R}^2$；采样 $\mathcal{N}(\boldsymbol{\mu},\mathrm{diag}(\boldsymbol{\sigma}^2))$ | **绝对值直接覆盖**：线性映射至物理尺寸区间，支持跨材料大步跳变 |
| **分支二：分类材料头** | 隐特征 $\boldsymbol{h}_t$ / 参数 $\theta_{\mathrm{mat}}$ | 基底材料 $m$（9 类无序离散） | 输出 9 维 logits $\boldsymbol{z}_{\mathrm{mat}}$，经 Softmax 得 $\boldsymbol{p}_{\mathrm{mat}}$；采样 $\mathrm{Cat}(\boldsymbol{p}_{\mathrm{mat}})$ | **类别直接替换**：按概率抽取索引 $a_t^{\mathrm{mat}}\in\{0,\dots,8\}$，避免伪序畸变 |
| **分支三：伯努利翻转头** | 隐特征 $\boldsymbol{h}_t$ / 参数 $\theta_{\mathrm{bit}}$ | $5\times 5$ 图案 $\boldsymbol{p}$（25 维二值） | 经 Sigmoid 输出 25 维翻转概率 $\boldsymbol{q}\in(0,1)^{25}$；逐位采样 $\mathrm{Bern}(\boldsymbol{q})$ | **局部异或（XOR）微调**：$\boldsymbol{p}_{t+1}=\boldsymbol{p}_t\oplus\boldsymbol{f}_t$，保留已有谐振骨架并修剪边缘像素 |
| **Critic 价值头** | 隐特征 $\boldsymbol{h}_t$ / 参数 $\phi_{\mathrm{val}}$ | 估计当前状态价值 | 线性层输出 1 维标量状态价值 $V_\phi(\boldsymbol{s}_t)\in\mathbb{R}$ | 结合环境奖励 $R_t$ 计算优势 $\hat{A}_t$，为三个 Actor 分支提供统一评估基准 |

> **跨任务架构适配说明**：上述三分支结构可根据物理构型按需伸缩或裁剪（见表 12）。任务 2 扩展为三层介质后，分支一与分支二同步扩容；任务 3 为无表面微结构的纯平板梯度涂层，直接裁去分支三与周期 $P$，退化为“连续厚度 + 离散选材”两分支结构。

**表 12：三个设计任务中 Actor 策略分支的维度伸缩与裁剪对照表**

| 任务名称 | 分支一：连续高斯头（几何尺寸） | 分支二：离散分类头（材料选择） | 分支三：伯努利翻转头（表面图案）与环境差异 |
| :--- | :--- | :--- | :--- |
| **任务 1（标准原型）**：单层宽带超表面 | **2 维**：单层厚度 $d$ + 单胞周期 $P$ | **1 组 9 类 Softmax**：选 1 种基底材料 $m$ | **25 维**：$5\times 5$ Pt 图案异或翻转；接入 ResNet + PFF 双代理 |
| **任务 2（扩容版）**：三层超表面逆向设计 | **4 维**：三层厚度 $(d_1,d_2,d_3)$ + 表层周期 $P$ | **3 组 9 类 Softmax**：分别为三层选材 $(m_1,m_2,m_3)$ | **25 维（不变）**：表层仍为 $5\times 5$ Pt 图案；先经 TLT 等效折算三层介质再送入 PFF |
| **任务 3（裁剪版）**：三层无图案 MXene 涂层 | **3 维**：三层厚度 $(d_1,d_2,d_3)$（另设离散步长版对比 DQN） | **3 组 6 类 Softmax**：从 6 种 MXene 含量材料中为三层选材 | **无（裁去）**：纯平板涂层无金属图案，退化为两分支；直接调用解析 TLT 评估 |

#### 5.2.2 三个 Actor 分支的数学公式与物理设计动机

在共享主干输出隐特征 $\boldsymbol{h}_t$ 后，三个条件独立的 Actor 分支分别按下述公式完成前向采样，并记录各自的对数概率 $\log\pi^{(k)}$ 与策略熵 $\mathcal{H}_k$（前向决策与双代理评估闭环见图 17）：

1. **分支一：连续几何头——二维对角高斯绝对值预测（Continuous Absolute-Value Branch）**
   - **建模动机**：超表面谐振对厚度 $d$ 与周期 $P$ 高度敏感（$0.01\,\mathrm{mm}$ 级微调即可改变匹配频段），采用连续对角高斯分布 $\mathcal{N}(\boldsymbol{\mu}_\theta, \mathrm{diag}(\boldsymbol{\sigma}_\theta^2))$ 既避免了离散网格切分的维度爆炸，又通过输出无约束对数标准差 $\log\boldsymbol{\sigma}$ 经指数映射保证 $\sigma_j > 0$ 与数值稳定。
   - **绝对值预测的物理依据（SI 第 S14 页）**：由四分之一波长干涉相消关系 $d_{\mathrm{res}} \propto \frac{\lambda_0}{4\sqrt{\varepsilon'\mu'}}$ 可知，最佳匹配厚度强依赖于基底介电常数 $\varepsilon'$。候选材料的 $\varepsilon'$ 跨越一个数量级以上（如 `GF` 约 $3$ 与 `M3` 约 $37\sim 50$）。若采用增量微调（$d_{t+1}=d_t+\Delta d$），当分支二单步切换材料时，厚度仍滞留在旧材料谐振窗口，容易导致新材料因即时失配而被低估；而**绝对值预测**允许智能体在切换材料的同一步直接跳转至新材料对应的适宜厚度窗口。
   - **对数概率密度与微分熵**：

$$
\begin{aligned}
\log \pi_\theta^{\mathrm{cont}}(\tilde{\boldsymbol{a}}_t^{\mathrm{cont}} \mid \boldsymbol{s}_t) &= -\frac{1}{2}\sum_{j=1}^{2}\left[ \frac{(\tilde{a}_{t,j}^{\mathrm{cont}} - \mu_j)^2}{\sigma_j^2} + 2\log\sigma_j + \ln(2\pi) \right], \\
\mathcal{H}_{\mathrm{cont}} &= \frac{1}{2}\sum_{j=1}^{2}\bigl(1 + \ln(2\pi) + 2\log\sigma_j\bigr).
\end{aligned} \tag{9}
$$

2. **分支二：离散材料头——9 类 Softmax 分类采样（Categorical Material Branch）**
   - 线性层输出 $K_m$ 维 logits $\boldsymbol{z}_{\mathrm{mat}}(\boldsymbol{s}_t) \in \mathbb{R}^{K_m}$（单层任务 $K_m=9$），经 Softmax 归一化为概率向量 $\boldsymbol{p}_{\mathrm{mat}}$，按分类分布采样 $a_t^{\mathrm{mat}} \sim \mathrm{Cat}(\boldsymbol{p}_{\mathrm{mat}})$，避免无序材料类别的伪序畸变。其对数概率质量与离散熵为：

$$
\log \pi_\theta^{\mathrm{mat}}(a_t^{\mathrm{mat}} = c \mid \boldsymbol{s}_t) = \ln p_{\mathrm{mat}, c}(\boldsymbol{s}_t), \qquad
\mathcal{H}_{\mathrm{mat}} = -\sum_{c=1}^{K_m} p_{\mathrm{mat}, c} \ln p_{\mathrm{mat}, c}. \tag{10}
$$

3. **分支三：二值拓扑头——25 维伯努利逐位异或翻转（Bernoulli XOR-Flipping Branch）**
   - 经 Sigmoid 输出 25 个像素各自的翻转概率 $\boldsymbol{q}(\boldsymbol{s}_t) \in (0, 1)^{25}$，独立采样翻转掩码 $f_{t,k} \sim \mathrm{Bernoulli}(q_k)$，并对旧图案 $\boldsymbol{p}_t \in \{0,1\}^{25}$ 执行**逐位异或（XOR）**生成新图案：

$$
p_{t+1, k} = p_{t, k} \oplus f_{t, k} = \lvert p_{t,k} - f_{t,k}\rvert, \qquad k = 1, 2, \dots, 25. \tag{11}
$$

   - **异或翻转的动机**：二值拓扑空间规模高达 $2^{25}$，一旦找到有效谐振骨架，从头重采样容易破坏已有谐振模式；采用低概率逐位翻转（每步微调少量边缘像素）能够在保留主骨架的同时精细拓宽带宽。其对数概率质量与伯努利熵为：

$$
\begin{aligned}
\log \pi_\theta^{\mathrm{bit}}(\boldsymbol{f}_t \mid \boldsymbol{s}_t) &= \sum_{k=1}^{25} \Bigl[ f_{t,k}\ln q_k + (1 - f_{t,k})\ln(1 - q_k) \Bigr], \\
\mathcal{H}_{\mathrm{bit}} &= -\sum_{k=1}^{25} \Bigl[ q_k\ln q_k + (1 - q_k)\ln(1 - q_k) \Bigr].
\end{aligned} \tag{12}
$$

![图 17：三分支条件独立混合策略 Actor-Critic 的前向决策与评估“双流协同”架构图：28 维状态经共享主干提取隐特征后并行送入三个 Actor 分支与 Critic；上路汇总三分支对数概率与熵构造 PPO-Clip 总损失，下路经 ResNet 门控与 PFF 代理计算物理奖励与优势](/images/reading-notes/drl-emwa/fig17_hybrid_actor_arch.png)

#### 5.2.3 联合损失函数与反向传播梯度分配机制

给定共享隐特征 $\boldsymbol{h}_t$ 时三个 Actor 动作头条件独立抽样，由条件概率乘法法则 $\pi_\theta(a_t \mid \boldsymbol{s}_t) = \pi_\theta^{\mathrm{cont}} \cdot \pi_\theta^{\mathrm{mat}} \cdot \pi_\theta^{\mathrm{bit}}$，复合动作的**联合对数概率与总策略熵严格等于三分支之和**：

$$
\log \pi_\theta(a_t \mid \boldsymbol{s}_t) = \log \pi_\theta^{\mathrm{cont}} + \log \pi_\theta^{\mathrm{mat}} + \log \pi_\theta^{\mathrm{bit}}, \qquad
\mathcal{H}(\pi_\theta) = \mathcal{H}_{\mathrm{cont}} + \mathcal{H}_{\mathrm{mat}} + \mathcal{H}_{\mathrm{bit}}. \tag{13}
$$

由此得到联合重要性采样比率 $r_t(\theta) = \exp\bigl(\log\pi_\theta(a_t\mid\boldsymbol{s}_t) - \log\pi_{\theta_{\mathrm{old}}}(a_t\mid\boldsymbol{s}_t)\bigr) = r_t^{\mathrm{cont}} \cdot r_t^{\mathrm{mat}} \cdot r_t^{\mathrm{bit}}$。每个智能体收集满 **100 Episodes** 轨迹数据后，最小化单一标量的 PPO-Clip 总损失函数：

$$
\begin{aligned}
\mathcal{L}_{\mathrm{PPO}}(\theta, \phi) &= \underbrace{-\mathbb{E}_t\Bigl[\min\bigl(r_t(\theta)\hat{A}_t,\; \mathrm{clip}(r_t(\theta), 1-\epsilon, 1+\epsilon)\hat{A}_t\bigr)\Bigr]}_{\mathcal{L}_{\mathrm{policy}}\text{（联合策略项）}} \\
&\quad + \underbrace{c_v \mathbb{E}_t\bigl[(V_\phi(\boldsymbol{s}_t) - \hat{G}_t)^2\bigr]}_{\mathcal{L}_{\mathrm{critic}}\text{（价值回归项）}} - \underbrace{c_{\mathrm{ent}}(t)\,\mathbb{E}_t\bigl[\mathcal{H}_{\mathrm{cont}} + \mathcal{H}_{\mathrm{mat}} + \mathcal{H}_{\mathrm{bit}}\bigr]}_{\mathcal{L}_{\mathrm{ent}}\text{（三分支探索熵正则项）}}.
\end{aligned} \tag{14}
$$

将网络参数划分为共享主干 $\theta_{\mathrm{shared}}$、三分支专属头 $\theta_{\mathrm{cont}}, \theta_{\mathrm{mat}}, \theta_{\mathrm{bit}}$ 与价值头 $\phi_{\mathrm{val}}$，执行一次反向传播 `loss.backward()` 时，梯度按以下四条规律流动（见图 18）：

1. **各 Actor 分支拥有专属偏导梯度**：对式 (14) 关于第 $k\in\{\mathrm{cont},\mathrm{mat},\mathrm{bit}\}$ 个分支的专属参数 $\theta_k$ 求偏导（在未触发截断的区域内），利用 $\frac{\partial r_t(\theta)}{\partial \theta_k} = r_t(\theta)\,\frac{\partial \log \pi_{\theta_k}^{(k)}}{\partial \theta_k}$，可得：

$$
\frac{\partial \mathcal{L}_{\mathrm{PPO}}}{\partial \theta_k} = -\mathbb{E}_t\!\left[ \underbrace{r_t(\theta)\,\hat{A}_t}_{\text{三分支共享的全局奖惩权重}} \cdot \underbrace{\frac{\partial \log \pi_{\theta_k}^{(k)}(a_t^{(k)} \mid \boldsymbol{h}_t)}{\partial \theta_k}}_{\text{第 } k \text{ 个分支专属的对数似然梯度}} \right] - c_{\mathrm{ent}}(t)\,\mathbb{E}_t\!\left[\frac{\partial \mathcal{H}_k}{\partial \theta_k}\right]. \tag{15}
$$

   各分支梯度仅更新本分支专属层参数，互不干扰。
2. **三分支共享同一奖惩信号 $r_t(\theta)\hat{A}_t$**：当复合动作生成的新结构获得正优势（$\hat{A}_t > 0$）时，三个分支同步获得正向强化梯度；反之若 $\hat{A}_t < 0$（如被 ResNet 拦截），三分支同步受到抑制，实现跨模态协同更新。
3. **PPO-Clip 截断对三分支同步制动**：一旦联合比率 $r_t(\theta)$ 越出 $[1-\epsilon, 1+\epsilon]$ 并落入截断区，式 (15) 中的策略项梯度对全部三个分支同时归零（仅保留熵正则项），抑制多分支连乘引发的步长过冲。
4. **Critic 专属更新与四路梯度在共享主干处汇合**：Critic 专属参数 $\phi_{\mathrm{val}}$ 仅受价值回归项 $\nabla_{\phi_{\mathrm{val}}}\mathcal{L}_{\mathrm{critic}}$ 更新；随后，全部 4 个输出头反向传回隐特征 $\boldsymbol{h}_t$ 的梯度在共享主干 $\theta_{\mathrm{shared}}$ 处叠加：

$$
\begin{aligned}
\nabla_{\theta_{\mathrm{shared}}}\mathcal{L}_{\mathrm{PPO}} &= \Bigg(\frac{\partial (\mathcal{L}_{\mathrm{policy}}+\mathcal{L}_{\mathrm{ent}})}{\partial \boldsymbol{h}_t}\Big\rvert_{\mathrm{cont}} + \frac{\partial (\mathcal{L}_{\mathrm{policy}}+\mathcal{L}_{\mathrm{ent}})}{\partial \boldsymbol{h}_t}\Big\rvert_{\mathrm{mat}} \\
&\qquad + \frac{\partial (\mathcal{L}_{\mathrm{policy}}+\mathcal{L}_{\mathrm{ent}})}{\partial \boldsymbol{h}_t}\Big\rvert_{\mathrm{bit}} + \frac{\partial \mathcal{L}_{\mathrm{critic}}}{\partial \boldsymbol{h}_t}\Bigg)\frac{\partial \boldsymbol{h}_t}{\partial \theta_{\mathrm{shared}}},
\end{aligned} \tag{16}
$$

   促使共享隐特征 $\boldsymbol{h}_t$ 同时编码几何尺度、材料损耗、拓扑连通性与状态价值信息。

![图 18：三分支 Actor-Critic 的反向传播梯度分配示意图：单一标量总损失经一次反向传播自动分流为 4 条独立梯度支路，分别更新三个 Actor 专属头与 Critic 价值头，并在共享主干处叠加汇合](/images/reading-notes/drl-emwa/fig18_branch_gradients.png)

::: tex-amber 数值算例二：三分支混合动作中的连乘比率膨胀与 PPO-Clip 截断保护
在混合动作空间中，联合比率 $r_t(\theta) = r_t^{\mathrm{cont}} \cdot r_t^{\mathrm{mat}} \cdot r_t^{\mathrm{bit}}$ 为三个子分支比率之积。设某步优势 $\hat{A}_t = +2.0 > 0$，截断阈值 $\epsilon = 0.2$：
- 采样时的旧策略对数概率：$\log\pi_{\mathrm{old}}^{\mathrm{cont}} = -1.20$，$\log\pi_{\mathrm{old}}^{\mathrm{mat}} = \ln(0.20) = -1.61$，$\log\pi_{\mathrm{old}}^{\mathrm{bit}} = -2.19$，合计 $\log\pi_{\theta_{\mathrm{old}}} = -5.00$；
- 经过若干小批量梯度更新后，三个分支各自发生温和变化：$\log\pi_\theta^{\mathrm{cont}} = -1.05$（单头比率 $1.162$）、$\log\pi_\theta^{\mathrm{mat}} = -1.27$（单头比率 $1.405$）、$\log\pi_\theta^{\mathrm{bit}} = -2.08$（单头比率 $1.116$），新合计对数概率为 $-4.40$。

尽管各子分支变化幅度均不大，但三者连乘后的联合重要性比率已放大至：

$$
r_t(\theta) = \exp(-4.40 - (-5.00)) = e^{0.60} = 1.162 \times 1.405 \times 1.116 \approx 1.822 \gg 1 + \epsilon = 1.20.
$$

若不加截断，$1.822 \times 2.0 = 3.644$ 的较大推力易导致三分支同步过冲（如 Softmax 过早坍缩至单一材料、伯努利翻转概率过早收敛至 $0$）；而式 (14) 中的 $\min(1.822\times 2.0,\; 1.20\times 2.0) = 2.40$ 触发平坦截断，及时将策略梯度置零，避免多分支连乘引起的更新失稳。
:::

### 5.3 PSO 与 PPO 在神经网络权重空间的协同机制

#### 5.3.1 将 PSO 迁移至策略权重空间 $\mathbb{R}^D$ 的数学依据

回顾算例一：在物理设计空间对不同材料编号取中点会产生无物理意义的索引映射。而在本文的 **PSO–PPO** 框架中，粒子群不直接作用于物理参数 $(d, P, m, \boldsymbol{p})$，而是将第 $i$ 个智能体的策略网络全部可训练权重与偏置展平为一维连续实向量 $\boldsymbol{x}_i^{(u)} = \mathrm{vec}(\theta_i) \in \mathbb{R}^D$（$i = 1, \dots, 5$）：

- 神经网络的每一项连接权重 $w_{jk} \in (-\infty, +\infty)$ 均为连续实数，不存在离散索引排序冲突；
- 假设智能体 1 的权重 $\theta_1$ 倾向于输出材料 `CFPU`（Softmax 前的 logits 近似为 $\boldsymbol{z}_1 = [0, +4, 0, \dots]^\top$），而全局最优权重 $\theta_{\mathrm{gbest}}$ 倾向于材料 `M2`（logits 近似为 $\boldsymbol{z}_{\mathrm{gbest}} = [0, 0, \dots, +6, 0]^\top$）。当权重空间 PSO 将 $\theta_1$ 向 $\theta_{\mathrm{gbest}}$ 牵引至中点附近时，输出层 logits 近似呈线性过渡 $\boldsymbol{z}_{\mathrm{mid}} \approx [0, +2, 0, \dots, +3, 0]^\top$，经 Softmax 归一化后，高概率质量仍主要集中在 `CFPU` 与 `M2` 两个候选材料上，不会引入中间无关编号材料的非预期响应；
- 同理，在 25 维伯努利翻转头上，权重插值平滑调节的是翻转概率 $q_k \in (0, 1)$，抽样输出始终为合法的 $\{0, 1\}$ 二值图案。因此，将 PSO 移至权重空间实质上是将离散结构空间上的硬插值转化为连续策略参数流形上的平滑迁移。

#### 5.3.2 双时间尺度嵌套闭环机理（内层 100 幕 PPO + 外层 200 轮 PSO）

另一方面，深度神经网络权重维度通常达数万维（$D \sim 10^4\text{--}10^5$），纯无梯度 PSO 在高维权重空间中搜索效率极低。因此，PSO 与 PPO 在时间尺度上形成互补闭环（SI 第 S15 页，共 $U = 200$ 轮 $\times$ 每轮 $100$ 幕 $= 20{,}000$ Episodes，几何机理见图 19）：

1. **内层快时间尺度（每智能体独立执行 100 Episodes PPO 梯度优化）**：5 个并行智能体在各自子区域采样交互，利用一阶策略梯度 $\nabla_\theta \mathcal{L}_{\mathrm{PPO}}$ 在高维权重空间高效开发当前材料与拓扑盆地的局部性能，更新个体历史最优快照 $\boldsymbol{p}_{\mathrm{best}, i}$ 与全局最优快照 $\boldsymbol{g}_{\mathrm{best}}$；
2. **外层慢时间尺度（每 100 Episodes 执行一次 5 粒子权重空间 PSO 协同更新）**：将 5 个智能体完成 PPO 更新后的权重展平为 $\boldsymbol{x}_i^{(u)} = \mathrm{vec}(\theta_i)$，执行粒子群更新：

$$
\begin{align}
\boldsymbol{v}_i^{(u+1)} &= w(u)\, \boldsymbol{v}_i^{(u)} + c_1 r_1 \bigl(\boldsymbol{p}_{\mathrm{best}, i} - \boldsymbol{x}_i^{(u)}\bigr) + c_2 r_2 \bigl(\boldsymbol{g}_{\mathrm{best}} - \boldsymbol{x}_i^{(u)}\bigr), \tag{17} \\
\boldsymbol{x}_i^{(u+1)} &= \boldsymbol{x}_i^{(u)} + \boldsymbol{v}_i^{(u+1)}, \tag{18}
\end{align}
$$

   并将更新后的向量重新加载回对应策略网络 $\theta_i \leftarrow \mathrm{unvec}(\boldsymbol{x}_i^{(u+1)})$，进入下一轮 100 幕 PPO 梯度精修。随着惯性权重 $w(u)$ 线性递减，前期 5 个智能体分散探索不同材料区域；当某一智能体率先在最优材料 `M2` 附近刷新 $\boldsymbol{g}_{\mathrm{best}}$ 后，社会牵引项 $c_2 r_2(\boldsymbol{g}_{\mathrm{best}} - \boldsymbol{x}_i^{(u)})$ 可协助滞留在次优材料盆地的其余智能体跨越局部极值壁垒，进而协同开展局部精细优化。

![图 19：PSO 与 PPO 在策略神经网络连续权重空间中的双时间尺度协同几何机理示意（图中分值为示意性数值）。内层 PPO 梯度负责局部盆地内高效开发，外层权重空间 PSO 通过三矢量合成协助智能体跨越次优材料盆地的梯度鞍脊](/images/reading-notes/drl-emwa/fig19_psoppo_weight_space.png)

::: tex-amber 数值算例三（示意）：二维浓缩权重向量下的 PSO + PPO 跨盆地跃迁手算
为直观展示式 (17)–(18) 的数值过程，取策略网络中 2 个代表性权重组成二维示意向量 $\boldsymbol{x} \in \mathbb{R}^2$（假设 $x_{[1]} = 2.30$ 处存在一道梯度近似为零的跨材料局部鞍脊）：
- **阶段 A（内层 100 幕 PPO 局部开发）**：智能体 1 从 $\boldsymbol{x}_1^{(u-1)} = [1.00, 0.80]^\top$ 沿策略梯度收敛至次优盆地局部极值 $\boldsymbol{x}_1^{(u)} = [1.20, 1.00]^\top$（局部梯度 $\nabla_\theta J \approx \boldsymbol{0}$）。已知旧速度 $\boldsymbol{v}_1^{(u)} = [0.20, 0.00]^\top$，个体历史最优 $\boldsymbol{p}_{\mathrm{best}, 1} = [1.20, 1.10]^\top$；此时另一智能体已在右侧 `M2` 盆地找到更优权重 $\boldsymbol{g}_{\mathrm{best}} = [4.00, 3.00]^\top$。
- **阶段 B（外层 PSO 三矢量合成跃迁）**：设 $w(u)=0.5$，$c_1 = c_2 = 1.5$，当步随机数 $r_1 = 0.4, r_2 = 0.6$（即 $c_1 r_1 = 0.6,\; c_2 r_2 = 0.9$），代入式 (17)–(18)：

$$
\begin{aligned}
\boldsymbol{v}_1^{(u+1)} &= 0.5\begin{bmatrix}0.20\\0.00\end{bmatrix}
                          + 0.6\begin{bmatrix}1.20 - 1.20\\1.10 - 1.00\end{bmatrix}
                          + 0.9\begin{bmatrix}4.00 - 1.20\\3.00 - 1.00\end{bmatrix}
                          = \begin{bmatrix}0.10\\0.00\end{bmatrix}
                          + \begin{bmatrix}0.00\\0.06\end{bmatrix}
                          + \begin{bmatrix}2.52\\1.80\end{bmatrix}
                          = \begin{bmatrix}2.62\\1.86\end{bmatrix}, \\
\boldsymbol{x}_1^{(u+1)} &= \boldsymbol{x}_1^{(u)} + \boldsymbol{v}_1^{(u+1)}
                          = \begin{bmatrix}1.20\\1.00\end{bmatrix} + \begin{bmatrix}2.62\\1.86\end{bmatrix}
                          = \begin{bmatrix}3.82\\2.86\end{bmatrix}.
\end{aligned}
$$

- **阶段 C（跃迁后新一轮 PPO 精修）**：更新后 $x_{1,[1]}^{(u+1)} = 3.82 > 2.30$ 已跨越鞍脊进入右侧盆地；由于保留了惯性与随机探索偏移，$\boldsymbol{x}_1^{(u+1)} \neq \boldsymbol{g}_{\mathrm{best}}$，避免简单复制，随后在下一轮 100 幕 PPO 中继续沿梯度方向搜索盆地内的更优解。
:::

---

## 6. 三大任务混合 MDP 要素拆解与变量分类

借助 SI 第 S16 页定义的通用可插拔奖励接口 $R = \mathcal{F}(S_{11}(f), \boldsymbol{x})$，同一套模块化 PSO–PPO 框架在不改动核心优化器的前提下，依次应用于三项递进式电磁设计任务。

### 6.1 28 维紧凑状态空间与三大任务的动作/奖励定义

1. **任务 1（正文主任务）：单层宽带雷达/红外兼容 Pt 超表面自主寻优**
   - **28 维紧凑状态向量**：由归一化厚度 $\tilde{d}_t \in [0,1]$（物理上限 $1.30\,\mathrm{mm}$）、归一化周期 $\tilde{P}_t \in [0,1]$（$P \in [0.30, 0.90]\,\mathrm{mm}$）、归一化材料编号 $\tilde{m}_t \in [0,1]$（9 种材料：`LF, CFPU, GF, YSZY, M1–M5`）与 25 维二值像素编码 $\boldsymbol{p}_t \in \{0,1\}^{25}$ 拼接而成：

$$
\boldsymbol{s}_t = \bigl[\,\tilde{d}_t,\; \tilde{P}_t,\; \tilde{m}_t,\; p_{t,1},\; p_{t,2},\; \dots,\; p_{t,25}\,\bigr]^\top \in \mathbb{R}^{28}. \tag{19}
$$

   - **复合奖励函数（正文 p. 2596）**：

$$
R_{\mathrm{broad}} = \alpha \cdot \mathrm{EAB} - \beta \cdot RL_{\min} - \gamma \cdot \max(0,\, C_{\min} - C_{\mathrm{pt}})^2, \tag{20}
$$

   系数取 $\alpha = 1.0,\, \beta = 0.1,\, \gamma = 30.0,\, C_{\min} = 0.40$，$C_{\mathrm{pt}} = \frac{1}{25}\sum_{i=1}^{25} p_i$。因吸收谷值 $RL_{\min} < 0$，故 $-\beta \cdot RL_{\min} > 0$；当 $C_{\mathrm{pt}} \ge 0.40$ 时惩罚项为零，低于 $40\%$ 则施加二次惩罚；若新图案被 ResNet 判为 Class 0 退化图案，跳过 PFF 评估并赋予低奖励。

2. **任务 2（正文 p. 2599 扩展任务）：面向指定单峰高斯目标谱的三层超表面逆向设计**
   - **等效介质评估链路**：智能体同步决策三层介质材料序列 $(m_1, m_2, m_3)$、三层厚度分配 $(d_1, d_2, d_3)$（总厚约 $1.50\,\mathrm{mm}$）、周期 $P$ 与顶面 $5\times 5$ 图案；评估端先经传输线理论（TLT）将三层介质折算为等效基底电磁响应，再连同表层图案与周期送入 PFF 代理预测反射谱。
   - **曲线匹配奖励函数（正文 p. 2599）**：针对中心位于 $10.0\,\mathrm{GHz}$、$12.0\,\mathrm{GHz}$、$16.0\,\mathrm{GHz}$（峰值约 $-20\,\mathrm{dB}$）的三条单峰高斯目标曲线 $RL_{\mathrm{tar}}(f)$，奖励定义为：

$$
R_{\mathrm{inv}} = \begin{cases}
-30, & \text{劣质图案（Class 0）}, \\[6pt]
-\alpha_{\mathrm{MAE}}\,\mathrm{MAE}(RL_{\mathrm{pred}}, RL_{\mathrm{tar}}) -\beta_{\mathrm{peak}}\bigl\lvert RL_{\min}^{\mathrm{pred}} - RL_{\min}^{\mathrm{tar}}\bigr\rvert -\gamma_{\mathrm{EAB}}\bigl\lvert\mathrm{EAB}_{\mathrm{pred}} - \mathrm{EAB}_{\mathrm{tar}}\bigr\rvert, & \text{有效放行（Class 1）},
\end{cases} \tag{21}
$$

   系数取 $\alpha_{\mathrm{MAE}} = 1.0,\, \beta_{\mathrm{peak}} = 0.1,\, \gamma_{\mathrm{EAB}} = 0.5$。

3. **任务 3（SI 第 IV 节基准验证）：三层无图案梯度 MXene–PVA 涂层复现**
   - 在纯解析传输线理论（式 4）环境下复现 Zhang 等人（*Small Sci.* 2022）报道的三层 $\mathrm{Ti_3C_2T_x}$ MXene/PVA 涂层，双目标奖励为（SI 第 S18 页）：

$$
\mathrm{Reward}_{\mathrm{MXene}} = \alpha \cdot \mathrm{EAB} - \beta \cdot RL_{\min}, \qquad \alpha = 1.0,\;\; \beta = 0.2, \tag{22}
$$

   并横向对比了离散动作 DQN、离散动作 PSO–PPO（$20/100\,\mu\mathrm{m}$ 步长）与连续厚度 PSO–PPO。

### 6.2 全流程连续变量与离散变量分类总表

**表 13：宽带吸波超表面涂层 PSO–PPO 框架全流程连续变量与离散变量核查表**

| 系统模块 | 变量名称与数学符号 | 离散 / 连续属性 | 维度、取值域与算法处理机制 |
| :--- | :--- | :--- | :--- |
| 代理离线建库 | 频点 $f_k$ 与复介电谱 $\varepsilon_r(f_k)$ | **连续函数（501 点采样）** | $8\text{--}18\,\mathrm{GHz}$ 步长 $0.02\,\mathrm{GHz}$；$2\times 501$ 实张量经 1D-CNN AE 压缩至 $32\mathrm{D}$ 连续潜空间 |
| 代理离线建库 | 退化统计比 $\mathrm{near\_zero\_ratio}$ 与标签 | **连续比例 $\to$ 离散二分类** | $\ge 0.95$ 标为 Class 0（劣质），$<0.95$ 标为 Class 1（有效），用于训练 ResNet |
| **RL 状态 $\boldsymbol{s}_t$** | 归一化几何与材料标量 $(\tilde{d}_t, \tilde{P}_t, \tilde{m}_t)$ | **连续 / 归一化实标量** | 前 2 维连续归一化 $\in[0,1]$，第 3 维由离散材料索引归一化至 $[0,1]$ |
| **RL 状态 $\boldsymbol{s}_t$** | 左上象限像素编码 $\boldsymbol{p}_t$ | **高维离散二值向量** | $\{0, 1\}^{25}$（任务 1 总状态 $28$ 维；任务 2 扩展含三层材料与三层厚度） |
| **Actor 头 1** | 连续尺寸动作 $\tilde{\boldsymbol{a}}_t^{\mathrm{cont}} = (\tilde{d}, \tilde{P})$ | **连续实向量动作** | 由二维对角高斯 $\mathcal{N}(\boldsymbol{\mu}, \boldsymbol{\sigma}^2)$ 采样绝对值并线性反归一化至物理域 |
| **Actor 头 2** | 基底材料选择 $a_t^{\mathrm{mat}}$ | **离散无序类别动作** | 单层任务取自 $\{0,\dots,8\}$ 共 9 类候选材料，由 Softmax 分类分布采样 |
| **Actor 头 3** | 25 位图案翻转掩码 $\boldsymbol{f}_t$ | **25 维离散伯努利动作** | $\boldsymbol{f}_t \in \{0,1\}^{25}$，$f_{t,k}\sim\mathrm{Bern}(q_k)$，按异或 $\boldsymbol{p}_{t+1}=\boldsymbol{p}_t\oplus\boldsymbol{f}_t$ 局部修改图案 |
| **RL 奖励 $R_t$** | $R_{\mathrm{broad}},\, R_{\mathrm{inv}},\, R_{\mathrm{MXene}}$ | **连续实标量（含离散截断）** | 有效图案返回连续评分，劣质图案直接触发低分截断（如 $0$ 或 $-30$） |
| **PSO–PPO 协同** | 策略网络展平权重 $\boldsymbol{x}_i^t$ 与速度 $\boldsymbol{v}_i^t$ | **高维连续实向量** | $5$ 个智能体的连续神经网络参数在每 100 回合 PPO 更新后执行连续向量粒子群牵引 |

---

## 7. 混合动作 PSO–PPO 完整流程与微缩手算数值推演

### 7.1 端到端算法流程（串联双代理过滤与权重空间 PSO–PPO）

::: tex-theorem 算法 1：双代理加速下“三分支混合动作 PPO + 5 粒子权重空间 PSO”协同优化流程
**输入**：冻结参数的 PFF 光谱预测代理网络，冻结参数的 ResNet 二值图案分类器，候选材料库复介电编码表 $\{\boldsymbol{z}_c\}_{c=0}^8$，智能体粒子数 $N_p = 5$，总回合数 $E_{\mathrm{tot}} = 20{,}000$，同步间隔 $K_{\mathrm{sync}} = 100$。  
**输出**：全局最优吸波超表面设计 $(m^*, d^*, P^*, \boldsymbol{p}^*)$ 及独立 CST 全波验证性能。

1. **初始化**：对 $i = 1, 2, \dots, 5$，随机初始化同构三分支 Actor-Critic 参数 $(\theta_i, \phi_i)$，置参数速度 $\boldsymbol{v}_i \leftarrow \boldsymbol{0}$，个体最优分 $R_{\mathrm{pbest},i} \leftarrow -\infty$，全局最优分 $R_{\mathrm{gbest}} \leftarrow -\infty$。
2. **外层同步循环**（$u = 1, 2, \dots, E_{\mathrm{tot}} / K_{\mathrm{sync}}$，共 200 轮）：
   1. 按退火时间表衰减探索噪声标准差、策略温度、熵正则系数 $c_{\mathrm{ent}}(u)$ 与 PSO 惯性权重 $w(u)$。
   2. **内层并行采样与 PPO 梯度更新**（对每个并行智能体 $i = 1 \dots 5$）：
      - 清空当轮轨迹缓存 $\mathcal{D}_i \leftarrow \varnothing$，收集 $K_{\mathrm{sync}} = 100$ 个 Episodes 交互数据：
        - 给定当前状态 $\boldsymbol{s}_t = [\tilde{d}_t, \tilde{P}_t, \tilde{m}_t, \boldsymbol{p}_t^\top]^\top \in \mathbb{R}^{28}$，前向采样 $\tilde{\boldsymbol{a}}_t^{\mathrm{cont}} \sim \mathcal{N}(\boldsymbol{\mu}_i, \boldsymbol{\sigma}_i^2)$、$a_t^{\mathrm{mat}} \sim \mathrm{Cat}(\boldsymbol{p}_{\mathrm{mat},i})$、$\boldsymbol{f}_t \sim \mathrm{Bern}(\boldsymbol{q}_i)$；
        - 按式 (13) 求和记录旧策略联合对数似然 $\log \pi_{\theta_{i,\mathrm{old}}}(a_t \mid \boldsymbol{s}_t)$；
        - 解码物理参数 $(d_{t+1}, P_{t+1})$、新材料 $m_{t+1} = a_t^{\mathrm{mat}}$，执行异或得新图案 $\boldsymbol{p}_{t+1} \leftarrow \boldsymbol{p}_t \oplus \boldsymbol{f}_t$；
        - **双代理门控评估**：若 $\mathrm{ResNet}(\boldsymbol{p}_{t+1}) = \text{Class 0}$，直接跳过 PFF 推理并赋予低奖励（任务 1 置 $0$，任务 2 置 $-30$）；否则送入 $\mathrm{PFF}(P_{t+1}, d_{t+1}, \boldsymbol{p}_{t+1}, \boldsymbol{z}_{m_{t+1}})$ 预测 501 点反射谱，计算奖励 $R_t$ 并视情况刷新 $(\boldsymbol{p}_{\mathrm{best}, i}, \boldsymbol{g}_{\mathrm{best}})$ 与最优结构快照；
        - 将 $(\boldsymbol{s}_t, a_t, \log\pi_{\theta_{i,\mathrm{old}}}, R_t, \boldsymbol{s}_{t+1})$ 存入 $\mathcal{D}_i$。
      - 在 $\mathcal{D}_i$ 上计算优势估计 $\hat{A}_t$，按式 (14) 执行多轮小批量梯度下降更新 $(\theta_i, \phi_i)$。
   3. **外层权重空间 PSO 协同牵引**（对 $i = 1 \dots 5$）：
      - 展平策略权重 $\boldsymbol{x}_i \leftarrow \mathrm{vec}(\theta_i)$，采样 $r_1, r_2 \sim \mathcal{U}(0,1)$；
      - 按式 (17)–(18) 更新 $\boldsymbol{v}_i \leftarrow w(u)\boldsymbol{v}_i + c_1 r_1(\boldsymbol{p}_{\mathrm{best},i} - \boldsymbol{x}_i) + c_2 r_2(\boldsymbol{g}_{\mathrm{best}} - \boldsymbol{x}_i)$，并重新折叠加载权重 $\theta_i \leftarrow \mathrm{unvec}(\boldsymbol{x}_i + \boldsymbol{v}_i)$。
3. **独立全波终验**：将全局最优结构 $(m^*, d^*, P^*, \boldsymbol{p}^*)$ 导入 CST Microwave Studio 核验三维全波反射损耗谱与电磁场分布。
:::

### 7.2 微缩手算数值推演：三分支似然、异或翻转、双代理奖励与权重空间 PSO

以任务 1 为例，手算智能体 1 的一次完整交互与跨粒子同步，直观核对各公式的数值流转：

1. **步骤一：28 维输入状态 $\boldsymbol{s}_t$、三分支采样与联合对数概率计算**
   - 设厚度范围 $[1.00, 1.30]\,\mathrm{mm}$、周期范围 $[0.30, 0.90]\,\mathrm{mm}$。当前状态取 $d_t = 1.15\,\mathrm{mm}$（$\tilde{d}_t = 0.50$），$P_t = 0.60\,\mathrm{mm}$（$\tilde{P}_t = 0.50$），材料为第 2 号 `GF`（$\tilde{m}_t = 2/8 = 0.25$），当前 $5\times 5$ 图案 $\boldsymbol{p}_t$ 含 11 个金属像素（前 4 位记为 $[1, 0, 1, 1, \dots]$，其余 21 位不变）。
   - **分支一（高斯绝对值采样）**：Actor 输出 $\boldsymbol{\mu} = [0.90, 0.95]^\top$，$\boldsymbol{\sigma} = [0.10, 0.10]^\top$（$\ln\sigma_j = -2.3026$）。采样得归一化绝对值 $\tilde{\boldsymbol{a}}_t^{\mathrm{cont}} = [1.00, 1.00]^\top$，映射回物理上界 $d_{t+1} = 1.30\,\mathrm{mm},\; P_{t+1} = 0.90\,\mathrm{mm}$。代入式 (9)：

$$
\log\pi^{\mathrm{cont}} = -\frac{1}{2}\left[\frac{(1.00-0.90)^2}{0.10^2} + \frac{(1.00-0.95)^2}{0.10^2} + 4(-2.3026) + 2\ln(2\pi)\right] = -\frac{1}{2}[1.00 + 0.25 - 9.210 + 3.676] = +2.142.
$$

   - **分支二（9 类材料采样）**：Softmax 输出中第 5 号材料（`M2`）概率为 $p_{\mathrm{mat}, 5} = 0.45$。采样抽中 $a_t^{\mathrm{mat}} = 5$，由式 (10) 得 $\log\pi^{\mathrm{mat}} = \ln(0.45) = -0.799$。
   - **分支三（25 维伯努利异或翻转）**：设前 4 位翻转概率为 $[0.05, 0.80, 0.02, 0.03]$，其余 21 位为 $0.01$；采样得翻转掩码 $\boldsymbol{f}_t = [0, 1, 0, 0,\; 0,\dots,0]$（仅第 2 位翻转）。按式 (11) 执行逐位异或：

$$
\boldsymbol{p}_{t+1} = [1\oplus 0,\; 0\oplus 1,\; 1\oplus 0,\; 1\oplus 0,\; \dots] = [1, 1, 1, 1, \dots],
$$

   金属像素数增至 $12$（覆盖率 $C_{\mathrm{pt}} = 12/25 = 0.48$），保留原有 11 位骨架的同时微调第 2 位边缘像素。由式 (12) 得 $\log\pi^{\mathrm{bit}} = \ln(0.95) + \ln(0.80) + \ln(0.98) + \ln(0.97) + 21\ln(0.99) = -0.536$。
   - **总联合对数似然（式 13）**：三项相加得 $\log\pi_{\theta_{\mathrm{old}}}(a_t\mid\boldsymbol{s}_t) = 2.142 - 0.799 - 0.536 = +0.807$。

2. **步骤二：ResNet 门控放行与复合奖励计算**
   将新图案 $\boldsymbol{p}_{t+1}$ 送入 ResNet（表 10），若输出 logits 为 $[-2.4, +3.1]$，经 Softmax 得 $P(\text{Good}) = 99.6\% > 0.5$，判定为 **Class 1 有效图案放行**。随后连同 $P=0.90,\, d=1.30$ 与 `M2` 冻结自编码潜向量送入 PFF 代理（表 8），预测 501 点反射谱，统计得 $\mathrm{EAB} = 6.32\,\mathrm{GHz}$、$RL_{\min} = -17.63\,\mathrm{dB}$。因 $C_{\mathrm{pt}} = 0.48 \ge C_{\min} = 0.40$，覆盖率惩罚项为零，代入式 (20)（与正文 Seed 6992 最高分 $8.0826$ 吻合）：

$$
R_t = 1.0 \times 6.32 - 0.1 \times (-17.63) - 30.0 \times 0 = 6.32 + 1.763 = 8.083.
$$

3. **步骤三：权重空间粒子群牵引标量微元演示**
   100 回合结束后，考察策略网络中某一代表性标量权重分量：设智能体 2 经 PPO 更新后该权重为 $x_2 = 0.12$，旧速度 $v_2 = 0.02$，个体历史最优 $p_{\mathrm{best},2} = 0.18$，智能体 1 刷新全局最优权重 $g_{\mathrm{best}} = 0.46$。取 $w = 0.6$，$c_1 = c_2 = 1.5$，$r_1 = 0.4, r_2 = 0.5$，代入式 (17)–(18)：

$$
v_2^{\mathrm{new}} = 0.6(0.02) + 1.5(0.4)(0.18 - 0.12) + 1.5(0.5)(0.46 - 0.12) = 0.012 + 0.036 + 0.255 = +0.303 \;\Longrightarrow\; x_2^{\mathrm{new}} = 0.12 + 0.303 = 0.423.
$$

   原本停留在次优材料区域的智能体 2 由此向 `M2` 高分区域权重迁移。

---

## 8. 正文与 34 页 SI 实验结果全解析

### 8.1 任务 1：单层宽带吸收电磁场热点迁移机理与训练诊断（Fig. 3，SI Figs. S16–S18）

原文 Figure 3（图 20）完整展示了单层宽带超表面吸波体的自主寻优结果与三维全波电磁场分布验证：

![图 20：原文 Figure 3（叠加红色中文算法流程批注）——单层宽带超表面吸波体的自主寻优与三维全波电磁场机理验证。（a）闭环优化流程；（b）20,000 Episodes 奖励演化；（c）最优 M2/Pt 中心对称图案及代理预测谱与 CST 全波谱对比（EAB = 6.32 GHz）；（d）最优设计参数汇总；（e）9.0 / 13.7 / 16.0 GHz 三频点电场、功率损耗密度与表面电流分布](/images/reading-notes/drl-emwa/fig20_fig3_singlelayer_fields.png)

对图 20 物理机理的两项核心分析：

1. **厚度与周期收敛至搜索窗口上界（$d=1.30\,\mathrm{mm},\, P=0.90\,\mathrm{mm}$）的物理归因**：正文第 2597 页指出，在给定薄层约束下，较大厚度增加了电磁波在损耗介质 `M2` 内的传播光程与耗散体积（符合式 (3) 罗扎诺夫厚度–带宽积分关系），而较大周期调节了单元胞的等效电感、缝隙电容与谐振波长尺度，因此该结果是薄层窗口内的物理受限极值。
2. **三特征频点（$9.0, 13.7, 16.0\,\mathrm{GHz}$）电场热点迁移揭示的宽带多模耦合机理（图 20e）**：
   - **$9.0\,\mathrm{GHz}$（低频区）**：电场相对较弱且弥散分布在整个介质层内，尚未形成强局域谐振，吸收主要源于整体波阻抗匹配与 `M2` 本征传播损耗；
   - **$13.7\,\mathrm{GHz}$（主吸收深谷）**：电场高度局域增强在 Pt 图案边缘、开口缝隙与金属/介质不连续界面处，激发强局域边缘谐振模式，驱动较强的界面极化与介电耗散；
   - **$16.0\,\mathrm{GHz}$（高频区）**：电场强热点迁移（Hotspot Migration）至超表面图案的另一组局部几何区域，激发独立的高阶局域谐振模式。多邻近局域谐振模式接力、边缘场增强与 `M2` 本征损耗共同构成了 $6.32\,\mathrm{GHz}$ 的有效吸收带宽。

关于训练收敛诊断（SI 第 VII 节，`seed = 6992`，见图 21 与图 22），原文着重讨论了一个混合动作强化学习中的常见误区：**不宜以“单回合原始采样奖励单调收敛”作为混合动作 RL 的唯一收敛判据**。在伯努利图案翻转下，翻转 25 位中的 1–2 个关键谐振桥接像素即会引起电磁谐振峰显著跳变，因此单步采样轨迹（图 21 浅蓝带）天然保持波动。策略的有效收敛由四项联合指标共同印证：
- 全局最优奖励在前 5 回合即从 $0.69$ 跃升至 $6.38$，第 719 回合达 $8.03$，第 1,924 回合达 $8.07$，第 10,483 回合达到 $8.0826$；
- 滑动标准差从前 1,000 回合的 $0.583$ 收缩至末 1,000 回合的 $0.343$；
- 总策略熵从 $17.49$ 平滑下降 $40.5\%$ 至 $10.41$（探索噪声从 $0.20$ 退火至 $0.04$，见图 22），在收敛至高分区域的同时仍保留适度图案翻转随机性用于局部微调。

![图 21：原文支撑材料 Figure S16——代表性运行（Seed 6992）在 20,000 Episodes 内的采样原始奖励波动带、滑动平均奖励、确定性策略评估奖励与全局最优奖励阶跃上升曲线](/images/reading-notes/drl-emwa/fig21_figs16_training_rewards.png)

![图 22：原文支撑材料 Figure S18——训练全程的探索–利用平滑过渡诊断。总策略熵从 17.49 稳步下降 40.5% 至 10.41（连续熵、材料熵与图案翻转熵同步衰减）](/images/reading-notes/drl-emwa/fig22_figs18_entropy_exploration.png)

### 8.2 任务 2（三层高斯目标逆向设计）与任务 3（梯度 MXene–PVA 基准复现）

**1. 任务 2：三组单峰高斯目标逆向设计结构参数汇总（正文 pp. 2599–2600，见图 23）**
- **$10\,\mathrm{GHz}$ 低频目标**：材料序列 `YSZY / M2 / M5`，三层厚度 `0.11 / 0.44 / 0.95 mm`（总厚 `1.50 mm`），周期 `0.345 mm`，$5\times 5$ 含 `13` 个金属像素（覆盖率 `52.0%`），全频带 `MAE = 1.64 dB`；
- **$12\,\mathrm{GHz}$ 中频目标**：材料序列 `M3 / GF / M4`，厚度 `0.48 / 0.88 / 0.14 mm`，周期 `0.90 mm`，`9` 个金属像素（覆盖率 `36.0%`），`MAE = 1.88 dB`；
- **$16\,\mathrm{GHz}$ 高频目标**：夹芯序列 `CFPU / GF / CFPU`，厚度 `0.55 / 0.23 / 0.72 mm`，周期 `0.90 mm`，`13` 个金属像素（覆盖率 `52.0%`），`MAE = 2.19 dB`。

原文客观指出，当前工作定位为**单峰目标谱逆向设计概念验证**；双频带或平顶宽带定制涉及更复杂的层间多模耦合，有待后续结合更丰富的材料库进一步拓展。

![图 23：原文 Figure 4（叠加红色中文算法流程批注）——面向指定单峰高斯目标吸收谱的三层超表面逆向设计验证。（a）TLT 等效折算与 PFF 联合逆向闭环流程；（b）训练奖励收敛曲线；（c）10 / 12 / 16 GHz 三条高斯目标谱（黑虚线）、代理预测谱与 CST 全波核验谱对比](/images/reading-notes/drl-emwa/fig23_fig4_multilayer_inverse.png)

**2. 任务 3：无代理纯解析环境下的物理规律自主重构（SI 第 IV 节，见图 24）**
在不输入“表层置透波层、底层置高损层”人工规则的条件下，PSO–PPO 从随机组合出发自动收敛至 **`[PVA (4.00 mm), 5M (3.56 mm), 10M (2.46 mm)]`**（总厚 `10.02 mm`）。该结果复现了原文献实验报道的由低介电向高介电递增的梯度阻抗匹配结构（中间层 `5M` 的介电常数处于表层 `PVA` 与底层 `10M` 之间），并将吸收峰值由原文献的 $-74.8\,\mathrm{dB}$ 进一步优化至 **$-79.17\,\mathrm{dB}$**（$\mathrm{EAB}=4.00\,\mathrm{GHz}$ 覆盖整个 X 波段）；同时，连续动作 PSO–PPO 收敛曲线平稳，避免了离散 DQN 的较大幅度震荡。

![图 24：原文支撑材料 Figure S11（叠加红色中文算法流程批注）——三层梯度 Ti3C2Tx MXene–PVA 吸波涂层的盲测复现与算法对比。（a）纯解析多层 TLT 环境闭环流程；（b）候选材料实测介电谱；（c）离散动作 PSO-PPO、连续动作 PSO-PPO 与传统离散 DQN 收敛对比；（d）最优梯度涂层 [PVA, 5M, 10M] 结构与 -79.17 dB 吸收响应](/images/reading-notes/drl-emwa/fig24_figs11_mxene_benchmark.png)

### 8.3 七算法消融、文献对比、三种子复现性与宽角稳定性

SI 第 VIII–XI 节从算法消融、文献对比、多随机种子复现性与斜入射稳定性四个维度进行了系统核验：

1. **七种优化策略等预算消融对比（SI 第 VIII 节，见图 25）**：在相同评估预算下，纯 PSO 仅达 $3.55$ 分、GA 仅达 $5.68$ 分、随机搜索达 $6.92$ 分；贝叶斯优化虽能达到 $8.16$ 分，但需约 $12{,}318$ 回合；本文 PSO–PPO 约 $8{,}628$ 回合即达到最优，且引入 ResNet 前置过滤器后总运行时间由 $8365\,\mathrm{s}$ 缩减 $65.8\%$ 至 $2864\,\mathrm{s}$。

![图 25：原文支撑材料 Figure S19——相同评估预算下七种优化策略消融对比。（a）总运行耗时对比（ResNet 过滤器将 PSO-PPO 耗时压缩 65.8%）；（b）最高奖励对比；（c）等回合收敛轨迹对比](/images/reading-notes/drl-emwa/fig25_figs19_ablation.png)

2. **三独立随机种子复现性与薄层文献对比（SI 第 IX–X 节，完整复现 Table S12 与 Table S13 见表 14）**：在 `Seed 6992, 1164, 8127` 三次独立运行中，尽管最终 25 位二值图案的具体像素排布与发现回合数（`10483 / 13747 / 2939`）存在差异（源于高自由度二值超表面的等效阻抗简并态），但三次运行均一致选中了基底材料 **`M2`**，一致收敛至 **`d = 1.29 ± 0.01 mm, P = 0.89 ± 0.01 mm`**，并取得 **`EAB = 6.41 ± 0.08 GHz`** 与 **`Reward = 8.11 ± 0.03`** 的稳定复现性。

**表 14：原文支撑材料 Table S13（三独立随机种子复现性统计）与 Table S12（代表性薄层吸波材料文献对比）合并复现**

| Table S13 指标 | Seed 6992 | Seed 1164 | Seed 8127 | 均值 $\pm$ 标准差 | Table S12 材料体系 | 厚度 (mm) | EAB (GHz) | $RL_{\min}$ (dB) | 来源 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 选中材料 | M2 | M2 | M2 | **全部选中 M2（3/3）** | **M2/Pt 超表面** | $1.30$ | **6.32** | $-17.63$ | **本文（仿真）** |
| 厚度 (mm) | $1.30$ | $1.28$ | $1.30$ | $1.29 \pm 0.01$ | CIP/CNTs/EP | $1.30$ | $9.28$ | $-53.36$ | Si [S2] |
| 周期 (mm) | $0.90$ | $0.88$ | $0.90$ | $0.89 \pm 0.01$ | CoZnC 中空碳 | $1.20$ | $9.60$ | $-33.60$ | Xie [S3] |
| EAB (GHz) | $6.32$ | $6.48$ | $6.44$ | **6.41 ± 0.08** | $\mathrm{Co_3O_4}$/碳布 | $1.23$ | $4.54$ | $-54.43$ | Tian [S4] |
| $RL_{\min}$ (dB) | $-17.63$ | $-16.55$ | $-16.73$ | $-16.97 \pm 0.58$ | $\mathrm{CeO_2}$-ZnO/MXene | $1.30$ | $3.81$ | $-44.80$ | Huang [S6] |
| 最高奖励 | $8.08$ | $8.13$ | $8.11$ | **8.11 ± 0.03** | 碳纤维@Co-ZIF | $1.30$ | $2.60$ | $-19.20$ | Chen [S9] |
| 发现回合 | $10{,}483$ | $13{,}747$ | $2{,}939$ | 等效简并谐振态 | Cu 分散 SiC | $1.30$ | $1.77$ | $-17.18$ | Singh [S10] |

3. **$0^\circ\text{--}90^\circ$ 斜入射极化与角度稳定性（SI 第 XI 节，见图 26）**：得益于 $5\times 5 \to 10\times 10$ 双轴镜像构成的中心对称单胞，在 CST 扫描斜入射角由 $0^\circ$ 增至较大掠射角的过程中，主吸收带稳定保持在 $11\text{--}16\,\mathrm{GHz}$，$-10\,\mathrm{dB}$ 有效吸收等值线包络在较宽入射角范围内保持连续。

![图 26：原文支撑材料 Figure S20——最优 M2/Pt 中心对称超表面吸波体在 8–18 GHz 与 0°–90° 斜入射角下的 CST 全波反射损耗热力图（红色实线为 -10 dB 有效吸收边界，蓝色虚线为 -5 dB 边界）](/images/reading-notes/drl-emwa/fig26_figs20_angular_stability.png)

---

## 9. 方法论迁移：从混合动作 PSO–PPO 到复杂光学镜头设计

复杂光学成像系统（如玻塑混合非球面镜头、折衍混合镜头或超构透镜混合系统）同样属于典型的**“连续几何 + 离散材料 + 二元结构开关”多模态强耦合优化问题**。本文及支撑材料中的多项架构设计可对应迁移至光学镜头强化学习设计任务：

1. **复用“高斯绝对值 + Softmax 分类 + 伯努利异或翻转”三分支条件独立 Actor**：
   在多片式混合镜头设计中，可在共享特征主干下设置三个条件独立动作头：（a）**连续高斯绝对值头**直接预测各面曲率 $c_j$ 与空气间隔 $d_j$ 的归一化绝对值，当某片透镜由冕牌玻璃切换为高折射率火石玻璃时，曲率可同步调整到位，缓解增量步进导致的“换材即全反射”失配问题；（b）**Softmax 分类头**从标准光学玻璃库（如 CDGM / Schott）中直接抽选离散牌号；（c）**伯努利翻转头**控制二元结构开关（如非球面高次项启用、二元衍射面 DOE 配置或厚透镜分裂开关），三项对数似然按式 (13) 求和即可直接接入 PPO-Clip 更新。
2. **引入光线追迹前置“轻量级退化光路拦截器（Ray-Failure Pre-Filter）”**：
   在镜头探索初期，大量随机曲率与间隔组合会在多视场全孔径光线追迹（或波动光学衍射 PSF 计算）中发生全内反射（TIR）、光线漏交（Missed Surface）或严重渐晕退化。借鉴本文 `Table S9` 的前置过滤思路，训练轻量级分类器提前拦截退化光路构型并赋予固定负惩罚，可显著削减无效追迹耗时。
3. **结合“渐进式多模态特征融合代理（PFF）”与“权重空间 PSO 协同”**：
   当光学评估涉及计算代价较高的宽光谱衍射 MTF 积分、杂散光分析或超构表面 RCWA 相位库耦合时，可参考 `Tables S1–S6` 按“结构几何与拓扑先融合 $\to$ 再融合材料色散曲线（1D-CNN 压缩 Sellmeier 色散谱）”构建分层代理模型；同时结合多智能体权重空间 PSO 协同更新，在多极值光学像差景观中兼顾 PPO 的局部收敛稳定性与跨构型全局跳出能力。

::: tex-amber 笔记小结
本文通过“**物理分层代理（PFF）+ 统计退化前置过滤（ResNet）+ 权重空间 PSO–PPO 混合策略优化**”三层解耦设计，较好地缓解了电磁吸波超表面联合“材料–几何–拓扑”优化中的算力瓶颈与离散–连续混合空间寻优难题。其中，将无梯度粒子群优化从破碎的物理设计空间提升至连续光滑的策略神经网络权重空间，以及依据物理耦合特性为连续尺寸采用“绝对值预测”、为高维二值图案采用“异或局部翻转”的差异化动作建模思路，对光学镜头设计等广义跨学科逆向设计任务具有直接参考价值。
:::
