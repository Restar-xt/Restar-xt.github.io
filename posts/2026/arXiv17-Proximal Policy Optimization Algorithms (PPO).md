---
title: "arXiv17：Proximal Policy Optimization Algorithms（近端策略优化）"
titleEn: "arXiv 2017: Proximal Policy Optimization Algorithms (PPO)"
readingNote: true
tags: [强化学习, PPO, 策略优化, 截断代理目标, 广义优势估计]
categories: [强化学习经典论文]
date: 2026-12-07
description: "John Schulman 等（OpenAI, arXiv:1707.06347v2, 2017）经典论文阅读：从 TRPO 到 PPO 的演进脉络、截断代理目标 L^CLIP 的分段推导与悲观下界机制、自适应 KL 惩罚基线、共享参数联合目标与截断 GAE 算法实现。"
descriptionEn: "In-depth study note on Proximal Policy Optimization Algorithms (Schulman et al., OpenAI, arXiv:1707.06347v2, 2017): evolution from TRPO to PPO, piecewise analysis of the clipped surrogate objective L^CLIP, adaptive KL penalty baseline, shared-parameter joint objective, and truncated GAE."
articleGPT: "本文为 John Schulman 等人（OpenAI, 2017）经典论文《Proximal Policy Optimization Algorithms》（PPO）第 1–5 节的个人学习笔记，承接 TRPO 论文阅读笔记，围绕“如何仅借助一阶优化方法复现 TRPO 的样本效率与训练稳健性”这一主线展开：第 1–2 节剖析 TRPO 在二阶求解、随机噪声层与参数共享方面的工程局限，推导标准策略梯度与重要性采样代理目标并分析多步复用与固定 KL 惩罚的失效原因；第 3 节对核心截断代理目标 L^CLIP 进行六区间分段求导与几何解析，阐明外层 min 算子构造悲观下界及多样本求和形成单峰约束的机理；第 4 节分析自适应 KL 惩罚基线及其与 L^CLIP 的消融对比；第 5 节梳理支持参数共享的联合目标函数、截断广义优势估计（含原文印刷指数勘误与望远镜相消证明）以及 Actor-Critic 风格的完整算法流程。"
references:
  - title: "Proximal Policy Optimization Algorithms"
    author: "John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford, Oleg Klimov"
    journal: "arXiv preprint arXiv:1707.06347v2 (OpenAI, 2017)"
    url: "https://arxiv.org/abs/1707.06347"
---

# Proximal Policy Optimization Algorithms

> *Proximal Policy Optimization Algorithms*（近端策略优化）个人学习笔记 · 发表平台：**arXiv:1707.06347v2**（[arXiv:1707.06347](https://arxiv.org/abs/1707.06347)）

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *Proximal Policy Optimization Algorithms* |
| **作　　者** | John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford, Oleg Klimov |
| **研究机构** | OpenAI |
| **发表平台** | **arXiv:1707.06347v2** (2017) |
| **论文链接** | [arXiv:1707.06347](https://arxiv.org/abs/1707.06347) · 衔接前置笔记：[TRPO 论文阅读笔记](/posts/2026/ICML15-Trust%20Region%20Policy%20Optimization%20(TRPO)) |

::: tex-theorem 论文核心概要
- <strong>研究问题</strong>：TRPO 通过平均 KL 散度信赖域约束实现了稳健的策略改进，但其二阶近似求解（Fisher-向量积 + 共轭梯度 + 回溯线搜）实现复杂度高，且难以兼容 Dropout 等随机噪声层以及策略-价值参数共享架构。如何在仅使用一阶优化器（如 Adam/SGD）的前提下，实现与 TRPO 相当的样本效率与训练稳定性？
- <strong>核心方法</strong>：提出以概率比率 $r_t(\theta)=\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}$ 为变量的<strong>截断代理目标 $L^{\mathrm{CLIP}}(\theta)$</strong>，通过外层 $\min$ 算子构造未截断目标 $L^{\mathrm{CPI}}(\theta)$ 的悲观下界，仅在策略更新使目标改善且越界时置零梯度，而在目标恶化方向保留完整纠偏梯度；同时给出<strong>自适应 KL 惩罚 $L^{\mathrm{KLPEN}}(\theta)$</strong> 作为对比基线，并在工程上结合<strong>参数共享联合目标 $L^{\mathrm{CLIP+VF+S}}(\theta)$</strong>、<strong>截断广义优势估计（Truncated GAE）</strong>与<strong>多轮小批量（Minibatch）一阶更新</strong>构成完整的 Actor-Critic 算法流程。
- <strong>主要结论</strong>：在 MuJoCo 连续控制与 Atari 视觉离散控制基准上，PPO-Clip 在仅依赖一阶优化器的条件下取得了优于标准策略梯度（A2C）的样本效率，并在连续控制与综合鲁棒性上达到或超过 TRPO 的表现，同时天然支持并行采样与参数共享网络架构。
:::

## 导读：从 TRPO 到 PPO（第 1–5 节）的逻辑演进图

本笔记系统梳理 PPO 论文第 1 节至第 5 节（并结合第 6.1 节消融实验与附录 A 的超参数配置加以对照），延续 [TRPO 论文阅读笔记](/posts/2026/ICML15-Trust%20Region%20Policy%20Optimization%20(TRPO)) 的结构方式，围绕“从 TRPO 的二阶信赖域约束演进至 PPO 的一阶悲观代理目标”展开完整数学推导与机制分析。图 1 概括了第 1–5 节的核心脉络。

![图 1：从 TRPO 到 PPO（第 1–5 节）的核心逻辑演进路径](/images/reading-notes/ppo/fig01_roadmap.png)

## 1. 引言（Introduction）

### 1.1 深度强化学习的三类主流方法与评价维度

论文首先从三个工程与算法维度审视基于神经网络函数逼近的深度强化学习方法：<strong>可扩展性（Scalability</strong>，适用于大规模模型与并行架构）、<strong>样本效率（Data Efficiency）</strong>与<strong>鲁棒性（Robustness</strong>，无需针对不同任务频繁调整超参数即可稳定收敛）。对照这三项指标，当时三类主流范式各自存在局限：

1. <strong>深度 Q 学习（Deep Q-Learning, DQN）</strong>：
   - <strong>特点</strong>：基于价值函数与离线经验回放（Off-policy），在 Atari 等离散动作任务上表现突出。
   - <strong>局限</strong>：非线性函数逼近下的 Q-learning 缺乏收敛保证，在部分简单问题上亦可能发散；此外（原文脚注 1），由于每步均需计算 $\max_a Q(s,a)$，其在连续动作控制基准上的适用性较弱。
2. <strong>标准策略梯度方法（“Vanilla” Policy Gradient，如 A2C/A3C）</strong>：
   - <strong>特点</strong>：直接对策略分布 $\pi_\theta(a\mid s)$ 执行一阶随机梯度上升，实现简洁，兼顾离散与连续动作空间，且易于同步或异步并行。
   - <strong>局限</strong>：<strong>样本效率偏低</strong>（每批采样数据通常仅执行单步梯度更新即弃用）且<strong>对步长敏感</strong>（学习率偏大时容易引发策略性能剧烈退化且难以恢复）。
3. <strong>信赖域 / 自然策略梯度方法（TRPO）</strong>：
   - <strong>特点</strong>：通过平均 KL 散度约束与回溯线性搜索，在连续控制与高维任务上实现了较高的样本效率与近似单调的稳健提升。
   - <strong>局限</strong>：存在三项显著的工程约束，限制了其作为通用基准算法的适用范围。

### 1.2 从 TRPO 到 PPO 的演进动因：TRPO 的三项工程局限

对照 TRPO 论文第 6 节的数值求解流程，TRPO 在深度学习工程落地中的三项主要制约可以归纳如下：

::: tex-amber TRPO 的三项工程局限
1. <strong>实现与计算复杂度较高（二阶近似负担）</strong>：
   TRPO 无法直接调用深度学习框架中标准的一阶优化器（如 Adam）。为求解带平均 KL 约束的局部二次规划，需要实现<strong>二阶 Fisher-向量积（Fisher-Vector Product）</strong>、借助<strong>共轭梯度法（CG）</strong>迭代求解 $As = g$，并配合<strong>回溯线性搜索（Backtracking Line Search）</strong>校验真实非线性 KL 约束与代理目标提升。该流程实现繁琐，在大规模模型与分布式训练中的扩展成本较高。
2. <strong>不兼容含随机噪声的网络结构（如 Dropout、BatchNorm）</strong>：
   TRPO 的推导前提是在同一次更新中，给定状态 $s$，策略分布 $\pi_\theta(\cdot\mid s)$ 是参数 $\theta$ 的<strong>确定性可微映射</strong>。若网络中包含 Dropout，不同前向传播将采样不同随机掩码：
   - 计算 Fisher 信息矩阵与策略梯度时，随机掩码会破坏二阶曲率估计的正定性与一致性；
   - 回溯线搜检验 $\mathrm{KL}(\pi_{\theta_{\mathrm{old}}}\|\pi_\theta)\le\delta$ 时，即便参数 $\theta=\theta_{\mathrm{old}}$ 未改变，两次独立掩码也会引入非零的虚假 KL 散度，导致线搜判据失效。
3. <strong>不兼容策略与价值函数的参数共享（Parameter Sharing）及辅助任务</strong>：
   在 Atari 等视觉任务中，策略头（Actor）与价值头（Critic）通常需要<strong>共享底层卷积特征提取网络（CNN）</strong>，或联合优化辅助预测任务。然而，TRPO 的约束项 $\mathrm{KL}(\pi_{\theta_{\mathrm{old}}}\|\pi_\theta)\le\delta$ 与 Fisher 矩阵 $A(\theta_{\mathrm{old}})$ <strong>仅度量策略输出分布的变化</strong>，未纳入价值回归损失 $L^{\mathrm{VF}}$ 的几何尺度。若直接共享主干参数：
   - 按 TRPO 的 KL 步长更新策略时，会同步改动共享主干权重而未约束价值误差；
   - 单独使用一阶优化器更新价值头时，又会改变共享主干权重，使策略分布 $\pi_\theta$ 在缺乏 KL 约束的情况下发生漂移，破坏信赖域保证。
:::

### 1.3 PPO 的研究目标与核心方案

针对上述局限，PPO 的核心目标可明确表述为：<strong>设计一种仅依赖一阶优化器（如 SGD 或 Adam）的策略优化算法，在保持低实现复杂度与良好架构兼容性的同时，达到与 TRPO 相当的样本效率与训练稳健性。</strong>

其核心方案由两方面构成：

1. <strong>截断概率比率代理目标 $L^{\mathrm{CLIP}}(\theta)$</strong>：对新旧策略概率比率 $r_t(\theta)$ 施加区间截断并取外层最小值，构造策略局部代理性能的<strong>悲观下界（Pessimistic Lower Bound）</strong>，从而仅靠一阶梯度即可抑制过大的策略更新；
2. <strong>交替采样与多轮小批量更新（Multiple Epochs of Minibatch Updates）</strong>：改变标准策略梯度“单批数据仅更新一次即弃用”的模式，在同一批采样数据上安全地执行多轮（如 $K=3\sim 15$ 个 epoch）小批量随机梯度上升，显著提高样本利用率。

表 1 从四个核心维度汇总了论文第 1 节讨论的四类深度强化学习范式。

| 算法范式 | 优化阶数与实现 | 样本效率 | 连续控制与鲁棒性 | 网络架构兼容性（参数共享 / Dropout） |
| :--- | :--- | :--- | :--- | :--- |
| **DQN** | 一阶 TD 回归，实现较简单 | 较高（离线经验回放） | 连续动作难以求解 $\operatorname*{arg\,max}$，易不稳定 | 仅训练 $Q$ 网络，不涉及策略分布约束 |
| **标准 PG (A2C)** | 一阶 SGD/Adam，实现简洁 | 较低（每批仅更新 1 次） | 适配连续动作，但对步长敏感、易退化 | 完全兼容 |
| **TRPO** | **二阶（FVP + CG + 线搜）**，较复杂 | 较高 | 连续控制稳健、超参数敏感度低 | **不兼容**（破坏二阶曲率近似与线搜） |
| **PPO（本文）** | **纯一阶 SGD/Adam**，实现简洁 | **较高**（多轮 minibatch 复用） | **连续/离散均稳健**，表现达到或优于 TRPO | **完全兼容**（统一标量损失联合反传） |

---

## 2. 背景：策略优化（Background: Policy Optimization）

论文第 2 节在较短篇幅内完成承前启后的理论衔接：第 2.1 节回顾标准策略梯度估计量与代理目标，阐明“在同一批数据上多步复用 $L^{\mathrm{PG}}$”的风险；第 2.2 节重述 TRPO 的硬约束与无约束惩罚两种形式，指出固定系数的 KL 惩罚为何难以跨任务、跨阶段工作，从而引出第 3 节与第 4 节的一阶改进方案。

### 2.1 策略梯度方法：从零推导原文式 (1) 与式 (2)

PPO 原文第 2.1 节直接给出了常用的策略梯度估计量（原文式 1）与自动微分代理目标（原文式 2）。为明确公式中每一项的数学依据，下面沿如下逻辑链条逐步推导：

$$
\text{期望回报 } J(\theta)
\;\xrightarrow{\text{对数导数技巧}}\;
\text{REINFORCE（总回报 } R(\tau)\text{）}
\;\xrightarrow{\text{因果律 + 状态基线}}\;
\text{优势策略梯度（} A_{\pi_\theta}\text{）}
\;\xrightarrow{\text{有限样本近似}}\;
\text{原文式 (1)–(2)}.
$$

::: math-toolbox 数学工具箱：策略梯度推导的两条核心恒等式
1. <strong>恒等式 A（对数导数技巧，Log-Derivative Trick）</strong>：对任意正值可微函数 $f(\theta) > 0$，由链式法则 $\nabla_\theta \log f(\theta) = \frac{\nabla_\theta f(\theta)}{f(\theta)}$，两边同乘 $f(\theta)$ 得：

$$
\nabla_\theta f(\theta) = f(\theta)\, \nabla_\theta \log f(\theta). \tag{A}
$$

<strong>作用</strong>：将概率分布的梯度改写为“概率分布乘以对数概率梯度”，从而将不可直接解析求解的积分转化为可通过采样估算的期望。

2. <strong>恒等式 B（策略对数梯度的零期望性质）</strong>：对任意给定状态 $s_t$，由策略概率归一化条件 $\sum_{a_t}\pi_\theta(a_t\mid s_t)\equiv 1$，有：

$$
\begin{aligned}
\mathbb{E}_{a_t \sim \pi_\theta(\cdot\mid s_t)}\!\Big[ \nabla_\theta \log \pi_\theta(a_t \mid s_t) \Big]
&= \sum_{a_t} \pi_\theta(a_t \mid s_t)\, \frac{\nabla_\theta \pi_\theta(a_t \mid s_t)}{\pi_\theta(a_t \mid s_t)} \\
&= \nabla_\theta \!\left( \sum_{a_t} \pi_\theta(a_t \mid s_t) \right)
 = \nabla_\theta (1) = \mathbf{0}.
\end{aligned} \tag{B}
$$

<strong>作用</strong>：任何与当前动作 $a_t$ 无关的量乘以 $\nabla_\theta \log \pi_\theta(a_t\mid s_t)$ 后，其关于 $a_t$ 的条件期望恒为零。这是后续“因果律剔除过去回报”与“状态基线缩减方差”共同的数学基础。
:::

#### 2.1.1 从期望总回报到 REINFORCE 策略梯度

设智能体按参数化随机策略 $\pi_\theta(a\mid s)$ 与环境交互，产生长度为 $T$ 的轨迹 $\tau = (s_0, a_0, r_0, \dots, s_{T-1}, a_{T-1}, r_{T-1}, s_T)$。给定初始状态分布 $\rho_0(s_0)$ 与环境转移概率 $P(s_{t+1}\mid s_t, a_t)$，整条轨迹的联合概率为：

$$
P(\tau \mid \theta) = \rho_0(s_0) \prod_{t=0}^{T-1} \pi_\theta(a_t \mid s_t)\, P(s_{t+1} \mid s_t, a_t).
$$

记轨迹总回报为 $R(\tau)=\sum_{t=0}^{T-1} r_t$（或带折扣因子 $\gamma$ 的 $\sum_{t=0}^{T-1}\gamma^t r_t$），策略优化的目标是最大化期望总回报 $J(\theta) = \mathbb{E}_{\tau\sim\pi_\theta}[R(\tau)] = \int P(\tau\mid\theta)\,R(\tau)\,\mathrm{d}\tau$。

::: math-deriv 详细推导：从期望总回报 $J(\theta)$ 到 REINFORCE 策略梯度
由于环境转移概率 $P(s_{t+1}\mid s_t, a_t)$ 通常未知且奖励函数未必可微，在满足积分与求导可交换的正则条件下，对 $J(\theta)$ 应用恒等式 A：

$$
\nabla_\theta J(\theta)
= \int \nabla_\theta P(\tau \mid \theta)\, R(\tau)\,\mathrm{d}\tau
= \int P(\tau \mid \theta)\, \nabla_\theta \log P(\tau \mid \theta)\, R(\tau)\,\mathrm{d}\tau
= \mathbb{E}_{\tau \sim \pi_\theta}\Big[ \nabla_\theta \log P(\tau \mid \theta)\, R(\tau) \Big].
$$

对轨迹联合概率取对数并关于 $\theta$ 求梯度，因 $\rho_0(s_0)$ 与 $P(s_{t+1}\mid s_t, a_t)$ 均不依赖参数 $\theta$，求导后为零：

$$
\begin{aligned}
\nabla_\theta \log P(\tau \mid \theta)
&= \nabla_\theta \left[\underbrace{\log \rho_0(s_0)}_{\text{不含 }\theta} + \sum_{t=0}^{T-1} \log \pi_\theta(a_t \mid s_t) + \underbrace{\sum_{t=0}^{T-1} \log P(s_{t+1} \mid s_t, a_t)}_{\text{不含 }\theta}\right] \\
&= \sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid s_t).
\end{aligned}
$$

代回上式，即得 REINFORCE 策略梯度公式：

$$
\nabla_\theta J(\theta) = \mathbb{E}_{\tau \sim \pi_\theta}\!\left[ \left(\sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid s_t)\right) R(\tau) \right].
$$
:::

::: tex-amber 参数更新机制分析
以学习率 $\alpha > 0$ 执行梯度上升 $\theta_{\mathrm{new}} = \theta + \alpha \nabla_\theta J(\theta)$，利用 $N$ 条采样轨迹 $\tau^{(1)},\dots,\tau^{(N)}$ 近似理论期望：

$$
\Delta\theta
= \alpha \hat{g}
= \frac{\alpha}{N} \sum_{i=1}^{N} \sum_{t=0}^{T-1}
  \underbrace{R(\tau^{(i)})}_{\text{标量权重与符号}} \cdot
  \underbrace{\nabla_\theta \log \pi_\theta(a_t^{(i)} \mid s_t^{(i)})}_{\text{提高 }a_t^{(i)}\text{ 概率的方向}}.
$$

由此可见三点基本性质：
1. <strong>更新方向</strong>：由 $\nabla_\theta \log \pi_\theta = \frac{1}{\pi_\theta}\nabla_\theta \pi_\theta$（$\pi_\theta > 0$），沿 $\delta\theta = \epsilon\nabla_\theta\log\pi_\theta$（$\epsilon>0$）移动时，一阶展开满足 $\pi_{\theta+\delta\theta}(a_t\mid s_t) - \pi_\theta(a_t\mid s_t) \approx \frac{\epsilon}{\pi_\theta}\|\nabla_\theta \pi_\theta\|_2^2 \ge 0$。故同向更新提高动作 $a_t$ 的采样概率，反向更新降低其概率。
2. <strong>回报加权</strong>：$R(\tau^{(i)}) > 0$ 时增大该轨迹各动作的概率，$R(\tau^{(i)}) < 0$ 时降低其概率；即便所有轨迹回报均为正，在 $\sum_a \pi_\theta(a\mid s) = 1$ 的归一化约束下，高回报轨迹对应的更大权重仍会相对提升高回报动作的概率。
3. <strong>无模型特性（Model-Free）</strong>：梯度表达式中已完全消去环境转移概率 $P(s_{t+1}\mid s_t, a_t)$，仅依赖交互采样即可估计梯度。
:::

#### 2.1.2 两次无偏方差缩减：从总回报 $R(\tau)$ 到优势函数 $A_{\pi_\theta}(s_t, a_t)$

REINFORCE 估计量虽然严格无偏，但将整条轨迹的总回报 $R(\tau)$ 乘在每一个时间步上，导致估计方差较大。借助恒等式 B，可沿以下路径完成两次严格无偏的方差缩减：

$$
R(\tau)
\;\xrightarrow{\text{剔除过去回报 } R_{<t}}\;
G_t
\;\xrightarrow{\text{对未来轨迹取条件期望}}\;
Q_{\pi_\theta}(s_t, a_t)
\;\xrightarrow{\text{减去状态基线 } V_{\pi_\theta}(s_t)}\;
A_{\pi_\theta}(s_t, a_t).
$$

::: math-deriv 详细推导：因果律去噪与状态基线方差分析
<strong>（1）因果律去噪：$R(\tau) \longrightarrow G_t \longrightarrow Q_{\pi_\theta}(s_t, a_t)$</strong>

对任意给定时间步 $t$，将轨迹切分为过去历史 $h_t := (s_0, a_0, r_0, \dots, s_{t-1}, a_{t-1}, r_{t-1}, s_t)$、当前动作 $a_t$ 与未来轨迹 $\tau_{>t} := (r_t, s_{t+1}, \dots, s_T)$，并将总回报拆分为过去回报与未来回报之和：

$$
R(\tau) = R_{<t} + G_t, \qquad
R_{<t} := \sum_{k=0}^{t-1} r_k,\quad G_t := \sum_{k=t}^{T-1} r_k.
$$

将其代入第 $t$ 步期望并拆分为两项：

$$
\mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R(\tau)\Big]
= \mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R_{<t}\Big]
+ \mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,G_t\Big].
$$

- <strong>过去回报项恒为零</strong>：对第一项应用全期望公式（外层对历史 $h_t$ 求期望，内层给定 $h_t$ 对 $a_t$ 求条件期望）。因 $R_{<t}$ 完全包含于 $h_t$ 中且与 $a_t$ 无关，可移出内层期望；由恒等式 B 得：

$$
\mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R_{<t}\Big]
= \mathbb{E}_{h_t\sim\pi_\theta}\!\Big[R_{<t}\cdot \underbrace{\mathbb{E}_{a_t\sim\pi_\theta(\cdot\mid s_t)}\!\big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\;\big|\;h_t\big]}_{=\,\mathbf{0}}\Big] = \mathbf{0}.
$$

在带折扣 MDP 中进一步引入折扣因子 $\gamma\in(0,1]$，取 $G_t := \sum_{k=t}^{T-1}\gamma^{k-t}r_k$，即得未来回报形式的策略梯度。

- <strong>未来回报化为动作价值 $Q_{\pi_\theta}(s_t, a_t)$</strong>：以 $(s_t, a_t)$ 为条件应用全期望公式，内层在给定 $(s_t, a_t)$ 下对未来轨迹 $\tau_{>t}$ 求条件期望，按定义即为 $Q_{\pi_\theta}(s_t, a_t) := \mathbb{E}_{\tau_{>t}\sim\pi_\theta}[G_t \mid s_t, a_t]$：

$$
\begin{aligned}
\mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,G_t\Big]
&= \mathbb{E}_{s_t, a_t\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,\underbrace{\mathbb{E}_{\tau_{>t}\sim\pi_\theta}[G_t \mid s_t, a_t]}_{=\,Q_{\pi_\theta}(s_t,a_t)}\Big] \\
&= \mathbb{E}_{\tau\sim\pi_\theta}\!\Big[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,Q_{\pi_\theta}(s_t,a_t)\Big].
\end{aligned}
$$

<strong>（2）引入状态基线：$Q_{\pi_\theta}(s_t, a_t) \longrightarrow A_{\pi_\theta}(s_t, a_t) = Q_{\pi_\theta}(s_t, a_t) - V_{\pi_\theta}(s_t)$</strong>

考察参数 $\theta$ 的任一分量，记 $u(a_t) := \frac{\partial}{\partial\theta}\log\pi_\theta(a_t\mid s_t)$，减去仅依赖状态的基线 $b(s_t)$ 后，单步梯度随机变量为 $X_b := u(a_t)\big(Q_{\pi_\theta}(s_t, a_t) - b(s_t)\big)$：

- <strong>无偏性</strong>：由恒等式 B，$\mathbb{E}_{a_t\sim\pi_\theta}[\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,b(s_t)] = b(s_t)\,\mathbb{E}_{a_t}[\nabla_\theta\log\pi_\theta(a_t\mid s_t)] = \mathbf{0}$，因此期望 $\mu := \mathbb{E}[X_b]$ 对任意 $b(s_t)$ 严格不变。
- <strong>方差缩减</strong>：由 $\operatorname{Var}(X_b) = \mathbb{E}[X_b^2] - \mu^2$，均值不变时方差完全取决于二阶矩：

$$
\operatorname{Var}(X_b) = \mathbb{E}_{a_t\sim\pi_\theta(\cdot\mid s_t)}\!\Big[\big(Q_{\pi_\theta}(s_t, a_t) - b(s_t)\big)^2\, u(a_t)^2\Big] - \mu^2.
$$

当不减基线（$b=0$）且各动作价值 $Q$ 存在较大偏置时，$Q^2$ 会显著放大估计方差；取状态价值 $b(s_t)=V_{\pi_\theta}(s_t)=\mathbb{E}_{a_t}[Q_{\pi_\theta}(s_t, a_t)]$ 后，权重变为围绕 $0$ 波动的优势函数 $A_{\pi_\theta}(s_t, a_t) := Q_{\pi_\theta}(s_t, a_t) - V_{\pi_\theta}(s_t)$，$(Q-V)^2$ 远小于 $Q^2$，从而显著降低方差（理论最小方差基线为 $b^* = \frac{\mathbb{E}[Q\,u^2]}{\mathbb{E}[u^2]}$，而 $V_{\pi_\theta}(s_t)$ 是易于学习且接近最优的实用近似）。
:::

::: tex-amber 数值算例：引入基线 $V(s_t)$ 将单步梯度估计方差从 $10{,}201$ 降至 $0$
设状态 $s_t$ 下有两个等概率动作 $a_1, a_2$（概率均为 $0.5$），对应的对数梯度为 $u(a_1)=+1,\; u(a_2)=-1$，动作价值分别为 $Q(s_t, a_1)=102,\; Q(s_t, a_2)=100$。真实梯度期望为 $\mu = 0.5\times(+1\times 102) + 0.5\times(-1\times 100) = +1$。

- <strong>不减基线（$b=0$）</strong>：采到 $a_1$ 得样本梯度 $+102$，采到 $a_2$ 得样本梯度 $-100$，方差为：

$$
\operatorname{Var}(X_0) = 0.5\times(102 - 1)^2 + 0.5\times(-100 - 1)^2 = 10{,}201.
$$

- <strong>减去状态基线（$b = V(s_t) = 101$）</strong>：优势值为 $A(s_t, a_1)=+1,\; A(s_t, a_2)=-1$。采到 $a_1$ 得样本梯度 $(+1)(+1)=+1$，采到 $a_2$ 得样本梯度 $(-1)(-1)=+1$。均值仍严格为 $+1$，而方差降至：

$$
\operatorname{Var}(X_V) = 0.5\times(1 - 1)^2 + 0.5\times(1 - 1)^2 = 0.
$$
:::

综上，以 $A_{\pi_\theta}(s_t, a_t)$ 替代 $Q_{\pi_\theta}(s_t, a_t)$，即得理论上的<strong>优势策略梯度公式</strong>：

$$
\nabla_\theta J(\theta) = \mathbb{E}_{\tau \sim \pi_\theta}\!\left[ \sum_{t=0}^{T-1} \nabla_\theta \log \pi_\theta(a_t \mid s_t)\, A_{\pi_\theta}(s_t, a_t) \right].
$$

#### 2.1.3 有限样本估计与自动微分代理目标（原文式 1–2）

在实际训练中，用当前策略采集有限样本批次 $\mathcal{B}$，以经验平均 $\hat{\mathbb{E}}_t[X_t] := \frac{1}{|\mathcal{B}|}\sum_{t\in\mathcal{B}} X_t$ 替代理论期望，并以优势估计量 $\hat{A}_t$（如第 5.2 节的截断 GAE）替代真实优势 $A_{\pi_\theta}(s_t, a_t)$，即得 <strong>PPO 原文式 (1)</strong>：

$$
\hat{g} = \hat{\mathbb{E}}_t \Big[ \nabla_\theta \log \pi_\theta(a_t \mid s_t)\, \hat{A}_t \Big]. \tag{原文 1}
$$

在自动微分框架中，将梯度算子 $\nabla_\theta$ 移至外部，可构造对应的标量代理目标（<strong>原文式 2</strong>）：

$$
L^{\mathrm{PG}}(\theta) = \hat{\mathbb{E}}_t \Big[ \log \pi_\theta(a_t \mid s_t)\, \hat{A}_t \Big]. \tag{原文 2}
$$

求导时将 $\hat{A}_t$ 视为常数（代码实现中需阻断其梯度回传，如 `.detach()`），自动微分即给出 $\nabla_\theta L^{\mathrm{PG}}(\theta) = \hat{g}$。

::: math-deriv 符号与概念辨析：$\hat{\mathbb{E}}_t[\cdot]$ 的含义及 $L^{\mathrm{PG}}(\theta)$ 与真实回报 $\eta(\theta)$ 的区别
1. <strong>$\hat{\mathbb{E}}_t[\cdot]$ 表示有限批次的经验平均</strong>：原文式 (1) 与式 (2) 中带帽符号 $\hat{\mathbb{E}}_t[\cdot]$ 并非理论分布期望 $\mathbb{E}[\cdot]$，而是对当前采样批次中 $N$ 条样本取算术平均：

$$
L^{\mathrm{PG}}(\theta) = \hat{\mathbb{E}}_t \Big[ \log \pi_\theta(a_t \mid s_t)\, \hat{A}_t \Big] = \frac{1}{N}\sum_{t=1}^{N} \log \pi_\theta(a_t \mid s_t)\, \hat{A}_t.
$$

当批次仅含单条样本（$N=1$）时，经验平均退化为该单条样本项本身。

2. <strong>$L^{\mathrm{PG}}(\theta)$ 并非真实期望回报 $\eta(\theta)$</strong>：因 $\log\pi_\theta \le 0$，$L^{\mathrm{PG}}(\theta)$ 本质上是加权对数似然，不具备回报量纲。构造它的唯一目的是使之在<strong>当前采样参数 $\theta = \theta_{\mathrm{old}}$ 处的一阶梯度</strong>匹配真实策略梯度：

$$
\left.\nabla_\theta L^{\mathrm{PG}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}} = \left.\nabla_\theta \eta(\theta)\right|_{\theta=\theta_{\mathrm{old}}} \approx \hat{g}.
$$

一旦参数 $\theta$ 偏离采样点 $\theta_{\mathrm{old}}$，样本分布与新策略 $\pi_\theta$ 不再一致，$\nabla_\theta L^{\mathrm{PG}}(\theta)$ 便不再对应真实策略梯度。
:::

#### 2.1.4 为何不能在同一批轨迹上对 $L^{\mathrm{PG}}(\theta)$ 执行多步优化？

原文第 2.1 节末尾指出，尽管利用同一批轨迹对 $L^{\mathrm{PG}}(\theta)$ 连续执行多步梯度上升看似能够提升样本利用率，但该做法缺乏理论依据，实践中容易导致<strong>过大的破坏性策略更新（Destructively Large Policy Updates）</strong>：

1. <strong>对数函数的无界发散</strong>：对任意负优势样本（$\hat{A}_t < 0$），当 $\pi_\theta(a_t\mid s_t)\to 0^+$ 时，$\log\pi_\theta(a_t\mid s_t)\cdot\hat{A}_t \to +\infty$。反复最大化 $L^{\mathrm{PG}}(\theta)$ 会将负优势动作的概率持续压至接近 $0$，使策略退化为过早收敛的确定性分布。
2. <strong>采样分布失配（On-policy 条件失效）</strong>：首步更新后 $\theta_1 \neq \theta_{\mathrm{old}}$，但样本仍采自旧策略 $\pi_{\theta_{\mathrm{old}}}$。$L^{\mathrm{PG}}(\theta)$ 既无重要性采样权重 $\frac{\pi_\theta}{\pi_{\theta_{\mathrm{old}}}}$ 修正分布偏移，也缺乏步长限制，继续迭代会偏离真实回报上升方向。

::: tex-amber 数值算例：在同一批数据上多步优化 $L^{\mathrm{PG}}(\theta)$ 导致的策略退化
考虑两动作离散状态 $s$，策略由单个标量 logit 参数 $\theta \in \mathbb{R}$ 经 Sigmoid 定义：

$$
\pi_\theta(a_1\mid s) = \sigma(\theta) = \frac{1}{1+e^{-\theta}}, \qquad \pi_\theta(a_2\mid s) = 1 - \sigma(\theta).
$$

设旧策略参数 $\theta_{\mathrm{old}} = 0$（两动作概率均为 $0.5$），采样得到一条含噪声的负优势样本 $(s, a_1)$，优势估计为 $\hat{A} = -2.0$。在固定该样本反复优化期间，代入原文式 (2) 得：

$$
L^{\mathrm{PG}}(\theta) = \log \pi_\theta(a_1\mid s)\,\hat{A} = -2.0 \ln \sigma(\theta) = 2.0\ln(1+e^{-\theta}),
$$

利用 $\sigma'(\theta) = \sigma(\theta)(1-\sigma(\theta))$，得梯度函数：

$$
\nabla_\theta L^{\mathrm{PG}}(\theta) = -2.0\,\nabla_\theta \ln \sigma(\theta) = -2.0\big(1 - \sigma(\theta)\big).
$$

以学习率 $\alpha = 0.5$ 执行多步梯度上升 $\theta_{k+1} = \theta_k + \alpha \nabla_\theta L^{\mathrm{PG}}(\theta_k)$：
- <strong>第 0 步</strong>：$\theta_0 = 0$，$\pi(a_1)=0.50$，梯度 $\nabla = -1.0 \implies \theta_1 = -0.5$，$\pi(a_1)\approx 0.378$；
- <strong>第 1 步（继续复用同批数据）</strong>：梯度幅值未衰减反而增至 $\nabla = -2.0\times(1-0.378)=-1.244 \implies \theta_2 = -1.122$，$\pi(a_1)\approx 0.246$；
- <strong>第 2–6 步</strong>：随 $\sigma(\theta)\to 0$，梯度趋近渐近值 $-2.0$ 且步幅递增：$\theta_3 \approx -1.88 \to \theta_4 \approx -2.74 \to \theta_5 \approx -3.68 \to \theta_6 \approx -4.66$，此时 $\pi(a_1) < 0.01$。仅凭单条含噪负优势样本，动作 $a_1$ 几乎被完全抑制，策略丧失探索能力。

<strong>对比分析</strong>：发散根源在于 $\nabla_\theta L^{\mathrm{PG}}$ 在 $\pi(a_1)\to 0$ 时单调增大。若改用重要性采样目标 $r(\theta)\hat{A} = \frac{\sigma(\theta)}{0.5}\cdot(-2) = -4\sigma(\theta)$，其梯度 $-4\sigma(\theta)(1-\sigma(\theta))$ 在 $\sigma(\theta)\to 0$ 时趋于零；但当 $\hat{A} > 0$ 且旧概率 $\pi_{\theta_{\mathrm{old}}}(a_1)$ 很小时（如 $0.01$），比率 $r(\theta)$ 又可能放大至百倍量级。因此，算法既需要引入重要性采样比率 $r_t(\theta)$，也需要限制 $r_t(\theta)$ 的变化幅度。
:::

图 2 绘制了上述算例中多步梯度上升的演化轨迹：左图显示参数沿 $L^{\mathrm{PG}}(\theta)$ 无界上升且步幅递增，右图显示梯度 $\nabla_\theta L^{\mathrm{PG}}(\theta)$ 始终远离零点线 $\nabla=0$ 而滑向渐近线 $-2$。

![图 2：在单条负优势样本上多步优化 L^PG(θ) 的目标值与梯度演化轨迹](/images/reading-notes/ppo/fig02_lpg_divergence.png)

### 2.2 信赖域方法：从 TRPO 衔接到 PPO（原文式 3–5）

第 2.2 节直接承接 [TRPO 论文阅读笔记](/posts/2026/ICML15-Trust%20Region%20Policy%20Optimization%20(TRPO)) 第 4–6 节的结论。TRPO 将策略更新建模为带平均 KL 散度约束的代理目标最大化问题（原文式 3–4）：

$$
\begin{align}
\operatorname*{maximize}_{\theta} \quad & \hat{\mathbb{E}}_t \left[ \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}\, \hat{A}_t \right] \tag{原文 3} \\
\text{subject to} \quad & \hat{\mathbb{E}}_t \Big[ \mathrm{KL}\big[\pi_{\theta_{\mathrm{old}}}(\cdot \mid s_t),\, \pi_\theta(\cdot \mid s_t)\big] \Big] \le \delta, \tag{原文 4}
\end{align}
$$

其中 $\theta_{\mathrm{old}}$ 为更新前的旧策略参数向量。

::: math-deriv 数学衔接：PPO 原文式 (3) 与 TRPO 原文式 (14)、PPO 式 (2) 的等价关系
1. <strong>与 TRPO 式 (14) 的衔接</strong>：TRPO 式 (14) 写作 $\mathbb{E}_{s\sim\rho_{\theta_{\mathrm{old}}},\, a\sim q}\left[\frac{\pi_\theta(a\mid s)}{q(a\mid s)} Q_{\theta_{\mathrm{old}}}(s,a)\right]$。在 Single Path 采样中取采样策略 $q = \pi_{\theta_{\mathrm{old}}}$，并从 $Q_{\theta_{\mathrm{old}}}(s,a)$ 中减去仅依赖状态的基线 $V_{\theta_{\mathrm{old}}}(s)$（因 $\mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}[\frac{\pi_\theta(a\mid s)}{\pi_{\theta_{\mathrm{old}}}(a\mid s)} V_{\theta_{\mathrm{old}}}(s)] = V_{\theta_{\mathrm{old}}}(s)$ 为与 $\theta$ 无关的常数，不改变最优点但显著降低方差），即得到 PPO 原文式 (3)。
2. <strong>与标准策略梯度式 (2) 在 $\theta=\theta_{\mathrm{old}}$ 处的一阶等价性</strong>：记原文式 (3) 为 $L^{\mathrm{CPI}}(\theta)$，对其关于 $\theta$ 求导并利用 $\nabla_\theta \pi_\theta = \pi_\theta \nabla_\theta \log \pi_\theta$：

$$
\nabla_\theta L^{\mathrm{CPI}}(\theta)
= \hat{\mathbb{E}}_t \left[ \frac{\nabla_\theta \pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}\, \hat{A}_t \right]
= \hat{\mathbb{E}}_t \left[ \frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}\, \nabla_\theta \log \pi_\theta(a_t\mid s_t)\, \hat{A}_t \right].
$$

在起点 $\theta = \theta_{\mathrm{old}}$ 处，比率 $\frac{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)} = 1$，因此：

$$
\left.\nabla_\theta L^{\mathrm{CPI}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}
= \hat{\mathbb{E}}_t \Big[ \nabla_\theta \log \pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)\, \hat{A}_t \Big]
= \left.\nabla_\theta L^{\mathrm{PG}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}.
$$

可见，在初始单步上 $L^{\mathrm{CPI}}$ 与 $L^{\mathrm{PG}}$ 的梯度完全一致；进入多步更新（$\theta \neq \theta_{\mathrm{old}}$）后，$L^{\mathrm{CPI}}$ 显式引入了重要性采样比率 $r_t(\theta) = \frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t)}$，对应于利用旧策略样本评估新策略的局部一阶代理 $L_{\theta_{\mathrm{old}}}(\theta)$。
:::

#### TRPO 的二阶求解与无约束 KL 惩罚形式

在 TRPO 中，原文式 (3)–(4) 通过对目标做一阶线性近似、对平均 KL 约束做二阶二次近似（引入 Fisher 信息矩阵），并结合共轭梯度法与回溯线搜近似求解，这正是第 1.2 节所述工程局限的来源。

回溯 TRPO 第 3 节 Theorem 1 的原始结论，支撑单调改进保证的理论形式并非硬约束，而是<strong>无约束的 KL 惩罚优化问题</strong>（原文式 5）：

$$
\operatorname*{maximize}_{\theta} \quad \hat{\mathbb{E}}_t \left[ \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}\, \hat{A}_t - \beta\, \mathrm{KL}\big[\pi_{\theta_{\mathrm{old}}}(\cdot \mid s_t),\, \pi_\theta(\cdot \mid s_t)\big] \right], \tag{原文 5}
$$

其中 $\beta > 0$ 为惩罚系数。当以全状态最大 KL 散度替代平均 KL 散度并取理论系数 $\beta = C = \frac{4\epsilon\gamma}{(1-\gamma)^2}$ 时，式 (5) 构成策略真实性能 $\eta(\theta)$ 的严格下界。

::: tex-amber 关键分水岭：为何不能直接以固定 $\beta$ 对式 (5) 执行 SGD？
面对无约束目标式 (5)，直观思路是固定 $\beta$（如 $\beta=1$）并直接调用 Adam/SGD 执行多轮梯度上升。然而，Schulman 等人在第 2.2 节指出该方案在实践中并不可行（与 TRPO 第 4.1 节的量纲分析一致）：
- <strong>跨任务尺度差异</strong>：不同环境的奖励量纲差异显著，单一固定的 $\beta$ 难以在不同任务间通用，容易导致欠约束发散或过约束停滞；
- <strong>同任务训练阶段变化</strong>：即便在同一任务内，随策略性能演变，累积回报与优势估计 $\hat{A}_t$ 的尺度以及策略分布的局部曲率均会动态变化，固定 $\beta$ 难以在全训练周期内保持有效。

因此，若要以纯一阶方法复现 TRPO 的稳健性，需对代理目标或惩罚机制进行改进，由此引出 PPO 的两条设计路线：
- <strong>第 3 节（PPO-Clip，主推方案）</strong>：取消显式 KL 项，通过<strong>截断概率比率与外层 $\min$ 悲观下界</strong>实现与奖励量纲无关的步长控制；
- <strong>第 4 节（PPO-Penalty，对比基线）</strong>：保留式 (5) 的 KL 惩罚结构，为 $\beta$ 引入<strong>自适应反馈调节机制</strong>，按实际 KL 散度动态缩放。
:::

图 3 从单批采样数据的更新机制出发，对比了标准策略梯度（VPG）、TRPO 与 PPO 三者的结构差异。

![图 3：标准策略梯度、TRPO 与 PPO 在单轮迭代更新机制上的结构对比](/images/reading-notes/ppo/fig03_pg_trpo_ppo_flow.png)

---

## 3. 截断代理目标（Clipped Surrogate Objective）

第 3 节提出截断代理目标 $L^{\mathrm{CLIP}}(\theta)$，在无需构造 Fisher 信息矩阵、共轭梯度求解器及显式 KL 散度的条件下，仅依靠一阶优化即实现了与 TRPO 相当的更新稳定性。

### 3.1 概率比率 $r_t(\theta)$ 与 CPI 代理目标（原文式 6）

定义新旧策略在样本 $(s_t, a_t)$ 处的<strong>概率比率（Probability Ratio）</strong>：

$$
r_t(\theta) := \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}.
$$

在每次更新的起点 $\theta = \theta_{\mathrm{old}}$ 处恒有 $r_t(\theta_{\mathrm{old}}) = 1$：
- $r_t(\theta) > 1$ 表示新策略在状态 $s_t$ 下更倾向于选择动作 $a_t$；
- $0 < r_t(\theta) < 1$ 表示新策略更不倾向于选择动作 $a_t$；
- $r_t(\theta) = 1$ 表示新旧策略在该动作上的概率一致。

利用 $r_t(\theta)$，TRPO 所最大化的代理目标（原文式 3）可简写为（<strong>原文式 6</strong>，下标 $\mathrm{CPI}$ 源自 Kakade & Langford 的 Conservative Policy Iteration）：

$$
L^{\mathrm{CPI}}(\theta) = \hat{\mathbb{E}}_t \left[ \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}\, \hat{A}_t \right] = \hat{\mathbb{E}}_t \Big[ r_t(\theta)\, \hat{A}_t \Big]. \tag{原文 6}
$$

<strong>无约束优化 $L^{\mathrm{CPI}}(\theta)$ 为何发散？</strong>
单步项 $r_t(\theta)\hat{A}_t$ 是关于 $r_t(\theta)$ 的无界线性函数：当 $\hat{A}_t > 0$ 时，最大化 $r_t(\theta)\hat{A}_t$ 会驱使 $r_t(\theta)\to +\infty$；当 $\hat{A}_t < 0$ 时，则驱使 $r_t(\theta)\to 0$。原文第 6.1 节 Table 1 的消融实验表明，在无截断且无 KL 惩罚的情况下直接多轮优化 $L^{\mathrm{CPI}}(\theta)$，在 7 个 MuJoCo 基准任务上的平均归一化得分仅为 $-0.39$（低于随机策略基线 $0.0$）。

在“无约束易发散”与“显式 KL 约束实现重或固定系数难泛化”的两难之下，PPO 转向第三条思路：<strong>直接修改代理目标 $L^{\mathrm{CPI}}(\theta)$ 的函数形式，使其仅凭一阶优化器即可天然抑制 $r_t(\theta)$ 过度偏离 $1$ 的策略更新。</strong>

### 3.2 核心构造：$L^{\mathrm{CLIP}}(\theta)$ 与六区间分段求导（原文式 7）

PPO 提出的主代理目标函数为（<strong>原文式 7</strong>）：

$$
L^{\mathrm{CLIP}}(\theta) = \hat{\mathbb{E}}_t \Big[ \min\Big( r_t(\theta)\hat{A}_t,\;\; \operatorname{clip}\big(r_t(\theta),\, 1-\varepsilon,\, 1+\varepsilon\big)\hat{A}_t \Big) \Big], \tag{原文 7}
$$

其中 $\varepsilon > 0$ 为无量纲超参数（论文连续控制任务默认取 $\varepsilon = 0.2$），截断函数定义为：

$$
\operatorname{clip}(x, a, b) := \max\big(a,\, \min(x, b)\big) =
\begin{cases}
a, & x < a, \\
x, & a \le x \le b, \\
b, & x > b.
\end{cases}
$$

以 $\varepsilon = 0.2$ 为例，下界 $a = 0.8$、上界 $b = 1.2$，$\operatorname{clip}(x, 0.8, 1.2)$ 将输入限制在闭区间 $[0.8, 1.2]$ 内（例如 $\operatorname{clip}(0.5, 0.8, 1.2)=0.8$，$\operatorname{clip}(1.6, 0.8, 1.2)=1.2$），其图像如图 4 所示。

![图 4：截断函数 y = clip(x, 0.8, 1.2) 的分段图像](/images/reading-notes/ppo/fig04_clip_func.png)

::: math-toolbox 数学工具箱：分段线性函数的次梯度与悲观下界
1. <strong>带 $\min$ 和 $\operatorname{clip}$ 的目标为何可直接用于一阶自动微分？</strong>
   函数 $f(r) = \min\big(r\hat{A},\, \operatorname{clip}(r, 1-\varepsilon, 1+\varepsilon)\hat{A}\big)$ 是关于 $r$ 的连续分段线性函数，除测度为零的折点（$r=1\pm\varepsilon$）外几乎处处可微：
   - 在倾斜线性段上，$\frac{\partial f}{\partial r} = \hat{A}$，反向传播按链式法则回传 $\hat{A}\nabla_\theta r_t(\theta)$；
   - 在水平平台段上，$\frac{\partial f}{\partial r} = 0$，梯度自动置零，该样本在当前步不再推动参数更新；
   - 在折点处，自动微分框架选取合法次梯度（左导数或右导数），与 SGD/Adam 完全兼容。
2. <strong>“悲观下界（Pessimistic Bound）”的严格含义</strong>：
   对任意实数 $u, v$ 恒有 $\min(u, v) \le u$。令 $u = r_t(\theta)\hat{A}_t$，$v = \operatorname{clip}(r_t(\theta), 1-\varepsilon, 1+\varepsilon)\hat{A}_t$，逐点取经验平均即得：

$$
L^{\mathrm{CLIP}}(\theta) \le L^{\mathrm{CPI}}(\theta), \qquad \forall\,\theta.
$$

   即 $L^{\mathrm{CLIP}}$ 不会给出比未截断目标 $L^{\mathrm{CPI}}$ 更乐观的估计，构成 $L^{\mathrm{CPI}}$ 的全局下界，与 TRPO 最大化 $L_{\theta_{\mathrm{old}}}(\theta) - C D_{\mathrm{KL}}^{\max}$ 具有一致的保守优化思想。
:::

#### 关键机制分析：为何必须引入外层 $\min(\cdot, \cdot)$？

记单步未截断项 $u_t(r) := r\hat{A}_t$，纯截断项 $v_t(r) := \operatorname{clip}(r, 1-\varepsilon, 1+\varepsilon)\hat{A}_t$，单步目标 $L_t^{\mathrm{CLIP}}(r) := \min(u_t(r), v_t(r))$。以下按 $\hat{A}_t > 0$ 与 $\hat{A}_t < 0$ 两大类、共六个区间分别展开化简与求导。

##### 情况一：正优势样本（$\hat{A}_t > 0$，期望增大 $r_t$）

由于 $\hat{A}_t > 0$，乘以正数不改变不等号方向，故 $\min(r\hat{A}_t, \operatorname{clip}(r)\hat{A}_t) = \min(r, \operatorname{clip}(r))\hat{A}_t$：

1. <strong>区间 $r_t > 1+\varepsilon$（概率增幅超出上界）</strong>：
   此时 $u_t = r_t\hat{A}_t > (1+\varepsilon)\hat{A}_t = v_t$，$\min$ 选取<strong>截断项</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = (1+\varepsilon)\hat{A}_t, \qquad \frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t} = 0.
$$

   <strong>含义</strong>：增幅已达上界 $1+\varepsilon$，继续增大 $r_t$ 不再产生正向增益，梯度置零以抑制过度更新。

![图 5a：正优势样本在 r_t > 1+ε 区间的截断行为](/images/reading-notes/ppo/fig05a_pos_gt.png)

2. <strong>区间 $1-\varepsilon \le r_t \le 1+\varepsilon$（信赖区间内）</strong>：
   此时 $u_t = v_t = r_t\hat{A}_t$，梯度 $\frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t} = \hat{A}_t > 0$，与 $L^{\mathrm{CPI}}$ 一致，正常提升正优势动作概率。

![图 5b：正优势样本在 [1-ε, 1+ε] 信赖区间内的正常更新](/images/reading-notes/ppo/fig05b_pos_mid.png)

3. <strong>区间 $r_t < 1-\varepsilon$（正优势动作概率因参数耦合跌破下界）</strong>：
   此时 $\operatorname{clip}(r_t) = 1-\varepsilon > r_t$，故 $u_t = r_t\hat{A}_t < (1-\varepsilon)\hat{A}_t = v_t$：
   - 若无 $\min$（仅用纯 $\operatorname{clip}$），目标值被固定为常数 $(1-\varepsilon)\hat{A}_t$，梯度为零，失去恢复该动作概率的驱动力；
   - <strong>引入 $\min$ 后</strong>，算子选取较小的<strong>未截断项 $u_t$</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = r_t\hat{A}_t, \qquad \frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t} = \hat{A}_t > 0,
$$

   完整保留正向纠偏梯度，将跌破下界的概率拉回信赖区间。

![图 5c：正优势样本在 r_t < 1-ε 区间保留正向纠偏梯度](/images/reading-notes/ppo/fig05c_pos_lt.png)

合并三段，当 $\hat{A}_t > 0$ 时，$L^{\mathrm{CLIP}}$ 等价于<strong>单侧上截断</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = \min\big(r_t,\, 1+\varepsilon\big)\,\hat{A}_t \qquad (\hat{A}_t > 0).
$$

##### 情况二：负优势样本（$\hat{A}_t < 0$，期望减小 $r_t$）

当 $\hat{A}_t < 0$ 时，$u_t \le 0$ 与 $v_t \le 0$ 均位于第四象限（图上位置越靠下则数值越小）。代数上乘以负数反转不等号，有 $\min(r_t\hat{A}_t, \operatorname{clip}(r_t)\hat{A}_t) = \max(r_t, \operatorname{clip}(r_t))\hat{A}_t$：

1. <strong>区间 $r_t < 1-\varepsilon$（概率降幅超出下界）</strong>：
   此时 $r_t < 1-\varepsilon = \operatorname{clip}(r_t)$，乘以负数 $\hat{A}_t$ 后 $v_t = (1-\varepsilon)\hat{A}_t < u_t$，$\min$ 选取下方<strong>水平截断项 $v_t$</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = (1-\varepsilon)\hat{A}_t, \qquad \frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t} = 0.
$$

   <strong>含义</strong>：降幅已达下界 $1-\varepsilon$，继续压低概率不再增加目标值，梯度置零，避免策略过早丧失探索能力。

![图 5d：负优势样本在 r_t < 1-ε 区间的截断行为](/images/reading-notes/ppo/fig05d_neg_lt.png)

2. <strong>区间 $1-\varepsilon \le r_t \le 1+\varepsilon$（信赖区间内）</strong>：
   此时 $u_t = v_t = r_t\hat{A}_t$，梯度为 $\hat{A}_t < 0$，正常降低负优势动作的概率。

![图 5e：负优势样本在 [1-ε, 1+ε] 信赖区间内的正常更新](/images/reading-notes/ppo/fig05e_neg_mid.png)

3. <strong>区间 $r_t > 1+\varepsilon$（负优势动作概率因参数耦合超出上界）</strong>：
   此时 $r_t > 1+\varepsilon = \operatorname{clip}(r_t)$，乘以负数 $\hat{A}_t$ 后 $u_t = r_t\hat{A}_t < v_t$：
   - 若无 $\min$，纯 $\operatorname{clip}$ 将目标锁定在上方水平段 $v_t=(1+\varepsilon)\hat{A}_t$，梯度为零，失去惩罚作用；
   - <strong>引入 $\min$ 后</strong>，算子选取下方<strong>未截断项 $u_t$</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = r_t\hat{A}_t, \qquad \frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t} = \hat{A}_t < 0,
$$

   完整保留负向惩罚梯度，持续压低该动作概率。

![图 5f：负优势样本在 r_t > 1+ε 区间保留负向惩罚梯度](/images/reading-notes/ppo/fig05f_neg_gt.png)

合并三段，当 $\hat{A}_t < 0$ 时，$L^{\mathrm{CLIP}}$ 等价于对称的<strong>单侧下截断</strong>：

$$
L_t^{\mathrm{CLIP}}(r_t) = \max\big(r_t,\, 1-\varepsilon\big)\,\hat{A}_t \qquad (\hat{A}_t < 0).
$$

表 2 汇总了上述六种 $(r_t, \hat{A}_t)$ 情形下的函数值、梯度与截断行为。

| 优势符号 | 比率区间 | $\min$ 选中项 | 梯度 $\frac{\partial L_t^{\mathrm{CLIP}}}{\partial r_t}$ | 行为机制（是否截断） |
| :--- | :--- | :--- | :--- | :--- |
| **$\hat{A}_t > 0$（正优势）** | $r_t < 1-\varepsilon$ | 未截断 $r_t\hat{A}_t$ | $\hat{A}_t > 0$ | **不截断**：目标恶化，保留正梯度纠偏 |
| **$\hat{A}_t > 0$（正优势）** | $1-\varepsilon \le r_t \le 1+\varepsilon$ | 两者相等 $r_t\hat{A}_t$ | $\hat{A}_t > 0$ | 信赖区内正常提高正优势动作概率 |
| **$\hat{A}_t > 0$（正优势）** | $r_t > 1+\varepsilon$ | **截断** $(1+\varepsilon)\hat{A}_t$ | **$0$** | **截断**：增幅达上限，梯度置零 |
| **$\hat{A}_t < 0$（负优势）** | $r_t < 1-\varepsilon$ | **截断** $(1-\varepsilon)\hat{A}_t$ | **$0$** | **截断**：降幅达下限，梯度置零 |
| **$\hat{A}_t < 0$（负优势）** | $1-\varepsilon \le r_t \le 1+\varepsilon$ | 两者相等 $r_t\hat{A}_t$ | $\hat{A}_t < 0$ | 信赖区内正常降低负优势动作概率 |
| **$\hat{A}_t < 0$（负优势）** | $r_t > 1+\varepsilon$ | 未截断 $r_t\hat{A}_t$ | $\hat{A}_t < 0$ | **不截断**：目标恶化，保留负梯度惩罚 |

::: tex-amber 数值算例：对比纯 $\operatorname{clip}$ 与 $\min + \operatorname{clip}$ 的纠偏机制
设 $\varepsilon = 0.2$，信赖区间为 $[0.8,\, 1.2]$。在多轮 minibatch 更新中，因神经网络参数共享，其他样本的更新可能连带改变当前样本的概率比率：
- <strong>情形 A（正优势动作概率偏低）</strong>：设 $\hat{A}_t = +2.0$，比率降至 $r_t = 0.5 < 0.8$。
  - 未截断项：$u_t = 0.5 \times 2.0 = 1.0$；
  - 纯截断项：$v_t = \operatorname{clip}(0.5, 0.8, 1.2)\times 2.0 = 1.6$（位于水平段，梯度为 $0$，无法纠偏）；
  - PPO 悲观项：$\min(1.0,\, 1.6) = 1.0 = u_t$，梯度为 $+2.0 > 0$，驱动 $r_t$ 回升。
- <strong>情形 B（负优势动作概率偏高）</strong>：设 $\hat{A}_t = -2.0$，比率升至 $r_t = 1.5 > 1.2$。
  - 未截断项：$u_t = 1.5 \times (-2.0) = -3.0$；
  - 纯截断项：$v_t = \operatorname{clip}(1.5, 0.8, 1.2)\times (-2.0) = -2.4$（位于水平段，梯度为 $0$，失去惩罚作用）；
  - PPO 悲观项：$\min(-3.0,\, -2.4) = -3.0 = u_t$，梯度为 $-2.0 < 0$，继续压低 $r_t$。

综上，式 (7) 的核心机制可概括为：<strong>仅当概率比率的变化使目标改善且越界时忽略其梯度；当变化使目标恶化时，则完整保留其惩罚梯度。</strong>
:::

### 3.3 几何直观：解析原文 Figure 1 与 Figure 2

#### 1. 单步目标函数的几何形态（对应原文 Figure 1）

图 5 复刻了 PPO 原文 Figure 1，并用虚线标出被 $\min$ 舍弃的纯 $\operatorname{clip}$ 水平段与未截断直线以便对照。

![图 5：PPO 单步截断代理目标 L_t^CLIP 随概率比率 r 的变化曲线（复刻并扩展自原文 Figure 1）](/images/reading-notes/ppo/fig05_ppo_fig1.png)

由图 5 可直接得出关键的局部一阶匹配性质：在优化起点 $\theta = \theta_{\mathrm{old}}$（所有样本均满足 $r_t(\theta_{\mathrm{old}}) = 1$）的一个充分小开邻域内，所有样本的 $r_t(\theta)$ 均严格落在 $(1-\varepsilon, 1+\varepsilon)$ 内，从而：

$$
\begin{aligned}
L^{\mathrm{CLIP}}(\theta) &= L^{\mathrm{CPI}}(\theta) \qquad (\text{在 }\theta_{\mathrm{old}}\text{ 的充分小邻域内}), \\[3pt]
\left.\nabla_\theta L^{\mathrm{CLIP}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}
&= \left.\nabla_\theta L^{\mathrm{CPI}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}
 = \left.\nabla_\theta L^{\mathrm{PG}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}.
\end{aligned}
$$

只有当 $\theta$ 偏离 $\theta_{\mathrm{old}}$ 使部分样本越过 $1\pm\varepsilon$ 边界时，$L^{\mathrm{CLIP}}(\theta)$ 才与 $L^{\mathrm{CPI}}(\theta)$ 分离。

#### 2. 从单步到整批：为何汇总后的 $L^{\mathrm{CLIP}}(\theta)$ 呈“先升后降”的单峰形态？（解析原文 Figure 2）

观察图 5 易产生疑问：单步函数 $L_t^{\mathrm{CLIP}}(r)$ 在改善方向仅趋于水平而不下降，但原文 Figure 2 沿 PPO 更新方向插值时，总目标 $L^{\mathrm{CLIP}}(\theta)$ 在插值因子大于 $1$ 后明显下降，呈现类似 KL 惩罚的单峰形态。

该现象源于<strong>多样本求和效应（Summing Many Terms）</strong>。设线性插值射线 $\theta(\alpha) = (1-\alpha)\theta_{\mathrm{old}} + \alpha\theta_{\mathrm{new}}$（$\alpha=0$ 为旧参数，$\alpha=1$ 为 PPO 更新点）。因神经网络参数 $\theta$ 在整批样本间共享，当沿方向 $\Delta\theta = \theta_{\mathrm{new}} - \theta_{\mathrm{old}}$ 步长过大（$\alpha > 1$）时：
- <strong>同向改善样本</strong>：其 $r_t(\theta(\alpha))$ 越过 $1+\varepsilon$（$\hat{A}_t > 0$）或 $1-\varepsilon$（$\hat{A}_t < 0$）后被 $L^{\mathrm{CLIP}}$ 截断封顶，正向贡献不再增长；
- <strong>反向冲突样本</strong>：由于不同状态-动作对的梯度存在竞争，部分样本的 $r_t(\theta(\alpha))$ 沿目标恶化方向越界（正优势动作跌破 $1-\varepsilon$，或负优势动作超过 $1+\varepsilon$）。由表 2 可知，外层 $\min$ 对此类样本<strong>不截断</strong>，随 $\alpha$ 增大其负向惩罚持续增长。

两者叠加后，在 $\alpha\in[0,1]$ 内改善样本占主导使总目标上升；当 $\alpha > 1$ 后改善样本陆续触顶而冲突样本惩罚持续扩大，导致总目标 $L^{\mathrm{CLIP}}(\theta(\alpha))$ 下降（见图 6）。

![图 6：沿 PPO 更新方向线性插值时各代理目标与 KL 散度的变化趋势（复刻并解析自原文 Figure 2）](/images/reading-notes/ppo/fig06_ppo_fig2.png)

### 3.4 隐式信赖域视角：$L^{\mathrm{CLIP}}$ 与 KL 散度的定量联系

考察新旧策略在状态 $s$ 处的 KL 散度，记 $r(a) = \frac{\pi_\theta(a\mid s)}{\pi_{\theta_{\mathrm{old}}}(a\mid s)}$。当 $r(a)$ 接近 $1$ 时，利用二阶泰勒展开 $\log r \approx (r-1) - \frac{1}{2}(r-1)^2$ 以及 $\mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}[r(a)-1] = \sum_a \pi_\theta(a\mid s) - 1 = 0$：

$$
\begin{aligned}
\mathrm{KL}\big[\pi_{\theta_{\mathrm{old}}}(\cdot\mid s),\, \pi_\theta(\cdot\mid s)\big]
&= \mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}\!\left[-\log r(a)\right] \\
&\approx \mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}\!\left[-(r(a)-1) + \frac{1}{2}\big(r(a)-1\big)^2\right]
= \frac{1}{2}\,\mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}\!\Big[\big(r(a)-1\big)^2\Big].
\end{aligned}
$$

当多数采样动作的比率被控制在 $|r_t(\theta) - 1| \le \varepsilon$ 附近时，单步平均 KL 散度大致处于 $\frac{1}{2}\varepsilon^2$ 量级（如 $\varepsilon=0.2$ 对应 $\frac{1}{2}(0.2)^2 = 0.02$，与图 6 所示实验观测值 $\mathrm{KL}\approx 0.02$ 吻合）。

::: math-deriv 理论边界说明：$L^{\mathrm{CLIP}}$ 属于“隐式软约束”而非严格硬信赖域
上述 $\mathrm{KL}\approx \frac{1}{2}\varepsilon^2$ 为启发式近似而非严格数学上界：$L^{\mathrm{CLIP}}$ 仅对当前采样到的动作 $a_t$ 施加比率截断，且在多轮 Adam 更新中，动量项与未截断样本仍可能使部分样本的 $r_t$ 越出 $[1-\varepsilon, 1+\varepsilon]$。因此工程实践中（如 OpenAI Baselines / Spinning Up）常配合较小的学习率（或线性退火）与 KL 早停（Early Stopping）作为辅助保障。
:::

---

## 4. 自适应 KL 惩罚系数（Adaptive KL Penalty Coefficient）

第 4 节回应第 2.2 节提出的另一问题：若保留 TRPO 理论下界的 KL 惩罚形式（原文式 5），如何通过一阶优化克服固定系数 $\beta$ 难以跨任务与跨阶段泛化的局限。该方案即 <strong>PPO-Penalty</strong>，既可作为 $L^{\mathrm{CLIP}}$ 的独立替代基线，也可与 $L^{\mathrm{CLIP}}$ 联合使用。

### 4.1 自适应调节规则与目标函数（原文式 8）

每次策略更新由两步组成：

1. <strong>多轮小批量一阶优化</strong>：固定当前惩罚系数 $\beta$，使用若干轮小批量 SGD/Adam 最大化带 KL 惩罚的代理目标（<strong>原文式 8</strong>）：

$$
L^{\mathrm{KLPEN}}(\theta) = \hat{\mathbb{E}}_t \left[ \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t \mid s_t)}\, \hat{A}_t - \beta\, \mathrm{KL}\big[\pi_{\theta_{\mathrm{old}}}(\cdot \mid s_t),\, \pi_\theta(\cdot \mid s_t)\big] \right]. \tag{原文 8}
$$

2. <strong>事后测量 KL 并反馈更新 $\beta$</strong>：更新得到新参数 $\theta$ 后，计算当前批次上的经验平均 KL 散度 $d = \hat{\mathbb{E}}_t\big[\mathrm{KL}[\pi_{\theta_{\mathrm{old}}}(\cdot\mid s_t),\, \pi_\theta(\cdot\mid s_t)]\big]$，与预设目标值 $d_{\mathrm{targ}}$（如 $d_{\mathrm{targ}}=0.01$）对比，按如下规则更新用于下一次迭代的 $\beta$：

$$
\beta \leftarrow
\begin{cases}
\beta / 2, & d < d_{\mathrm{targ}} / 1.5 \quad (\text{更新步幅偏小，降低惩罚权重}), \\[4pt]
\beta \times 2, & d > d_{\mathrm{targ}} \times 1.5 \quad (\text{更新步幅偏大，加倍惩罚权重}), \\[4pt]
\beta, & d_{\mathrm{targ}} / 1.5 \le d \le 1.5\,d_{\mathrm{targ}} \quad (\text{位于容忍死区内，保持不变}).
\end{cases}
$$

::: tex-amber 优化与控制双重视角：$\beta$ 动态调节的机理
1. <strong>优化视角（乘性拉格朗日对偶更新）</strong>：带约束问题 $\max_\theta L^{\mathrm{CPI}}(\theta)\;\text{s.t.}\; d(\theta)\le d_{\mathrm{targ}}$ 的拉格朗日函数为 $\mathcal{L}(\theta, \beta) = L^{\mathrm{CPI}}(\theta) - \beta(d(\theta) - d_{\mathrm{targ}})$。上述规则按约束违背方向乘性缩放对偶变量 $\beta$，能够以指数速率跨数量级匹配不同任务的奖励尺度。
2. <strong>控制论视角（带死区的负反馈调节）</strong>：容忍区间 $[d_{\mathrm{targ}}/1.5,\, 1.5\,d_{\mathrm{targ}}]$ 可抑制 $\beta$ 在目标值附近高频震荡。由于采用 $\times 2$ 与 $/ 2$ 的指数级修正，即便初始值 $\beta_0$ 偏差 $100$ 倍，也仅需约 $\log_2(100)\approx 7$ 轮迭代即可调整至合理量级，因此论文指出初始 $\beta$ 以及常数 $1.5$、$2$ 在实践中敏感度较低。
:::

图 7 展示了自适应 KL 惩罚系数 $\beta$ 的分段调节区间与反馈方向。

![图 7：自适应 KL 惩罚系数 β 的带死区负反馈调节区间示意图](/images/reading-notes/ppo/fig07_adaptive_kl.png)

### 4.2 $L^{\mathrm{CLIP}}$ 与 $L^{\mathrm{KLPEN}}$ 的消融对比

论文第 6.1 节在 7 个 MuJoCo 任务（共 21 组随机种子）上对不同代理目标进行了系统消融（原文 Table 1），核心数据整理如表 3 所示。

| 算法与超参数设置 | 平均归一化得分（随机 $=0$，最优 $=1$） | 机理分析 |
| :--- | :---: | :--- |
| 无截断、无惩罚（纯 $L^{\mathrm{CPI}}$） | $-0.39$ | 缺乏步长限制，在 HalfCheetah 上严重发散，性能劣于随机策略 |
| 固定 KL 惩罚（最优 $\beta = 3$） | $0.72$ | 固定 $\beta$ 难以同时适配不同任务与不同训练阶段 |
| 自适应 KL 惩罚（最优 $d_{\mathrm{targ}} = 0.01$） | $0.74$ | 优于固定 $\beta$，但 $\beta$ 的调整存在**一轮滞后** |
| **截断代理目标（$\varepsilon = 0.2$）** | **$0.82$** | **综合表现最优**：逐样本即时生效、无需显式计算 KL |

<strong>$L^{\mathrm{CLIP}}$ 在实验中优于自适应 $L^{\mathrm{KLPEN}}$ 的两项原因</strong>：
- <strong>反馈滞后与即时截断的差异</strong>：$L^{\mathrm{KLPEN}}$ 须在本轮更新结束后才测量 $d$ 并调整下一轮的 $\beta$；若本轮出现局部梯度突变，旧 $\beta$ 无法及时约束，偶发实际 KL 显著超出 $d_{\mathrm{targ}}$ 的现象。相比之下，$L^{\mathrm{CLIP}}$ 的截断机制嵌入于每个 minibatch 的单条样本中，能够即时阻断越界梯度。
- <strong>分布族通用性</strong>：$L^{\mathrm{KLPEN}}$ 需针对特定策略分布族（高斯分布、分类分布等）显式推导解析 KL 散度，而 $L^{\mathrm{CLIP}}$ 仅依赖动作对数概率 $\log\pi_\theta(a_t\mid s_t)$，适用于任意参数化分布。

---

## 5. 算法（Algorithm）——PPO 的完整工程实现

第 5 节补齐了将一阶代理目标转化为通用强化学习算法的三项关键组件：<strong>支持参数共享的联合目标函数（原文式 9）</strong>、<strong>固定长度轨迹片段与截断广义优势估计（原文式 10–12）</strong>，以及<strong>Actor-Critic 风格的完整算法流程（Algorithm 1）</strong>。

### 5.1 联合目标函数：参数共享与熵探索（原文式 9）

当策略网络（Actor）与价值网络（Critic）<strong>共享底层参数</strong>（如在 Atari 任务中共享前端卷积特征提取层）时，需将策略代理目标、价值函数回归误差与策略熵奖励合并为统一标量目标，每次迭代近似最大化（<strong>原文式 9</strong>）：

$$
L_t^{\mathrm{CLIP+VF+S}}(\theta) = \hat{\mathbb{E}}_t \Big[ L_t^{\mathrm{CLIP}}(\theta) - c_1 L_t^{\mathrm{VF}}(\theta) + c_2 S[\pi_\theta](s_t) \Big], \tag{原文 9}
$$

其中 $c_1, c_2 > 0$ 为权重超参数（Atari 实验中取 $c_1 = 1,\; c_2 = 0.01$；若策略与价值网络独立不共享参数，如原文 MuJoCo 实验，则 $c_1$ 不影响策略更新，且可取 $c_2 = 0$）。三项组成如下：

1. <strong>策略截断代理项 $L_t^{\mathrm{CLIP}}(\theta)$（正号，最大化）</strong>：在截断约束下提升正优势动作概率、降低负优势动作概率。
2. <strong>价值函数均方误差项 $-c_1 L_t^{\mathrm{VF}}(\theta)$（负号，极小化误差）</strong>：定义为 $L_t^{\mathrm{VF}}(\theta) = \big(V_\theta(s_t) - V_t^{\mathrm{targ}}\big)^2$。因总目标为最大化而均方误差需极小化，故系数取负号。实践中目标价值通常由 GAE 优势估计加回旧价值预测构造：$V_t^{\mathrm{targ}} = \hat{A}_t + V_{\theta_{\mathrm{old}}}(s_t)$。
3. <strong>策略熵奖励项 $+c_2 S[\pi_\theta](s_t)$（正号，最大化熵）</strong>：沿用 Williams (1992) 与 A3C 的做法，引入策略分布信息熵以防止策略过早坍缩至局部次优确定性解：

$$
S[\pi_\theta](s_t) =
\begin{cases}
-\displaystyle\sum_{a \in \mathcal{A}} \pi_\theta(a\mid s_t)\log \pi_\theta(a\mid s_t), & \text{离散动作空间}, \\[10pt]
\dfrac{1}{2}\log\big(2\pi e\,\sigma_\theta^2(s_t)\big), & \text{一维高斯策略 }\mathcal{N}(\mu_\theta, \sigma_\theta^2).
\end{cases}
$$

::: math-deriv 工程实现细节：最大化目标与梯度下降框架的符号转换
原文式 (9) 为<strong>最大化</strong>目标，而 PyTorch/TensorFlow 中的优化器（如 `Adam.step()`）默认执行<strong>最小化（梯度下降）</strong>，因此实现时须对式 (9) 整体取负号：

$$
\mathcal{L}_{\mathrm{code}}(\theta) = -L^{\mathrm{CLIP+VF+S}}(\theta)
= \hat{\mathbb{E}}_t \Big[ -L_t^{\mathrm{CLIP}}(\theta) + c_1 L_t^{\mathrm{VF}}(\theta) - c_2 S[\pi_\theta](s_t) \Big].
$$

最小化 $\mathcal{L}_{\mathrm{code}}$ 等价于最大化 $L^{\mathrm{CLIP}}$、最小化均方误差 $L^{\mathrm{VF}}$ 并最大化策略熵 $S$。三项损失处于同一标量计算图中，单次反向传播即可协同更新共享主干参数，这正是 PPO 兼容参数共享的结构原因。
:::

图 8 展示了共享底层特征网络的 Actor-Critic 架构与统一标量损失的反向传播数据流。

![图 8：PPO 共享参数 Actor-Critic 网络的前向计算与联合损失反向传播示意图](/images/reading-notes/ppo/fig08_shared_arch.png)

### 5.2 固定长度轨迹片段与截断广义优势估计（原文式 10–12）

在长回合或含循环神经网络（RNN/LSTM）的任务中，等待完整回合结束再计算蒙特卡洛回报效率较低。PPO 沿用 A3C/A2C 的<strong>固定长度轨迹片段（Fixed-Length Trajectory Segments）</strong>范式：每个并行 Actor 运行固定 $T$ 步（通常 $T$ 远小于完整回合长度，如 Atari 中 $T=128$），收集 $(s_0, a_0, r_0, \dots, s_{T-1}, a_{T-1}, r_{T-1}, s_T)$ 后立即用于更新。相应地，优势估计器仅依赖片段内信息：

#### 1. 有限时域 $T$-步优势估计器（原文式 10）

累加片段内至第 $T-1$ 步的折扣奖励，并以第 $T$ 步的状态价值 $V(s_T)$ 进行自举截断（Bootstrapping），再减去当前状态基线 $V(s_t)$：

$$
\hat{A}_t = -V(s_t) + r_t + \gamma r_{t+1} + \cdots + \gamma^{T-t-1} r_{T-1} + \gamma^{T-t} V(s_T), \tag{原文 10，修正指数}
$$

其中 $t \in \{0, 1, \dots, T-1\}$。若片段在某步 $k < T$ 提前到达回合终止状态，则该终止状态之后不再自举（令 $V(s_{\mathrm{done}})=0$）。

#### 2. 截断广义优势估计（Truncated GAE，原文式 11–12）

为在偏差与方差间提供更细粒度的调节，PPO 采用 Schulman 等人提出的广义优势估计（GAE）的截断版本（<strong>原文式 11–12</strong>）：

$$
\begin{align}
\hat{A}_t &= \delta_t + (\gamma\lambda)\delta_{t+1} + \cdots + (\gamma\lambda)^{T-t-1}\delta_{T-1}, \tag{原文 11，修正指数} \\
\text{where}\quad \delta_t &= r_t + \gamma V(s_{t+1}) - V(s_t), \tag{原文 12}
\end{align}
$$

其中 $\delta_t$ 为第 $t$ 步的单步时序差分残差（1-step TD Residual），$\lambda\in[0,1]$ 为 GAE 衰减系数（论文各实验均取 $\lambda = 0.95$）。

::: math-deriv 原文印刷指数勘误与 $\lambda=1$ 望远镜相消严格证明
<strong>1. 原文印刷笔误说明</strong>：PPO 原文第 5 页式 (10) 印作 $\gamma^{T-t+1} r_{T-1}$，式 (11) 印作 $(\gamma\lambda)^{T-t+1}\delta_{T-1}$，这是一处已知印刷笔误，正确指数应为 $T-t-1$。边界检验：取末步 $t=T-1$，修正后式 (10) 得 $\hat{A}_{T-1} = -V(s_{T-1}) + \gamma^0 r_{T-1} + \gamma^1 V(s_T) = \delta_{T-1}$，与修正后式 (11) 的 $(\gamma\lambda)^0 \delta_{T-1} = \delta_{T-1}$ 严格一致；而原印刷指数会给出不合理的 $\gamma^2 r_{T-1}$，与末项 $\gamma^1 V(s_T)$ 折扣阶次矛盾。

<strong>2. 证明：$\lambda=1$ 时式 (11) 严格退化为式 (10)</strong>：
令 $\lambda=1$，将 $\delta_{t+k} = r_{t+k} + \gamma V(s_{t+k+1}) - V(s_{t+k})$ 代入式 (11) 展开：

$$
\begin{aligned}
\hat{A}_t\big|_{\lambda=1}
&= \sum_{k=0}^{T-t-1} \gamma^k \delta_{t+k}
 = \sum_{k=0}^{T-t-1} \gamma^k \Big( r_{t+k} + \gamma V(s_{t+k+1}) - V(s_{t+k}) \Big) \\
&= \Big( r_t + \gamma V(s_{t+1}) - V(s_t) \Big) \\
&\quad + \Big( \gamma r_{t+1} + \gamma^2 V(s_{t+2}) - \gamma V(s_{t+1}) \Big) \\
&\quad + \cdots \\
&\quad + \Big( \gamma^{T-t-1} r_{T-1} + \gamma^{T-t} V(s_T) - \gamma^{T-t-1} V(s_{T-1}) \Big).
\end{aligned}
$$

中间各项 $\gamma^k V(s_{t+k})$（$k=1,\dots,T-t-1$）成对正负抵消（望远镜相消，Telescoping Sum），仅余首项 $-V(s_t)$、末项 $\gamma^{T-t}V(s_T)$ 与折扣奖励之和：

$$
\hat{A}_t\big|_{\lambda=1} = -V(s_t) + r_t + \gamma r_{t+1} + \cdots + \gamma^{T-t-1} r_{T-1} + \gamma^{T-t} V(s_T),
$$

与式 (10) 完全一致。证毕。
:::

::: math-toolbox 数学工具箱：GAE 的偏差-方差权衡与 $O(T)$ 逆序递推
1. <strong>$\lambda \in [0, 1]$ 对偏差-方差的调节作用</strong>：
   - $\lambda = 0$：退化为单步 TD 残差 $\hat{A}_t = \delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$，方差较低，但受价值估计误差影响较大（偏差较高）；
   - $\lambda = 1$：退化为多步自举式 (10)，仅在末端 $s_T$ 自举一次，偏差较低，但累积随机奖励导致方差较高；
   - 折中取值（如 $\lambda = 0.95$）：等价于对 $1$-步、$2$-步、$\dots$、$(T-t)$-步优势估计取指数加权平均，在显著降低方差的同时仅引入较小偏差。
2. <strong>$O(T)$ 逆序递推实现</strong>：
   按定义逐项求和的复杂度为 $O(T^2)$。利用嵌套结构：

$$
\hat{A}_t = \delta_t + (\gamma\lambda)\underbrace{\Big(\delta_{t+1} + (\gamma\lambda)\delta_{t+2} + \cdots + (\gamma\lambda)^{T-t-2}\delta_{T-1}\Big)}_{=\,\hat{A}_{t+1}}
= \delta_t + (\gamma\lambda)\hat{A}_{t+1}.
$$

   初始化 $\hat{A}_T = 0$，从 $t=T-1$ 逆序递推至 $t=0$，即可在线性时间 $O(T)$ 内求得整段优势估计。
:::

图 9 展示了长度为 $T$ 的轨迹片段上单步 TD 残差的构造以及 $O(T)$ 逆序递推的数据流。

![图 9：固定长度 T 步轨迹片段上的截断 GAE 构造与 O(T) 逆序递推示意图](/images/reading-notes/ppo/fig09_truncated_gae.png)

::: tex-amber 数值算例：截断 GAE 手算示例（$T=3,\; \gamma=0.9,\; \lambda=0.95$）
设长度为 $T=3$ 的轨迹片段观测奖励为 $r_0=1,\; r_1=2,\; r_2=0$，价值网络输出为 $V(s_0)=2.0,\; V(s_1)=2.5,\; V(s_2)=1.0,\; V(s_3)=1.0$。记 $\gamma\lambda = 0.9\times 0.95 = 0.855$：
1. <strong>计算单步 TD 残差 $\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$</strong>：
   - $\delta_0 = 1 + 0.9\times 2.5 - 2.0 = +1.25$
   - $\delta_1 = 2 + 0.9\times 1.0 - 2.5 = +0.40$
   - $\delta_2 = 0 + 0.9\times 1.0 - 1.0 = -0.10$
2. <strong>从后向前逆序递推 $\hat{A}_t = \delta_t + 0.855\,\hat{A}_{t+1}$（$\hat{A}_3 = 0$）</strong>：
   - $\hat{A}_2 = \delta_2 = -0.100$
   - $\hat{A}_1 = 0.400 + 0.855\times(-0.100) = +0.3145$
   - $\hat{A}_0 = 1.250 + 0.855\times(+0.3145) = +1.5189$
3. <strong>构造价值回归目标 $V_t^{\mathrm{targ}} = \hat{A}_t + V(s_t)$</strong>：
   $V_0^{\mathrm{targ}} = 3.5189,\; V_1^{\mathrm{targ}} = 2.8145,\; V_2^{\mathrm{targ}} = 0.900$。随后即可将 $(s_t, a_t, \log\pi_{\theta_{\mathrm{old}}}(a_t\mid s_t), \hat{A}_t, V_t^{\mathrm{targ}})$ 组装为训练批次送入多轮 Adam 优化。
:::

### 5.3 Actor-Critic 风格 PPO 完整算法（Algorithm 1）与超参数配置

将上述组件组合即得论文第 5 节的完整算法流程：

::: tex-theorem 算法 1：PPO, Actor-Critic Style（对应原文 Algorithm 1）
1. **for** $\text{iteration} = 1, 2, \dots$ **do**
2. 　**for** $\text{actor} = 1, 2, \dots, N$ **do**（可并行执行 $N$ 个环境采样器）
3. 　　使用当前旧策略 $\pi_{\theta_{\mathrm{old}}}$ 在环境中运行 $T$ 个时间步，收集片段数据；
4. 　　基于价值网络 $V_{\theta_{\mathrm{old}}}$ 计算截断 GAE 优势估计 $\hat{A}_1, \dots, \hat{A}_T$（原文式 11–12）；
5. 　**end for**
6. 　在汇总的 $NT$ 条样本上，以小批量大小 $M \le NT$，使用 Adam/SGD 对联合代理目标 $L(\theta)$ 优化 $K$ 个 Epoch；
7. 　同步旧策略参数：$\theta_{\mathrm{old}} \leftarrow \theta$；
8. **end for**
:::

结合原文附录 A（Table 3–5），Algorithm 1 中关键超参数的设置规律如下：
- <strong>每轮总样本量 $NT$</strong>：MuJoCo 连续控制取 $N=1, T=2048$（共 $2048$ 步）；Atari 视觉游戏取 $N=8, T=128$（共 $1024$ 步）；3D Humanoid 机器人取 $N=32\sim 128, T=512$。增大批量可降低优势估计方差并提高并行吞吐。
- <strong>复用轮数 $K$ 与小批量大小 $M$</strong>：MuJoCo 取 $K=10, M=64$，即单批 $2048$ 条样本共执行 $10\times(2048/64)=320$ 次梯度更新（对比 A2C 每批仅更新 $1$ 次），这是 PPO 样本效率显著高于标准策略梯度的主要来源。Atari 取 $K=3, M=256$（每轮 $12$ 次更新），以降低共享卷积特征在单批样本上过拟合的风险。
- <strong>截断系数 $\varepsilon$ 与学习率退火</strong>：连续控制默认 $\varepsilon=0.2$、Adam 步长 $3\times 10^{-4}$；Atari 采用线性退火 $\varepsilon=0.1\alpha$、步长 $2.5\times 10^{-4}\alpha$（$\alpha$ 随训练进度从 $1$ 线性衰减至 $0$），有助于训练后期的平稳收敛。

### 5.4 从 TRPO 到 PPO 的系统对照

表 4 从理论出发点、数学形式、优化机制到工程兼容性 8 个维度，对 TRPO 与 PPO 进行系统对比。

| 对比维度 | TRPO（Schulman et al., 2015） | PPO（Schulman et al., 2017） |
| :--- | :--- | :--- |
| **理论出发点** | 单调改进下界 $\eta(\theta)\ge L_{\theta_{\mathrm{old}}}(\theta)-C D_{\mathrm{KL}}^{\max}$ | 继承悲观下界思想，以一阶优化近似复现单调改进特性 |
| **核心代理目标** | 未截断重要性采样目标 $L^{\mathrm{CPI}}(\theta)=\hat{\mathbb{E}}_t[r_t(\theta)\hat{A}_t]$ | 截断悲观下界 $L^{\mathrm{CLIP}}(\theta)=\hat{\mathbb{E}}_t[\min(r_t\hat{A}_t, \operatorname{clip}(r_t)\hat{A}_t)]$（或自适应 $L^{\mathrm{KLPEN}}$） |
| **信赖域保护机制** | 显式平均 KL 硬约束 $\bar{D}_{\mathrm{KL}}(\theta_{\mathrm{old}},\theta)\le\delta$ + 回溯线搜 | 隐式比率截断 $\lvert r_t-1\rvert\le\varepsilon$（主推）或反馈式自适应 KL 惩罚 |
| **优化器与阶数** | **二阶近似**：Fisher-向量积 + 共轭梯度（CG）求解 $As=g$ | **纯一阶**：直接调用标准 SGD / Adam 优化器 |
| **单批数据利用率** | 每批数据仅执行 **1 次**自然梯度更新 | 每批 $NT$ 数据执行 **$K$ 个 Epoch** 的多轮 minibatch 更新 |
| **网络架构兼容性** | 难以兼容 Dropout 噪声层、RNN 及 Actor-Critic 参数共享 | **完全兼容**：统一标量目标 $L^{\mathrm{CLIP+VF+S}}$ 支持 CNN/RNN 参数共享与噪声层 |
| **实现复杂度** | 较高（需实现 FVP、CG、回溯线搜） | **较低**（在标准策略梯度基础上仅需少量修改） |
| **实验表现** | 连续控制稳健可靠，但在复杂任务上样本效率与扩展性受限 | 连续控制优于 TRPO 与 A2C；Atari 样本效率高于 A2C，与更复杂的 ACER 相当 |

::: tex-amber 笔记小结
从 TRPO 到 PPO 的演进逻辑清晰连贯：TRPO 第 2–3 节先从理论上揭示了策略优化的核心原则——每次策略更新须保持在旧策略的“近端（Proximal）”信赖域内；PPO 则去除计算与实现成本较高的二阶近似求解，以一阶截断悲观下界 $L^{\mathrm{CLIP}}$ 将该原则转化为易于实现、支持并行采样与参数共享的通用框架。正因在理论直觉、实现复杂度与超参数鲁棒性之间取得了良好平衡，PPO 不仅成为机器人控制与游戏智能体领域的常用基准方法，也在后续大语言模型的人类反馈强化学习（RLHF）中得到广泛应用。
:::
