---
title: "ACSAMI26：热光伏多层光学滤波器的强化学习设计（Actor-Critic + L-BFGS-B）"
titleEn: "ACS Appl. Mater. Interfaces 2026: Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design"
readingNote: true
tags: [强化学习, Actor-Critic, L-BFGS-B, 传输矩阵法, 热光伏滤波器]
categories: [强化学习交叉应用]
date: 2026-12-09
description: "Paulina V. Escobar 等（UC Davis, ACS Applied Materials & Interfaces 2026）深度阅读笔记：一维相干传输矩阵法（TMM）与硅基热光伏细平衡效率模型、理想平顶带宽极限证明、Actor-Critic 离散材料/膜厚全局搜索与 L-BFGS-B 连续膜厚精修推导、完整手算数值推演及实验结果与公差分析。"
descriptionEn: "In-depth study note on Escobar et al. (UC Davis, ACS Applied Materials & Interfaces, 2026): 1D coherent transfer matrix method (TMM) and detailed-balance TPV efficiency model, ideal top-hat bandwidth limit proof, Actor-Critic discrete material/thickness exploration with L-BFGS-B continuous refinement, worked numerical walkthrough, and tolerance analysis."
articleGPT: "本文为加州大学戴维斯分校 Jeremy N. Munday 团队发表于 ACS Applied Materials & Interfaces (2026) 的论文《Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design》的逐节逐式深度阅读笔记。笔记系统梳理了热光伏（TPV）系统的热力学原理、四组件圆柱发射体–抛物柱面镜光学架构及冷端滤波器路线，完整推导了一维相干传输矩阵法（TMM）与肖克利–奎伊瑟细平衡效率方程（原文式 1–6），证明了理想平顶滤波器的最优带宽折中规律，给出了 Actor-Critic 与 L-BFGS-B 的通用数学基础与双阶段联合优化框架（含防全反射死锁的黑体加权奖励式 7 与 4 层膜系微缩手算推演），并逐图解析了 80 层 TiO2/SiO2/Al2O3 滤波器的效率突破（无聚光 >53%、高聚光 >74%）与镀膜公差鲁棒性。"
references:
  - title: "Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design"
    author: "Paulina V. Escobar, Hang Wang, Junshan Zhang, Jeremy N. Munday"
    journal: "ACS Applied Materials & Interfaces, 2026, 18, 3705–3713"
    url: "https://doi.org/10.1021/acsami.5c17466"
---

# Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design

> *Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design*（热光伏多层光学滤波器的强化学习设计）个人学习笔记 · 发表期刊：**ACS Applied Materials & Interfaces** 2026, 18, 3705–3713（DOI: [10.1021/acsami.5c17466](https://doi.org/10.1021/acsami.5c17466)）

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *Reinforcement Learning Approach to High-Efficiency Thermophotovoltaic Filter Design* |
| **作　　者** | Paulina V. Escobar, Hang Wang, Junshan Zhang, Jeremy N. Munday\* |
| **研究机构** | University of California, Davis（加州大学戴维斯分校） |
| **发表期刊** | **ACS Applied Materials & Interfaces**, 2026, 18, 3705–3713 |
| **DOI 链接** | [10.1021/acsami.5c17466](https://doi.org/10.1021/acsami.5c17466) |

::: tex-theorem 论文核心概要
- <strong>研究问题</strong>：热光伏（TPV）系统要在常规单晶硅电池上突破肖克利–奎伊瑟极限，需在冷端设计兼具窄带近带隙高透射与 $350\text{--}3000\,\mathrm{nm}$ 超宽阻带高反射（低吸收）的多层光学滤波器；80 层 3 材 100 档膜厚的离散组合空间高达 $1.81\times 10^{184}$，传统布拉格堆叠、遗传算法（约 $5.8$ 天）与贝叶斯优化（约 $1.24$ 天）难以兼顾搜索效率与光学性能。
- <strong>核心方法</strong>：先通过细平衡参数扫描确立理想平顶目标谱（无聚光最优通带宽度 $\Delta\lambda\approx 78\,\mathrm{nm}$），再构建<strong>“一维相干 TMM 环境 + Actor-Critic 离散全局寻优 + L-BFGS-B 连续膜厚精修”</strong>两阶段框架：以透射谱 $\boldsymbol{s}_t\in[0,1]^M$ 为状态、相邻异质硬约束下的 3 类氧化物（$\mathrm{TiO_2/SiO_2/Al_2O_3}$）与 $5\text{--}500\,\mathrm{nm}$ 离散膜厚为动作、黑体能量加权三区光谱贴合度（式 7）为稠密奖励，训练后冻结最优材料序列并用 L-BFGS-B 连续微调膜厚消除阻带寄生漏光峰。
- <strong>主要结论</strong>：在约 $0.4$ 天内设计出 80 层室温氧化物滤波器（总厚 $26.5\,\mu\mathrm{m}$），搭配常规单晶硅电池在无聚光（$C=1$）、$T_e>1400\,^\circ\mathrm{C}$ 时实现超过 $50\%$ 的系统效率（$1800\,^\circ\mathrm{C}$ 达 $53.3\%$），在高聚光 $2000\,^\circ\mathrm{C}$ 下突破 $74\%$，且在 $\pm 2\text{--}\pm 15\,\mathrm{nm}$ 随机镀膜公差下保持良好稳健性。
:::

## 导读：原文逐节精读地图、研究脉络与全局符号词典

在开展交叉学科论文精读时，读者往往需要同时跨越两道门槛：一是特定应用领域的物理建模方程（本文为热辐射传热、半导体光伏物理与多层介质干涉光学），二是强化学习智能体的马尔可夫决策过程映射与神经网络训练细节。图 1 梳理了原文的五步闭环技术路线；表 1 给出了原文各章节、公式、插图及支撑材料（SI）与本笔记章节的精确对应索引；表 2 汇总了全文所有物理与强化学习符号定义，供阅读推导时随时查阅。

![图 1：热光伏多层光学滤波器“物理目标解耦 + Actor-Critic 全局探索 + L-BFGS-B 局部精修”完整研究脉络图。](/images/reading-notes/drl-tpv-filter/fig01_roadmap.png)

**表 1：原文各章节、公式、图表及支撑材料（SI）与本阅读笔记对应索引表**

| <strong>原文位置</strong> | <strong>原文标题 / 核心元素</strong> | <strong>笔记章节</strong> | <strong>本笔记深挖与补充展开的具体内容</strong> |
| :--- | :--- | :--- | :--- |
| Abstract & Section 1 (pp. 3705–3706) | Abstract, Introduction & Fig. 1 | 第 1.1–1.6 节 | 原文中英文摘要、能源与学科背景、TPV 定义/系统组成/光子回收原理、光谱调控路线与 AI/DRL 优化演进全景 |
| Section 2.1 (p. 3706) | Spectral Calculations (Fig. S1) | 第 2.1 节 | 一维相干 TMM 电磁场边界条件推导、求解流程图及 $\mathrm{TiO_2/SiO_2/Al_2O_3}$ 室温双选材准则 |
| Section 2.2 (pp. 3706–3707) | Detailed Balance Method (Eqs. 1–5) | 第 2.2 节 | 辐射/非辐射复合、普朗克通量变换、圆柱发射体几何因子推导、MPP 求解与式 (1)–(5) |
| Section 2.3 (p. 3707) | Figure of Merit (Eq. 6) | 第 2.3 节 | 品质因数 $\mathrm{FOM}=P_{\mathrm{cell}}/P_{\mathrm{in}}$ 定义与光学/电学理想化理论上限边界 |
| Section 3.1 (pp. 3707–3708) | Ideal Filter Design (Fig. 2a–e) | 第 3.1 节 | 证明 $\mathrm{FOM}=V^*\cdot J^*$，推导带宽对 $J^*$ 与 $V^*$ 的反向单调性及聚光比对数缩窄效应 |
| Section 3.2 前半 (pp. 3708–3709) | DRL Framework & Eq. (7), Fig. 3 | 第 3.2–6.2 节 | GA/BO/DRL 耗时对比 [39]、Actor-Critic 与 L-BFGS-B 全推导、式 (7) 防死锁证明、4 层手算推演 |
| Section 3.2 后半 (pp. 3709–3711) | Figs. 4a–e, 5a–d, 6a–c | 第 7.1–7.3 节 | 30/50/80 层训练曲线、微调前后寄生峰对比、26.5 $\mu$m 膜厚剖析、20 种子公差与聚光饱和分析 |
| Section 3.3 & 4 (p. 3711) | Future Refinements & Conclusions | 第 7.3 节 | 4 项物理理想化假设边界、76% 黑体覆盖与背反射镜机制 |

**表 2：全篇核心物理常量、光学参数与强化学习符号速查词典**

| <strong>符号</strong> | <strong>单位 / 类型</strong> | <strong>物理或算法精确定义（含原文典型取值）</strong> |
| :--- | :--- | :--- |
| $q,\, k_b,\, h,\, c$ | SI 基本常数 | 元电荷 $1.602\times 10^{-19}\,\mathrm{C}$、玻尔兹曼常数 $1.381\times 10^{-23}\,\mathrm{J/K}$、普朗克常数、真空光速 |
| $T_e,\, T_c$ | $\mathrm{K}$ 或 $^\circ\mathrm{C}$ | 高温热发射体温度（实验考察 $1200\text{--}2000\,^\circ\mathrm{C}$）与硅光伏电池工作温度（室温 $\sim 300\,\mathrm{K}$） |
| $E_g,\, \lambda_g$ | $\mathrm{eV},\, \mathrm{nm}$ | 单晶硅（Si）室温禁带宽度 $E_g \approx 1.10\,\mathrm{eV}$，对应截止波长 $\lambda_g = hc/E_g = 1127\,\mathrm{nm}$ |
| $\lambda_{\min},\, \Delta\lambda$ | $\mathrm{nm}$ | 理想平顶滤波器短波截止边（扫描 $327\text{--}1127\,\mathrm{nm}$）与透射通带宽度 $\Delta\lambda = \lambda_g - \lambda_{\min}$ |
| $R,\, h_{\mathrm{emit}},\, A_{\mathrm{cell}}$ | $\mathrm{m},\, \mathrm{m}^2$ | 圆柱形热发射体的底面半径 $R$、轴向长度 $h$（原文记作 $h$）以及光伏电池受光面积 $A_{\mathrm{cell}}$ |
| $C$ | 无量纲连续值 | 光学聚光因子，取值范围 $[1, 46{,}000]$（$C=1$ 无聚光，$C=46{,}000$ 对应热力学全聚光极限） |
| $\tilde{n}_j(\lambda) = n_j + i k_j$ | 无量纲复数 | 第 $j$ 层薄膜在波长 $\lambda$ 处的室温复折射率，$n_j$ 为折射率实部，$k_j$ 为消光系数（表征本征吸收） |
| $\mathcal{T}(\lambda),\, \mathcal{R}(\lambda),\, \mathcal{A}(\lambda)$ | $[0,1]$ 无量纲 | TMM 算得的能量透射率、反射率与寄生吸收率，恒满足能量守恒 $\mathcal{T}+\mathcal{R}+\mathcal{A}=1$ |
| $F(T, E)$ | $\mathrm{m^{-2}s^{-1}sr^{-1}J^{-1}}$ | 温度 $T$ 黑体在光子能量 $E$ 处的单位面积、单位时间、单位立体角、单位能量光谱光子通量 |
| $I_L,\, I_0,\, J_t(V)$ | $\mathrm{A},\, \mathrm{A/m^2}$ | 光生电流 $I_L$、辐射复合暗电流 $I_0$ 以及工作电压 $V$ 下的电池净输出电流密度 $J_t$（原文式 1–3） |
| $J_{sc},\, V_{oc},\, FF$ | $\mathrm{A/m^2},\, \mathrm{V},\, -$ | 短路电流密度、开路电压与填充因子；最大功率点满足 $P_{\mathrm{cell}} = J_m V_m = J_{sc} V_{oc} FF$（式 4） |
| $P_{\mathrm{in}},\, \mathrm{FOM}$ | $\mathrm{W/m^2},\, [0,1]$ | 计入光子回收后的净输入热功率密度（透射+滤波器吸收，式 5）与系统效率品质因数 $\mathrm{FOM}=P_{\mathrm{cell}}/P_{\mathrm{in}}$ |
| $V^*,\, J^*$ | 无量纲因子 | 归一化开路电压 $V^* = q V_{oc}/E_g$ 与归一化电流因子 $J^* = E_g FF I_{sc}/(q P_{\mathrm{in}})$，满足 $\mathrm{FOM}=V^* J^*$ |
| $N,\, m_j,\, d_j$ | 整数、类别、$\mathrm{nm}$ | 滤波器总层数（$30\text{--}90$）、第 $j$ 层材料类别与厚度（DRL 阶段 $5\,\mathrm{nm}$ 步长，微调阶段连续实数） |
| $(a, b, c)$ | 正实数权重 | 原文式 (7) 中短波 Zone I、通带 Zone II、长波 Zone III 按黑体辐射能量占比设定的误差权重 |
| $\boldsymbol{s}_t,\, a_t,\, R_t,\, \delta_t$ | RL 核心张量 | 第 $t$ 步透射谱状态向量、薄膜配置动作、式 (7) 即时奖励 $\in[0,1]$ 及单步 TD 误差 $\delta_t$ |
| $\pi_\theta(a\lvert s),\, V_\phi(s)$ | 神经网络函数 | 参数为 $\theta$ 的 Actor 策略网络输出分布与参数为 $\phi$ 的 Critic 状态价值估计网络 |

---

## 1. 论文完整摘要、学科背景与热光伏系统原理解析

### 1.1 论文完整摘要

::: math-deriv 原文完整摘要（Original Abstract，正文 p. 3705）

<strong>ABSTRACT:</strong> Thermophotovoltaic (TPV) systems offer a promising route to convert thermal radiation into electricity with high efficiency, particularly when waste heat or high-temperature sources are available. A key challenge in TPV system design is to match the optical spectrum of the source to the absorption spectrum of the photovoltaic (PV) cell. While spectral control can be achieved through engineered emitters or optical filters, the design of high-performance, multilayer filters is a complex optimization problem due to the large parameter space and fabrication constraints. Here, we introduce a deep reinforcement learning (DRL) framework to design multilayer optical filters that selectively transmit a narrowband of above-bandgap photons, while reflecting sub-bandgap and excessively high-energy photons back to the emitter. Our DRL-based approach integrates transfer matrix method simulations with a customized reward function and the detailed balance model to maximize the system's power conversion efficiency. We demonstrate filters that closely approximate ideal spectral profiles and predict TPV efficiencies exceeding 50% for silicon PV cells and emitter temperatures below 1500 $^\circ$C. This method provides a scalable, data-driven pathway for designing advanced optical components in next-generation energy conversion systems.

<strong>KEYWORDS:</strong> thermophotovoltaics, optical filters, transfer matrix method, machine learning, deep reinforcement learning
:::

::: tex-amber 摘要完整中文译文
热光伏（Thermophotovoltaic, TPV）系统提供了一条将热辐射高效转化为电能的极具前景的技术路径，在具备工业废热或高温热源的场景下优势尤为突出。热光伏系统设计的核心挑战在于如何使热源的辐射光谱与光伏（PV）电池的吸收光谱相匹配。尽管光谱调控可以通过工程化选择性发射体或光学滤波器加以实现，但由于参数空间极其庞大且受制于制造工艺约束，高性能多层光学滤波器的设计是一项极具挑战性的复杂优化问题。本文提出了一种深度强化学习（DRL）框架，用于设计能够选择性透射窄带超带隙光子、同时将亚带隙光子及能量过高的短波光子反射回发射体的多层光学滤波器。该 DRL 方法将传输矩阵法（TMM）光学仿真、定制物理奖励函数与细平衡理论模型深度融合，以最大化系统的光电转换效率。研究表明，该方法设计出的滤波器能够高度逼近理想光谱轮廓，在发射体温度低于 $1500\,^\circ\mathrm{C}$ 的条件下搭配单晶硅光伏电池即可实现超过 $50\%$ 的预测热光伏转换效率。这一方法为下一代能量转换系统中的先进光学元件设计提供了一条可扩展的数据驱动路径。
:::

### 1.2 研究的学科背景与能源需求驱动（对应原文第 1 节第 1 段）

该研究交叉融合了<strong>工程热物理（高温热辐射传热）</strong>、<strong>半导体光电子学（光伏器件物理）</strong>、<strong>薄膜干涉光学（多层介质光学）</strong>与<strong>人工智能（深度强化学习逆向设计）</strong>四个领域，聚焦高温热能高效发电与工业余热回收问题。原文第 1 节开篇从宏观能源与算力基础设施发展趋势出发，归纳了推动热光伏（TPV）研究的三方面现实背景：
1. <strong>全球能源需求增长与工业废热损失（文献 [1, 2]）</strong>：随着全球一次能源消费持续上升，能源转换过程中有相当大比例的能量未能转化为有效功，而是以中高温<strong>工业废热（Waste Heat）</strong>的形式散失至环境。将钢铁、玻璃、化工等高耗能行业产生的高温余热高效回收并转化为电能，对于提高综合能源利用效率及降低碳排放具有重要意义。
2. <strong>数据中心等高能耗设施的电力与冷却需求（文献 [3]）</strong>：随着数据中心及人工智能算力等高能耗技术设施的快速扩张，其不仅带来持续增加的电力消耗，还需要大量额外电能用于设备散热与冷却（Cooling）。因此，亟需能够回收并再利用热能的固态能量转换技术。
3. <strong>传统太阳光伏（Solar PV）的固定光谱限制与理论效率上限（文献 [4, 34, 44]）</strong>：传统太阳能光伏直接接收来自太阳的宽带辐射，但太阳表面等效温度固定在约 $5800\,\mathrm{K}$，其发射光谱无法人为调控，未被电池有效吸收的光子也无法返回热源。受该热力学边界限制，传统单结太阳能电池存在<strong>肖克利–奎伊瑟（Shockley–Queisser, SQ）理论效率极限（约 $33\%$）</strong>，当前先进的单晶硅异质结太阳能电池实验室最高实测效率约为 $26.81\%$（文献 [44]）。

### 1.3 热光伏（TPV）器件的定义及其与传统太阳光伏的本质区别

<strong>热光伏（Thermophotovoltaics, TPV）器件</strong>是一种<strong>基于光伏效应、将局部高温热源产生的热辐射光子直接转化为电能的固态能量转换装置</strong>。尽管其核心光电转换元件与传统太阳能光伏（Solar PV）同为半导体光伏电池（如常规单晶硅 PV 电池），但两者在辐射源特性、空间光学耦合方式及热力学边界条件上存在根本区别。

传统太阳能电池属于被动接收固定太阳宽谱辐射的开放系统；而热光伏系统将人工高温热源置于电池近场，构建起封闭或半封闭的辐射交换腔体，从而允许对入射光谱实施主动调控。由于无机械运动部件，TPV 器件兼具静音运行、高功率密度与多热源适应性：只要能够将发射体加热至 $1200\text{--}2000\,^\circ\mathrm{C}$，即可兼容<strong>工业高温废热、燃料燃烧器、核放射性同位素热源、聚光太阳能（Solar TPV）以及高温热储能系统</strong>等多种一次热源。表 3 从六个维度对比了传统太阳光伏与热光伏器件的主要物理机制与工程特征。

**表 3：传统太阳光伏（Solar PV）与热光伏（TPV）器件的核心物理机制与工程特征对比**

| <strong>对比维度</strong> | <strong>传统太阳光伏（Solar PV）</strong> | <strong>热光伏器件（Thermophotovoltaics, TPV）</strong> |
| :--- | :--- | :--- |
| <strong>辐射源与温度</strong> | 太阳（日地距离约 $1.5\times 10^8\,\mathrm{km}$），等效表面温度固定约 $5800\,\mathrm{K}$，辐射峰值位于可见光（$\sim 500\,\mathrm{nm}$） | 局部近距离高温热发射体（典型温度 $1200\text{--}2000\,^\circ\mathrm{C}$，即 $1473\text{--}2273\,\mathrm{K}$），辐射峰值位于近红外（$1.28\text{--}1.97\,\mu\mathrm{m}$） |
| <strong>热源多样性与运行时间</strong> | 仅依赖自然太阳光照，受昼夜交替、气象与地理条件制约，输出具有间歇性 | 兼容工业废热、燃气燃烧、核热源、聚光太阳能与高温热储能，可实现全天候连续稳定供电 |
| <strong>光谱可控性</strong> | 太阳发射光谱不可调控，电池被动接收宽带入射光 | <strong>支持主动光谱工程（Spectral Engineering）</strong>，可通过工程化发射体或光学滤波器使入射光谱与电池吸收带隙匹配 |
| <strong>非有效光子的去向（开放 vs 封闭）</strong> | <strong>开放单向系统</strong>：未被吸收的长波红外光子及反射的短波光子均散失至外部环境或转化为电池热损耗 | <strong>封闭双向回收系统</strong>：借助高反射滤波器将非有效光子反射回发射体重新吸收，实现<strong>光子回收（Spectral Recycling）</strong> |
| <strong>理论转换效率上限</strong> | 单结电池受肖克利–奎伊瑟（SQ）宽谱极限约束，最高约 <strong>$33\%$</strong>（单晶硅实测纪录 $26.81\%$ [44]） | 可超越宽谱单结极限：该文搭配单晶硅电池在无聚光下预测效率超 <strong>$50\%\text{--}53\%$</strong>，高聚光下超 <strong>$74\%$</strong>（近单色极限可达 $>80\%$） |
| <strong>核心设计挑战</strong> | 提升半导体材料载流子寿命、表面钝化质量及多结叠层工艺 | 平衡<strong>高温热稳定性</strong>与<strong>超宽波段陡峭光谱匹配</strong>（既需高透射近带隙光子，又需宽带高反射回收双侧非有效光子） |

### 1.4 热光伏系统的物理组成、实际构型与串联工作流程

为同时厘清热光伏系统的普适物理模型与该文后续数学推导（一维正入射 TMM 及圆柱聚光细平衡方程）所对应的具体几何光路，本节将<strong>通用热光伏系统的“概念三组件”</strong>与<strong>原文实际建模采用的“四组件光学构型”</strong>分别阐述，并给出相应的组件串联工作流程图。

#### 1.4.1 通用热光伏系统的“概念三组件”组成与基础工作流程（对应原论文 Figure 1）

从物理功能划分，任何过滤型热光伏（TPV）系统在概念层面均由<strong>三大核心组件</strong>串联组成（见原论文 Figure 1a，图 2）：

1. <strong>组件一：高温热发射体（Thermal Emitter，由外部热源加热）</strong>。位于系统最上游，吸收聚光太阳能、燃料燃烧、核辐射或工业余热等外部一次热源能量（图 2a 左侧图标示意），在 $1200\text{--}2000\,^\circ\mathrm{C}$ 高温下向外发射连续宽谱热辐射光子。
2. <strong>组件二：光学滤波器（Optical Filter）</strong>。独立置于发射体与光伏电池之间，承担<strong>光谱选择性分选</strong>功能。它利用多层薄膜光学干涉效应按波长对宽谱热辐射进行分离：高透射（$\mathcal{T}\to 1$）紧贴电池带隙短波侧的有效光子（区域 II），同时高反射（$\mathcal{R}\to 1$）能量过高的短波光子（区域 I）与能量低于带隙的长波光子（区域 III）使其返回发射体。
3. <strong>组件三：光伏电池与外部电路负载（PV Cell & Electrical Load）</strong>。位于系统下游冷端（室温 $T_c \approx 300\,\mathrm{K}$），接收穿过滤波器的近带隙光子，经半导体 PN 结光电效应产生光生载流子，向外电路负载输出直流电功率 $P_{\mathrm{cell}}$（图 2a 右侧灯泡示意）。

![图 2：原论文 Figure 1：通用过滤型热光伏（TPV）概念三组件与三区光谱划分。（a）概念三组件示意图：左侧高温热源加热发射体（Emitter）产生宽谱热辐射，中间光学滤波器（Filter）仅透射绿色的近带隙有效光子进入右侧硅光伏电池（PV cell）发电，同时将橙色非有效光子反射回发射体；（b）归一化黑体辐射功率密度谱（黑实线）与理想平顶滤波特性：区域 I 全反射、区域 II（Δλ = λ_g - λ_{min}）全透射、区域 III（λ > λ_g = 1127 nm）全反射。](/images/reading-notes/drl-tpv-filter/fig02_fig1_tpv_system_zones.png)

将上述三大概念组件按能量转换次序串联，即可得到通用过滤型热光伏系统的<strong>基础闭环工作流程图</strong>（图 3）。系统并非简单的单向链路，而是由<strong>“热源 $\to$ 发射体 $\to$ 滤波器 $\to$ 光伏电池 $\to$ 负载”的正向发电主链</strong>与<strong>“滤波器 $\to$ 发射体”的负反馈光子回收回路</strong>共同构成。

![图 3：通用过滤型热光伏系统“概念三组件”串联工作流程图：展示热能经发射体转化为宽谱辐射、经滤波器光谱分选（正向区域 II 透射发电、逆向区域 I+III 反射热回收）直至驱动外部负载的完整能量流动。](/images/reading-notes/drl-tpv-filter/fig03_concept_workflow.png)

#### 1.4.2 原文实际建模与实验构型：四组件闭环架构与完整工作流程（对应原论文 Figure 5a & 第 2 节）

在明确概念三组件的基础上，进一步考察原文的工程建模方案：<strong>为何该研究在实际物理建模与系统构型中未直接采用 Figure 1(a) 的简化三组件，而是引入了第四个光学组件？</strong> 原因在于概念模型略去了三维辐射的几何光学约束：宏观高温发射体向全空间（$360^\circ$）漫射发光，若将平面多层滤波器直接置于其前方，不仅大量斜向辐射光线会从侧面逸出，而且大角度斜入射会导致多层干涉膜的通带发生蓝移与偏振分裂，同时滤波器反射的非有效光子亦难以准确原路返回发射体表面。

因此，原文在第 2.2 节与 <strong>Figure 5(a)</strong>（见图 4）中构建了一套<strong>“四组件闭环光学构型”</strong>，在发射体与滤波器之间引入<strong>抛物柱面准直/聚光反射镜</strong>作为光学耦合元件：

1. <strong>实际组件一：细长圆柱形高温发射体（Cylindrical / Wire Emitter）</strong>。采用热化学性质稳定的体块黑体/灰体材料制成半径为 $R$、长度为 $h$ 的细长圆柱（或线状发射体），工作温度 $T_e = 1200\text{--}2000\,^\circ\mathrm{C}$，架设在抛物柱面反射镜的焦线上，避免了表面微纳结构在高温下的热失稳风险。
2. <strong>实际组件二：抛物柱面准直/聚光反射镜（Parabolic Cylindrical Mirror，新增光学耦合元件）</strong>。包覆于圆柱发射体上方，承担三项核心光学功能：（i）<strong>全周收集</strong>圆柱发射体向四周 $360^\circ$ 发射的普朗克黑体辐射；（ii）利用抛物面反射几何特性，将焦线发出的发散光线<strong>准直为垂直正入射（Normal Incidence）平行光束</strong>入射至平面滤波器，从而满足一维相干传输矩阵法（TMM）正入射假设；（iii）通过调节圆柱发射体尺寸与抛物面孔径改变光学聚光比 $C \in [1, 46{,}000]$，并在回程中将滤波器垂直反射的非有效光束<strong>沿原光路重新聚焦回圆柱发射体表面</strong>。
3. <strong>实际组件三：冷端室温非周期多层全介质滤波器（Room-Temperature Multilayer Filter，原文优化对象）</strong>。水平置于抛物柱面镜开口正下方，与高温发射体空间隔离，由 $30\text{--}90$ 层（最优方案为 $80$ 层，总厚度 $26.5\,\mu\mathrm{m}$）透明氧化物 $\mathrm{TiO_2/SiO_2/Al_2O_3}$ 非周期交替堆叠而成。由于所选材料在 $350\text{--}3000\,\mathrm{nm}$ 波段内本征吸收极低且与高温源隔离，滤波器可长期工作于<strong>室温（$\sim 300\,\mathrm{K}$）</strong>附近。
4. <strong>实际组件四：室温单晶硅光伏电池（Si PV Cell，可选配背反射镜）</strong>。平行置于滤波器下方，受光面积为 $A_{\mathrm{cell}}$，工作温度 $T_c \approx 300\,\mathrm{K}$，禁带宽度 $E_g \approx 1.10\,\mathrm{eV}$（截止波长 $\lambda_g = 1127\,\mathrm{nm}$）。原文第 3.3 节补充指出，在实际器件中可在硅电池背面增设<strong>金属背反射镜（Back Reflector）</strong>，将超出滤波器设计波段（$>3000\,\mathrm{nm}$）且穿透硅片的更长波红外光子一并反射回发射体，进一步减少长波辐射损失。

![图 4：原论文 Figure 5(a) 与光学构型拆解：原文实际建模采用的“圆柱发射体 + 抛物柱面准直聚光镜 + 冷端多层滤波器 + 硅光伏电池”四组件闭环实验光学架构。](/images/reading-notes/drl-tpv-filter/fig04_fig5a_tpv_config.png)

图 5 将原文实际模型的四大物理组件与底层光学/电学建模环节串联为<strong>端到端闭环工作流程图</strong>，明确展示光线在系统中的往返路径及各组件与第 2 节物理方程的对应关系：

![图 5：原文实际四组件热光伏模型（对应原论文 Figure 5a）端到端光学–电学闭环工作流程图：串联呈现辐射发射、抛物面镜准直聚光、TMM 滤波分选、反射光原路二次聚焦回收以及硅电池细平衡发电输出的全过程。](/images/reading-notes/drl-tpv-filter/fig05_actual_workflow.png)

### 1.5 热光伏系统的工作原理：黑体光谱、半导体能带与光子回收机制

在明确系统组成后，需进一步厘清其物理工作机理，特别是<strong>单晶硅电池在宽谱太阳光照下的理论效率上限约为 $33\%$，而在热光伏系统中预测转换效率为何能够超过 $50\%$ 甚至 $74\%$</strong>。这一效率提升由以下三项基本物理规律共同决定：

#### 1.5.1 步骤一：高温热发射体的宽谱普朗克黑体辐射（文献 [5]）

根据普朗克黑体辐射定律，处于热力学温度 $T_e$ 的理想发射体向外辐射连续宽谱电磁波（图 2b 黑实线），而非单色辐射。由维恩位移定律 $\lambda_{\mathrm{peak}} \approx \frac{2898\,\mu\mathrm{m\cdot K}}{T_e}$ 可得：当发射体工作温度为 $1200\text{--}2000\,^\circ\mathrm{C}$（即 $1473\text{--}2273\,\mathrm{K}$）时，其辐射功率密度峰值位于 <strong>$1.28\text{--}1.97\,\mu\mathrm{m}$ 近红外波段</strong>，且能量分布在宽广的光谱区间内（原文第 3.3 节指出，在 $1800\,^\circ\mathrm{C}$ 下 $350\text{--}3000\,\mathrm{nm}$ 波段约占总黑体辐射功率的 $76\%$，其余约 $24\%$ 分布于更长红外波段）。

#### 1.5.2 步骤二：单晶硅禁带约束下的三区光谱能量分配（结合图 2b 与图 6）

当上述宽谱光子入射至单晶硅（Si）光伏电池时，硅材料固有的室温禁带宽度 $E_g \approx 1.10\,\mathrm{eV}$（对应吸收截止波长 $\lambda_g = \frac{hc}{E_g} = 1127\,\mathrm{nm}$）将入射光谱划分为物理行为截然不同的三个区域（见图 2b 及图 6a）：

- <strong>区域 III（$\lambda > \lambda_g = 1127\,\mathrm{nm}$，光子能量 $E < E_g$，亚带隙不吸收区）</strong>：该波段长波红外光子的能量低于硅禁带宽度，无法将价带电子激发至导带，内量子效率为 $0$，不产生光生电流。然而在 $1200\text{--}2000\,^\circ\mathrm{C}$ 下，黑体辐射的相当大比例能量恰位于该亚带隙波段。若这部分光子进入电池并被背电极或衬底寄生吸收，将全部转化为热能导致电池工作温度 $T_c$ 升高；依据理想二极管方程，暗饱和电流 $I_0$ 随 $T_c$ 呈指数级增大，进而显著降低开路电压 $V_{oc}$。因此，区域 III 光子<strong>需以接近 $100\%$ 的反射率拦截并反射回发射体</strong>。
- <strong>区域 I（$350\,\mathrm{nm} \le \lambda < \lambda_{\min}$，光子能量 $E \gg E_g$，超带隙热化损耗区）</strong>：短波高能光子虽能激发一对电子–空穴对，但电子跃迁至导带高能级后，会在皮秒量级（$\sim 10^{-12}\,\mathrm{s}$）内通过发射晶格声子（Phonon）快速弛豫至导带底，<strong>超出禁带的多余能量 $(E - E_g)$ 全部以热化损耗形式转化为晶格热量</strong>。以 $\lambda = 450\,\mathrm{nm}$ 的蓝光光子为例，其光子能量为 $E = 2.76\,\mathrm{eV}$，仅有 $1.10\,\mathrm{eV}$ 可用于光伏输出，高达 $\frac{2.76 - 1.10}{2.76} = \mathbf{60.1\%}$ 的能量转化为电池内部热损耗。因此，区域 I 光子的单光子光电转换效率较低，同样需通过高反射加以抑制。
- <strong>区域 II（$\lambda_{\min} \le \lambda \le \lambda_g = 1127\,\mathrm{nm}$，光子能量 $E$ 略高于 $E_g$，近带隙高效转换通带）</strong>：该窄波段光子能量既高于硅禁带宽度、可高效率产生电子–空穴对，又使热化损耗比例 $(E - E_g)/E$ 保持在较低水平（例如 $\lambda = 1050\,\mathrm{nm}$ 处 $E = 1.18\,\mathrm{eV}$，热化损耗仅约 $6.8\%$）。因此，区域 II 是<strong>唯一应当高透射进入硅电池的有效发电窗口</strong>。

#### 1.5.3 步骤三：超越 SQ 极限的热力学机制——封闭腔体光子回收（Spectral Recycling）

基于上述三区能量分配，热光伏系统得以突破传统单结太阳能电池约 $33\%$ SQ 理论上限的根本物理原因在于封闭腔体内的<strong>光子回收机制</strong>（图 6b）：

> <strong>在开放的传统太阳能电池系统中，反射短波高能光子意味着该部分入射太阳能永久损失，会直接降低总输出功率；而在封闭热光伏（TPV）系统中，被滤波器反射（反射率 $\mathcal{R}(\lambda)$）的短波（区域 I）与长波（区域 III）光子并不构成净能量损耗。</strong>

设多层滤波器在波长 $\lambda$ 处的能量透射率、反射率与本征吸收率分别为 $\mathcal{T}(\lambda)$、$\mathcal{R}(\lambda)$ 与 $\mathcal{A}(\lambda)$，由能量守恒恒满足 $\mathcal{T}(\lambda) + \mathcal{R}(\lambda) + \mathcal{A}(\lambda) = 1$。在封闭 TPV 光学腔体中，被滤波器反射的辐射功率 $P_{\mathrm{reflected}}$ 返回高温发射体表面并被重新吸收，用以维持发射体温度 $T_e$（相应减少外部热源所需补充的净热输入），随后发射体再依据普朗克分布重新发射宽谱辐射。从稳态能量平衡视角看，非有效波段的辐射能量经反射重吸收与再辐射循环，持续向区域 II 近带隙有效波段转移。

因此，系统的净输入热功率仅由离开热源腔体的透射功率与滤波器自身寄生吸收功率两项构成：

$$
P_{\mathrm{in}} = P_{\mathrm{transmitted}} + P_{\mathrm{absorbed}} \quad \text{（不含反射回热源的 } P_{\mathrm{reflected}}\text{）}, \qquad
    \mathrm{FOM} = \frac{P_{\mathrm{cell}}}{P_{\mathrm{in}}}.
$$

当滤波器在区域 II 满足 $\mathcal{T}\to 1$、在区域 I 与区域 III 满足 $\mathcal{R}\to 1$，且全波段保持寄生吸收 $\mathcal{A}\to 0$ 时，净消耗的热能高度集中于紧贴带隙的有效光子波段，从而使单晶硅光伏电池的理论转换效率由太阳宽谱下的 $\sim 33\%$ 提升至 $50\%$ 以上（高聚光条件下可达 $74\%$ 以上）。

![图 6：热光伏系统物理工作机理示意：（a）单晶硅禁带宽度（E_g=1.10 eV）决定的三区光子跃迁过程与能量分配；（b）封闭热光伏系统中由冷端滤波器实现的光子回收（Spectral Recycling）能量闭环与净效率平衡关系。](/images/reading-notes/drl-tpv-filter/fig06_band_mechanism.png)

### 1.6 热光伏性能提升手段综述：光谱调控路线、系统协同与优化方法演进（对应原文第 1 节第 2–5 段）

围绕提高热光伏系统光电转换效率（$\mathrm{FOM}$）的目标，现有研究主要从<strong>物理光谱调控路线</strong>、<strong>系统级热光参数协同</strong>以及<strong>滤波器优化设计方法</strong>三个层面展开。原文第 1 节对此进行了系统回顾，并明确了该研究的技术定位：

#### 1.6.1 物理层面的两大光谱匹配路线对比（对应原文第 1 节第 2 段）

实现发射体宽谱黑体辐射与光伏电池吸收带隙匹配，现有研究主要沿两条物理路线推进：

1. <strong>光谱调控路线一：工程化选择性发射体（Engineered Selective Emitters，文献 [6–13, 17–20]）</strong>。该路线从辐射源头进行光谱整形，通过对发射体开展光子学与材料结构设计——例如采用难熔金属（W、Ta、Mo 等）与耐高温陶瓷/介质构建<strong>纳米多层膜、一维/二维光子晶体、超表面或复合材料</strong>，调控发射体表面的光谱发射率 $\epsilon(\lambda)$，使其仅在略高于电池带隙 $E_g$ 的窄波段内强发射，并抑制其他波段的热辐射；部分工作还配合选用低带隙或双结 III–V 族光伏电池（如 InGaAs、GaSb 或 $\mathrm{AuCuSe_4}$ 等，文献 [17–20]）以适应高温辐射谱峰位置。

   原文指出该路线存在突出的<strong>高温热稳定性瓶颈</strong>：多数单一材料本身难以具备与光伏电池带隙相匹配的发射光谱，因而不得不将多种异质材料以多层膜、纳米结构或复合形式组合使用；此类微纳结构需长期工作于 <strong>$1300\text{--}2000\,^\circ\mathrm{C}$ 的高温环境</strong>中，剧烈的热扩散与热应力易导致<strong>材料互溶混合（Materials Mixing）、局部熔化（Melting）及热膨胀失配开裂（Cracking）</strong>（文献 [6]），致使选择性光谱性能发生不可逆退化（构型与局限见图 7）。

![图 7：热光伏光谱调控路线一：工程化选择性热发射体（Engineered Selective Emitters）的结构特征、调控原理及高温热失稳局限示意图。](/images/reading-notes/drl-tpv-filter/fig07_selective_emitter.png)

   

2. <strong>光谱调控路线二：冷端独立多层光学滤波器（Room-Temperature Multilayer Optical Filter，文献 [14–16]，原文路线）</strong>。为规避微纳光学结构在高温下的热失稳问题，第二条路线将<strong>高温热发射与光谱调控在空间上解耦</strong>：发射体采用热化学性质稳定的简单体块宽谱材料（如 SiC 或石墨），而在发射体与光伏电池之间放置独立的全介质多层干涉光学滤波器。

   该架构具有显著的工程优势：由于滤波器选用在近紫外至近红外波段本征吸收极低的透明氧化物材料（$\mathrm{TiO_2/SiO_2/Al_2O_3}$），并与高温发射体保持空间隔离，<strong>滤波器始终工作在接近室温（$\sim 300\,\mathrm{K}$）的条件下</strong>，显著放宽了高温热稳定性约束，扩大了光学材料与膜系结构的选择空间，并可直接适配低成本、工艺成熟的单晶硅光伏电池。但相应地，该路线将核心技术难点转移至<strong>多层光学膜系的逆向设计</strong>环节，必须同时平衡以下三项严苛指标（构型与设计难点见图 8）：
   - <strong>（1）窄带高光谱选择性</strong>：在紧邻硅带隙 $\lambda_g = 1127\,\mathrm{nm}$ 短波侧形成陡峭的窄通带（$\Delta\lambda \approx 78\text{--}177\,\mathrm{nm}$）；
   - <strong>（2）超宽阻带透射与吸收双抑制</strong>：在 $350\text{--}950\,\mathrm{nm}$ 短波热化区与 $1127\text{--}3000\,\mathrm{nm}$ 长波亚带隙区内同步抑制透射（高反射回收）并维持近零本征吸收；
   - <strong>（3）规模化制备工艺兼容性</strong>：须在可制造的总层数（如 $\le 80$ 层）、单层厚度范围（$5\text{--}500\,\mathrm{nm}$）及实际镀膜厚度公差约束下保持性能稳健。

![图 8：热光伏光谱调控路线二：冷端独立多层光学滤波器（原文采用路线）的空间隔离架构、室温运行优势及三项核心设计权衡示意图。](/images/reading-notes/drl-tpv-filter/fig08_cold_filter.png)

   

表 4 对上述两条物理光谱调控路线进行了横向对比，归纳了原文选择冷端滤波路线的主要工程依据。

**表 4：热光伏两大物理光谱调控路线（选择性发射体 vs 冷端独立滤波器）横向对比**

| <strong>评估维度</strong> | <strong>路线一：工程化选择性发射体（[6–13]）</strong> | <strong>路线二：冷端独立多层滤波器（[14–16]，原文）</strong> |
| :--- | :--- | :--- |
| <strong>调控物理位置</strong> | 直接制作于高温热发射体表面（从源头抑制非有效辐射） | 独立置于发射体与光伏电池之间（中间光谱分选并反射回收） |
| <strong>光学元件工作温度</strong> | <strong>高温环境（$1300\text{--}2000\,^\circ\mathrm{C}$）</strong> | <strong>接近室温（$\sim 300\,\mathrm{K}$）</strong>，与高温热源空间隔离 |
| <strong>材料选型与热稳定性</strong> | 局限于难熔金属（W/Ta）与高温陶瓷；高温长期服役易出现<strong>互溶混合、熔化与开裂</strong> | 可选用成熟透明氧化物（$\mathrm{TiO_2/SiO_2/Al_2O_3}$），无高温退化风险，设计自由度更高 |
| <strong>适配光伏电池</strong> | 常需高成本窄带隙 III–V 族电池（InGaAs、GaSb 等）或多结电池 | 可直接适配低成本成熟的<strong>单晶硅（Si）</strong>光伏电池并实现 $>50\%$ 预测效率 |
| <strong>核心工程挑战</strong> | 高温热化学失稳与器件服役寿命 | 需在 $350\text{--}3000\,\mathrm{nm}$ 超宽波段内完成数十层非周期膜系的陡峭逆向设计 |

#### 1.6.2 系统级协同性能提升手段补充

除核心的光谱匹配调控外，结合原文第 2–3 节的系统级分析，提升热光伏转换效率还涉及以下四项协同手段：
- <strong>提高热发射体工作温度 $T_e$</strong>：发射体温度由 $1300\,^\circ\mathrm{C}$ 升至 $2000\,^\circ\mathrm{C}$ 时，普朗克辐射峰向短波方向蓝移并更接近硅带隙 $1127\,\mathrm{nm}$，通带内有效光子通量显著增大，从而提高光生电流密度与开路电压 $V_{oc}$；
- <strong>引入光学聚光系统（聚光因子 $C \in [1, 46{,}000]$）</strong>：如图 4 所示的抛物柱面反射镜，提高到达电池的入射光通量密度不仅可按 $\Delta V_{oc} \propto \frac{k_b T_c}{q}\ln C$ 对数提高开路电压，还可收窄最优通带宽度，使 80 层滤波器系统的预测效率由无聚光时的 $>53\%$ 进一步提升至 $74\%$ 以上；
- <strong>加装光伏电池背反射镜（Back Reflector，文献 [16, 17, 45]）</strong>：多层氧化物滤波器主要在 $350\text{--}3000\,\mathrm{nm}$ 波段实施光谱调控；对于 $>3000\,\mathrm{nm}$ 更长波段，只要滤波器材料本身无吸收，在硅电池背面集成高反射背电极即可将穿透硅片的远红外亚带隙光子反射回发射体，进一步降低长波辐射损耗；
- <strong>提高电池外量子效率并抑制非辐射复合</strong>：降低半导体体相与界面缺陷复合，使光伏电池运行逼近热力学辐射复合极限（当前先进单晶硅异质结电池的外量子效率 EQE 已接近 $100\%$，文献 [44]）。

#### 1.6.3 多层滤波器设计方法演进：从传统方法到深度强化学习（DRL）（对应原文第 1 节第 3–5 段）

在确定冷端独立多层光学滤波器技术路线后，核心优化问题归结为：<strong>如何在 $350\text{--}3000\,\mathrm{nm}$ 超宽波段内高效设计出同时满足陡峭窄通带与双侧高反射要求的多层非周期膜系？</strong> 原文第 1 节第 3–5 段梳理了从传统方法到人工智能方法的演进逻辑（对比见表 5，技术演进框架见图 9）：

1. <strong>传统光学滤波器设计方法及其主要局限（文献 [21–24]）</strong>：
   - <strong>解析物理模型（介质布拉格堆叠 Dielectric Stacks / 法布里–珀罗 Fabry–Pérot 结构，文献 [21–24]）</strong>：传统薄膜设计多依赖周期性四分之一波长（$\lambda/4$）交替堆叠或单/多腔法布里–珀罗解析设计方法。此类结构在窄带滤光场景中具有清晰物理规律，但面对热光伏跨越近十倍频程（$350\text{--}3000\,\mathrm{nm}$）的超宽带需求时适用性受限——单一布拉格反射镜的禁带宽度受高低折射率比值制约、不足以覆盖长波阻带，而将多个不同中心波长的周期堆叠直接级联则会在通带内引入明显透射波纹，并在高阶谐波（$\lambda_0/3, \lambda_0/5\dots$）处产生寄生透射峰（定量推导见第 3.2 节）。
   - <strong>穷举参数扫描与传统数值优化（Exhaustive Parameter Sweeps 等）</strong>：对于非周期多层膜系，随层数 $N$ 与可选材料种类增加，组合设计空间呈指数级增长。以原文 80 层、3 种候选材料（相邻层异质约束）、100 档离散膜厚为例，离散组合总数高达 $3 \times 2^{79} \times 100^{80} \approx \mathbf{1.81 \times 10^{184}}$。穷举扫描在计算上不可行，常规局部优化方法在高频多峰非凸优化地形中也存在收敛缓慢、易陷入局部极值的问题。

2. <strong>人工智能 / 深度学习与深度强化学习（AI/ML & DRL）在光子学设计中的应用进展（文献 [25–33]）</strong>：
   近年来，人工智能与机器学习——特别是<strong>深度强化学习（Deep Reinforcement Learning, DRL）</strong>——在复杂光子结构逆向设计中取得了重要进展。原文列举了四类代表性光子学应用方向：<strong>拓扑光子学（Topological Photonics，文献 [25, 26]）</strong>、<strong>超材料与超表面（Metamaterials / Metasurfaces，文献 [27–29]）</strong>、<strong>光子晶体（Photonic Crystals，文献 [29–31]）</strong>以及<strong>等离激元结构（Plasmonic Structures，文献 [32, 33]）</strong>。与高度依赖大规模预标注数据集的监督学习不同，<strong>DRL 智能体可直接与物理仿真器闭环交互</strong>，依据仿真反馈的奖励信号迭代优化离散材料与厚度决策，从而为大规模多层光学滤波器的自动化与可扩展设计提供了可行路径。
3. <strong>原文总体技术方案与核心研究目标（对应原文第 1 节第 5 段）</strong>：
   针对上述研究需求，原文构建了一套<strong>“物理仿真驱动 + 深度强化学习全局寻优 + 拟牛顿连续精修”</strong>的热光伏多层滤波器设计框架（完整算法闭环见第 5 节图 15）：
   - <strong>高速正向物理环境</strong>：采用一维相干传输矩阵法（TMM）快速计算多层膜系在 $350\text{--}3000\,\mathrm{nm}$ 波段的光谱透射率 $\mathcal{T}(\lambda)$、反射率 $\mathcal{R}(\lambda)$ 与吸收率 $\mathcal{A}(\lambda)$；
   - <strong>物理信息引导的 DRL 优化</strong>：以 $\mathrm{TiO_2/SiO_2/Al_2O_3}$ 为候选镀膜材料，构造按三区黑体辐射能量占比加权的定制奖励函数，利用 Actor-Critic 智能体自主搜索非周期材料序列与离散膜厚，随后固定材料排列并采用 L-BFGS-B 拟牛顿法对连续膜厚实施局部微调；
   - <strong>系统级效率目标与鲁棒性验证</strong>：将所得滤波器代入圆柱聚光细平衡模型评估光电转换效率，在<strong>采用常规单晶硅（Si）光伏电池且发射体温度低于 $1500\,^\circ\mathrm{C}$ 的条件下，预测系统效率超过 $50\%$</strong>（无聚光 $1800\,^\circ\mathrm{C}$ 下超 $53\%$，高聚光 $2000\,^\circ\mathrm{C}$ 下超 $74\%$），并评估其在随机层厚制备误差下的鲁棒性。

**表 5：多层热光伏光学滤波器三类设计优化方法的原理、优劣与原文改进机制横向对比**

| <strong>设计方法类别</strong> | <strong>代表技术/文献</strong> | <strong>主要优势</strong> | <strong>固有局限与瓶颈</strong> | <strong>原文改进机制</strong> |
| :--- | :--- | :--- | :--- | :--- |
| <strong>解析物理模型</strong> | 周期性布拉格介质堆叠、法布里–珀罗腔 [21–24] | 物理规律清晰、计算开销极低，适用于单一窄带滤光片设计 | 单堆叠阻带过窄，多堆叠直接级联易引发通带波纹与高阶谐波寄生漏光，难以覆盖 $350\text{--}3000\,\mathrm{nm}$ 超宽带 | 取消周期性对称约束，允许 3 种材料构成 80 层自由非周期干涉结构 |
| <strong>穷举扫描与常规优化</strong> | 网格参数扫描、传统局部梯度/无导数搜索 | 原理直观，低维（2–5 层）问题可寻得较优解 | 80 层 3 材料离散组合数达 $1.81\times 10^{184}$，计算不可行；多峰非凸目标易陷入局部极值 | 通过 DRL 策略网络学习光谱演化规律以替代盲目搜索，收敛耗时显著低于 GA/BO |
| <strong>AI/ML 与深度强化学习</strong> | 拓扑光子学、超材料、光子晶体、等离激元设计 [25–33] | 自动化程度高，可直接基于仿真反馈在复杂高维空间中开展序贯决策 | 离散膜厚步长易在宽阻带残留微小寄生漏光峰，且需合理设计物理奖励防止策略退化 | <strong>TMM + 黑体加权奖励 + Actor-Critic</strong> 全局搜索，衔接 <strong>L-BFGS-B</strong> 消除残余漏光 |

![图 9：热光伏光谱调控与多层光学滤波器智能设计技术路线全景图：从两大物理光谱调控路线对比、三类滤波器设计方法演进，到本文“TMM + Actor-Critic DRL + L-BFGS-B”框架的研究定位与系统效率目标。](/images/reading-notes/drl-tpv-filter/fig09_tech_roadmap.png)

---

## 2. 研究方法：光谱计算、细平衡模型与品质因数（对应原文第 2 节）

原文第 2 节（<em>2. METHODS</em>，pp. 3706–3707）开篇给出系统性能评估的总体建模框架：为定量评估热光伏系统的光电转换效率，作者定义一个同时反映光学调控与电学转换性能的无量纲<strong>品质因数（Figure of Merit, FOM）</strong>。具体而言，建模由两个并行耦合的物理模块构成：一方面，采用<strong>传输矩阵法（Transfer Matrix Method, TMM）</strong>求解麦克斯韦方程组，计算多层光学滤波器的光谱透射率与反射率；另一方面，采用<strong>细平衡框架（Detailed Balance Framework，文献 [34, 37]）</strong>对光伏电池建模，计入热力学必然损耗并求解最大转换效率极限。二者的耦合逻辑如图 10 所示，随后严格按照原文顺序分三小节（2.1 光谱计算、2.2 细平衡方法、2.3 品质因数）逐式展开。

![图 10：原文第 2 节（Methods）总体物理建模框架：第 2.1 节 TMM 光谱计算、第 2.2 节细平衡电学建模与第 2.3 节品质因数评估的耦合数据流。](/images/reading-notes/drl-tpv-filter/fig10_methods_framework.png)

### 2.1 光谱计算（对应原文第 2.1 节 Spectral Calculations）

原文第 2.1 节依次说明了两部分内容：首先阐明采用<strong>传输矩阵法（TMM）</strong>由多层膜复折射率与厚度计算波长相关的透射率 $\mathcal{T}(\lambda)$、反射率 $\mathcal{R}(\lambda)$ 与吸收率 $\mathcal{A}(\lambda)$；随后给出室温候选镀膜材料（$\mathrm{TiO_2}$、$\mathrm{SiO_2}$、$\mathrm{Al_2O_3}$）的光学数据出处及两项核心选材准则。

#### 2.1.1 一维正入射相干传输矩阵法（TMM）物理模型与完整推导

对于由 $N$ 层均匀平面介质薄膜堆叠而成的光学滤波器，建立一维空间坐标轴 $z$（垂直于膜面，沿光传播方向）：第 $1, 2, \dots, N$ 层薄膜依次排布于 $z \in [0, D_{\mathrm{tot}}]$（总厚度 $D_{\mathrm{tot}} = \sum_{j=1}^N d_j$），其前方 $z < 0$ 为入射侧半无限媒质，后方 $z > D_{\mathrm{tot}}$ 为出射侧半无限媒质。原文第 2.1 节指出，运行一维正入射相干 TMM 求解光谱响应（$\mathcal{T}(\lambda)$、$\mathcal{R}(\lambda)$、$\mathcal{A}(\lambda)$）需要明确以下<strong>四类物理输入参数</strong>：
- <strong>各层物理厚度 $d_j$（$j = 1, 2, \dots, N$）</strong>：第 $j$ 层均匀平面薄膜的几何厚度（原文优化范围为 $5\text{--}500\,\mathrm{nm}$）；
- <strong>各层波长相关复折射率 $\tilde{n}_j(\lambda) = n_j(\lambda) + i k_j(\lambda)$（$j = 1, 2, \dots, N$）</strong>：表征第 $j$ 层材料在波长 $\lambda$ 处光学性质的核心复参数。其中实部 $n_j(\lambda)$ 为<strong>折射率（Refractive Index）</strong>，决定电磁波在介质中的相速度与界面反射强度；虚部 $k_j(\lambda)$ 为<strong>消光系数（Extinction Coefficient）</strong>，决定电磁波在介质内部传播时的本征吸收衰减（$k_j = 0$ 表示理想无吸收透明介质）；
- <strong>入射媒质与出射媒质折射率 $n_{\mathrm{in}}$ 与 $n_{\mathrm{out}}$</strong>：用于刻画薄膜堆栈两侧外部空间的电磁边界条件：
   - <strong>$n_{\mathrm{in}}$（亦记为 $n_0$）</strong>表示<strong>入射侧半无限媒质（$z < 0$）的折射率</strong>，即入射光进入第 1 层前表面之前所处的外部介质折射率。在热光伏系统中，发射体与冷端滤波器之间为真空或空气隙，故取 $n_{\mathrm{in}} = 1$；
   - <strong>$n_{\mathrm{out}}$（亦记为 $n_{N+1}$）</strong>表示<strong>出射侧半无限媒质（$z > D_{\mathrm{tot}}$）的折射率</strong>，即透射光穿出第 $N$ 层后表面后进入的透射侧介质（或基底）折射率。对于原文图 2a 与图 4 中与下游硅电池隔开一定间隙的独立滤光片构型，透射侧同样为空气或真空（$n_{\mathrm{out}} = 1$，此时后文式 (4) 中的能流比因子 $\frac{\mathrm{Re}(n_{\mathrm{out}})}{\mathrm{Re}(n_{\mathrm{in}})}=1$，能量透射率简化为 $\mathcal{T}=|t|^2$）；若多层膜直接镀制在透明基底（如熔融石英）或光伏电池表面，则 $n_{\mathrm{out}}$ 相应取该基底或电池材料的折射率；

- <strong>目标波长网格 $\lambda$</strong>：原文在 $350\text{--}3000\,\mathrm{nm}$ 宽波段内逐波长独立求解麦克斯韦边界条件方程。

多层薄膜内部的正反向行波传播、界面切向场连续性条件以及上述输入参数进入 TMM 矩阵连乘求解的完整流程如图 11 所示。

![图 11：多层光学滤波器一维正入射相干传输矩阵法（TMM）原理与求解流程：（a）N 层均匀介质堆栈内部正反向行波、单层相位厚度 δ_j 及界面切向场连续性条件；（b）由 (ñ_j, d_j) 逐层连乘求解能量透射率 T(λ)、反射率 R(λ) 与吸收率 A(λ) 的五步计算流程。](/images/reading-notes/drl-tpv-filter/fig11_tmm_principle.png)

以下从麦克斯韦切向电磁场边界条件出发，完整推导图 11 中的 TMM 核心方程。对于沿 $+z$ 轴正入射的线偏振单色平面波，电场 $E_x(z)$ 与磁场 $H_y(z)$ 均平行于薄膜界面。在无自由面电流的介质界面 $z = z_j$ 两侧，切向场严格连续：$E_x(z_j^-) = E_x(z_j^+)$ 且 $H_y(z_j^-) = H_y(z_j^+)$；在复折射率为 $\tilde{n}_j$ 的均匀介质内部，正反向行波的磁场与电场满足光学导纳关系 $H_y^{\pm} = \pm \frac{\tilde{n}_j}{\eta_0} E_x^{\pm}$（其中 $\eta_0 = \sqrt{\mu_0/\varepsilon_0}$ 为真空波阻抗）。

::: tex-theorem 命题：一维正入射相干传输矩阵方程
在波长 $\lambda$ 处，第 $j$ 层薄膜的单程复相位厚度定义为 $\delta_j(\lambda) = \frac{2\pi}{\lambda}\tilde{n}_j(\lambda) d_j$。将总切向电场与归一化切向磁场记为列向量 $\begin{bmatrix} E(z) \\ \tilde{H}(z) \end{bmatrix}$（其中 $\tilde{H}(z) = \eta_0 H(z)$），则跨越第 $j$ 层前表面 $z_{j-1}$ 到后表面 $z_j = z_{j-1} + d_j$ 的电磁场满足线性矩阵传递关系：

$$
\begin{bmatrix} E(z_{j-1}) \\ \tilde{H}(z_{j-1}) \end{bmatrix}
    = M_j(\lambda) \begin{bmatrix} E(z_j) \\ \tilde{H}(z_j) \end{bmatrix}, \qquad
    M_j(\lambda) = \begin{bmatrix}
        \cos\delta_j(\lambda) & -\dfrac{i}{\tilde{n}_j(\lambda)}\sin\delta_j(\lambda) \\[8pt]
        -i\,\tilde{n}_j(\lambda)\sin\delta_j(\lambda) & \cos\delta_j(\lambda)
    \end{bmatrix}.
     \tag{1}
$$

（注：采用时间谐振因子 $e^{-i\omega t}$ 约定下副对角线取 $-i$，采用 $e^{+i\omega t}$ 约定下取 $+i$，二者导出的能量透射率 $\mathcal{T}(\lambda)$ 与反射率 $\mathcal{R}(\lambda)$ 完全恒等。）
:::

<strong>由正反向行波叠加推导</strong>：在第 $j$ 层内部（$z_{j-1} \le z \le z_j$），切向电场通解为正向波 $E_j^+ e^{i k_0 \tilde{n}_j (z - z_{j-1})}$ 与反向波 $E_j^- e^{-i k_0 \tilde{n}_j (z - z_{j-1})}$ 之和（$k_0 = 2\pi/\lambda$）。在左边界 $z = z_{j-1}^+$ 与右边界 $z = z_j^-$ 处分别写出总切向场：

$$
\begin{bmatrix} E(z_{j-1}^+) \\ \tilde{H}(z_{j-1}^+) \end{bmatrix}
    = \underbrace{\begin{bmatrix} 1 & 1 \\ \tilde{n}_j & -\tilde{n}_j \end{bmatrix}}_{D_j}
      \begin{bmatrix} E_j^+ \\ E_j^- \end{bmatrix}, \qquad
    \begin{bmatrix} E(z_j^-) \\ \tilde{H}(z_j^-) \end{bmatrix}
    = \begin{bmatrix} 1 & 1 \\ \tilde{n}_j & -\tilde{n}_j \end{bmatrix}
      \underbrace{\begin{bmatrix} e^{i\delta_j} & 0 \\ 0 & e^{-i\delta_j} \end{bmatrix}}_{P_j^{-1}}
      \begin{bmatrix} E_j^+ \\ E_j^- \end{bmatrix}.
$$

消去行波振幅列向量 $\begin{bmatrix} E_j^+ \\ E_j^- \end{bmatrix} = P_j D_j^{-1} \begin{bmatrix} E(z_j^-) \\ \tilde{H}(z_j^-) \end{bmatrix}$，其中 $D_j^{-1} = \frac{1}{2\tilde{n}_j}\begin{bmatrix} \tilde{n}_j & 1 \\ \tilde{n}_j & -1 \end{bmatrix}$，$P_j = \begin{bmatrix} e^{-i\delta_j} & 0 \\ 0 & e^{i\delta_j} \end{bmatrix}$，作矩阵乘法并应用欧拉公式 $\frac{e^{i\delta_j}+e^{-i\delta_j}}{2}=\cos\delta_j$、$\frac{e^{i\delta_j}-e^{-i\delta_j}}{2i}=\sin\delta_j$，直接得到单层特征矩阵：

$$
M_j = D_j P_j D_j^{-1}
    = \frac{1}{2\tilde{n}_j}
    \begin{bmatrix} e^{-i\delta_j} & e^{i\delta_j} \\ \tilde{n}_j e^{-i\delta_j} & -\tilde{n}_j e^{i\delta_j} \end{bmatrix}
    \begin{bmatrix} \tilde{n}_j & 1 \\ \tilde{n}_j & -1 \end{bmatrix}
    = \begin{bmatrix}
        \cos\delta_j & -\dfrac{i}{\tilde{n}_j}\sin\delta_j \\[8pt]
        -i\tilde{n}_j\sin\delta_j & \cos\delta_j
    \end{bmatrix}.
$$

由各界面 $z_0, z_1, \dots, z_N$ 处切向场连续性，将 $N$ 层特征矩阵顺次连乘得全膜系总传输矩阵 $M_{\mathrm{tot}}(\lambda) = M_1(\lambda) M_2(\lambda) \cdots M_N(\lambda) = \begin{bmatrix} m_{11} & m_{12} \\ m_{21} & m_{22} \end{bmatrix}$。在入射侧 $z=0^-$ 存在归一化入射波 $E_0^+=1$ 与反射波 $E_0^-=r$，场向量为 $\begin{bmatrix} 1+r \\ n_{\mathrm{in}}(1-r) \end{bmatrix}$；在出射侧 $z=D_{\mathrm{tot}}^+$ 无反向回波，仅有透射波 $\begin{bmatrix} t \\ n_{\mathrm{out}} t \end{bmatrix}$。联立边界条件方程：

$$
\begin{bmatrix} 1 + r \\ n_{\mathrm{in}}(1 - r) \end{bmatrix}
    = \begin{bmatrix} m_{11} & m_{12} \\ m_{21} & m_{22} \end{bmatrix}
      \begin{bmatrix} t \\ n_{\mathrm{out}} t \end{bmatrix}
    = \begin{bmatrix} (m_{11} + m_{12} n_{\mathrm{out}}) t \\ (m_{21} + m_{22} n_{\mathrm{out}}) t \end{bmatrix}.
$$

将第一行乘以 $n_{\mathrm{in}}$ 后与第二行相加消去 $r$，解得复透射系数 $t(\lambda)$，回代第一行即得复反射系数 $r(\lambda)$：

$$
\begin{aligned}
t(\lambda) &= \frac{2 n_{\mathrm{in}}}{(m_{11} + m_{12} n_{\mathrm{out}}) n_{\mathrm{in}} + (m_{21} + m_{22} n_{\mathrm{out}})},  \\
    r(\lambda) &= \frac{(m_{11} + m_{12} n_{\mathrm{out}}) n_{\mathrm{in}} - (m_{21} + m_{22} n_{\mathrm{out}})}{(m_{11} + m_{12} n_{\mathrm{out}}) n_{\mathrm{in}} + (m_{21} + m_{22} n_{\mathrm{out}})}. 
\end{aligned}
$$

根据时间平均坡印廷能流密度 $\langle S_z \rangle = \frac{1}{2}\mathrm{Re}(E \times H^*)_z = \frac{\mathrm{Re}(n)}{2\eta_0}|E|^2$，最终得到能量反射率、透射率与吸收率：

$$
\mathcal{R}(\lambda) = |r(\lambda)|^2, \qquad
    \mathcal{T}(\lambda) = \frac{\mathrm{Re}(n_{\mathrm{out}})}{\mathrm{Re}(n_{\mathrm{in}})} |t(\lambda)|^2, \qquad
    \mathcal{A}(\lambda) = 1 - \mathcal{T}(\lambda) - \mathcal{R}(\lambda).
     \tag{4}
$$

#### 2.1.2 室温光学常数与候选镀膜材料双选材准则（原文第 2.1 节后半 & Fig. S1）

如第 2.1.1 节所述，执行 TMM 求解需先提供各候选材料在工作波段内的复折射率色散数据 $\tilde{n}_j(\lambda) = n_j(\lambda) + i k_j(\lambda)$（含折射率实部 $n_j$ 与消光系数 $k_j$）。原文第 2.1 节指出，由于冷端滤波器与高温发射体空间隔离、预计不会显著升温，仿真直接采用文献报道的<strong>室温</strong>复折射率实验数据（支撑材料 Figure S1 绘出了完整色散曲线），选定三种常见光学镀膜氧化物：$\mathrm{TiO_2}$ [35]、$\mathrm{SiO_2}$ [36] 与 $\mathrm{Al_2O_3}$ [6]。

原文指出，上述光学材料的筛选严格遵循<strong>两项核心准则</strong>：
1. <strong>准则 (i)：目标波段内极低本征吸收</strong>。所选材料在目标调控波段（$350\text{--}3000\,\mathrm{nm}$）内必须具有极小的消光系数 $k(\lambda) \approx 0$，以保证高光学透明度与极低寄生吸收损耗，从而在通带实现高透射、在阻带实现高反射。
2. <strong>准则 (ii)：相邻层间强折射率对比度</strong>。相邻膜层之间较大的折射率实部差值有助于在多层堆栈内部激发强烈的建设性与破坏性多光束干涉，从而实现对宽带光谱响应的精准调控。

具体而言，原文将高折射率材料 $\mathrm{TiO_2}$（$n \sim 2.2$）作为高折射率层，将 $\mathrm{SiO_2}$（$n \sim 1.45$）与 $\mathrm{Al_2O_3}$（$n \sim 1.7$）作为低/中折射率层（三者参数与物理角色汇总见表 6）。

**表 6：候选多层薄膜介质材料的室温光学参数、选择依据与干涉调控分工（原文第 2.1 节）**

| <strong>材料化学式</strong> | <strong>近红外典型 $n$</strong> | <strong>$350\text{--}3000\,\mathrm{nm}$ $k$</strong> | <strong>折射率定位</strong> | <strong>色散数据出处</strong> | <strong>在 80 层非周期宽带滤波器中的核心物理分工</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $\mathrm{TiO_2}$（二氧化钛） | $\sim 2.20$ | $\approx 0$（极低损耗） | 高折射率层 ($H$) | Siefke et al. [35] | 提供最高光学导纳，与低折射率层形成单界面菲涅尔反射率 $\lvert r_{HL}\lvert ^2 = \big(\frac{2.2-1.45}{2.2+1.45}\big)^2 \approx 4.2\%$，支撑宽阻带强反射 |
| $\mathrm{Al_2O_3}$（氧化铝） | $\sim 1.70$ | $\approx 0$（极低损耗） | 中间折射率层 ($M$) | Dias et al. [6] | 接近几何平均值 $\sqrt{n_{\mathrm{TiO_2}} n_{\mathrm{SiO_2}}} \approx 1.786$，充当通带增透阻抗过渡层并打破周期性高阶寄生谐波对称性 |
| $\mathrm{SiO_2}$（二氧化硅） | $\sim 1.45$ | $\approx 0$（极低损耗） | 低折射率层 ($L$) | Malitson [36] | 近紫外至近红外超低本征吸收介质，提供大折射率差下界与灵活的相位延迟调节空间 |

::: tex-amber 材料组合分析：为何在 $\mathrm{TiO_2/SiO_2}$ 之外引入第三种材料 $\mathrm{Al_2O_3}$？
在传统二元高低折射率交替膜系（如 $HLHL\dots$）中，一旦第 1 层确定为 $H$，后续奇偶层材料便完全固定，材料排列自由度退化为仅剩 2 种序列（$HLHL\dots$ 或 $LHLH\dots$）。引入折射率接近几何平均值 $\sqrt{2.20 \times 1.45} \approx 1.79$ 的 $\mathrm{Al_2O_3}$（$n \approx 1.70$）后，带来两项物理与优化收益：
1. <strong>光学导纳平滑过渡（Impedance Matching）</strong>：在通带区域 II（$950\text{--}1127\,\mathrm{nm}$）内，$\mathrm{Al_2O_3}$ 可作为高反堆栈与外部媒质之间的抗反射阻抗过渡层，平滑通带内的法布里–珀罗透射波纹；
2. <strong>指数级扩展非周期拓扑自由度</strong>：在相邻层异质约束 $m_j \neq m_{j-1}$ 下，每增加一层仍有 2 种不同材料可选，80 层对应 $3 \times 2^{79} \approx 1.81 \times 10^{24}$ 种材料排列序列，为后续深度强化学习抑制跨宽波段的高阶寄生透射峰提供充足的结构设计空间。

:::

### 2.2 细平衡方法（对应原文第 2.2 节 Detailed Balance Method，原文式 1–5）

获得第 2.1 节 TMM 计算的光谱响应后，原文第 2.2 节采用<strong>细平衡方法（Detailed Balance Method）</strong>对光伏电池 [34] 与热光伏系统 [37] 进行电学与热力学建模。从研究方法的功能定位来看，细平衡方法在本文中的<strong>主要作用</strong>是在无需依赖特定电池工艺细节（如掺杂分布、接触电阻、缺陷复合参数）的前提下，依据光子吸收与自发辐射复合之间的微观可逆热力学平衡，将滤波器的纯光学响应（$\mathcal{T}(\lambda)$、$\mathcal{A}(\lambda)$）定量映射为光伏电池的电流–电压特性（$J\text{--}V$ 曲线）、最大输出电功率密度 $P_{\mathrm{cell}}$ 与系统净输入热功率密度 $P_{\mathrm{in}}$，从而给出任意滤波器方案的<strong>理论最大光电转换效率上限</strong>，充当连接光学膜系设计与系统级光电性能的物理桥梁。

为清晰衔接光学模块与后续效率评估，先明确细平衡电学模型的<strong>输入参数、中间求解量与输出结果</strong>：
- <strong>模型输入（Inputs）</strong>：
   1. <strong>光学光谱输入（来自第 2.1 节 TMM 输出）</strong>：滤波器的波长相关能量透射率 $\mathcal{T}(\lambda)$ 与吸收率 $\mathcal{A}(\lambda)$，经单光子能量关系 $E = hc/\lambda$ 转换为光子能量函数 $\mathcal{T}(E)$ 与 $\mathcal{A}(E)$；
   2. <strong>热力学与半导体物性输入</strong>：高温发射体工作温度 $T_e$（如 $1200\text{--}2000\,^\circ\mathrm{C}$）、光伏电池工作温度 $T_c$（室温 $\sim 300\,\mathrm{K}$）以及电池半导体禁带宽度 $E_g$（单晶硅室温取 $E_g \approx 1.10\,\mathrm{eV}$）；
   3. <strong>系统几何与聚光输入</strong>：圆柱形发射体半径 $R$、长度 $h$，光伏电池受光面积 $A_{\mathrm{cell}}$ 以及抛物柱面反射镜光学聚光因子 $C \in [1, 46{,}000]$。

- <strong>需计算的中间物理量（Intermediate Quantities）</strong>：
   1. 发射体与电池温度下的黑体光谱光子通量密度 $F(T_e, E)$ 与 $F(T_c, E)$（式 5）；
   2. 光生电流密度 $J_L = I_L / A_{\mathrm{cell}}$（原文式 2）与纯辐射复合暗饱和电流密度 $J_0 = I_0 / A_{\mathrm{cell}}$（原文式 3）；
   3. 理想二极管净电流–电压特性 $J_t(V)$（原文式 1）及相应电路参量：短路电流密度 $J_{sc}$、开路电压 $V_{oc}$、最大功率点工作点 $(V_m, J_m)$ 与填充因子 $FF$。

- <strong>模型最终输出（Outputs，传入第 2.3 节计算 $\mathrm{FOM}$）</strong>：
   1. 光伏电池的最大输出电功率密度 $P_{\mathrm{cell}} = J_m V_m = J_{sc} V_{oc} FF$（原文式 4）；
   2. 计入光子回收后的系统净输入辐射功率密度 $P_{\mathrm{in}} = P_{\mathrm{transmitted}} + P_{\mathrm{absorbed}}$（原文式 5）。

在整篇论文的工作流中，细平衡方法并非在所有阶段都被实时调用，而是承担了<strong>“前端确立设计目标、中段与优化解耦、后端完成系统终验”</strong>的分工角色，各环节的具体作用汇总于表 7。

**表 7：细平衡方法在原文各研究环节中的调用定位与具体作用**

| <strong>研究环节（对应章节）</strong> | <strong>是否调用</strong> | <strong>光学输入来源</strong> | <strong>在对应环节中的具体作用</strong> |
| :--- | :--- | :--- | :--- |
| <strong>前端：理想滤波极限分析</strong>（原文第 3.1 节，Figure 2） | <strong>是</strong> | 理想无吸收平顶函数 $\mathcal{T}_{\mathrm{ideal}}(\lambda)$（$\mathcal{A}\equiv 0$） | 扫描温度 $T_e$、聚光比 $C$ 与通带宽度 $\Delta\lambda$ 下的 $P_{\mathrm{cell}}$、$V^*$、$J^*$ 与 $\mathrm{FOM}$；证明存在唯一最优通带宽度 $\Delta\lambda^{\max}$，为后续滤波器逆向设计确立<strong>理想目标光谱形态</strong> |
| <strong>中段：多层膜逆向优化</strong>（原文第 3.2 节，Figure 3–4） | <strong>否</strong> | 仅调用 TMM 计算候选膜系透射谱 $\mathcal{T}_{\mathrm{TMM}}(\lambda)$ | 在 Actor-Critic 强化学习与 L-BFGS-B 精调循环中<strong>不直接求解细平衡方程</strong>，改用黑体辐射加权光学误差奖励（原文式 7）逼近理想平顶谱，以大幅降低迭代计算开销，并使光学结构优化与聚光比等电学工作点解耦 |
| <strong>后端：实际系统性能与鲁棒性评估</strong>（原文第 3.3 节，Figure 5–6） | <strong>是</strong> | DRL + L-BFGS-B 所得实际膜系（10–90 层）的 TMM 输出 $\mathcal{T}(\lambda)$、$\mathcal{A}(\lambda)$ | 计算真实 80 层/30 层膜系配对单晶硅电池后的 $J\text{--}V$ 特性曲线与最大功率点（Figure 5c）、膜厚随机公差（$\pm 2\text{--}\pm 15\,\mathrm{nm}$）下的效率稳定性（Figure 5d）、层数效率饱和曲线（Figure 6a）以及多温度与聚光比耦合效率（Figure 6b–c） |

#### 2.2.1 物理平衡机理与前置数学工具

在光伏电池内部，存在一对相互竞争的光子吸收与载流子复合过程：
- <strong>光子吸收与光生电流</strong>：能量高于半导体禁带宽度（$E \ge E_g$）的入射光子被吸收后激发电子–空穴对，经内建电场分离形成光生电流密度 $I_L / A_{\mathrm{cell}}$，输出有用电功率；
- <strong>辐射复合与非辐射复合（暗电流）</strong>：导带电子返回价带时会发生<strong>辐射复合（Radiative Recombination）</strong>与<strong>非辐射复合（Nonradiative Recombination）</strong>，二者共同构成暗电流。其中，辐射复合产生可逸出电池的光子，属于热力学微观可逆性要求的<strong>必然损耗机制</strong>；非辐射复合不伴随光子发射，原则上可通过提升材料与钝化工艺加以消除，因此原文在计算理论最大效率极限时将非辐射复合置零。

::: math-toolbox 数学工具箱：普朗克光子通量坐标变换与朗伯半球立体角积分
为完整推导原文式 (2)–(5) 中的全部系数，先明确两项基础热辐射公式：
1. <strong>由波长普朗克辐射亮度到光谱光子通量密度 $F(T, E)$ 的变换</strong>：
   温度为 $T$ 的黑体在单位面积、单位立体角、单位波长区间内的光谱辐射亮度为 $B_\lambda(\lambda, T) = \frac{2hc^2}{\lambda^5}\frac{1}{e^{hc/(\lambda k_b T)}-1}$（单位 $\mathrm{W\cdot m^{-2}\cdot sr^{-1}\cdot m^{-1}}$）。令单光子能量 $E = \frac{hc}{\lambda}$，则 $\lambda = \frac{hc}{E}$，微分雅可比模长 $\left|\frac{\,\mathrm{d}\lambda}{\,\mathrm{d} E}\right| = \frac{hc}{E^2}$。变换至能量坐标后，光谱辐射亮度为：
    

$$
B_E(T, E) = B_\lambda\big(\lambda(E), T\big)\left|\frac{\,\mathrm{d}\lambda}{\,\mathrm{d} E}\right|
        = \frac{2hc^2}{(hc/E)^5}\frac{1}{e^{E/(k_b T)}-1}\cdot\frac{hc}{E^2}
        = \frac{2 E^3}{h^3 c^2}\frac{1}{\exp\!\big(\frac{E}{k_b T}\big)-1}.
$$

   除以单光子能量 $E$，即得原文式 (2)–(5) 所用的<strong>单位面积、单位立体角、单位能量区间的光谱光子通量密度</strong>：
    

$$
F(T, E) = \frac{B_E(T, E)}{E} = \frac{2 E^2}{h^3 c^2}\frac{1}{\exp\!\big(\frac{E}{k_b T}\big)-1}.
         \tag{5}
$$

2. <strong>朗伯漫射表面的半球立体角投影积分（$\pi$ 因子来源）</strong>：
   理想漫射黑体表面满足朗伯余弦定律，天顶角 $\theta \in [0, \pi/2]$ 方向的有效投影面积因子为 $\cos\theta$。对上半球立体角 $\,\mathrm{d}\Omega = \sin\theta\,\mathrm{d}\theta\,\mathrm{d}\varphi$ 积分可得：
    

$$
\int_{\text{半球}} \cos\theta \,\mathrm{d}\Omega = \int_{0}^{2\pi} \,\mathrm{d}\varphi \int_{0}^{\pi/2} \cos\theta\sin\theta \,\mathrm{d}\theta
        = 2\pi \cdot \left[\frac{1}{2}\sin^2\theta\right]_{0}^{\pi/2} = \pi.
         \tag{6}
$$

   该结果直接解释了原文式 (2)、(3)、(5) 中 $\pi$ 与 $\pi^2$ 因子的几何光学来源。

:::

#### 2.2.2 理想二极管方程与光生/暗电流密度（原文式 1–3）

通过量化光子吸收（产生电流）与光子自发发射（导致损耗）之间的细平衡关系，工作电压为 $V$ 时光伏电池的净输出电流密度 $J_t(V)$ 由理想二极管方程给出（原文式 1）：

$$
J_t(V) = \frac{I_L}{A_{\mathrm{cell}}} - \frac{I_0}{A_{\mathrm{cell}}}\left[\exp\!\left(\frac{qV}{k_b T_c}\right) - 1\right],
    \tag{原文 1}
    
$$

其中光生电流密度 $\frac{I_L}{A_{\mathrm{cell}}}$ 与暗饱和电流密度 $\frac{I_0}{A_{\mathrm{cell}}}$ 分别由原文式 (2) 和式 (3) 给出：

$$
\begin{align}
\frac{I_L}{A_{\mathrm{cell}}} &= \frac{2 q \pi^2 C R h}{A_{\mathrm{cell}}} \int_{E_g}^{\infty} \mathcal{T}(E)\, F(T_e, E) \,\mathrm{d} E,
    \tag{原文 2}  \\
    \frac{I_0}{A_{\mathrm{cell}}} &= q \pi \int_{E_g}^{\infty} F(T_c, E) \,\mathrm{d} E.
    \tag{原文 3} 
\end{align}
$$

式中：$q$ 为元电荷，$V$ 为工作电压，$k_b$ 为玻尔兹曼常数，$T_c$ 与 $T_e$ 分别为光伏电池温度与热发射体温度，$R$ 与 $h$ 分别为圆柱形发射体的半径与长度，$C \in [1, 46{,}000]$ 为光学聚光因子（$C=1$ 表示无聚光，$C=46{,}000$ 对应三维全聚光极限），$\mathcal{T}(E)$ 为能量相关的滤波器透射率，$F(T, E)$ 为式 (5) 定义的光谱光子通量密度，$A_{\mathrm{cell}}$ 为光伏电池受光面积，$E_g$ 为电池半导体禁带宽度。

::: math-deriv 几何因子辨析：式 (2) 中 $\frac{2q\pi^2 C R h}{A_{\mathrm{cell}}}$ 与式 (3) 中 $q\pi$ 的来源
原文在式 (3) 后注明：“<em>eq 2 is derived for a cylindrical emitter (see SI), where the emitted photons can be collected with a parabolic mirror and sent to the PV device.</em>”结合图 12(a) 几何示意，两项前因子的推导过程如下：
1. <strong>圆柱形发射体侧面积因子 $2\pi R h$</strong>：半径为 $R$、长度为 $h$ 的细长圆柱发射体，其外侧辐射面积为 $A_{\mathrm{emit}} = 2\pi R h$（忽略两端端面或设端面反射）。
2. <strong>发射体表面微元的朗伯半球立体角积分因子 $\pi$</strong>：由式 (6) 可知，发射体单位表面积向外法线半空间发射的全方向光子通量密度为 $\pi F(T_e, E)$。乘以圆柱侧面积 $2\pi R h$ 后，基准总光子流率为 $(2\pi R h)\cdot \pi F(T_e, E) = 2\pi^2 R h \, F(T_e, E)$，即前因子中 $2\pi^2 R h$ 的精确来源。
3. <strong>光学聚光比 $C$ 与电池面积归一化</strong>：经抛物柱面反射镜收集准直并按聚光因子 $C$ 调制、透过率为 $\mathcal{T}(E)$ 的滤波器后正入射至面积为 $A_{\mathrm{cell}}$ 的电池上，每颗 $E \ge E_g$ 光子贡献元电荷 $q$，即得式 (原文 2)。
4. <strong>平面电池暗电流密度的单 $\pi$ 因子</strong>：单晶硅电池为面积 $A_{\mathrm{cell}}$、温度 $T_c$ 的平面器件（背面设反射镜，仅前表面向外辐射）。其前表面单位面积向半球空间自发辐射复合发射光子时，朗伯立体角积分恰好给出单个因子 $\pi$，乘以 $q$ 即得式 (原文 3)。

:::

#### 2.2.3 最大功率点（MPP）与净输入辐射功率（原文式 4–5）

为确定电池的最大输出电功率密度 $P_{\mathrm{cell}}$，需对式 (原文 1) 求解最大功率点（Maximum Power Point, MPP），即令输出电功率密度 $P(V) = J_t(V)\cdot V$ 对电压 $V$ 的一阶导数为零（物理曲线与填充因子几何含义见图 12b）：

$$
\begin{aligned}
\frac{\,\mathrm{d} P(V)}{\,\mathrm{d} V} &= J_t(V) + V \frac{\,\mathrm{d} J_t(V)}{\,\mathrm{d} V}
    = J_L - J_0\left(e^{\frac{qV}{k_b T_c}} - 1\right) - J_0 \frac{qV}{k_b T_c} e^{\frac{qV}{k_b T_c}} = 0 \nonumber \\
    &\Longleftrightarrow\;
    \left(1 + \frac{q V_m}{k_b T_c}\right) e^{\frac{q V_m}{k_b T_c}} = 1 + \frac{J_L}{J_0},
    
\end{aligned}
$$

其中简记 $J_L = I_L/A_{\mathrm{cell}}$、$J_0 = I_0/A_{\mathrm{cell}}$。式 (7) 两边同乘 $e$ 后可由兰伯特 $W$ 函数闭式解得 $V_m = \frac{k_b T_c}{q}\big[W\!\big(e(1 + J_L/J_0)\big) - 1\big]$（亦可通过牛顿迭代法快速数值求解），回代式 (原文 1) 得 $J_m = J_t(V_m)$。此外，令 $V=0$ 得短路电流密度 $J_{sc} = J_L$；令 $J_t(V_{oc})=0$ 得开路电压 $V_{oc} = \frac{k_b T_c}{q}\ln\!\big(\frac{J_L}{J_0}+1\big)$。引入填充因子 $FF = \frac{J_m V_m}{J_{sc} V_{oc}}$，即得原文式 (4)：

$$
P_{\mathrm{cell}} = J_m V_m = J_{sc} V_{oc} FF.
    \tag{原文 4}
    
$$

![图 12：细平衡电学建模核心几何与电路特性示意：（a）圆柱发射体（式 2）与平面光伏电池（式 3）的朗伯立体角积分及前因子物理来源；（b）由理想二极管方程（式 1）确定的 J--V 曲线、最大功率点 (V_m, J_m) 及填充因子 FF（式 4）。](/images/reading-notes/drl-tpv-filter/fig12_detailed_balance.png)

在确定电池输出功率 $P_{\mathrm{cell}}$ 后，原文式 (5) 计算系统的净输入辐射功率密度 $P_{\mathrm{in}}$，定义为<strong>穿过滤波器的透射功率与被滤波器自身吸收的功率之和</strong>：

$$
P_{\mathrm{in}} = \frac{2\pi^2 C R h}{A_{\mathrm{cell}}} \int_{0}^{\infty} \mathcal{T}(E)\, F(T_e, E)\, E \,\mathrm{d} E
    + \frac{2\pi^2 C R h}{A_{\mathrm{cell}}} \int_{0}^{\infty} \mathcal{A}(E)\, F(T_e, E)\, E \,\mathrm{d} E.
    \tag{原文 5} 
$$

与式 (原文 2) 相比，式 (原文 5) 将积分核由电荷 $q$ 替换为单光子能量 $E$，并将积分下限由 $E_g$ 扩展至全能量谱 $(0, \infty)$。需要特别注意两项物理细节：（1）由于被滤波器反射的能量 $\mathcal{R}(E)$ 返回高温发射体被重新吸收，故不计入净输入功率 $P_{\mathrm{in}}$；（2）式 (原文 5) 第二项直接呼应了第 2.1.2 节的选材准则 (i)——即使某材料在亚带隙波段具有一定反射率，只要消光系数 $k(\lambda) > 0$ 引起非零吸收率 $\mathcal{A}(E) > 0$，该部分吸收功率便会直接累加至分母 $P_{\mathrm{in}}$ 中，导致系统效率下降。

### 2.3 品质因数与理论模型假设边界（对应原文第 2.3 节 Figure of Merit，原文式 6）

原文第 2.3 节正式定义用于量化热光伏系统整体光电转换性能的无量纲指标——<strong>品质因数（Figure of Merit, FOM）</strong>，即光伏电池最大输出电功率密度 $P_{\mathrm{cell}}$ 与净输入辐射功率密度 $P_{\mathrm{in}}$ 之比（原文式 6）：

$$
\mathrm{FOM} = \frac{P_{\mathrm{cell}}}{P_{\mathrm{in}}}.
    \tag{原文 6} 
$$

该无量纲指标直观衡量系统将发射体净消耗热辐射转化为电能的效率，并支持不同滤波器设计方案与系统构型之间的直接横向对比（被滤波器反射回热发射体的辐射功率不计作能量损失）。

原文第 2.3 节末段严谨界定了上述全部 $\mathrm{FOM}$ 计算所依赖的<strong>理想化理论假设</strong>，明确指出文中报告的 $\mathrm{FOM}$ 应理解为器件性能的<strong>理想化理论上限（Idealized Upper Bound）</strong>，具体边界条件汇总见表 8。

**表 8：原文第 2.3 节界定的物理模型理想化假设及未计入的实际效应汇总**

| <strong>建模模块</strong> | <strong>原文采用的理想化假设</strong> | <strong>未计入的实际非理想因素与边界含义</strong> |
| :--- | :--- | :--- |
| <strong>光伏电池电学模型（细平衡极限）</strong> | 电池工作在纯辐射复合极限（非辐射复合电流为零），且具备 $100\%$ 理想载流子收集效率 | 未计入俄歇复合、SRH 缺陷复合、表面复合及串联/并联电阻损耗，给出单结电池的热力学效率上限 |
| <strong>多层滤波器光学模型（相干 TMM）</strong> | 采用一维完全相干传输矩阵法，假设各薄膜界面完全平整、厚度均匀且光束垂直正入射 | 未计入入射角度色散效应、界面粗糙度、体相/界面光散射以及厚膜层中的部分非相干传播效应 |

---

## 3. 理想滤波热力学极限证明与传统设计方法瓶颈对比

### 3.1 理想平顶（Top-hat）滤波器的物理设定、参量解析与 Figure 2 详读（原文第 3.1 节）

在调用深度强化学习优化真实多层薄膜之前，原文第 3.1 节先在不含具体材料与层数约束的理想情形下回答一项先决物理问题：<strong>为使热光伏系统的转换效率达到热力学极大值，理想光学滤波器应具备何种光谱形状？其透射通带宽度 $\Delta\lambda$ 应如何随发射体温度 $T_e$ 与光学聚光比 $C$ 选取？</strong>

#### 3.1.1 理想滤波器的数学定义、物理条件与设计目标区分

原文将理想效率型滤波器建模为<strong>无吸收理想平顶带通函数（Ideal Top-hat Function）</strong>（见第 1.3 节图 2b 绿色实线，即原文 Figure 1b），其在截止波长处呈理想阶跃突变：

$$
\mathcal{T}_{\mathrm{ideal}}(\lambda) =
    \begin{cases}
        1, & \lambda_{\min} \le \lambda \le \lambda_g \quad \text{（区域 II：完全透射至硅电池）}, \\
        0, & \lambda < \lambda_{\min} \text{ 或 } \lambda > \lambda_g \quad \text{（区域 I 与 III：完全反射回发射体，}\mathcal{R}_{\mathrm{ideal}} = 1\text{）},
    \end{cases}
     \tag{8}
$$

且全波段寄生吸收严格为零（$\mathcal{A}_{\mathrm{ideal}}(\lambda) \equiv 0$）。在原文第 3.1 节及 Figure 2 的全部参数扫描计算中，采用的<strong>物理条件与固定参数</strong>具体如下：
- <strong>光伏电池条件</strong>：采用室温（$T_c \approx 300\,\mathrm{K}$）单晶硅光伏电池，禁带宽度 $E_g \approx 1.10\,\mathrm{eV}$，长波透射截止边固定于硅带隙吸收波长 $\lambda_g = hc/E_g = 1127\,\mathrm{nm}$；电池电学响应严格依据第 2.2 节细平衡纯辐射复合模型求解；
- <strong>通带宽度扫描范围</strong>：保持长波截止边 $\lambda_g = 1127\,\mathrm{nm}$ 固定，通过调节短波截止边 $\lambda_{\min} \in [327, 1127]\,\mathrm{nm}$ 改变透射通带宽度 $\Delta\lambda = \lambda_g - \lambda_{\min} \in [0, 800]\,\mathrm{nm}$（即 $0\text{--}0.8\,\mu\mathrm{m}$）。原文说明 $\lambda_{\min}$ 无需低于 $327\,\mathrm{nm}$，因为在所考察的高温热源温度下，$\lambda < 400\,\mathrm{nm}$ 波段的黑体辐射功率密度已可忽略；
- <strong>热源温度与光学聚光条件</strong>：重点考察典型热光伏发射体温度 $T_e \in \{1300,\, 1500,\, 1800,\, 2000\}\,^\circ\mathrm{C}$，并引入太阳黑体等效温度 $T_e = 5487\,^\circ\mathrm{C}$（约 $5760\,\mathrm{K}$）作为对照基准（原文 Figure 2d，即图 13d 的二维扫描将温度连续扩展至 $600\text{--}5487\,^\circ\mathrm{C}$）；光学聚光因子覆盖 $C \in [1, 46{,}000]$（其中 $C=1$ 为无聚光基准，$C=46{,}000$ 对应三维热力学全聚光极限）。

原文同时区分了两种不同应用目标下理想滤波器的函数形态：
- <strong>目标为最大化输出电功率密度 $P_{\mathrm{cell}}$（不计净热消耗效率）</strong>：理想滤波器应取<strong>阶跃函数（Step Function）</strong>，即对所有满足 $\lambda \le \lambda_g$ 的超带隙光子一律令 $\mathcal{T}(\lambda) = 1$（仅反射区域 III 亚带隙光子），因为每额外透射一颗超带隙光子都会提高光生电流 $J_{sc}$ 与开路电压 $V_{oc}$；
- <strong>目标为最大化能量转换效率 $\mathrm{FOM} = P_{\mathrm{cell}}/P_{\mathrm{in}}$（原文研究目标）</strong>：理想滤波器必须取<strong>平顶带通函数（Top-hat Function，式 8）</strong>，既阻断区域 III 亚带隙光子，又截断区域 I 过高能量的短波光子以抑制热化损耗，并将这两部分能量反射回发射体回收。

#### 3.1.2 核心分析参量定义与 $\mathrm{FOM} = V^* \cdot J^*$ 带宽权衡证明

平顶通带宽度 $\Delta\lambda$ 直接决定了效率上限的物理权衡：若 $\Delta\lambda$ 过宽，区域 I 高能光子进入电池导致严重声子热化损耗；若 $\Delta\lambda$ 过窄，透射光子数过少导致光生载流子浓度下降、开路电压显著降低。为定量刻画这一双向制约机制，原文引入两个无量纲归一化参量 $V^*$ 与 $J^*$。表 9 汇总了第 3.1 节及 Figure 2 中出现的全部关键参量及其精确物理含义。

**表 9：原文第 3.1 节与 Figure 2 核心参量的精确定义、物理含义及随通带宽度 $\Delta\lambda$ 的变化趋势**

| <strong>参量符号</strong> | <strong>数学定义 / 取值范围</strong> | <strong>物理含义与工程角色</strong> | <strong>随 $\Delta\lambda$ 减小趋势</strong> |
| :--- | :--- | :--- | :--- |
| $\lambda_g$ | $hc/E_g = 1127\,\mathrm{nm}$ | 单晶硅带隙吸收截止波长（长波截止边，扫描中保持固定） | 固定常数 |
| $\lambda_{\min}$ | $[327, 1127]\,\mathrm{nm}$ | 理想平顶滤波器的可调短波截止边，对应通带最高光子能量 $E_{\max} = hc/\lambda_{\min}$ | 单调增大（逼近 $\lambda_g$） |
| $\Delta\lambda$ | $\lambda_g - \lambda_{\min} \in [0, 800]\,\mathrm{nm}$ | 区域 II 透射通带宽度（图 13 横轴/色棒以 $\mu\mathrm{m}$ 标示，即 $0\text{--}0.8\,\mu\mathrm{m}$） | 扫描自变量 |
| $\Delta\lambda^{\max}$ | $\argmax_{\Delta\lambda}\mathrm{FOM}(\Delta\lambda)$ | 在给定 $(T_e, C)$ 下使系统 $\mathrm{FOM}$ 达到极大值的最优通带宽度 | 随 $\log C$ 递减（$C=1$ 时约 $78\,\mathrm{nm}$） |
| $V^*$ | $\dfrac{q V_{oc}}{E_g}$（无量纲） | <strong>归一化开路电压</strong>：衡量开路电压 $V_{oc}$ 相对带隙电压 $E_g/q$ 的占比，反映电压损耗水平 | 对数单调下降，在 $\Delta\lambda\to 0$ 处急剧跌落 |
| $J^*$ | $\dfrac{E_g \, FF \, J_{sc}}{q P_{\mathrm{in}}}$（无量纲） | <strong>归一化电流密度因子</strong>：等于填充因子 $FF$ 与抗热化效率比 $E_g/\bar{E}$ 之积（等价于 $\frac{E_g FF I_{sc}}{q P_{\mathrm{in,tot}}}$） | 随高能光子被截断单调上升 |
| $\mathrm{FOM}$ | $P_{\mathrm{cell}}/P_{\mathrm{in}} = V^*\cdot J^*$ | 系统光电转换效率品质因数（无吸收理想平顶滤波器下的理论上限） | 先增后减，在 $\Delta\lambda^{\max}$ 处取抛物线极大值 |

::: tex-theorem 命题：$\mathrm{FOM} = V^* \cdot J^*$ 精确分解与带宽权衡单调性
依据表 9 定义的归一化开路电压 $V^*$ 与归一化电流密度因子 $J^*$（原文写作 $J^* = \frac{E_g \, FF \, I_{sc}}{q P_{\mathrm{in}}}$，分子分母同除电池面积 $A_{\mathrm{cell}}$ 即转为电流密度与功率密度形式，二者恒等）：

$$
V^* = \frac{q V_{oc}}{E_g}, \qquad
    J^* = \frac{E_g \, FF \, J_{sc}}{q P_{\mathrm{in}}} \equiv \frac{E_g \, FF \, I_{sc}}{q P_{\mathrm{in,tot}}}.
     \tag{9}
$$

将两式相乘并代入原文式 (原文 4) 与式 (原文 6)，系统品质因数严格分解为二者之积：

$$
V^* \cdot J^* = \frac{q V_{oc}}{E_g} \cdot \frac{E_g \, FF \, J_{sc}}{q P_{\mathrm{in}}} = \frac{J_{sc} V_{oc} FF}{P_{\mathrm{in}}} = \frac{P_{\mathrm{cell}}}{P_{\mathrm{in}}} = \mathrm{FOM}. \tag{10}
$$

在无吸收理想平顶滤波条件（$\mathcal{A}\equiv 0$，仅在能量区间 $[E_g, E_{\max}]$ 内 $\mathcal{T}=1$，其中 $E_{\max} = \frac{hc}{\lambda_g - \Delta\lambda}$）下：
1. <strong>$J^*$ 随 $\Delta\lambda$ 减小而单调递增</strong>：当 $\Delta\lambda$ 缩窄（即 $E_{\max} \to E_g^+$）时，通过滤波器的超带隙光子总数减少，故短路电流密度 $J_{sc} = J_L$ 与净输入功率密度 $P_{\mathrm{in}}$ <strong>同步下降</strong>；但由于 $P_{\mathrm{in}}$ 同时取决于光子数量与单光子能量 $E$，随着高能光子被移出通带，$P_{\mathrm{in}}$ 的下降速率高于 $J_{sc}$。定义透射光子的平均能量 $\bar{E} = \frac{P_{\mathrm{in}}}{J_{sc}/q} = \frac{\int_{E_g}^{E_{\max}} E\,F(T_e,E)\,\mathrm{d} E}{\int_{E_g}^{E_{\max}} F(T_e,E)\,\mathrm{d} E}$，当 $E_{\max}\to E_g^+$ 时 $\bar{E}$ 单调逼近 $E_g$，故抗热化效率比 $\frac{E_g J_{sc}}{q P_{\mathrm{in}}} = \frac{E_g}{\bar{E}} \to 1$ 单调递增，主导 $J^*$ 随 $\Delta\lambda$ 减小而持续升高；
2. <strong>$V^*$ 随 $\Delta\lambda$ 减小而单调递减</strong>：由理想二极管方程知 $V_{oc} = \frac{k_b T_c}{q}\ln\!\big(\frac{J_L(\Delta\lambda)}{J_0}+1\big)$ 随光生电流 $J_L(\Delta\lambda)$ 呈对数变化。当 $\Delta\lambda \to 0$ 时，积分区间收缩导致 $J_L(\Delta\lambda) \to 0$，从而 $V_{oc} \to 0$，故 $V^*$ 随 $\Delta\lambda$ 减小缓慢对数下降，并在极窄通带处迅速跌落至零。

<strong>结论总结：</strong>
- <strong>通带 $\Delta\lambda$ 过宽时</strong>：大量高能短波光子进入电池，声子热化损耗增大，导致 $J^*$ 降低，从而拉低整体 $\mathrm{FOM}$；
- <strong>通带 $\Delta\lambda$ 过窄时</strong>：透射光子总数急剧减少，光生载流子注入不足导致开路电压骤降，$V^*$ 迅速跌落，同样拉低整体 $\mathrm{FOM}$；
- <strong>综合权衡结论</strong>：由于 $\mathrm{FOM} = V^* \cdot J^*$ 是两个单调方向相反的正连续函数之积，滤波器的透射通带既不能过宽、也不能过窄，必然在中间某一唯一最优通带宽度 $\Delta\lambda^{\max} > 0$ 处取得极大值。

:::

#### 3.1.3 原文 Figure 2 全部五个子图逐图精细解析

图 13 展示了原文 Figure 2 对理想平顶滤波器五维参数空间的完整扫描结果。以下逐一说明各子图的坐标定义、固定物理条件与核心物理结论：

![图 13：原文 Figure 2：理想平顶（Top-hat）滤波器的五维参数空间分析。（a）无聚光（C=1）下不同发射体温度 T_e（含 5487 °C 太阳参考基准）的 FOM 随电池输出电功率密度 P_{cell} 与通带宽度 Δλ（右侧色棒）的变化轨迹；（b）归一化电流密度因子 J^*（蓝色虚线）、归一化开路电压 V^*（紫色虚线）及其乘积 FOM（棕橙色虚线）随通带宽度 Δλ 的反向权衡关系；（c）五种温度下最优通带宽度 Δλ^{max} 随光学聚光因子 C（对数横轴）的单调递减规律；（d）无聚光（C=1）下 FOM 在 (T_e, Δλ) 二维连续参数空间中的等高线热力图（标出 50%、55%、60% 等值线）；（e）五组温度分栏下 FOM 随聚光因子 C 及通带宽度 Δλ（右侧色棒）的演化曲线族。](/images/reading-notes/drl-tpv-filter/fig13_fig2_ideal_filter_fom.png)

- <strong>子图 2(a)：效率与输出功率不能同时取最大（固定 $C=1$，无聚光）</strong>
   - <strong>图面含义</strong>：横轴为电池输出电功率密度 $P_{\mathrm{cell}}$（$\mathrm{W/m^2}$），纵轴为系统效率 $\mathrm{FOM}$（$\%$），点色代表通带宽度 $\Delta\lambda \in [0, 0.8]\,\mu\mathrm{m}$（深紫为窄带、黄绿为宽带），五条曲线分别对应 $T_e = 1300$、$1500$、$1800$、$2000\,^\circ\mathrm{C}$ 与太阳温度对照基准 $5487\,^\circ\mathrm{C}$。
   - <strong>结论解读</strong>：沿任意一条曲线向右增大通带宽度 $\Delta\lambda$，输出功率 $P_{\mathrm{cell}}$ 持续升高，但效率 $\mathrm{FOM}$ 先上升至顶点后再下降，呈倒 U 形。这表明<strong>宽通带有利于提高输出功率，而高转换效率要求将通带控制在某一最优宽度 $\Delta\lambda^{\max}$</strong>，二者存在固有权衡。

- <strong>子图 2(b)：为什么存在最优通带宽度（$V^*$ 与 $J^*$ 的直接拆解）</strong>
   - <strong>图面含义</strong>：横轴为通带宽度 $\Delta\lambda \in [0, 0.8]\,\mu\mathrm{m}$，纵轴为无量纲数值；三条虚线分别为 $J^*$（蓝色）、$V^*$（紫色）及二者乘积 $\mathrm{FOM}$（棕橙色）。
   - <strong>结论解读</strong>：向左缩窄通带时，蓝色 $J^*$ 持续升高（由约 $0.71$ 升至约 $0.85$，因为高能光子被挡住、热化损耗减小）；紫色 $V^*$ 在宽带区基本平稳（约 $0.72\text{--}0.73$），但缩至约 $0.08\,\mu\mathrm{m}$ 以下后因进光量过少而急剧跌落。两者一升一降相乘，使棕橙色 $\mathrm{FOM}$ 在 $\Delta\lambda \approx 78\,\mathrm{nm}$ 处达到峰值，直观印证了命题 3.1。

- <strong>子图 2(c)：聚光比越高，最优通带越窄</strong>
   - <strong>图面含义</strong>：横轴为光学聚光因子 $C \in [1, 46{,}000]$（对数坐标），纵轴为各条件下的最优通带宽度 $\Delta\lambda^{\max}$（$\mathrm{nm}$），绘出五种温度对应的数据点。
   - <strong>结论解读</strong>：五种温度的数据点几乎重合为一条向右下方倾斜的直线，$\Delta\lambda^{\max}$ 从无聚光（$C=1$）时的约 $78\,\mathrm{nm}$ 缩窄至全聚光（$C=46{,}000$）时的约 $56\text{--}57\,\mathrm{nm}$。其物理原因很直接：<strong>聚光越强，单位面积入射光子通量越高，不需要较宽通带即可维持高开路电压与高填充因子，因此滤波器可以进一步收窄通带以削减热化损耗</strong>。

- <strong>子图 2(d)：发射体温度变化时，最优通带几乎不变（固定 $C=1$，无聚光）</strong>
   - <strong>图面含义</strong>：横轴为通带宽度 $\Delta\lambda \in [0, 0.8]\,\mu\mathrm{m}$，纵轴为发射体温度 $T_e \in [600, 5487]\,^\circ\mathrm{C}$，颜色深浅与黑色等高线标出 $50\%$、$55\%$、$60\%$ 的 $\mathrm{FOM}$ 区域。
   - <strong>结论解读</strong>：图中高效率“亮带”在宽广温度范围内几乎竖直分布于 $\Delta\lambda \approx 78\,\mathrm{nm}$ 附近，随温度变化偏移极小。在工程上，这意味着<strong>针对硅电池设计好的窄带滤波器在热源温度波动时仍接近最优，无需随温度重新设计</strong>；同时由 $55\%$ 等高线可见，无聚光条件下需 $T_e \gtrsim 1500\,^\circ\mathrm{C}$ 方可突破 $55\%$ 理想效率。

- <strong>子图 2(e)：温度越高、聚光越强，通带宽度对效率的影响越显著</strong>
   - <strong>图面含义</strong>：按五组温度（自上而下为 $5487$、$2000$、$1800$、$1500$、$1300\,^\circ\mathrm{C}$）分栏绘制，各栏横轴为聚光因子 $C \in [1, 46{,}000]$（对数刻度），纵轴为 $\mathrm{FOM} \in [38\%, 85\%]$，点色表示通带宽度 $\Delta\lambda$。
   - <strong>结论解读</strong>：该图直接反映两条规律：（1）向右增大聚光比 $C$，电池开路电压与填充因子提升，各温度下的 $\mathrm{FOM}$ 整体单调上升，且右侧高聚光区不同 $\Delta\lambda$ 对应的效率差距拉大；（2）自下而上升高发射体温度 $T_e$，根据维恩位移定律，黑体辐射中短波高能光子占比增加，高温栏（$2000\,^\circ\mathrm{C}$、$5487\,^\circ\mathrm{C}$）中宽带与窄带的效率落差远大于低温栏（$1300\,^\circ\mathrm{C}$）。因此，<strong>温度越高、聚光越强，准确控制通带宽度对系统效率的影响越突出</strong>。

### 3.2 四类传统光学薄膜设计与优化方法的数学瓶颈剖析（原文第 1, 3.2 节）

明确了理想目标谱 $T_{\mathrm{ideal}}(\lambda)$ 后，为什么不能用现成的传统薄膜设计工具直接造出这块滤波器？原文第 1 节与第 3.2 节指出了四类传统路径的深层障碍（对比见表 10）：

1. <strong>解析膜系法：四分之一波长布拉格反射镜（DBR）与 Fabry–P\'erot（F–P）谐振腔（文献 [21–24]）</strong>
   - <strong>数学推导</strong>：标准 DBR 令高低折射率层满足 $n_H d_H = n_L d_L = \frac{\lambda_0}{4}$。在中心波长 $\lambda_0$ 附近，由布洛赫波色散关系 $\cos\Lambda = \cos\delta_H\cos\delta_L - \frac{1}{2}\big(\frac{n_H}{n_L}+\frac{n_L}{n_H}\big)\sin\delta_H\sin\delta_L$ 令 $|\cos\Lambda| > 1$，可严格解出第一光子禁带（高反阻带）的相对宽度上限：
        

$$
\frac{\Delta\lambda_{\mathrm{stop}}}{\lambda_0} = \frac{4}{\pi}\arcsin\!\left(\frac{n_H - n_L}{n_H + n_L}\right).
             \tag{11}
$$

   将本文最大折射率组合 $n_H = 2.20$（$\mathrm{TiO_2}$）与 $n_L = 1.45$（$\mathrm{SiO_2}$）代入式 (11)，算得单组 DBR 相对带宽仅为 $\frac{4}{\pi}\arcsin\!\big(\frac{0.75}{3.65}\big) \approx 26.3\%$。例如中心定在 $\lambda_0 = 2000\,\mathrm{nm}$ 时，反射区仅覆盖约 $1740\text{--}2260\,\mathrm{nm}$，根本无法封堵 $1128\text{--}3000\,\mathrm{nm}$ 加 $350\text{--}949\,\mathrm{nm}$ 的超宽阻带。
   - <strong>多堆叠串扰灾难</strong>：若把多个不同中心波长 $\lambda_{0,1}, \lambda_{0,2}, \dots$ 的 DBR 与半波 F–P 腔机械串联，长波堆叠（如 $\lambda_0 = 2700\,\mathrm{nm}$）在 $\lambda_0/3 = 900\,\mathrm{nm}$、$\lambda_0/5 = 540\,\mathrm{nm}$ 等高阶谐波处及子堆叠交界面处会激发出密集的法布里-珀罗寄生透射尖峰（Ripples & Harmonic Leaks），解析公式对非周期跨倍频程相位耦合完全束手无策。

2. <strong>穷举参数遍历法（Exhaustive Parameter Sweeps）</strong>
   - <strong>组合爆炸定量计算</strong>：设总层数为 $N$，第 1 层有 3 种材料可选，后续 $N-1$ 层在相邻异质约束 $m_j \neq m_{j-1}$ 下各有 2 种材料可选；每层厚度即使按 $5\,\mathrm{nm}$ 粗步长在 $[5, 500]\,\mathrm{nm}$ 内离散为 100 档，总搜索空间大小也为：
        

$$
|\Omega_N| = 3 \times 2^{N-1} \times 100^N. \tag{12}
$$

   当 $N = 80$ 时，$|\Omega_{80}| = 3 \times 2^{79} \times 10^{160} \approx 1.81 \times 10^{184}$。哪怕每秒计算 $10^9$ 次 TMM，遍历也需要 $10^{167}$ 年。

3. <strong>纯局部梯度优化法（如光学薄膜 Needle 针法、伴随法、纯 L-BFGS-B）</strong>
   - <strong>不可微与多峰陷阱</strong>：梯度算子 $\nabla_{\boldsymbol{d}}$ 只能在<strong>固定材料排列序列</strong>后对连续实数厚度求导，无法自主决定第 $j$ 层该放 $\mathrm{TiO_2}$、$\mathrm{SiO_2}$ 还是 $\mathrm{Al_2O_3}$；更严重的是，80 层矩阵连乘展开后是 $2^{80}$ 项高频正余弦函数 $\cos\!\big(\frac{2\pi}{\lambda}\sum \pm n_j d_j\big)$ 的叠加，损失曲面犹如密布针孔的蛋托（Highly Non-convex Landscape），随机初值启动纯 L-BFGS-B 必陷劣质局部极小值。

4. <strong>无导数演化算法（GA）与贝叶斯优化（BO）（原文第 3.2 节定量对比，文献 [39]）</strong>
   - 原文第 3708 页明确引用了 Chen 等人 [39] 在同类 TPV 光谱器件逆向设计中的实测收敛耗时基准：<strong>遗传算法（GA）收敛耗时约 $5.8$ 天，贝叶斯优化（BO）耗时约 $1.24$ 天，而深度强化学习（DRL）仅需约 $0.4$ 天</strong>（分别提速 $14.5$ 倍与 $3.1$ 倍）。
   - <strong>深层算法原因</strong>：GA 依赖盲目的交叉与随机位变异，每次评估完一条光谱只保留一个标量适应度，完全丢弃了“光谱在 $700\,\mathrm{nm}$ 漏光还是在 $1050\,\mathrm{nm}$ 凹陷”的高维波长结构信息；而 BO 依赖高斯过程（GP）核矩阵求逆，单步复杂度随历史样本数 $K$ 呈 $O(K^3)$ 暴增，且在 $2N=160$ 维离散类别+厚度混合空间中欧氏距离核函数退化失效。

**表 10：多层光学滤波器传统设计方法与本文“DRL + L-BFGS-B”混合范式全方位对比**

| <strong>方法类别</strong> | <strong>离散选材</strong> | <strong>全局脱困</strong> | <strong>典型收敛耗时</strong> | <strong>面对 80 层十倍频程 TPV 滤波任务的核心表现诊断</strong> |
| :--- | :--- | :--- | :--- | :--- |
| 解析 DBR / F–P 腔 | 人工指定 | 无 | 瞬时（仅简单膜系） | 单堆叠相对带宽仅 $\sim 26\%$，多堆叠串联产生严重高阶谐波漏光 |
| 纯局部梯度（L-BFGS-B） | 不支持 | 极差 | 分钟级（困于局部） | 无法跨离散材料求导，高频干涉多峰曲面上极度依赖初始膜系 |
| 遗传算法（GA）[39] | 支持 | 较强 | $\sim 5.8$ 天 | 丢弃波长维结构特征，盲目随机变异导致样本效率极低 |
| 贝叶斯优化（BO）[39] | 勉强支持 | 中等 | $\sim 1.24$ 天 | 160 维混合空间核函数退化，GP 矩阵求逆呈 $O(K^3)$ 算力爆炸 |
| <strong>DRL + L-BFGS-B</strong> | <strong>原生支持</strong> | <strong>强</strong> | <strong>$\sim 0.4$ 天级</strong> | <strong>NN 编码全光谱特征学习组合策略，全局定材料后再连续消毛刺</strong> |

---

## 4. 核心算法数学基础：Actor-Critic 与 L-BFGS-B

本章脱离具体物理或工程应用场景，专门介绍论文所采用的两套核心优化算法——<strong>Actor-Critic 深度强化学习算法</strong>（文献 [38, 40]）与 <strong>L-BFGS-B 有界拟牛顿优化算法</strong>（文献 [41]）——的通用数学基础。每一套算法均按“核心数学推导 $\to$ 标准算法伪代码 $\to$ 简单数值任务手算演练”的顺序展开，以便在进入第 5–6 节的具体工程建模前完全掌握算法本身的计算流程。

::: math-toolbox 数学工具箱：对数导数恒等式、得分函数零期望性质与拟牛顿割线方程
本章推导依赖以下三条通用数学恒等式：
1. <strong>对数导数技巧（Log-Derivative / Likelihood-Ratio Trick）</strong>：对任意处处为正且关于参数 $\theta$ 可微的概率质量/密度函数 $p_\theta(x)$，由复合函数求导 $\nabla_\theta \log p_\theta(x) = \frac{\nabla_\theta p_\theta(x)}{p_\theta(x)}$，有：
    

$$
\nabla_\theta p_\theta(x) = p_\theta(x)\, \nabla_\theta \log p_\theta(x).
$$

   该恒等式可将“对期望外部参数求梯度 $\nabla_\theta \mathbb{E}_{x\sim p_\theta}[f(x)]$”转化为“期望内部的采样可估形式 $\mathbb{E}_{x\sim p_\theta}[f(x)\nabla_\theta\log p_\theta(x)]$”，且<strong>不要求黑箱函数 $f(x)$ 关于采样变量 $x$ 可微</strong>。
2. <strong>得分函数（Score Function）期望恒为零性质</strong>：由概率归一化恒等式 $\sum_{a\in\mathcal{A}} \pi_\theta(a \mid \boldsymbol{s}) = 1$，两边对 $\theta$ 求梯度得：
    

$$
\mathbb{E}_{a \sim \pi_\theta(\cdot\mid \boldsymbol{s})}\big[\nabla_\theta \log \pi_\theta(a \mid \boldsymbol{s})\big]
        = \sum_{a \in \mathcal{A}} \pi_\theta(a \mid \boldsymbol{s}) \frac{\nabla_\theta \pi_\theta(a \mid \boldsymbol{s})}{\pi_\theta(a \mid \boldsymbol{s})}
        = \nabla_\theta \left(\sum_{a \in \mathcal{A}} \pi_\theta(a \mid \boldsymbol{s})\right) = \nabla_\theta 1 = \boldsymbol{0}.
$$

3. <strong>拟牛顿割线方程（Secant Equation）</strong>：对二阶连续可微目标函数 $f(\boldsymbol{x})$（$\boldsymbol{x}\in\mathbb{R}^n$），由一阶泰勒展开 $\nabla f(\boldsymbol{x}_{k+1}) - \nabla f(\boldsymbol{x}_k) \approx \nabla^2 f(\boldsymbol{x}_{k+1})(\boldsymbol{x}_{k+1} - \boldsymbol{x}_k)$，记位移 $\boldsymbol{s}_k = \boldsymbol{x}_{k+1} - \boldsymbol{x}_k$、梯度差 $\boldsymbol{y}_k = \nabla f(\boldsymbol{x}_{k+1}) - \nabla f(\boldsymbol{x}_k)$，则逆海森近似矩阵 $H_{k+1} \approx [\nabla^2 f(\boldsymbol{x}_{k+1})]^{-1}$ 需满足割线方程 $H_{k+1}\boldsymbol{y}_k = \boldsymbol{s}_k$ 及正定曲率条件 $\boldsymbol{s}_k^\top \boldsymbol{y}_k > 0$。

:::

### 4.1 Actor-Critic 强化学习算法数学基础

#### 4.1.1 策略梯度演进脉络：从 REINFORCE 到优势基线再到 TD Actor-Critic

考虑一般折扣马尔可夫决策过程（MDP）$(\mathcal{S}, \mathcal{A}, P, R, \rho_0, \gamma)$：在离散决策步 $t$，智能体观测状态 $\boldsymbol{s}_t \in \mathcal{S}$，由参数为 $\theta$ 的随机策略 $\pi_\theta(a_t \mid \boldsymbol{s}_t)$ 采样动作 $a_t \in \mathcal{A}$，环境返回标量即时奖励 $R_t = R(\boldsymbol{s}_t, a_t)$ 并按转移概率 $P(\boldsymbol{s}_{t+1} \mid \boldsymbol{s}_t, a_t)$ 演化至下一状态 $\boldsymbol{s}_{t+1}$。记一条长度为 $T$ 的交互轨迹为 $\tau = (\boldsymbol{s}_0, a_0, R_0, \boldsymbol{s}_1, \dots, \boldsymbol{s}_T)$，策略优化的目标是最大化期望折扣累积回报：

$$
J(\theta) = \mathbb{E}_{\tau \sim p_\theta(\tau)}\!\left[\sum_{t=0}^{T-1} \gamma^t R_t\right], \qquad
    p_\theta(\tau) = \rho_0(\boldsymbol{s}_0) \prod_{t=0}^{T-1} \pi_\theta(a_t \mid \boldsymbol{s}_t)\, P(\boldsymbol{s}_{t+1} \mid \boldsymbol{s}_t, a_t).
     \tag{13}
$$

在策略梯度方法中，求解最大化式 (13) 经历了三个代表性阶段：
1. <strong>第一阶段：蒙特卡洛策略梯度（REINFORCE，Williams 1992）</strong>。直接用回合结束后的完整折扣回报 $G_t = \sum_{l=0}^{T-1-t}\gamma^l R_{t+l}$ 乘以对数概率梯度 $\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)$ 更新参数。其局限在于：（a）必须等待整个回合结束后才能执行一次更新；（b）整条轨迹上所有随机动作的采样噪声均累积在 $G_t$ 中，梯度方差较大，且当奖励恒正时容易产生偏移。
2. <strong>第二阶段：带状态价值基线的策略梯度（REINFORCE with Baseline）</strong>。从 $G_t$ 中减去仅依赖于状态的基线 $V^{\pi_\theta}(\boldsymbol{s}_t)$，利用中心化后的“相对好坏”引导梯度，大幅削减方差，但仍需等待回合结束统计 $G_t$。
3. <strong>第三阶段：时序差分演员–评论家架构（TD Actor-Critic，Konda & Tsitsiklis 1999 [40]）</strong>。同时维护两个参数化函数逼近器（通常为神经网络）：<strong>Actor（演员 $\pi_\theta$）</strong>负责输出动作概率分布；<strong>Critic（评论家 $V_\phi$）</strong>负责实时评估状态价值，并以单步自举差值 $\delta_t = R_t + \gamma V_\phi(\boldsymbol{s}_{t+1}) - V_\phi(\boldsymbol{s}_t)$ 替代高方差蒙特卡洛回报，实现<strong>每步即时、低方差的在线更新</strong>。

::: tex-theorem 定理：带状态价值基线的优势策略梯度定理
设环境初始分布 $\rho_0(\boldsymbol{s}_0)$ 与状态转移机制 $P(\boldsymbol{s}_{t+1}\mid \boldsymbol{s}_t, a_t)$ 均不依赖于策略参数 $\theta$。对任意仅依赖于状态 $\boldsymbol{s}_t$ 而不依赖于当步动作 $a_t$ 的实值基线函数 $b(\boldsymbol{s}_t)$，目标函数 $J(\theta)$ 的精确梯度恒可表为：

$$
\nabla_\theta J(\theta) = \mathbb{E}_{\tau \sim p_\theta(\tau)}\!\left[ \sum_{t=0}^{T-1} \gamma^t \Big( Q^{\pi_\theta}(\boldsymbol{s}_t, a_t) - b(\boldsymbol{s}_t) \Big) \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t) \right].
     \tag{14}
$$

特别地，取基线为真实状态价值函数 $b(\boldsymbol{s}_t) = V^{\pi_\theta}(\boldsymbol{s}_t)$，即得低方差的<strong>优势策略梯度</strong> $\nabla_\theta J(\theta) = \mathbb{E}_{\pi_\theta}\big[\sum_{t=0}^{T-1}\gamma^t A^{\pi_\theta}(\boldsymbol{s}_t, a_t)\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)\big]$，其中优势函数定义为 $A^{\pi_\theta}(\boldsymbol{s}_t, a_t) = Q^{\pi_\theta}(\boldsymbol{s}_t, a_t) - V^{\pi_\theta}(\boldsymbol{s}_t)$。
:::

<strong>逐步推导</strong>：<strong>第一步（轨迹对数概率消去环境动力学）</strong>：对轨迹联合概率式 (13) 取对数再对 $\theta$ 求梯度：

$$
\begin{aligned}
\nabla_\theta \log p_\theta(\tau)
    &= \underbrace{\nabla_\theta \log \rho_0(\boldsymbol{s}_0)}_{=\boldsymbol{0}}
    + \sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t)
    + \sum_{t=0}^{T-1} \underbrace{\nabla_\theta \log P(\boldsymbol{s}_{t+1} \mid \boldsymbol{s}_t, a_t)}_{=\boldsymbol{0}} \\
    &= \sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t).
\end{aligned}
$$

可见，未知的环境转移动力学项 $P$ 在求导后完全消去。应用对数导数恒等式得：

$$
\nabla_\theta J(\theta) = \mathbb{E}_{\tau \sim p_\theta}\!\left[\left(\sum_{k=0}^{T-1}\gamma^k R_k\right)\left(\sum_{t=0}^{T-1}\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)\right)\right].
$$

<strong>第二步（因果性剔除过去奖励并条件化为 $Q^{\pi_\theta}$）</strong>：由于 $t$ 时刻采样的动作 $a_t$ 不影响过去时刻 $k < t$ 已获得的奖励 $R_k$（即 $\mathbb{E}[R_k \nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)] = \mathbb{E}[R_k \mathbb{E}_{a_t\sim\pi_\theta}[\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)\mid \boldsymbol{s}_t]] = \boldsymbol{0}$），仅保留 $k \ge t$ 的未来项并提取 $\gamma^t$，再由全期望条件塔性质对 $(\boldsymbol{s}_t, a_t)$ 之后的未来轨迹求条件期望，即得动作价值函数 $Q^{\pi_\theta}(\boldsymbol{s}_t, a_t) = \mathbb{E}_{\pi_\theta}[\sum_{l=0}^{T-1-t}\gamma^l R_{t+l}\mid \boldsymbol{s}_t, a_t]$。

<strong>第三步（验证减去状态基线 $b(\boldsymbol{s}_t)$ 严格无偏）</strong>：考察基线项对期望的贡献：

$$
\mathbb{E}_{\boldsymbol{s}_t, a_t}\big[b(\boldsymbol{s}_t)\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)\big]
    = \mathbb{E}_{\boldsymbol{s}_t}\!\Big[ b(\boldsymbol{s}_t) \underbrace{\mathbb{E}_{a_t \sim \pi_\theta(\cdot\mid\boldsymbol{s}_t)}\big[\nabla_\theta\log\pi_\theta(a_t\mid\boldsymbol{s}_t)\big]}_{=\boldsymbol{0}\text{（工具箱性质 2）}} \Big] = \boldsymbol{0}.
$$

因此，减去 $b(\boldsymbol{s}_t)$ 不改变梯度的数学期望（保持无偏性），却能将围绕非零均值波动的 $Q^{\pi_\theta}$ 中心化为零均值的优势信号 $A^{\pi_\theta} = Q^{\pi_\theta} - V^{\pi_\theta}$，显著降低梯度估计方差。

::: tex-amber 基线作用示意：为何在非负奖励下必须引入价值基线 $V(\boldsymbol{s})$？
假设在状态 $\boldsymbol{s}_0$ 下仅有两个候选离散动作：$a_1$（较差，真实回报 $Q(\boldsymbol{s}_0, a_1) = +0.75$）与 $a_2$（较优，真实回报 $Q(\boldsymbol{s}_0, a_2) = +0.95$），当前策略对二者赋予等概率 $\pi_\theta(a_1\mid\boldsymbol{s}_0) = \pi_\theta(a_2\mid\boldsymbol{s}_0) = 0.50$（状态平均价值 $V(\boldsymbol{s}_0) = 0.5\times 0.75 + 0.5\times 0.95 = \mathbf{0.85}$）。若在小批量采样中偶然连续抽到 3 次较差动作 $a_1$：
- <strong>不减基线的朴素策略梯度</strong>：更新量为 $\Delta\theta \propto +0.75 \, \nabla_\theta\log\pi_\theta(a_1\mid\boldsymbol{s}_0)$。因 $+0.75 > 0$，参数更新反而会<strong>把较差动作 $a_1$ 的概率往上调高</strong>、压缩较优动作 $a_2$ 的概率，导致训练轨迹剧烈振荡；
- <strong>引入基线 $V(\boldsymbol{s}_0) = 0.85$ 后</strong>：即便抽到的是 $a_1$，其优势立变为负值 $A(\boldsymbol{s}_0, a_1) = 0.75 - 0.85 = \mathbf{-0.10} < 0$，更新量 $\Delta\theta \propto -0.10\,\nabla_\theta\log\pi_\theta(a_1\mid\boldsymbol{s}_0)$ 直接压低 $a_1$ 的概率并同步抬升 $a_2$ 的概率。

:::

#### 4.1.2 时序差分（TD）双网络协同更新与计算图

在式 (14) 中，真实的 $Q^{\pi_\theta}(\boldsymbol{s}_t, a_t)$ 与 $V^{\pi_\theta}(\boldsymbol{s}_t)$ 均未知。Actor-Critic 引入参数为 $\phi$ 的 <strong>Critic 网络 $V_\phi(\boldsymbol{s})$</strong> 在线逼近 $V^{\pi_\theta}(\boldsymbol{s})$，并利用单步贝尔曼关系 $Q^{\pi_\theta}(\boldsymbol{s}_t, a_t) = \mathbb{E}[R_t + \gamma V^{\pi_\theta}(\boldsymbol{s}_{t+1})]$ 构造单步<strong>时序差分误差（TD Error）</strong>：

$$
\delta_t = \underbrace{R_t + \gamma V_\phi(\boldsymbol{s}_{t+1})}_{\text{单步自举目标 } y_t} - V_\phi(\boldsymbol{s}_t)
    \qquad (\text{若 }\boldsymbol{s}_{t+1}\text{ 为终止状态，则置 }V_\phi(\boldsymbol{s}_{t+1}) = 0).
     \tag{15}
$$

由于 $\mathbb{E}[\delta_t \mid \boldsymbol{s}_t, a_t] \approx Q^{\pi_\theta}(\boldsymbol{s}_t, a_t) - V^{\pi_\theta}(\boldsymbol{s}_t) = A^{\pi_\theta}(\boldsymbol{s}_t, a_t)$，$\delta_t$ 既可作为 Critic 价值回归的残差信号，又可直接作为 Actor 策略梯度的单步优势估计。图 14 展示了通用 Actor-Critic 架构与环境交互的前向信号流及反向梯度流。

![图 14：通用在线 TD(0) Actor-Critic 双网络与环境交互的前向数据流（实线）及反向梯度更新路径（虚线，含停止梯度算子 sg[·] 示意）。](/images/reading-notes/drl-tpv-filter/fig14_actor_critic_flow.png)

双网络在每个时间步同步执行如下参数更新：
1. <strong>Critic 半梯度（Semi-Gradient）更新</strong>：通过停止梯度算子 $\mathrm{sg}[\cdot]$ 将自举目标 $y_t = \mathrm{sg}\big[R_t + \gamma V_\phi(\boldsymbol{s}_{t+1})\big]$ 固定为常数标签，最小化均方误差损失：
    

$$
\mathcal{L}_{\mathrm{Critic}}(\phi) = \frac{1}{2}\big(y_t - V_\phi(\boldsymbol{s}_t)\big)^2 \quad \Longrightarrow \quad
        \phi \leftarrow \phi + \alpha_c \, \delta_t \, \nabla_\phi V_\phi(\boldsymbol{s}_t).
         \tag{16}
$$

   （注：若不对 $V_\phi(\boldsymbol{s}_{t+1})$ 阻断梯度，全导数会额外引入 $+\gamma\delta_t\nabla_\phi V_\phi(\boldsymbol{s}_{t+1})$ 项，使更新过程将目标估值向当前估值反向拉低，破坏贝尔曼不动点收敛性。）
2. <strong>Actor 策略梯度更新</strong>：将 $\delta_t$ 视作标量权重（阻断其对 $\phi$ 的依赖），最小化替代策略损失：
    

$$
\mathcal{L}_{\mathrm{Actor}}(\theta) = -\mathrm{sg}[\delta_t] \cdot \log \pi_\theta(a_t \mid \boldsymbol{s}_t) \quad \Longrightarrow \quad
        \theta \leftarrow \theta + \alpha_a \, \delta_t \, \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t).
         \tag{17}
$$

   当 $\delta_t > 0$（动作表现优于当前预期）时，增大该动作的对数概率；当 $\delta_t < 0$ 时，降低该动作的对数概率。

#### 4.1.3 Actor-Critic 算法伪代码与简单任务手算演练

算法 1 给出标准单步在线 TD(0) Actor-Critic 的完整伪代码，随后通过一个极简三格路径任务手算完整执行流程。

::: tex-theorem 算法 1：标准单步在线 Actor-Critic 算法（One-Step TD Actor-Critic）
<strong>输入</strong>：折扣因子 $\gamma \in (0,1]$，Actor 学习率 $\alpha_a > 0$，Critic 学习率 $\alpha_c > 0$，总训练回合数 $E_{\max}$，单回合最大步数 $T_{\max}$  
<strong>输出</strong>：训练完成的策略网络 $\pi_\theta(a\mid\boldsymbol{s})$ 与价值网络 $V_\phi(\boldsymbol{s})$

- 随机初始化 Actor 参数 $\theta$ 与 Critic 参数 $\phi$
- <strong>循环</strong> $\mathrm{episode} = 1, 2, \dots, E_{\max}$：
  - 重置环境，获取初始状态 $\boldsymbol{s}_0$；置步数 $t \leftarrow 0$
  - <strong>当</strong> $\boldsymbol{s}_t$ 非终止状态 <strong>且</strong> $t < T_{\max}$：
    - <strong>策略采样</strong>：由 Actor 计算概率分布并采样动作 $a_t \sim \pi_\theta(\cdot \mid \boldsymbol{s}_t)$
    - <strong>环境交互</strong>：执行动作 $a_t$，观测即时奖励 $R_t$、下一状态 $\boldsymbol{s}_{t+1}$ 及终止标志 $\mathrm{done}$
    - <strong>TD 误差计算</strong>：
    - <strong>Critic 更新</strong>：$\phi \leftarrow \phi + \alpha_c \, \delta_t \, \nabla_\phi V_\phi(\boldsymbol{s}_t)$ （按式 (16） 减小 TD 残差)
    - <strong>Actor 更新</strong>：$\theta \leftarrow \theta + \alpha_a \, \delta_t \, \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t)$ （按式 (17） 沿优势方向更新)
    - 状态推进：$\boldsymbol{s}_t \leftarrow \boldsymbol{s}_{t+1}$，$t \leftarrow t + 1$
:::

::: tex-amber 简单任务手算演练 1：一维三格走廊任务完整跑通 Actor-Critic 流程
<strong>任务设定</strong>：设一维走廊包含 3 个离散状态 $\mathcal{S} = \{S_0, S_1, S_2\}$，其中 $S_2$ 为终点（终止状态，价值恒为 $0$）。在 $S_0$ 与 $S_1$ 处有两个离散动作：向左（$L$）或向右（$R$）。环境规则为：
- 在 $S_0$：选 $R$ 进入 $S_1$（$R_t = 0$）；选 $L$ 撞墙留在 $S_0$（$R_t = -1$）；
- 在 $S_1$：选 $R$ 到达终点 $S_2$（$R_t = +10$，回合结束）；选 $L$ 退回 $S_0$（$R_t = 0$）。

取 $\gamma = 0.9$、$\alpha_c = 0.2$、$\alpha_a = 0.1$。采用最简参数化：Critic 为状态价值向量 $V_\phi(S_0) = \phi_0,\, V_\phi(S_1) = \phi_1$，初始 $\phi_0 = 2.0,\, \phi_1 = 5.0$；Actor 为 Softmax 策略 $\pi_\theta(a \mid S_i) = \frac{e^{\theta_{i,a}}}{e^{\theta_{i,L}} + e^{\theta_{i,R}}}$，初始所有 $\theta_{i,a} = 0$（即左右概率均为 $0.50$）。

<strong>单回合两步手算推演（严格对照算法 1 第 5–10 行）</strong>：
1. <strong>第 1 步（$t=0$，位于 $S_0$）</strong>：
   - 采样与交互：按 $[0.5, 0.5]$ 采样得 $a_0 = R$，环境转移至 $S_1$，返回 $R_0 = 0$（未终止）；
   - 计算 TD 误差：$\delta_0 = R_0 + \gamma V_\phi(S_1) - V_\phi(S_0) = 0 + 0.9 \times 5.0 - 2.0 = \mathbf{+2.5}$（说明向右优于当前对 $S_0$ 的预期）；
   - 更新 Critic（$\frac{\partial V_\phi(S_0)}{\partial \phi_0}=1$）：$\phi_0 \leftarrow 2.0 + 0.2 \times 2.5 = \mathbf{2.50}$；
   - 更新 Actor（由 Softmax 导数 $\frac{\partial \log\pi(R\mid S_0)}{\partial \theta_{0,R}} = 1 - 0.5 = +0.5$，$\frac{\partial \log\pi(R\mid S_0)}{\partial \theta_{0,L}} = -0.5$）：
        

$$
\theta_{0,R} \leftarrow 0 + 0.1 \times 2.5 \times (+0.5) = +0.125, \qquad
            \theta_{0,L} \leftarrow 0 + 0.1 \times 2.5 \times (-0.5) = -0.125.
$$

   更新后在 $S_0$ 选择 $R$ 的概率由 $50.0\%$ 升至 $\frac{e^{0.125}}{e^{0.125}+e^{-0.125}} \approx \mathbf{56.2\%}$。

2. <strong>第 2 步（$t=1$，位于 $S_1$）</strong>：
   - 采样与交互：采样得 $a_1 = R$，进入终点 $S_2$，返回 $R_1 = +10$（$\mathrm{done}=\mathrm{True}$）；
   - 计算 TD 误差：$\delta_1 = R_1 - V_\phi(S_1) = 10.0 - 5.0 = \mathbf{+5.0}$；
   - 更新 Critic：$\phi_1 \leftarrow 5.0 + 0.2 \times 5.0 = \mathbf{6.00}$；
   - 更新 Actor：$\theta_{1,R} \leftarrow +0.25$，$\theta_{1,L} \leftarrow -0.25$，在 $S_1$ 选择 $R$ 的概率由 $50.0\%$ 升至 $\mathbf{62.2\%}$。

<strong>收敛趋势</strong>：重复上述回合后，Critic 价值逐步收敛至真实最优价值 $V(S_1) \to 10.0$、$V(S_0) \to 9.0$，Actor 策略收敛至 $\pi_\theta(R\mid S_0) \to 1$、$\pi_\theta(R\mid S_1) \to 1$，学会最优路径 $S_0 \xrightarrow{R} S_1 \xrightarrow{R} S_2$。
:::

### 4.2 L-BFGS-B 有界拟牛顿优化算法数学基础

#### 4.2.1 盒约束优化问题、BFGS 秩二更新与有限内存双循环递推

L-BFGS-B（Limited-memory Broyden–Fletcher–Goldfarb–Shanno with Bound constraints）专门用于求解高维光滑连续函数的<strong>盒约束（Box-Constrained）最小化问题</strong>：

$$
\min_{\boldsymbol{x} \in \mathbb{R}^n} \; f(\boldsymbol{x}),
    \qquad \text{s.t.}\quad l_i \le x_i \le u_i,\;\; i = 1, \dots, n,
     \tag{18}
$$

其中 $f:\mathbb{R}^n \to \mathbb{R}$ 一阶连续可微，可行域记为超矩形盒 $\mathcal{B} = \{\boldsymbol{x}\in\mathbb{R}^n \mid \boldsymbol{l} \le \boldsymbol{x} \le \boldsymbol{u}\}$。记第 $k$ 步梯度为 $\boldsymbol{g}_k = \nabla f(\boldsymbol{x}_k)$。

若直接使用一阶最速下降法 $\boldsymbol{x}_{k+1} = \boldsymbol{x}_k - \alpha_k \boldsymbol{g}_k$，当目标函数在不同坐标方向上曲率差异悬殊（即海森矩阵条件数很大，形成狭长椭圆山谷）时，迭代轨迹会在山谷两侧剧烈“之字形震荡”，收敛极慢。标准牛顿法利用精确二阶逆海森矩阵给出下降方向 $\boldsymbol{p}_k = -[\nabla^2 f(\boldsymbol{x}_k)]^{-1}\boldsymbol{g}_k$，但每步计算并求逆 $n\times n$ 矩阵需 $O(n^3)$ 算力与 $O(n^2)$ 内存。L-BFGS-B 通过以下三项数学机制解决上述瓶颈：

1. <strong>BFGS 秩二逆海森近似更新</strong>：令相邻两步位移 $\boldsymbol{s}_k = \boldsymbol{x}_{k+1} - \boldsymbol{x}_k$（本节中 $\boldsymbol{s}_k$ 专指优化变量步长位移，与 4.1 节状态符号区分）、梯度差 $\boldsymbol{y}_k = \boldsymbol{g}_{k+1} - \boldsymbol{g}_k$。在满足曲率条件 $\boldsymbol{s}_k^\top \boldsymbol{y}_k > 0$ 时，BFGS 公式在满足割线方程 $H_{k+1}\boldsymbol{y}_k = \boldsymbol{s}_k$ 与对称正定性的约束下，以最小 Frobenius 范数扰动构造下一代逆海森近似矩阵：
    

$$
H_{k+1} = V_k^\top H_k V_k + \rho_k \boldsymbol{s}_k \boldsymbol{s}_k^\top, \qquad
        V_k = I - \rho_k \boldsymbol{y}_k \boldsymbol{s}_k^\top, \qquad
        \rho_k = \frac{1}{\boldsymbol{y}_k^\top \boldsymbol{s}_k}.
         \tag{19}
$$

   该式仅依赖一阶梯度历史即可自动感知不同维度的曲率尺度，在光滑局部极小点附近具有超线性收敛速率。

2. <strong>有限内存双循环递推（L-BFGS Two-Loop Recursion）</strong>：当维度 $n$ 较大时，仍不显式存储 $n\times n$ 矩阵 $H_k$，而是仅保留最近 $m$ 步（通常 $m \in [5, 20]$）的向量对队列 $\{(\boldsymbol{s}_i, \boldsymbol{y}_i)\}_{i=k-m}^{k-1}$。以自适应对角缩放矩阵 $H_k^0 = \gamma_k I$（$\gamma_k = \frac{\boldsymbol{s}_{k-1}^\top \boldsymbol{y}_{k-1}}{\boldsymbol{y}_{k-1}^\top \boldsymbol{y}_{k-1}}$）为起点，将式 (19) 递归展开 $m$ 层，即可仅通过两次长度为 $m$ 的向量内积循环算出拟牛顿搜索方向 $\boldsymbol{p}_k = -H_k \boldsymbol{g}_k$：
    

$$
\begin{aligned}
        &\text{（反向循环）}\; \boldsymbol{q} \leftarrow \boldsymbol{g}_k;\;\; \text{对 } i=k-1,\dots,k-m:\;\;
        \xi_i \leftarrow \rho_i \boldsymbol{s}_i^\top \boldsymbol{q},\;\; \boldsymbol{q} \leftarrow \boldsymbol{q} - \xi_i \boldsymbol{y}_i; \\
        &\text{（初值缩放）}\; \boldsymbol{r} \leftarrow \gamma_k \boldsymbol{q}; \\
        &\text{（正向循环）}\; \text{对 } i=k-m,\dots,k-1:\;\;
        \zeta_i \leftarrow \rho_i \boldsymbol{y}_i^\top \boldsymbol{r},\;\; \boldsymbol{r} \leftarrow \boldsymbol{r} + \boldsymbol{s}_i (\xi_i - \zeta_i); \\
        &\text{（输出方向）}\; \boldsymbol{p}_k = -\boldsymbol{r}.
    \end{aligned}
     \tag{20}
$$

   每步计算量与内存占用均从 $O(n^2)$ 降至 $O(mn)$。

3. <strong>广义柯西点活跃边界识别与强 Wolfe 线搜索</strong>：为处理盒约束 $\boldsymbol{l} \le \boldsymbol{x} \le \boldsymbol{u}$，定义分量级盒投影算子：
    

$$
\big[P_{\mathcal{B}}(\boldsymbol{x})\big]_i = \min\!\big(\max(x_i, l_i),\, u_i\big), \qquad i = 1, \dots, n.
$$

   在每步迭代开始时，L-BFGS-B 构造当前点的二次局部模型 $m_k(\boldsymbol{x}) = f(\boldsymbol{x}_k) + \boldsymbol{g}_k^\top (\boldsymbol{x}-\boldsymbol{x}_k) + \frac{1}{2}(\boldsymbol{x}-\boldsymbol{x}_k)^\top B_k (\boldsymbol{x}-\boldsymbol{x}_k)$（$B_k = H_k^{-1}$），沿分段线性投影负梯度折线 $\boldsymbol{x}(t) = P_{\mathcal{B}}(\boldsymbol{x}_k - t \boldsymbol{g}_k)$（$t \ge 0$）搜索首个局部极小点，称为<strong>广义柯西点（Generalized Cauchy Point）</strong> $\boldsymbol{x}^c$：
   - 凡在 $\boldsymbol{x}^c$ 处触及上界或下界且负梯度仍指向盒外的分量，归入<strong>活跃约束集 $\mathcal{A}_k$</strong>，在本步固定于对应边界值；
   - 其余严格位于边界内部的分量构成<strong>自由变量集 $\mathcal{F}_k$</strong>，在 $\mathcal{F}_k$ 子空间内执行双循环递推求得二阶加速方向 $\boldsymbol{p}_k$；
   - 最后在保证 $\boldsymbol{x}_k + \alpha \boldsymbol{p}_k \in \mathcal{B}$ 的可行步长区间内执行<strong>强 Wolfe 线搜索</strong>，寻找步长 $\alpha_k > 0$ 同时满足充分下降条件与曲率条件：
        

$$
f(\boldsymbol{x}_k + \alpha_k \boldsymbol{p}_k) \le f(\boldsymbol{x}_k) + c_1 \alpha_k \boldsymbol{g}_k^\top \boldsymbol{p}_k, \qquad
            \big|\nabla f(\boldsymbol{x}_k + \alpha_k \boldsymbol{p}_k)^\top \boldsymbol{p}_k\big| \le c_2 \big|\boldsymbol{g}_k^\top \boldsymbol{p}_k\big|,
             \tag{21}
$$

   其中典型常数取 $c_1 = 10^{-4},\, c_2 = 0.9$。强 Wolfe 条件保证目标函数严格单调下降且 $\boldsymbol{s}_k^\top \boldsymbol{y}_k > 0$，确保逆海森近似恒正定。算法终止判据为投影梯度范数 $\|\boldsymbol{x}_k - P_{\mathcal{B}}(\boldsymbol{x}_k - \boldsymbol{g}_k)\|_\infty \le \epsilon$（即满足盒约束 KKT 一阶最优性条件）。

#### 4.2.2 L-BFGS-B 算法伪代码与简单任务手算演练

算法 2 总结了标准 L-BFGS-B 的迭代流程，随后的二维二次谷算例将逐数展示边界约束激活与双循环加速如何协同工作。

::: tex-theorem 算法 2：L-BFGS-B 有界有限内存拟牛顿优化算法
<strong>输入</strong>：连续可微目标函数 $f(\boldsymbol{x})$ 及梯度 $\nabla f(\boldsymbol{x})$，盒约束边界 $\boldsymbol{l}, \boldsymbol{u} \in \mathbb{R}^n$，初始可行点 $\boldsymbol{x}_0 \in \mathcal{B}$，记忆窗口大小 $m$（如 $m=10$），收敛阈值 $\epsilon > 0$，最大迭代步数 $K_{\max}$  
<strong>输出</strong>：满足盒约束局部最优解 $\boldsymbol{x}^*$

- 计算初始梯度 $\boldsymbol{g}_0 \leftarrow \nabla f(\boldsymbol{x}_0)$；初始化空历史队列 $\mathcal{Q} \leftarrow \emptyset$
- <strong>循环</strong> $k = 0, 1, \dots, K_{\max}-1$：
  - <strong>收敛检查</strong>：若 $\|\boldsymbol{x}_k - P_{\mathcal{B}}(\boldsymbol{x}_k - \boldsymbol{g}_k)\|_\infty \le \epsilon$，则<strong>终止</strong>并输出 $\boldsymbol{x}^* \leftarrow \boldsymbol{x}_k$
  - <strong>广义柯西点识别边界</strong>：沿投影折线 $\boldsymbol{x}(t) = P_{\mathcal{B}}(\boldsymbol{x}_k - t\boldsymbol{g}_k)$ 求首个局部极小点 $\boldsymbol{x}^c$，划分活跃集 $\mathcal{A}_k$（锁定在上下界）与自由变量集 $\mathcal{F}_k$
  - <strong>自由子空间求二阶方向</strong>：
  - <strong>若</strong> $\mathcal{Q}$ 为空（$k=0$）：
    - 自由分量取负梯度方向 $\boldsymbol{p}_{k,\mathcal{F}_k} \leftarrow -\boldsymbol{g}_{k,\mathcal{F}_k}$，活跃分量置 $\boldsymbol{p}_{k,\mathcal{A}_k} \leftarrow \boldsymbol{0}$
  - <strong>否则</strong>：
    - 在自由变量子空间 $\mathcal{F}_k$ 上调用双循环递推式 (20) 计算拟牛顿方向 $\boldsymbol{p}_{k,\mathcal{F}_k}$，活跃分量置 $\boldsymbol{p}_{k,\mathcal{A}_k} \leftarrow \boldsymbol{0}$
  - <strong>可行域强 Wolfe 线搜索</strong>：在满足 $\boldsymbol{x}_k + \alpha \boldsymbol{p}_k \in \mathcal{B}$ 的范围内求步长 $\alpha_k > 0$ 满足式 (21)
  - <strong>状态与梯度更新</strong>：$\boldsymbol{x}_{k+1} \leftarrow P_{\mathcal{B}}(\boldsymbol{x}_k + \alpha_k \boldsymbol{p}_k)$，$\boldsymbol{g}_{k+1} \leftarrow \nabla f(\boldsymbol{x}_{k+1})$
  - <strong>更新有限内存历史队列</strong>：计算 $\boldsymbol{s}_k \leftarrow \boldsymbol{x}_{k+1} - \boldsymbol{x}_k$，$\boldsymbol{y}_k \leftarrow \boldsymbol{g}_{k+1} - \boldsymbol{g}_k$
  - <strong>若</strong> $\boldsymbol{s}_k^\top \boldsymbol{y}_k > 10^{-10}\|\boldsymbol{y}_k\|_2^2$：
    - 若 $|\mathcal{Q}| = m$ 则弹出最早一对，将 $(\boldsymbol{s}_k, \boldsymbol{y}_k)$ 压入 $\mathcal{Q}$ 尾部
:::

::: tex-amber 简单任务手算演练 2：二维盒约束狭长椭圆谷 L-BFGS-B 迭代数值演练
<strong>任务设定</strong>：求解如下二维盒约束最小化问题：

$$
\min_{x_1, x_2}\; f(x_1, x_2) = 50(x_1 - 1)^2 + 0.5(x_2 - 5)^2,
    \qquad \text{s.t.}\quad 2 \le x_1 \le 10,\;\; 0 \le x_2 \le 10.
$$

该问题具备两项典型特征：（1）$x_1$ 方向曲率（$100$）是 $x_2$ 方向曲率（$1$）的 $100$ 倍，条件数高；（2）无约束极小点 $(1, 5)$ 位于可行域左侧外部，因此真实盒约束最优解应为边界点 $\boldsymbol{x}^* = [2.0,\; 5.0]^\top$。取初始可行点 $\boldsymbol{x}_0 = [2.0,\; 1.0]^\top$，$m = 5$：
1. <strong>第 0 步（广义柯西点锁定活跃下界 + 首次自由步试探）</strong>：
   - 计算梯度：$\boldsymbol{g}_0 = [100(2-1),\; 1.0(1-5)]^\top = [+100.0,\; -4.0]^\top$；
   - 投影折线 $\boldsymbol{x}(t) = P_{\mathcal{B}}(\boldsymbol{x}_0 - t\boldsymbol{g}_0) = \big[\max(2,\; 2-100t),\; \min(10,\; 1+4t)\big]^\top$。对任意 $t>0$，$x_1(t) \equiv 2.0$ 始终被挡在下界处，而 $x_2(t)$ 沿正方向自由推进。故广义柯西点立即锁定<strong>活跃集 $\mathcal{A}_0 = \{1\}$（$x_1 \equiv 2.0$）</strong>，<strong>自由集 $\mathcal{F}_0 = \{2\}$</strong>——彻底消除了 $g_{0,1}=100$ 对步长的拖累；
   - 此时历史队列 $\mathcal{Q}$ 为空，在自由分量 $x_2$ 上沿负梯度试探一步至 $\boldsymbol{x}_1 = [2.0,\; 2.0]^\top$（目标值由 $58.0$ 降至 $54.5$），算得新梯度 $\boldsymbol{g}_1 = [+100.0,\; -3.0]^\top$；
   - 记录历史向量对：$\boldsymbol{s}_0 = [0,\; +1.0]^\top$，$\boldsymbol{y}_0 = [0,\; +1.0]^\top$，检验 $\boldsymbol{s}_0^\top \boldsymbol{y}_0 = +1.0 > 0$，压入 $\mathcal{Q}$，对应 $\rho_0 = 1.0$。

2. <strong>第 1 步（自由子空间双循环递推一步命中精确解）</strong>：
   - 再次检查广义柯西点，仍锁定活跃集 $\mathcal{A}_1 = \{1\}$（$x_1 \equiv 2.0$），仅对自由变量 $x_2$ 调用式 (20) 双循环递推（自由分量 $g_{1,2} = -3.0,\, s_{0,2} = 1.0,\, y_{0,2} = 1.0,\, \rho_0 = 1.0$）：
      - 反向循环：$q \leftarrow -3.0$；$\xi_0 \leftarrow 1.0\times 1.0\times (-3.0) = -3.0$；$q \leftarrow -3.0 - (-3.0)\times 1.0 = 0$；
      - 初值缩放：$\gamma_1 = \frac{s_{0,2}y_{0,2}}{y_{0,2}^2} = 1.0$，$r \leftarrow \gamma_1 q = 0$；
      - 正向循环：$\zeta_0 \leftarrow 1.0\times 1.0\times 0 = 0$；$r \leftarrow 0 + 1.0\times(-3.0 - 0) = -3.0$；
      - 搜索方向：$p_{1,2} = -r = +3.0$（完整方向 $\boldsymbol{p}_1 = [0,\; +3.0]^\top$）。

   - 线搜索取步长 $\alpha_1 = 1.0$，更新得 $\boldsymbol{x}_2 = \boldsymbol{x}_1 + 1.0\cdot\boldsymbol{p}_1 = \mathbf{[2.0,\; 5.0]^\top}$；
   - 计算新梯度 $\boldsymbol{g}_2 = [+100.0,\; 0.0]^\top$，检验投影梯度 $\boldsymbol{x}_2 - P_{\mathcal{B}}(\boldsymbol{x}_2 - \boldsymbol{g}_2) = [2.0,\; 5.0]^\top - [2.0,\; 5.0]^\top = \boldsymbol{0}$，严格满足 KKT 条件，算法终止并精确输出约束最优解 $\boldsymbol{x}^* = [2.0,\; 5.0]^\top$。

:::

---

## 5. 强化学习如何应用于薄膜设计：MDP 全要素深度拆解

原文 Figure 3（图 15）给出了整套混合智能设计系统的工程架构图。本节从交叉建模视角，把图中左、中、右三大功能块拆解到每一个张量维度、每一条概率掩码公式与每一类变量的连续/离散属性。

![图 15：原文 Figure 3：多层光学滤波器深度强化学习（DRL）与拟牛顿微调（L-BFGS-B）完整架构图。（左）环境静态输入（预设层数 N、平顶目标谱 T_{ideal}、材料色散表 ñ_j(λ)）与智能体可选动作列表（Materials: TiO_2, SiO_2, Al_2O_3；Thickness: [5, 10, …, 500] nm）；（中）在线训练闭环：TMM 计算当前构型透射谱作为状态输入 Actor-Critic 网络，式 (7) 计算光谱加权奖励反馈给 Critic，Critic 利用 TD 误差引导 Actor 迭代更新并提议新膜系；（右）后处理微调：训练结束后固定最优材料序列，仅对膜厚运行 L-BFGS-B 拟牛顿法连续精修。](/images/reading-notes/drl-tpv-filter/fig15_fig3_drl_framework.png)

### 5.1 环境封装（Environment Setup）与状态空间 $\mathcal{S}$ 设计要点

在每个训练任务启动前，环境预先锁定三项全局静态参数：（1）总层数 $N$（论文系统考察了 $N \in \{30, 40, 50, 60, 70, 80, 90\}$）；（2）波长采样网格 $\{\lambda_1, \dots, \lambda_M\} \subset [350, 3000]\,\mathrm{nm}$ 及三种材料在该网格上的室温复折射率查找表；（3）给定带宽 $\Delta\lambda$ 的平顶目标透射谱向量 $\boldsymbol{T}_{\mathrm{ideal}} \in \{0, 1\}^M$。

在任意决策步 $t$，环境向智能体输出的状态张量 $\boldsymbol{s}_t$ 严格定义为当前 $N$ 层薄膜配置经式 (4) TMM 算出的<strong>全波段透射率光谱向量</strong>：

$$
\boldsymbol{s}_t = \big[\, T_{\mathrm{TMM}}(\lambda_1),\, T_{\mathrm{TMM}}(\lambda_2),\, \dots,\, T_{\mathrm{TMM}}(\lambda_M) \,\big]^\top \in [0, 1]^M.
     \tag{22}
$$

::: math-deriv 设计分析：为什么用“光谱响应向量 $T_{\mathrm{TMM}}(\boldsymbol{\lambda})$”做状态，优于用“结构参数向量 $(\boldsymbol{m}, \boldsymbol{d})$”做状态？
在交叉学科 RL 设计中，初学者最容易直接把结构参数 $\big[(m_1, d_1), \dots, (m_N, d_N)\big]$ 当作状态喂给神经网络。本文反其道而行之，直接用物理响应曲线 $\boldsymbol{s}_t = T_{\mathrm{TMM}}(\boldsymbol{\lambda})$ 作为状态，具备四项决定性优势：
1. <strong>物理求解器卸载高阶非线性负担</strong>：从结构参数 $(\boldsymbol{m}, \boldsymbol{d})$ 到光谱 $T_{\mathrm{TMM}}(\lambda)$ 隔着 $N=80$ 个复数三角函数矩阵连乘，函数极其陡峭震荡；而从当前光谱 $\boldsymbol{s}_t$ 到奖励 $R_t$ 只隔着一层线性加权绝对差。把 $T_{\mathrm{TMM}}(\boldsymbol{\lambda})$ 直接喂给 Critic 和 Actor，网络一眼就能“看”出当前是在 $600\,\mathrm{nm}$ 出现了寄生漏光尖峰，还是在 $1050\,\mathrm{nm}$ 通带中心塌陷，极大地简化了价值函数 $V_\phi(\boldsymbol{s})$ 的曲面复杂度。
2. <strong>天然消除参数冗余简并（Degeneracy Invariance）</strong>：在光学薄膜中，两组截然不同的膜厚序列可能产生极为相近的透射谱；在光谱空间中它们自然聚合为相近状态点，有助于 Critic 泛化共享价值估计。
3. <strong>跨层数输入维度恒定</strong>：无论设计 30 层、50 层还是 80 层滤波器，波长采样点数 $M$ 保持恒定，Actor/Critic 前端特征提取层无需随层数 $N$ 重构输入维度。
4. <strong>免人工特征缩放的 $[0, 1]$ 天然归一化</strong>：能量透射率物理满足 $0 \le T_{\mathrm{TMM}}(\lambda_k) \le 1$，所有输入神经元天然同量纲、同尺度，彻底杜绝了因波长、纳米厚度与离散独热码数值跨度悬殊引发的梯度病态。

:::

### 5.2 动作空间 $\mathcal{A}$ 编码、$5\,\mathrm{nm}$ 步长光学依据与相邻异质掩码公式

根据原文第 3.2 节与图 15 左下角“Actions (ML choices)”框图，DRL 阶段的动作空间用于生成完整的 $N$ 层薄膜序列 $a_t = \{(m_j, d_j^{\mathrm{DRL}})\}_{j=1}^N$，包含以下三项精确机制：

1. <strong>三元离散材料集合与条件掩码概率分布（Enforcing $m_j \neq m_{j-1}$）</strong>：
   定义候选材料索引集 $\mathcal{M} = \{0: \mathrm{TiO_2},\; 1: \mathrm{SiO_2},\; 2: \mathrm{Al_2O_3}\}$。在确定第 1 层材料时，Actor 材料输出头给出原始未归一化对数几率（Logits）$\boldsymbol{z}_1 \in \mathbb{R}^3$，直接由标准 Softmax 采样 $m_1 \sim \mathrm{Cat}(\mathrm{Softmax}(\boldsymbol{z}_1))$；而在确定第 $j \ge 2$ 层材料时，为 100% 强制满足<strong>相邻两层禁止使用同种材料</strong>的物理硬约束 $m_j \neq m_{j-1}$，对第 $m_{j-1}$ 类施加负无穷掩码后重新归一化：
    

$$
\pi_\theta(m_j = c \mid m_{j-1}, \boldsymbol{s}_t) =
        \begin{cases}
            0, & \text{若 } c = m_{j-1}, \\[6pt]
            \dfrac{\exp(z_{j,c}(\boldsymbol{s}_t))}{\sum_{c' \in \mathcal{M} \setminus \{m_{j-1}\}} \exp(z_{j,c'}(\boldsymbol{s}_t))}, & \text{若 } c \neq m_{j-1}.
        \end{cases}
         \tag{23}
$$

   如此一来：（a）任何采样出的膜系永远不会出现诸如 $\mathrm{TiO_2} \mid \mathrm{TiO_2}$ 这样无界面反射、无效占用层数的退化合并层；（b）每次材料二选一的对数似然 $\log \pi_\theta(m_j \mid m_{j-1}, \boldsymbol{s}_t)$ 对未被屏蔽的两个 logits 完全光滑可微，可直接回传策略梯度。
2. <strong>离散膜厚网格（$5\,\mathrm{nm}$ 等差步长）的光学分辨率核算</strong>：
   在 DRL 阶段，每层膜厚取自等差集合 $\mathcal{D} = \{5, 10, 15, \dots, 500\}\,\mathrm{nm}$（共 $|\mathcal{D}| = 100$ 档）。为什么以 $5\,\mathrm{nm}$ 为步长、$500\,\mathrm{nm}$ 为上限？
   - <strong>上限 $500\,\mathrm{nm}$ 的物理依据</strong>：在最长目标波长 $\lambda_{\max} = 3000\,\mathrm{nm}$ 处，低折射率材料 $\mathrm{SiO_2}$（$n \approx 1.42$）的四分之一波长光学厚度对应物理厚度为 $d_{\lambda/4} = \frac{3000}{4 \times 1.42} \approx 528\,\mathrm{nm}$，高折射率 $\mathrm{TiO_2}$（$n \approx 2.20$）对应 $d_{\lambda/4} = \frac{3000}{4 \times 2.20} \approx 341\,\mathrm{nm}$。因此 $500\,\mathrm{nm}$ 上限恰好覆盖了直至 $3000\,\mathrm{nm}$ 中红外边界所需的全套四分之一波长高反构建块。
   - <strong>步长 $\Delta d = 5\,\mathrm{nm}$ 的相位分辨率依据</strong>：在最短波长边界 $\lambda_{\min} = 350\,\mathrm{nm}$ 处，即便在高折射率 $\mathrm{TiO_2}$ 中，$5\,\mathrm{nm}$ 步长对应的单程相位步进也仅为 $\Delta\delta = \frac{2\pi \times 2.2 \times 5}{350} \approx 0.063\pi$（即仅约 $\lambda/32$ 光学厚度）；而在硅带隙核心区 $\lambda \approx 1050\,\mathrm{nm}$ 处仅对应约 $\lambda/100$ 光学厚度。这意味着 $5\,\mathrm{nm}$ 网格既把连续无穷空间压缩为有限的 100 档离散选择以便 RL 快速探索全局主吸引盆地，又具备了足够高的相位采样率而不会漏掉任何主干涉极值谷。

3. <strong>联合动作对数概率分解</strong>：整套 $N$ 层配置动作的总对数似然由各层材料与厚度分支对数概率求和给出：
    

$$
\log \pi_\theta(a_t \mid \boldsymbol{s}_t) = \log \pi_\theta(m_1 \mid \boldsymbol{s}_t) + \sum_{j=2}^{N} \log \pi_\theta(m_j \mid m_{j-1}, \boldsymbol{s}_t) + \sum_{j=1}^{N} \log \pi_\theta(d_j^{\mathrm{DRL}} \mid \boldsymbol{s}_t). \tag{24}
$$

### 5.3 物理信息奖励函数（原文式 7）逐项剖析与防死锁反例证明

原文第 3708 页式 (7) 给出了每步 TMM 仿真后的即时标量奖励计算公式：

$$
\mathrm{reward} = 1 - \left\langle \frac{a\,|\Delta T_{\mathrm{I}}| + b\,|\Delta T_{\mathrm{II}}| + c\,|\Delta T_{\mathrm{III}}|}{a + b + c} \right\rangle, \qquad
    \Delta T(\lambda) = T_{\mathrm{ideal}}(\lambda) - T_{\mathrm{TMM}}(\lambda).
    \tag{原文 7}
    
$$

为了理解式 (原文 7) 中分区域黑体能量权重 $(a, b, c)$（对应原文支撑材料 Figure S2）为何至关重要，我们做一个定量的<strong>反例数值计算</strong>：

::: tex-amber 反例证明：如果不加黑体能量权重 $(a,b,c)$，强化学习会导致何种退化策略？
假设针对 80 层设计目标：总波长区间为 $[350, 3000]\,\mathrm{nm}$（总跨度 $L_{\mathrm{tot}} = 2650\,\mathrm{nm}$，均匀采样 $1\,\mathrm{nm}$ 一点共 $2651$ 个点），其中：
- 区域 I（短波阻带，$350\text{--}949\,\mathrm{nm}$）：宽 $600\,\mathrm{nm}$，理想值 $T_{\mathrm{ideal}} = 0$；
- 区域 II（发电通带，$950\text{--}1127\,\mathrm{nm}$）：宽仅 $178\,\mathrm{nm}$（仅占总波长跨度的 <strong>$6.71\%$</strong>），理想值 $T_{\mathrm{ideal}} = 1$；
- 区域 III（长波阻带，$1128\text{--}3000\,\mathrm{nm}$）：宽 $1872\,\mathrm{nm}$，理想值 $T_{\mathrm{ideal}} = 0$。

<strong>反例情形（无权重均匀平均）</strong>：若直接用普通全波段平均绝对误差 $R_{\mathrm{naive}} = 1 - \frac{1}{M}\sum_{k=1}^M |T_{\mathrm{ideal}}(\lambda_k) - T_{\mathrm{TMM}}(\lambda_k)|$：
若智能体输出一面<strong>全波段高反射镜</strong>（令全波段 $T_{\mathrm{TMM}}(\lambda) \equiv 0$），它在区域 I 和区域 III 的误差均为 $0$，仅在窄小的区域 II 损失 $6.71\%$，即可获得 <strong>$R_{\mathrm{naive}} = 1 - 0.0671 = 0.9329$</strong> 的高分。而一旦策略试图在 $950\text{--}1127\,\mathrm{nm}$ 打开透射窗口，初期往往伴随邻近波段轻微漏光，总分反而从 $0.933$ 下降至 $0.85$，梯度会推动策略重新关闭通带，最终收敛至<strong>发电功率为 $0$、$\mathrm{FOM} = 0\%$ 的退化解</strong>。

<strong>引入黑体光谱能量占比权重 $(a, b, c)$ 后的物理矫正</strong>：在 $T_e = 1800\,^\circ\mathrm{C}$（$2073\,\mathrm{K}$）下，由维恩位移定律可知黑体辐射峰值恰位于 $\lambda_{\mathrm{peak}} = \frac{2898}{2073} \approx 1398\,\mathrm{nm}$，紧贴区域 II 与区域 III 交界处。用各区黑体能量占比设定 $(a, b, c)$ 并对各区内部均值加权求和 $\mathrm{reward} = 1 - \frac{a\,\overline{|\Delta T_{\mathrm{I}}|} + b\,\overline{|\Delta T_{\mathrm{II}}|} + c\,\overline{|\Delta T_{\mathrm{III}}|}}{a+b+c}$ 后：全反射退化解在区域 II 的平均误差为 $\overline{|\Delta T_{\mathrm{II}}|} = 1.0$，将扣除 $\frac{b}{a+b+c}$ 比例的分数，从而有效抑制“关闭通带获取高分”的退化行为。
:::

同时注意式 (原文 7) 的三个优良数学性质：（1）<strong>严格有界性</strong>：因 $|\Delta T(\lambda)| \in [0, 1]$ 且 $a,b,c > 0$，恒有 $\mathrm{reward} \in [0, 1]$；（2）<strong>零延迟稠密性</strong>：无需像多步博弈那样等回合结束，每次 TMM 矩阵乘法只需几毫秒即可给出精确标量反馈；（3）<strong>对 L-BFGS-B 分段光滑可微</strong>：在微调阶段固定材料后，除极少数 $\Delta T(\lambda)=0$ 的穿越点外，$|\Delta T(\lambda)|$ 关于膜厚 $\boldsymbol{d}$ 处处存在连续解析导数。

### 5.4 全流程连续变量与离散变量完整分类总表

为系统厘清数据流中每一处张量的离散/连续属性，表 11 给出了贯穿全篇四个阶段的逐变量核查清单。

**表 11：热光伏滤波器设计全生命周期中的连续变量与离散变量逐项拆解总表**

| <strong>阶段模块</strong> | <strong>变量名称与数学符号</strong> | <strong>离散 / 连续属性</strong> | <strong>精确维度、取值集合及在算法中的传递机制</strong> |
| :--- | :--- | :--- | :--- |
| 全局环境预设 | 薄膜总层数 $N$ | <strong>离散正整数</strong> | 单次实验固定常数，遍历 $\{30, 40, 50, 60, 70, 80, 90\}$ |
| 全局环境预设 | 波长点 $\lambda_k$ 与光子能量 $E_k$ | <strong>连续物理量（网格采样）</strong> | $\lambda \in [350, 3000]\,\mathrm{nm}$，计算机内离散化为 $M$ 个等距波长点 |
| 全局环境预设 | 复折射率谱 $\tilde{n}_c(\lambda_k)$ | <strong>连续复数函数</strong> | $3 \times M$ 复数查找表，实部 $n \in [1.4, 2.5]$，虚部 $k \ge 0$ |
| 全局环境预设 | 理想目标谱 $T_{\mathrm{ideal}}(\lambda_k)$ | <strong>二值阶跃目标</strong> | 通带 Zone II 取 $1.0$，阻带 Zone I & III 取 $0.0$ |
| 全局环境预设 | 黑体三区权重 $(a, b, c)$ | <strong>连续正实标量</strong> | 由发射体温度下各区普朗克辐射功率占比积分确定 |
| <strong>DRL 状态 $\mathcal{S}$</strong> | 透射光谱向量 $\boldsymbol{s}_t = T_{\mathrm{TMM}}(\boldsymbol{\lambda})$ | <strong>连续实向量</strong> | $\boldsymbol{s}_t \in [0, 1]^M$，由 TMM 输出并直接作为 Actor 与 Critic 输入 |
| <strong>DRL 动作 $\mathcal{A}$</strong> | 各层材料类别 $m_j$ ($j=1..N$) | <strong>离散无序类别</strong> | $m_j \in \{0:\mathrm{TiO_2}, 1:\mathrm{SiO_2}, 2:\mathrm{Al_2O_3}\}$，强制硬掩码 $m_j \neq m_{j-1}$ |
| <strong>DRL 动作 $\mathcal{A}$</strong> | 各层粗粒度膜厚 $d_j^{\mathrm{DRL}}$ | <strong>离散有序等差网格</strong> | $d_j^{\mathrm{DRL}} \in \{5, 10, 15, \dots, 500\}\,\mathrm{nm}$（步长 $5\,\mathrm{nm}$，共 100 档） |
| <strong>DRL 奖励 $R$</strong> | 光谱贴合奖励 $R_t$（式 7） | <strong>连续有界实标量</strong> | $R_t \in [0, 1]$，每步交互即时返回的稠密标量信号 |
| DRL 网络内部 | 估值 $V_\phi(\boldsymbol{s}_t)$、TD 误差 $\delta_t$ | <strong>连续实标量</strong> | $\delta_t = R_t + \gamma V_\phi(\boldsymbol{s}_{t+1}) - V_\phi(\boldsymbol{s}_t) \in \mathbb{R}$，充当优势估计 |
| DRL 网络内部 | 网络参数 $\theta, \phi$ 与激活特征 | <strong>连续可微实张量</strong> | 通过反向传播按式 (16)–(17) 沿实数流形梯度更新 |
| <strong>L-BFGS-B 精修</strong> | 冻结最优材料序列 $\boldsymbol{m}^*$ | <strong>固定离散向量</strong> | 继承自 DRL 历史最高奖励构型，微调全程锁死不变 |
| <strong>L-BFGS-B 精修</strong> | 连续精修膜厚向量 $\boldsymbol{d}^*$ | <strong>连续有界实向量</strong> | 解除 $5\,\mathrm{nm}$ 网格限制，$\boldsymbol{d}^* \in [5, 500]^N \subset \mathbb{R}^N$ 连续实数优化 |
| 器件与公差评估 | $T_e, C, V_m, J_m, V_{oc}, J_{sc}, FF, \mathrm{FOM}$ | <strong>连续实变量</strong> | 代入细平衡式 (1)–(6) 评估真实光电转换效率极限 |
| 器件与公差评估 | 制造厚度随机扰动 $\delta d_j$ | <strong>连续均匀随机变量</strong> | $\delta d_j \sim \mathcal{U}(-\Delta\ell, +\Delta\ell)$，$\Delta\ell \in \{2, 5, 10, 15\}\,\mathrm{nm}$，20 组随机种子 |

---

## 6. 算法完整执行流程拆解与微缩手算数值推演

### 6.1 双阶段完整工程级伪代码

算法 3 给出了将“TMM 正向物理计算 + 相邻异质掩码 Actor-Critic 5,000 回合训练 + L-BFGS-B 连续膜厚微调 + 细平衡 FOM 评估”完全串接的端到端伪代码。

::: tex-theorem 算法 3：热光伏多层滤波器“Actor-Critic 全局探索 + L-BFGS-B 连续微调”端到端精确流程
<strong>输入</strong>：预设层数 $N$（如 $80$），波长采样点 $\{\lambda_k\}_{k=1}^M \subset [350, 3000]\,\mathrm{nm}$，室温复折射率表 $\tilde{n}_c(\lambda_k)$，理想平顶谱 $T_{\mathrm{ideal}}(\lambda_k)$，黑体三区能量权重 $(a,b,c)$，回合数 $E_{\max}=5000$，单回合步数 $T_{\mathrm{ep}}$，折扣因子 $\gamma$，学习率 $\alpha_a, \alpha_c$  
<strong>输出</strong>：最优离散材料序列 $\boldsymbol{m}^*$，精调连续膜厚向量 $\boldsymbol{d}^*$，全温区/聚光比效率指标 $\mathrm{FOM}(T_e, C)$

- 随机初始化 Actor 策略网络参数 $\theta$ 与 Critic 价值网络参数 $\phi$；初始化全局最高奖励 $R_{\mathrm{best}} \leftarrow -1$
- <strong>// ==================== 第一阶段：Actor-Critic 离散-组合全局搜索 ====================</strong>
- <strong>循环</strong> $\mathrm{ep} = 1, 2, \dots, E_{\max}$：
  - 随机采样合法初始膜系：$m_1^{(0)} \sim \mathcal{U}\{0,1,2\}$；对 $j=2..N$ 采样 $m_j^{(0)} \sim \mathcal{U}(\{0,1,2\}\setminus\{m_{j-1}^{(0)}\})$；$d_j^{(0)} \sim \mathcal{U}\{5,10,\dots,500\}\,\mathrm{nm}$
  - 调用 TMM（式 1–4）计算初始透射光谱状态 $\boldsymbol{s}_0 \leftarrow T_{\mathrm{TMM}}\big(\boldsymbol{\lambda};\, \boldsymbol{m}^{(0)}, \boldsymbol{d}^{(0)}\big) \in [0,1]^M$
  - <strong>循环</strong> $t = 0, 1, \dots, T_{\mathrm{ep}} - 1$：
    - Critic 前向传播输出当前光谱状态价值估计 $v_t \leftarrow V_\phi(\boldsymbol{s}_t)$
    - Actor 前向传播生成各层原始 logits；按式 (23) 逐层屏蔽 $m_{j-1}$ 采样新材料序列 $\boldsymbol{m}^{(t+1)}$，并在 100 档网格上采样粗膜厚 $\boldsymbol{d}^{(t+1)}$，组成动作 $a_t = (\boldsymbol{m}^{(t+1)}, \boldsymbol{d}^{(t+1)})$，记录 $\log \pi_\theta(a_t \mid \boldsymbol{s}_t)$
    - 调用 TMM 计算新膜系透射光谱 $\boldsymbol{s}_{t+1} \leftarrow T_{\mathrm{TMM}}(\boldsymbol{\lambda};\, a_t) \in [0,1]^M$
    - 分三区计算 $\Delta T(\lambda_k) = T_{\mathrm{ideal}}(\lambda_k) - s_{t+1,k}$，按式 (原文 7) 算出即时标量奖励 $R_t \in [0, 1]$
    - <strong>若</strong> $R_t > R_{\mathrm{best}}$：
      - $R_{\mathrm{best}} \leftarrow R_t$，保存最优快照 $(\boldsymbol{m}^*, \boldsymbol{d}^{\mathrm{DRL}}) \leftarrow (\boldsymbol{m}^{(t+1)}, \boldsymbol{d}^{(t+1)})$
    - 计算单步 TD 自举目标 $y_t \leftarrow \mathrm{sg}\big[R_t + \gamma V_\phi(\boldsymbol{s}_{t+1})\big]$ 与 TD 误差 $\delta_t \leftarrow y_t - v_t$
    - 更新 Critic 参数：$\phi \leftarrow \phi - \alpha_c \nabla_\phi \big[\frac{1}{2}(y_t - V_\phi(\boldsymbol{s}_t))^2\big]$
    - 更新 Actor 参数：$\theta \leftarrow \theta - \alpha_a \nabla_\theta \big[-\mathrm{sg}[\delta_t]\cdot \log \pi_\theta(a_t \mid \boldsymbol{s}_t)\big]$
- <strong>// ==================== 第二阶段：L-BFGS-B 连续膜厚拟牛顿局部精调 ====================</strong>
- 永久冻结离散材料序列 $\boldsymbol{m}^*$，以粗膜厚 $\boldsymbol{d}_0 = \boldsymbol{d}^{\mathrm{DRL}} \in \mathbb{R}^N$ 为连续优化初值
- 按式 (18) 的盒约束优化形式，在 $\boldsymbol{d} \in [5, 500]^N\,\mathrm{nm}$ 上运行 L-BFGS-B 最小化光谱误差 $\mathcal{E}(\boldsymbol{d}) = 1 - \mathrm{reward}$（式 原文 7），收敛输出精修连续厚度 $\boldsymbol{d}^*$
- <strong>// ==================== 第三阶段：细平衡光电效率与公差验证 ====================</strong>
- 由 TMM 算出 $(\boldsymbol{m}^*, \boldsymbol{d}^*)$ 的精确 $\mathcal{T}(E), \mathcal{A}(E)$，代入式 (原文 1)–(原文 6) 求解 MPP 得最终 $\mathrm{FOM}(T_e, C)$
:::

### 6.2 微缩手算数值推演：张量、掩码、奖励与梯度的完整计算过程

抽象符号容易掩盖细节。下面我们构造一个<strong>缩微但五脏俱全的 $N=4$ 层薄膜、$M=6$ 个代表性波长点的数值实例</strong>，亲手走完一次完整的“状态输入 $\to$ 相邻掩码采样 $\to$ TMM 更新 $\to$ 式 (7) 奖励计算 $\to$ TD 误差与策略更新 $\to$ L-BFGS-B 微调”全过程：

1. <strong>微缩网格与权重设定</strong>：
   取 6 个代表性波长点横跨三个光谱区：Zone I 取 $\lambda_1 = 500\,\mathrm{nm}, \lambda_2 = 800\,\mathrm{nm}$；Zone II（通带）取 $\lambda_3 = 1000\,\mathrm{nm}, \lambda_4 = 1100\,\mathrm{nm}$；Zone III 取 $\lambda_5 = 1500\,\mathrm{nm}, \lambda_6 = 2500\,\mathrm{nm}$。因此理想目标谱向量为：
    

$$
\boldsymbol{T}_{\mathrm{ideal}} = [\,\underbrace{0,\; 0}_{\text{Zone I}},\; \underbrace{1,\; 1}_{\text{Zone II}},\; \underbrace{0,\; 0}_{\text{Zone III}}\,]^\top.
$$

   设在 $T_e = 1800\,^\circ\mathrm{C}$ 下由黑体能量积分算得三区权重分别为 $a = 0.22$（短波区能量占 $22\%$）、$b = 0.18$（窄通带能量占 $18\%$）、$c = 0.60$（长波区能量占 $60\%$），权重和 $a+b+c = 1.00$。取折扣因子 $\gamma = 0.95$。

2. <strong>步 $t$ 的输入状态 $\boldsymbol{s}_t$ 与 Critic 估值</strong>：
   设当前第 $t$ 步的 4 层旧膜系经 TMM 算出的透射率光谱向量为：
    

$$
\boldsymbol{s}_t = [\,0.30,\; 0.40,\; 0.55,\; 0.65,\; 0.25,\; 0.35\,]^\top \in [0, 1]^6
$$

   （可见阻带漏光达 $25\%\sim 40\%$，通带透射仅 $55\%\sim 65\%$）。将 $\boldsymbol{s}_t$ 喂入当前 Critic 网络，设前向传播输出标量预期长期价值为 $V_\phi(\boldsymbol{s}_t) = 14.20$。

3. <strong>Actor 前向传播与相邻异质硬约束掩码重归一化数值演算</strong>：
   将 $\boldsymbol{s}_t$ 喂入 Actor 网络。重点观察材料分支如何保证 $m_j \neq m_{j-1}$（编码 $0:\mathrm{TiO_2}, 1:\mathrm{SiO_2}, 2:\mathrm{Al_2O_3}$）：
   - <strong>第 1 层（无前驱约束）</strong>：设原始 logits 为 $\boldsymbol{z}_1 = [1.10, -0.20, 0.10]^\top$，经 Softmax 得概率 $[0.608, 0.166, 0.226]$；依概率采样抽中 <strong>$m_1 = 0$（$\mathrm{TiO_2}$）</strong>，记录 $\log \pi_\theta(m_1=0\mid\boldsymbol{s}_t) = \ln(0.608) = -0.498$。
   - <strong>第 2 层（触发硬掩码屏蔽 $c=0$）</strong>：设 Actor 对第 2 层输出的原始 logits 为 $\boldsymbol{z}_2 = [2.50, 0.80, 0.11]^\top$。注意，若不加掩码，最大的 logit 仍是 $c=0$（$\mathrm{TiO_2}$），会造成连续两层同种材料。执行式 (23) 硬掩码后，$z_{2,0}$ 被强制置为 $-\infty$（概率置 $0$），仅在 $\{1:\mathrm{SiO_2}, 2:\mathrm{Al_2O_3}\}$ 之间做局部 Softmax：
        

$$
\begin{aligned}
\pi_\theta(m_2 = 1 \mid m_1=0, \boldsymbol{s}_t) &= \frac{e^{0.80}}{e^{0.80} + e^{0.11}} = \frac{2.226}{2.226 + 1.116} = 0.666, \\
            \pi_\theta(m_2 = 2 \mid m_1=0, \boldsymbol{s}_t) &= 1 - 0.666 = 0.334.
\end{aligned}
$$

   采样抽中 <strong>$m_2 = 1$（$\mathrm{SiO_2}$）</strong>，记录对数概率 $\ln(0.666) = -0.406$。同理依次抽得 $m_3 = 0$（$\mathrm{TiO_2}$）、$m_4 = 2$（$\mathrm{Al_2O_3}$），并在 $5\,\mathrm{nm}$ 离散网格上抽得 4 层粗膜厚 $\boldsymbol{d}^{\mathrm{DRL}} = [115, 180, 120, 155]^\top\,\mathrm{nm}$，构成合法异质膜系 $\mathrm{TiO_2}(115)$ / $\mathrm{SiO_2}(180)$ / $\mathrm{TiO_2}(120)$ / $\mathrm{Al_2O_3}(155)$。

4. <strong>TMM 仿真新状态 $\boldsymbol{s}_{t+1}$ 与式 (7) 奖励精确手算</strong>：
   将上述 4 层新膜系送入 TMM，对每个波长算出 $\delta_j = \frac{2\pi n_j d_j}{\lambda}$ 并连乘 4 个 $2\times 2$ 矩阵 $M_1 M_2 M_3 M_4$，设算得新透射光谱状态为：
    

$$
\boldsymbol{s}_{t+1} = [\,0.10,\; 0.14,\; 0.86,\; 0.90,\; 0.06,\; 0.08\,]^\top.
$$

   逐区计算与 $\boldsymbol{T}_{\mathrm{ideal}} = [0, 0, 1, 1, 0, 0]^\top$ 的平均绝对偏差：
    

$$
\begin{aligned}
\overline{|\Delta T_{\mathrm{I}}|} &= \frac{|0 - 0.10| + |0 - 0.14|}{2} = 0.120, \\
        \overline{|\Delta T_{\mathrm{II}}|} &= \frac{|1 - 0.86| + |1 - 0.90|}{2} = 0.120, \\
        \overline{|\Delta T_{\mathrm{III}}|} &= \frac{|0 - 0.06| + |0 - 0.08|}{2} = 0.070.
\end{aligned}
$$

   代入原文式 (原文 7) 算出即时标量奖励：
    

$$
\begin{aligned}
R_t &= 1 - \frac{0.22 \times 0.120 + 0.18 \times 0.120 + 0.60 \times 0.070}{0.22 + 0.18 + 0.60} \\
            &= 1 - (0.0264 + 0.0216 + 0.0420) = 1 - 0.0900 = \mathbf{0.9100}.
\end{aligned}
$$

5. <strong>TD 误差 $\delta_t$ 计算与双网络参数更新方向判定</strong>：
   将明显变优的新光谱 $\boldsymbol{s}_{t+1}$ 喂入 Critic 网络，设输出新价值估计 $V_\phi(\boldsymbol{s}_{t+1}) = 14.80$。代入式 (15) 计算单步 TD 误差：
    

$$
\delta_t = R_t + \gamma V_\phi(\boldsymbol{s}_{t+1}) - V_\phi(\boldsymbol{s}_t) = 0.9100 + 0.95 \times 14.80 - 14.20 = 14.970 - 14.20 = \mathbf{+0.770} > 0.
$$

   因为 $\delta_t = +0.770 > 0$（正优势更新）：（a）Critic 沿 $+\delta_t \nabla_\phi V_\phi(\boldsymbol{s}_t)$ 把对 $\boldsymbol{s}_t$ 的价值估计往上调高向 $14.970$ 靠拢；（b）Actor 沿 $+0.770 \nabla_\theta \log \pi_\theta(a_t \mid \boldsymbol{s}_t)$ 调大刚才选中的 $\mathrm{TiO_2/SiO_2/TiO_2/Al_2O_3}$ 排列及对应四分之一波长厚度档位的抽中概率。

6. <strong>第二阶段 L-BFGS-B 连续微调接力</strong>：
   5,000 回合结束后，冻结材料序列 $[0, 1, 0, 2]$，将粗膜厚 $[115.0, 180.0, 120.0, 155.0]\,\mathrm{nm}$ 作为连续实向量初值交给 L-BFGS-B。拟牛顿法计算发现第 1 层在 $115.0\,\mathrm{nm}$ 处导数 $\frac{\partial\mathcal{E}}{\partial d_1} < 0$，经十余步超线性迭代收敛至连续最优厚度 $[117.34, 178.12, 118.89, 153.65]\,\mathrm{nm}$，将长波四分之一波长干涉零点精准对齐，使奖励从 $0.9100$ 进一步提纯至 $0.9485$。

---

## 7. 原文实验结果（Figures 4–6）与模型边界逐子图深度精读

### 7.1 Figure 4 逐子图精读：层数缩放、学习收敛曲线与微调消毛刺机理（原文 pp. 3709–3710）

原文 Figure 4（图 16）集中展示了 DRL 核心训练成果及 L-BFGS-B 微调前后的光谱细节变化。

![图 16：原文 Figure 4：多层光学滤波器的 DRL 训练收敛特性与 80 层微调前后光谱结构拆解。（a）不同预设总层数 N∈{30,40,50,60,70,80,90} 下多次不同随机种子独立训练获得的最大奖励散点分布；（b）30 层（紫）、50 层（红）与 80 层（蓝）滤波器在 5,000 Episodes 内的奖励收敛轨迹；（c）80 层滤波器在 DRL 原始输出（蓝灰曲线）与 L-BFGS-B 微调后（深红/黑曲线）的透射谱对比；（d）对应的全波段反射谱对比；（e）最终定型 80 层滤波器的逐层离散材料分布（颜色编码 TiO_2, SiO_2, Al_2O_3）与纳米级精确物理厚度柱状图（总膜厚 26.5 μm）。](/images/reading-notes/drl-tpv-filter/fig16_fig4_drl_results_80layer.png)

逐一拆解图 16 的五个子图细节：
1. <strong>子图 4a（跨随机种子稳定性与层数正相关性）</strong>：横轴从 $30$ 层递增至 $90$ 层，每个层数纵向排列的多个圆点代表<strong>使用不同随机初始化种子独立运行的完整 DRL 训练</strong>。可以看到：（a）同一层数下不同种子最终收敛到的最高奖励高度聚集、方差极小，证明 Actor-Critic 策略搜索没有像局部梯度法那样随初值大幅波动；（b）最高奖励随层数 $N$ 增加呈清晰的单调上升趋势（从 30 层的 $\sim 0.90$ 稳步升至 80–90 层的 $\sim 0.96$），因为更多光学界面提供了更陡峭的带边滚降斜率与更宽的多重布拉格反射叠加带宽。
2. <strong>子图 4b（5,000 Episodes 三阶段学习动力学）</strong>：对比 30 层（紫）、50 层（红）、80 层（蓝）在 $0 \to 5{,}000$ 回合的演化曲线：前 $0\text{--}1{,}000$ 回合为快速爬坡期（Critic 迅速校准光谱好坏估值，Actor 淘汰大面积漏光劣质组合）；$1{,}000\text{--}3{,}000$ 回合为精细博弈期（80 层蓝线因自由度更高反超 50 层与 30 层）；$3{,}000\text{--}5{,}000$ 回合三条曲线均平稳进入高奖励收敛平台且高频抖动显著收窄。
3. <strong>子图 4c 与 4d（L-BFGS-B 连续微调对残余寄生峰的抑制作用）</strong>：对比 80 层在仅用 DRL 离散搜索后与加上 L-BFGS-B 连续微调后的透射/反射曲线——DRL 找出的结构已较好构建出 $950\text{--}1127\,\mathrm{nm}$ 的高透射方波主骨架及两侧宽阻带，但在短波（$400\text{--}900\,\mathrm{nm}$）和长波阻带内仍残留若干细窄的高阶法布里-珀罗寄生透射峰（反射率局部下降）。这是因为 $5\,\mathrm{nm}$ 离散网格存在最大 $\pm 2.5\,\mathrm{nm}$ 的量化相位截断误差；经过 L-BFGS-B 连续厚度精调后，阻带反射率曲线顶部明显平滑。定量积分（原文支撑材料 Fig. S3）表明，定型 80 层滤波器在目标发电窗口 <strong>$950\text{--}1127\,\mathrm{nm}$ 内实现了约 $85\%$ 的透射功率</strong>，同时在短波 <strong>$350\text{--}949\,\mathrm{nm}$ 反射了 $93\%$ 功率</strong>，在长波亚带隙 <strong>$1128\text{--}3000\,\mathrm{nm}$ 反射了 $99.6\%$ 的辐射功率</strong>。
4. <strong>子图 4e（80 层非周期三元异质结的物理结构特征）</strong>：观察第 $1\to 80$ 层的厚度与颜色条形图（总物理厚度为 <strong>$26.5\,\mu\mathrm{m}$</strong>，平均每层约 $331\,\mathrm{nm}$；其余层数膜厚见原文 Fig. S4）：（a）没有任何相邻两根柱子同色（验证 $m_j\neq m_{j-1}$ 100% 生效），且三种材料 $\mathrm{TiO_2}$、$\mathrm{SiO_2}$、$\mathrm{Al_2O_3}$ 呈现复杂的非周期交错排列；（b）层厚跨度从数十纳米（匹配短波紫外/可见光相位）延伸至近 $500\,\mathrm{nm}$（封堵 $2000\text{--}3000\,\mathrm{nm}$ 中红外长波），智能体实质上自主演化出了一套“跨十倍频程阻抗匹配啁啾光子异质结”。

### 7.2 Figure 5 逐子图精读：实验光路、伏安特性与 20 种子镀膜公差鲁棒性（原文 p. 3710）

原文 Figure 5（图 17）将上述 80 层滤波器放入完整硅基热光伏系统中检验真实光电输出与工程可制造性。

![图 17：原文 Figure 5：搭载 80 层 DRL 滤波器的硅基热光伏系统性能与制造容差验证。（a）实验装置几何构型：细长圆柱发射体置于抛物柱面反射镜焦线上，准直出正入射光束垂直穿过平面滤波器射向硅电池；（b）不同发射体温度 T_e 下黑体原始辐射谱（虚线）与透过滤波器到达电池的窄带功率谱（实线）对比；（c）不同 T_e 下硅光伏电池的电流密度-电压（J--V）特性曲线（图例括号内标注对应的系统效率 FOM）；（d）对全部 80 层膜厚独立施加幅值为 Δℓ ∈ {± 2, ± 5, ± 10, ± 15} nm 的随机制造误差（每种幅值重复 20 个随机种子）后最大 FOM 的均值与标准差误差棒。](/images/reading-notes/drl-tpv-filter/fig17_fig5_tpv_80layer_metrics.png)

精读图 17 的四个关键物理与工程结论：
- <strong>子图 5a（抑制斜入射蓝移的抛物柱面准直几何）</strong>：多层干涉滤光片若置于发散点光源近场，大角度斜入射光线会使有效相位 $\delta_j = \frac{2\pi}{\lambda}n_j d_j \cos\theta_j$ 减小，引发通带向短波漂移（Blue Shift）与 s/p 偏振分裂。图 5a 利用线状圆柱发射体配合抛物柱面反射镜（Parabolic Cylindrical Mirror），不仅可灵活调节聚光比 $C$，更将热辐射准直为<strong>近似平行光垂直正入射（Normal Incidence）</strong>到平面滤光片与硅电池表面，从光机结构上保证了正入射 TMM 设计的准确性。
- <strong>子图 5b 与 5c（光谱削峰与 $>50\%$ 转换效率验证）</strong>：子图 5b 展示了无论黑体虚线峰值如何随升温升高和蓝移，实线透射功率始终被限制在硅带隙 $1127\,\mathrm{nm}$ 短波侧紧邻的窄峰内，长波尾段被显著抑制（$99.6\%$ 反射）。子图 5c 绘出了由式 (原文 1) 算出的硅电池 $J\text{--}V$ 曲线：随着 $T_e$ 升高，短路电流密度 $J_{sc}$ 增大并推高开路电压 $V_{oc}$，在无聚光（$C=1$）条件下，<strong>当 $T_e > 1400\,^\circ\mathrm{C}$ 时，系统 $\mathrm{FOM}$ 即超过 $50\%$（$1800\,^\circ\mathrm{C}$ 时超过 $53\%$）</strong>。
- <strong>子图 5d（镀膜厚度随机扰动蒙特卡洛公差检验与制造可行性）</strong>：实际物理气相沉积中每层厚度必然存在纳米级监控误差。作者对 80 层中的每一层独立叠加均匀随机扰动 $d_j' = d_j^* + \delta d_j$（其中 $\delta d_j \in [-\Delta\ell, +\Delta\ell]$），在每个扰动等级下用 <strong>20 个独立随机种子</strong>重复计算 $\mathrm{FOM}$ 均值与标准差误差棒。结果显示在工业常规高精度监控公差 $\Delta\ell = \pm 5\,\mathrm{nm}$ 乃至 $\pm 10\text{--}15\,\mathrm{nm}$ 下，各温度下的 $\mathrm{FOM}$ 均值几乎呈水平直线，标准差极小。原文同时援引文献 [43] 指出：<strong>离子束溅射（Ion Beam Sputtering, IBS）</strong>工艺早已在实验上成功制备出总计 90 层、总膜厚约 $16\,\mu\mathrm{m}$ 的高致密低损耗光学多层膜，直接证实了本文 80 层氧化物膜系具备现实规模化制造路径。

### 7.3 Figure 6 与 Section 3.3 精读：层数边际收益拐点、聚光极限与模型四项物理边界

![图 18：原文 Figure 6：薄膜总层数 N 与光学聚光比 C 对热光伏系统效率 FOM 的联合影响。（a）无聚光（C=1）条件下不同发射体温度的 FOM 随层数 N ∈ [30, 90] 的饱和收敛曲线；（b）30 层滤波器与（c）80 层滤波器在不同发射体温度下 FOM 随聚光因子 C 的跃升对比（80 层在 2000 °C 高聚光下突破 74%）。](/images/reading-notes/drl-tpv-filter/fig18_fig6_concentration_layers.png)

1. <strong>图 18a（为什么选 80 层而不是 90 层？工程边际收益拐点）</strong>：当层数从 30 层增加到 80 层时，各温度下的 $\mathrm{FOM}$ 显著攀升（例如 $1800\,^\circ\mathrm{C}$ 下从不到 $45\%$ 升至 $>53\%$）；但从 <strong>80 层继续加到 90 层时，曲线趋于水平饱和（Diminishing Returns）</strong>。在光学镀膜工程中，每多镀 10 层都会增加沉积时间、累积薄膜内应力（脱落风险）与界面散射损耗，因此 80 层是兼顾热力学性能与制造良率的折中平衡点。
2. <strong>图 18b 与 18c（聚光放大效应：80 层在高通量下相对 30 层的优势来源）</strong>：原文明确指出此处 $C=1$ 标定为等效于单倍太阳辐射光子通量基准。对比图 18b（30 层）与图 18c（80 层）：虽然两者都随 $\log C$ 增大而提升效率，但 <strong>80 层在高聚光区的领先优势被显著放大，在 $T_e = 2000\,^\circ\mathrm{C}$ 高聚光下 $\mathrm{FOM}$ 突破 $74\%$</strong>。这是因为在高辐射通量下，哪怕亚带隙阻带存在 $2\%\sim 3\%$ 的微小漏光（30 层的短板），乘上较高的入射通量基数也会转化为显著的废热输入分母 $P_{\mathrm{in}}$，而 80 层高达 $99.6\%$ 的长波反射率有效抑制了净热损耗。
3. <strong>原文第 3.3 节（Future Refinements）严谨交代的四项模型边界与物理补偿机制</strong>：
   做论文精读必须看清作者明确界定的模型适用边界：（a）<strong>非辐射复合修正</strong>：本文基于纯辐射细平衡上限，真实器件存在俄歇与缺陷复合，但原文援引文献 [44] 指出当今顶尖单晶硅光伏器件的外量子效率（EQE）已逼近 $100\%$；（b）<strong>$350\text{--}3000\,\mathrm{nm}$ 波段截断与背反射镜补充回收</strong>：在 $1800\,^\circ\mathrm{C}$ 下，$350\text{--}3000\,\mathrm{nm}$ 覆盖了黑体总辐射功率的约 <strong>$76\%$</strong>，剩余约 $24\%$ 分布在 $>3000\,\mathrm{nm}$ 的中远红外（此时氧化物基板可能开始出现声子晶格吸收或透射）；原文指出只要滤光片材料不吸收长波，只需在<strong>硅光伏电池背面镀一层高反射金属背反射镜（Back Reflector，文献 [16, 17, 45]）</strong>，穿过硅片（硅对 $>1127\,\mathrm{nm}$ 透明）的超长波红外光就会被背反射镜原路弹回发射体，使 $\mathrm{FOM}$ 保持不变；（c）<strong>相干性、散射与角分布</strong>：实际 $26.5\,\mu\mathrm{m}$ 厚膜系在宽谱下可能出现部分非相干叠加、界面微粗糙度散射及有限聚光孔径角发散，未来可将部分相干矩阵与角积分纳入奖励评估。

::: tex-amber 笔记小结
本文通过<strong>“物理目标解耦（理想平顶代理谱）+ 毫秒级 TMM 交互环境 + Actor-Critic 离散全局寻优 + L-BFGS-B 连续膜厚精修”</strong>的系统架构，有效解决了 80 层超宽带热光伏光学滤波器高维混合空间的设计难题。将离散材料排列搜索与连续物理厚度微调分阶段解耦，并以黑体辐射能量占比构造稠密、防死锁的物理信息奖励函数，使常规单晶硅电池在室温冷端滤波方案下实现了高转换效率与制造公差鲁棒性。
:::
