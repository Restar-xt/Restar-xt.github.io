---
title: "ICML15：Trust Region Policy Optimization（信赖域策略优化）"
titleEn: "ICML 2015: Trust Region Policy Optimization"
readingNote: true
tags: [强化学习, TRPO, 策略优化, 信赖域, 自然策略梯度]
categories: [强化学习经典论文]
date: 2026-12-06
description: "John Schulman 等（ICML 2015, PMLR 37:1889–1897）经典论文阅读：信赖域策略优化（TRPO）的单调改进理论、KL 信赖域约束、Single Path/Vine 估计与共轭梯度实用算法。"
descriptionEn: "In-depth reading note on Trust Region Policy Optimization (Schulman et al., ICML 2015, PMLR 37:1889–1897): monotonic policy improvement theory, KL trust-region constraints, Single Path/Vine estimation, and CG-based practical optimization."
articleGPT: "本文阅读 John Schulman 等人发表于 ICML 2015（PMLR 37:1889–1897）的强化学习经典论文《Trust Region Policy Optimization》（TRPO）。论文针对策略梯度方法步长难以调节、策略迭代在非线性函数逼近下易震荡发散的核心问题，基于性能差异引理与 α-耦合论证建立了一般随机策略的单调性能改进下界；随后通过将惩罚项转化为平均 KL 信赖域约束、引入 Single Path 与 Vine 重要性采样估计器，并结合解析 Fisher-向量积、共轭梯度法与回溯线性搜索，构建出可稳健优化数万参数神经网络策略的实用算法，在模拟机器人运动控制（Swimmer/Hopper/Walker）与 Atari 游戏中验证了几乎单调的性能提升，并在统一理论框架下揭示了 TRPO 与自然策略梯度（NPG）、标准策略梯度（VPG）及精确策略迭代（PI）之间的内在联系。"
references:
  - title: "Trust Region Policy Optimization"
    author: "John Schulman, Sergey Levine, Philipp Moritz, Michael I. Jordan, Pieter Abbeel"
    journal: "Proceedings of the 32nd International Conference on Machine Learning (ICML 2015), Lille, France, PMLR 37:1889–1897"
    url: "https://proceedings.mlr.press/v37/schulman15.html"
---

# Trust Region Policy Optimization

> *Trust Region Policy Optimization*（信赖域策略优化）阅读笔记 · 发表会议：**ICML 2015**（[PMLR 37:1889–1897](https://proceedings.mlr.press/v37/schulman15.html) / [arXiv:1502.05477v5](https://arxiv.org/abs/1502.05477)）

| 项目 | 信息 |
| :--- | :--- |
| **论文标题** | *Trust Region Policy Optimization* |
| **作　　者** | John Schulman, Sergey Levine, Philipp Moritz, Michael I. Jordan, Pieter Abbeel |
| **研究机构** | University of California, Berkeley (EECS) |
| **发表会议** | **ICML 2015** — *Proceedings of the 32nd International Conference on Machine Learning*, Lille, France, PMLR 37: 1889–1897 |
| **论文链接** | [PMLR 37:1889–1897](https://proceedings.mlr.press/v37/schulman15.html) · [arXiv:1502.05477v5](https://arxiv.org/abs/1502.05477) |

::: tex-theorem 论文核心概要
- <strong>研究问题</strong>：在大规模非线性策略（如深度神经网络）优化中，标准策略梯度对步长高度敏感、单次迈步过大即可能导致策略性能严重退化，而近似策略迭代在函数逼近误差下缺乏收敛保障。如何在保证策略性能近似单调提升的前提下，高效、稳健地优化高维随机策略？
- <strong>核心方法</strong>：基于性能差异引理与 $\alpha$-耦合论证，论文将保守策略迭代的单调改进保证推广至一般随机策略，推导出代理目标 $L_\pi(\tilde{\pi})$ 减去最大 KL 散度惩罚项的性能下界；进而通过（1）将惩罚项改写为平均 KL 信赖域约束 $\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}(\theta_{\mathrm{old}}, \theta) \le \delta$、（2）采用重要性采样结合 Single Path 与 Vine（公共随机数 CRN + 自归一化估计）构造样本估计目标、（3）利用解析 Fisher-向量积 + 共轭梯度法（CG）+ 回溯线性搜索高效求解，得到无需繁琐调参的实用算法 **TRPO**。
- <strong>主要结论</strong>：TRPO 在 MuJoCo 连续控制任务（Swimmer、Hopper、Walker）与高维像素输入的 Atari 游戏上均实现稳健的近似单调提升；理论分析进一步表明，TRPO 框架在不同近似退化下可统一涵盖自然策略梯度（NPG）、标准策略梯度（VPG）与精确策略迭代（PI）。
:::

## 导读：TRPO 第 1–7 节逻辑结构图

图 1 概括了论文第 1–7 节从单调改进理论到大规模神经网络实用算法的演进脉络：第 1–3 节建立理论下界，第 4–6 节完成参数化约束松弛、样本估计与数值求解近似，第 7 节给出与既有策略优化算法的统一联系。

![图 1：TRPO 论文第 1–7 节的核心逻辑演进路径](/images/reading-notes/trpo/fig01_roadmap.png)

## 1. 引言（Introduction）

### 1.1 策略优化的三类经典方法

在强化学习中，我们的目标是找到一个能最大化长期期望回报的策略。论文开篇将现有的策略优化（Policy Optimization）算法归纳为三大经典范式。下文结合具体算例，分别梳理三类方法的核心机制、优势与局限。

#### 1. 策略迭代方法（Policy Iteration Methods）

<strong>核心思想</strong>：将“寻找最优策略”拆解为交替进行的两个步骤——<strong>策略评估</strong>（给当前策略在每个状态或状态-动作对上“打分”，即估计值函数 $V_\pi$ 或 $Q_\pi$）与<strong>策略改进</strong>（依据打分结果，直接把策略硬切换为当前得分最高的贪心动作 $\operatorname*{arg\,max}_a Q_\pi(s,a)$）。如此循环往复，直到策略不再变化。典型代表包括经典的表格型策略迭代、近似策略迭代（API）以及广义策略迭代思想下的深度 Q 网络（DQN）等。

::: tex-amber 数值算例：$1\times 4$ 格子世界的精确策略迭代 vs. 估值误差引发的策略剧烈波动
设折扣因子 $\gamma = 0.8$，考虑一个 $1\times 4$ 格子世界：最左格为“保底出口（奖励 $+2$）”，最右格为“大奖出口（奖励 $+10$）”，中间两格为决策状态 $s_1$（起点）与 $s_2$（冲刺格）：

- 在 $s_1$：向左 $a_1(\leftarrow)$ 进入保底出口（立得 $+2$ 并结束）；向右 $a_2(\rightarrow)$ 进入 $s_2$（即时奖励 $0$）。
- 在 $s_2$：向下 $b_1(\downarrow)$ 原地放弃（立得 $0$ 并结束）；向右 $b_2(\rightarrow)$ 进入大奖出口（立得 $+10$ 并结束）。

<strong>情况 A（精确表格策略迭代——展示优势）</strong>：设初始策略 $\pi_0$ 为“在 $s_1$ 选 $a_1(\leftarrow)$，在 $s_2$ 选 $b_1(\downarrow)$”。每轮策略评估与贪心改进后的格子变化如下图所示（浅绿高亮格表示该轮动作发生更新或已达最优）：

![1×4 格子世界精确策略迭代演进示意图](/images/reading-notes/trpo/fig02_grid_pi.png)

具体数值迭代过程如下：

1. <strong>第 1 轮</strong>：评估初始策略 $\pi_0$ 得 $V_{\pi_0}(s_1)=2,\; V_{\pi_0}(s_2)=0$，从而各动作价值为

$$
Q_{\pi_0}(s_1, a_1)=2,  Q_{\pi_0}(s_1, a_2)=0+0.8\times 0=0,  Q_{\pi_0}(s_2, b_1)=0,  Q_{\pi_0}(s_2, b_2)=10.
$$

  贪心改进：在 $s_1$ 保持 $a_1(\leftarrow)$（因 $2>0$），在 $s_2$ 改选 $b_2(\rightarrow)$（因 $10>0$），得到 $\pi_1$。
2. <strong>第 2 轮</strong>：重新评估 $\pi_1$ 得 $V_{\pi_1}(s_2)=10$，于是 $Q_{\pi_1}(s_1, a_2)=0+0.8\times 10 = 8 > Q_{\pi_1}(s_1, a_1)=2$。贪心改进立刻将 $s_1$ 切换为 $a_2(\rightarrow)$，得到最优策略 $\pi_2$。仅用 <strong>2 轮</strong>，起点总回报就从 $2$ 严格单调跃升至最优值 $8$！

<strong>情况 B（引入神经网络估值误差——展示劣势）</strong>：设在某复杂连续控制状态 $s$ 下，安全动作 $a_{\text{稳}}$ 的真实价值 $Q(s, a_{\text{稳}})=10.0$，冒险动作 $a_{\text{险}}$ 的真实价值 $Q(s, a_{\text{险}})=9.5$。若神经网络函数逼近仅产生 $\pm 0.4$ 的微小拟合误差，给出估计值：

$$
\hat{Q}(s, a_{\text{稳}}) = 9.6   <   \hat{Q}(s, a_{\text{险}}) = 9.9.
$$

尽管误差不到 $5\%$，贪心规则 $\operatorname*{arg\,max}_a \hat{Q}(s,a)$ 却会<strong>直接将选择概率从 $100\%$ 选 $a_{\text{稳}}$ 硬切换为 $100\%$ 选 $a_{\text{险}}$</strong>（策略分布剧变 $100\%$）。一旦执行 $a_{\text{险}}$ 导致系统进入未充分训练的陌生状态区，后续估值严重失真、动作连锁选错，真实总回报可能从 $+10.0$ 暴跌至 $-20.0$，随后网络修正估值又直接跳回，引发剧烈震荡。
:::

- <strong>优点</strong>：在有限离散的表格环境下，具备严格的理论保证（每轮更新单调不降，且有限步内收敛至最优策略）；由于每次直接跳向贪心动作，在价值估计准确时收敛极快，且天然支持复用历史轨迹数据（样本利用率高）。
- <strong>劣势</strong>：一旦引入神经网络等非线性函数逼近，微小的价值估计误差就会被贪心操作（$\operatorname*{arg\,max}$）急剧放大，极易导致策略性能震荡或发散；此外，在连续动作空间（如输出精确的电机力矩）中，每一步都要寻找 $\operatorname*{arg\,max}_a Q(s,a)$ 在计算上非常困难。

#### 2. 策略梯度方法（Policy Gradient Methods）

<strong>核心思想</strong>：不再绕道“先算准所有动作的分数再硬切换”，而是把策略直接参数化为一个可微的概率分布 $\pi_\theta(a|s)$（例如用神经网络输出离散动作的概率，或连续动作高斯分布的均值与标准差），直接以最大化期望回报 $\eta(\theta)$ 为目标，沿梯度上升方向微调参数：$\theta \leftarrow \theta + \alpha \nabla_\theta \eta(\theta)$。典型代表包括 <strong>REINFORCE</strong> 算法与 Actor-Critic（如 A2C/A3C）系列方法。

<strong>策略梯度到底是怎么算出来的？（破解“黑箱环境无法求导”的难题）</strong>：
在强化学习中，环境的奖励函数 $r$ 与状态转移往往是未知且不可微的“黑箱”（比如游戏得分、机器人是否摔倒），我们<strong>无法直接对环境求导</strong>。策略梯度的关键在于利用<strong>对数导数技巧</strong>（Log-Derivative Trick），将“对奖励求导”转化为“对策略自身的概率分布求导”。以单步决策为例，期望回报为 $\eta(\theta) = \int \pi_\theta(a)\, r(a)\,\mathrm{d}a$，对其求导并利用恒等式 $\nabla_\theta \pi_\theta(a) = \pi_\theta(a)\,\nabla_\theta \log \pi_\theta(a)$：

$$
\nabla_\theta \eta(\theta)
= \int \nabla_\theta \pi_\theta(a)\, r(a)\,\mathrm{d}a
= \int \pi_\theta(a)\,\Big[r(a)\,\nabla_\theta \log \pi_\theta(a)\Big]\,\mathrm{d}a
= \mathbb{E}_{a \sim \pi_\theta}\!\Big[r(a)\,\nabla_\theta \log \pi_\theta(a)\Big].
$$

在实际训练中，只需按当前策略 $\pi_\theta$ 采样 $N$ 次，用样本均值即可估算策略梯度（这正是经典的 <strong>REINFORCE</strong> 估计量）：

$$
\hat{g} = \frac{1}{N}\sum_{i=1}^N r(a_i)\,\nabla_\theta \log \pi_\theta(a_i).
$$

这条公式背后有清晰的统计含义——按回报加权的对数概率梯度上升：

- $\nabla_\theta \log \pi_\theta(a_i)$（对数概率梯度）指向<strong>让动作 $a_i$ 出现概率变大</strong>的参数修改方向；
- 乘以实际观测到的回报 $r(a_i)$ 作为权重后：<strong>回报越高的动作，对参数 $\theta$ 朝增大其采样概率方向的梯度贡献越大；回报较低或为负的动作，梯度贡献较弱或呈反向抑制</strong>，最终加权平均梯度 $\hat{g}$ 指向期望回报上升的方向。

::: tex-amber 数值算例：一维高斯策略的回报加权更新与分布收窄引发的步长失稳
考虑一个一维连续控制任务（例如机械臂瞄准靶心 $a^*=10$，超过 $12$ 则撞墙摔毁）。智能体<strong>并不知道</strong>下面的奖励公式，只能每次出手动作 $a \in  \mathbb{R}$ 后，观测环境返回的标量得分：

$$
r(a) = \begin{cases}
    10 - (a - 10)^2, & a \le 12, \\
    -100, & a > 12 \text{（撞墙悬崖区）}.
  \end{cases}
$$

设智能体采用一维高斯随机策略 $\pi_\theta(a) = \mathcal{N}(a \mid \theta, \sigma^2) = \frac{1}{\sqrt{2\pi}\sigma}\exp\!\big(-\frac{(a-\theta)^2}{2\sigma^2}\big)$，其中待优化参数 $\theta$ 表示动作分布的<strong>均值</strong>（平均出手位置），$\sigma$ 为探索标准差。对其取对数并关于 $\theta$ 求导，得“提高动作 $a$ 概率的方向”：

$$
\nabla_\theta \log \pi_\theta(a) = \frac{a - \theta}{\sigma^2}.
$$

可见当 $a > \theta$ 时该值为正（增大 $\theta$ 会提高 $a$ 的概率），当 $a < \theta$ 时为负（减小 $\theta$ 会提高 $a$ 的概率）。

<strong>情况 A（探索充分时，$\sigma = 1.0$——展示优势）</strong>：设当前均值 $\theta_0 = 8.0$，按 $\mathcal{N}(8.0, 1.0^2)$ 试跑 $N=2$ 次：

- 样本 1：$a_1 = 9.0 \implies r(a_1) = 9$，提概率方向 $\frac{9.0-8.0}{1^2} = +1.0$（向右拉力 $9 \times (+1.0) = +9.0$）；
- 样本 2：$a_2 = 7.0 \implies r(a_2) = 1$，提概率方向 $\frac{7.0-8.0}{1^2} = -1.0$（向左拉力 $1 \times (-1.0) = -1.0$）。

代入 REINFORCE 公式计算样本平均梯度：

$$
\hat{g} = \frac{1}{2}\Big[ 9\times (+1.0) + 1\times (-1.0) \Big] = +4.0.
$$

<strong>优势直观体现</strong>：智能体既不知道奖励公式，也无需在连续动作空间求 $\operatorname*{arg\,max}$，仅依据两次采样回报（$+9$ 与 $-1$）的加权梯度，就直接算出了指向靶心 $10.0$ 的上升方向 $\hat{g}=+4.0$。若取学习率 $\alpha = 0.5$，一步更新 $\theta_1 = 8.0 + 0.5\times 4.0 = 10.0$，精准命中靶心！

<strong>情况 B（分布变集中时，$\sigma = 0.2$——展示高方差与步长失稳问题）</strong>：在训练过程中，策略分布往往会逐渐收窄（例如标准差缩小至 $\sigma = 0.2$，即 $\sigma^2 = 0.04$）。此时同样从 $\theta_0 = 8.0$ 出发，按 $\mathcal{N}(8.0, 0.2^2)$ 采得两个<strong>极其普通、均落在 $1\sigma$ 范围内的样本</strong>：

- 样本 1：$a_1 = 8.2 \implies r(a_1) = 10 - (8.2-10)^2 = 6.76$，提概率方向 $\frac{8.2-8.0}{0.04} = +5.0$；
- 样本 2：$a_2 = 8.0 \implies r(a_2) = 10 - (8.0-10)^2 = 6.00$，提概率方向 $\frac{8.0-8.0}{0.04} = 0$。

由于分母 $\sigma^2 = 0.04$ 急剧放大了对数概率梯度与单样本方差，算出的经验梯度骤增至：

$$
\hat{g} = \frac{1}{2}\Big[ 6.76 \times (+5.0) + 6.00 \times 0 \Big] = +16.9.
$$

此时若<strong>沿用刚才“精准命中靶心”的同一学习率 $\alpha = 0.5$</strong>，一步更新就变成：

$$
\theta_1 = 8.0 + 0.5 \times 16.9 = 16.45   (> 12,\;\text{坠入悬崖！})
$$

- <strong>采样分布退化导致性能难以恢复</strong>：新策略 $\mathcal{N}(16.45, 0.2^2)$ 的悬崖边界 $12$ 已在 $22\sigma$ 之外，下一轮几乎 $100\%$ 采出 $r=-100$ 的撞墙样本。与监督学习不同，强化学习中<strong>策略变差会直接污染下一轮用来算梯度的数据</strong>，引发恶性循环、极难自我恢复。
- <strong>保守步长导致收敛缓慢</strong>：若为避免策略剧烈退化而被迫将学习率压小至 $\alpha = 0.01$，在情况 A（$\hat{g}=+4.0$）下每轮仅移动 $0.04$，需要数十上百轮才能缓慢挪向靶心。

:::

- <strong>优点</strong>：直接以期望总回报为优化目标，无需对环境求导，天然适配<strong>高维连续动作空间</strong>与随机策略；借助反向传播，一次求导即可同时获得数万维神经网络参数的更新方向，扩展性极强。
- <strong>劣势</strong>：<strong>步长敏感且梯度方差大</strong>——参数空间中相同幅度的更新 $\Delta\theta$，在不同策略分布形态下引起的动作分布变化可能差异悬殊（如标准差 $\sigma$ 较小时，极小的参数偏移即可导致分布剧烈漂移），易引发难以恢复的性能退化；同时有限轨迹估计的梯度方差较大，导致训练波动明显、样本效率偏低。

#### 3. 无导数随机优化方法（Derivative-Free Optimization）

<strong>核心思想</strong>：不依赖环境转移细节，也不对策略求导，而是将“参数 $\theta \mapsto$ 期望回报 $\eta(\theta)$”视为<strong>黑箱目标函数</strong>。算法在参数空间中随机采样一批候选策略并评估其回报，筛选出得分最高的精英子集（Elite Set），再围绕该子集更新采样分布以生成下一代候选参数。典型代表包括<strong>交叉熵方法（CEM）</strong>与<strong>协方差矩阵自适应进化策略（CMA-ES）</strong>。

::: tex-amber 数值算例：CEM 的原理与一维黑箱选拔算例 vs. 高维神经网络样本量暴涨
<strong>先看懂 CEM 的核心机制（为什么精英改进是在求均值与方差？）</strong>：
交叉熵方法（CEM）不直接维护单个参数 $\theta$，而是维护一个<strong>用来生成候选参数的搜索分布</strong>（通常取高斯分布 $p(\theta \mid \mu, \sigma^2) = \mathcal{N}(\mu, \sigma^2)$，其中 $\mu$ 控制当前搜索中心，$\sigma^2$ 控制搜索半径）。每轮迭代分两步：

- 从当前搜索分布随机采样 $N$ 组候选参数 $\theta^{(1)},\dots,\theta^{(N)}$，分别测试整局得分，挑出得分最高的前 $K$ 个组成<strong>精英集合（Elite Set）</strong> $\mathcal{E}$；
- 更新搜索分布参数 $(\mu_1, \sigma_1^2)$，让新分布尽可能贴近精英集合的经验分布。在信息论中，<strong>最小化精英经验分布与新分布之间的交叉熵（Cross-Entropy）</strong>，在数学上等价于在精英集合 $\mathcal{E}$ 上做<strong>最大似然估计（MLE）</strong>：

$$
(\mu_1, \sigma_1^2) =  \operatorname*{arg\,max}_{\mu,\;\sigma^2} \sum_{\theta^{(i)} \in \mathcal{E}} \log \mathcal{N}\!\left(\theta^{(i)} \mid \mu, \sigma^2\right).
$$

  而对高斯分布做最大似然估计的解析解，<strong>恰好就是精英样本的样本均值与样本方差</strong>：

$$
\mu_1 = \frac{1}{K}\sum_{\theta^{(i)}\in\mathcal{E}} \theta^{(i)},  
    \sigma_1^2 = \frac{1}{K}\sum_{\theta^{(i)}\in\mathcal{E}} \big(\theta^{(i)} - \mu_1\big)^2.
$$

  直觉上，这就是把下一轮的搜索中心移到“优等生们的平均位置”，并把搜索范围收缩到优等生聚集的区域，逐步锁定最优参数。

<strong>情况 A（低维黑箱调参，$d=1$——展示优势）</strong>：沿用上例中带撞墙悬崖的黑箱目标函数 $f(\theta)$（$\theta\le 12$ 时 $f(\theta)=10-(\theta-10)^2$，$\theta>12$ 时 $f(\theta)=-100$），<strong>全程不求任何导数</strong>。设 CEM 初始搜索分布为 $\theta \sim \mathcal{N}(\mu_0=8.0,\; \sigma_0^2=4.0)$：

1. <strong>随机撒点试跑（采样 $N=5$ 组候选参数）</strong>：

$$
\begin{gathered}
\theta^{(1)}=6.0 \to f=-6, 
      \theta^{(2)}=8.0 \to f=+6, 
      \theta^{(3)}=9.5 \to f=+9.75, \\
      \theta^{(4)}=10.5 \to f=+9.75, 
      \theta^{(5)}=13.0 \to f=-100\text{（撞墙淘汰）}.
\end{gathered}
$$

2. <strong>精英筛选并按 MLE（均值/方差）更新搜索分布（取 Top-$2$ 精英 $\mathcal{E}=\{9.5,\; 10.5\}$）</strong>：

$$
\mu_1 = \frac{9.5 + 10.5}{2} = 10.0,  
    \sigma_1^2 = \frac{(9.5-10)^2 + (10.5-10)^2}{2} = 0.25\;(\sigma_1 = 0.5).
$$

即使 $\theta^{(5)}=13.0$ 撞墙拿到 $-100$ 的极端负分，CEM 只按排名将其直接淘汰，<strong>完全不会像梯度法那样被悬崖数值拉偏或崩盘</strong>，仅 1 轮搜索中心就稳稳收敛到了最优值 $10.0$，搜索半径也从 $\sigma_0=2.0$ 精准收缩至 $\sigma_1=0.5$！

<strong>情况 B（扩展到高维神经网络，$d=50{,}000$——展示劣势）</strong>：在 $d$ 维参数空间中，若不借助梯度（反向传播），仅靠整局标量得分 $f(\theta)$ 摸清 $d$ 个坐标轴上哪个方向能提分，每迭代 1 轮通常需要评估 $O(d)$ 组独立候选参数。以训练一个 $d=50{,}000$ 参数的 Atari 卷积神经网络为例：

- <strong>无导数方法</strong>：每做 $1$ 次有效更新需试跑约 $50{,}000$ 局游戏；若每局 $1{,}000$ 步，单轮更新就需消耗高达 $50{,}000 \times 1{,}000 = 5\times 10^7$ 个环境交互步！
- <strong>梯度类方法</strong>：反向传播一次即可同时算出全部 $50{,}000$ 个参数的更新方向，单轮更新通常只需数十局（约 $10^4\sim 10^5$ 步），样本效率相差数个数量级。

:::

- <strong>优点</strong>：算法极其稳健、几乎不挑任务形态——不要求策略可微，能从容应对稀疏奖励或长延迟反馈，且天然易于大规模并行，在低维手工设计策略上表现出色。
- <strong>劣势</strong>：<strong>样本复杂度随参数维度急剧恶化</strong>——它只利用整局结束后的一个标量总分，浪费了轨迹中每一步的状态、动作与即时反馈信息，因此面对数万参数的深度神经网络策略时样本效率极低，难以扩展。

<strong>三类经典策略优化方法的直观对比</strong>

| 方法类别 | 典型代表 | 核心优势 | 主要劣势 |
| :--- | :--- | :--- | :--- |
| 策略迭代 | 表格 PI、API、DQN | 表格环境下有单调收敛保证；价值准确时收敛快，样本复用率高 | 引入神经网络后易因估值误差被贪心放大而震荡崩溃；连续动作难以求 $\operatorname*{arg\,max}$ |
| 策略梯度 | REINFORCE、A2C | 直接优化回报，天然适配连续动作与大规模神经网络 | 步长极难控制，易因分布敏感与高方差发生断崖式下跌且难以恢复 |
| 无导数优化 | CEM、CMA-ES | 把回报当黑箱，极其稳健，不怕稀疏奖励与不可微策略 | 丢弃过程细节，高维神经网络下样本复杂度过高，难以扩展 |

### 1.2 TRPO 的核心目标与贡献

面对“无导数方法稳健但难扩展到高维”与“梯度/策略迭代方法可扩展但缺乏稳健步长保证”之间的矛盾，TRPO 给出了清晰的解决思路：

- <strong>理论层面</strong>：证明只需最大化一个特定的代理目标函数（Surrogate Objective），就能保证策略的真实期望回报实现<strong>非平凡步长的单调改进</strong>（Monotonic Improvement）。
- <strong>算法层面</strong>：对理论算法进行一系列精心设计的近似，得到既稳健又可扩展到数万参数非线性神经网络的实用算法 <strong>TRPO</strong>，并给出两种采样变体：<strong>Single Path</strong>（单路径法，适用于标准无模型环境）与 <strong>Vine</strong>（藤蔓法，利用仿真器状态重置进一步降低方差）。

## 2. 预备知识（Preliminaries）

### 2.1 无限时域折扣 MDP 与价值函数

考虑一个无限时域折扣马尔可夫决策过程（Markov Decision Process, MDP），记为六元组 $(\mathcal{S}, \mathcal{A}, P, r, \rho_0, \gamma)$，其中：

- $\mathcal{S}$ 为有限状态空间，$\mathcal{A}$ 为有限动作空间（连续空间下将求和替换为积分即可）；
- $P:\mathcal{S}\times\mathcal{A}\times\mathcal{S}\to [0,1]$ 为状态转移概率分布 $P(s'|s,a)$；
- $r:\mathcal{S}\to  \mathbb{R}$ 为奖励函数，$\rho_0:\mathcal{S}\to [0,1]$ 为初始状态分布，$\gamma\in(0,1)$ 为折扣因子。

令随机策略 $\pi:\mathcal{S}\times\mathcal{A}\to [0,1]$ 表示在状态 $s$ 下选择动作 $a$ 的条件概率 $\pi(a|s)$。策略 $\pi$ 的<strong>期望折扣总回报</strong>定义为：

$$
\eta(\pi) =  \mathbb{E}_{s_0, a_0, \dots \sim \pi} \left[ \sum_{t=0}^{\infty} \gamma^t r(s_t) \right],
      s_0 \sim \rho_0,\; a_t \sim \pi(\cdot|s_t),\; s_{t+1} \sim P(\cdot|s_t, a_t).
$$

在强化学习与 TRPO 的理论框架中，以下三个价值与优势定义是全篇推导的核心基石，我们将其逐一单列介绍：

#### 1. 动作价值函数（State-Action Value Function, $Q_\pi$）

$$
Q_\pi(s_t, a_t) =  \mathbb{E}_{s_{t+1}, a_{t+1}, \dots \sim \pi} \left[ \sum_{l=0}^{\infty} \gamma^l r(s_{t+l}) \right] = r(s_t) + \gamma  \mathbb{E}_{s_{t+1}\sim P(\cdot|s_t,a_t)}[V_\pi(s_{t+1})]. \tag{2}
$$

<strong>物理含义</strong>：衡量“从状态 $s_t$ 出发，<strong>先强制执行特定动作 $a_t$</strong>，之后从 $t+1$ 时刻起一直遵循策略 $\pi$”所能获得的期望折扣累积回报。它回答的是：“在当前状态下，专门选动作 $a_t$ 到底能拿多少总分？”

#### 2. 状态价值函数（State Value Function, $V_\pi$）

$$
V_\pi(s_t) =  \mathbb{E}_{a_t, s_{t+1}, \dots \sim \pi} \left[ \sum_{l=0}^{\infty} \gamma^l r(s_{t+l}) \right] = \sum_{a \in \mathcal{A}} \pi(a|s_t) Q_\pi(s_t, a) =  \mathbb{E}_{a \sim \pi(\cdot|s_t)}[Q_\pi(s_t, a)]. \tag{3}
$$

<strong>物理含义</strong>：衡量“从状态 $s_t$ 出发，从当前步起就完全遵循策略 $\pi$”所能获得的期望折扣累积回报。它本质上是当前状态下所有动作价值 $Q_\pi(s_t,a)$ 按策略概率 $\pi(a|s_t)$ 加权后的<strong>平均基准得分</strong>。特别地，对初始状态求期望即得策略总回报：$\eta(\pi) =  \mathbb{E}_{s_0 \sim \rho_0}[V_\pi(s_0)]$。

#### 3. 优势函数（Advantage Function, $A_\pi$）

$$
A_\pi(s, a) = Q_\pi(s, a) - V_\pi(s). \tag{4}
$$

<strong>物理含义</strong>：衡量在状态 $s$ 下“特定选择动作 $a$”相比于“按照当前策略 $\pi$ 的平均水平来选动作”究竟<strong>好出多少</strong>。若 $A_\pi(s,a) > 0$，说明动作 $a$ 优于策略 $\pi$ 的平均表现，应当增加其选择概率；若 $A_\pi(s,a) < 0$，则说明动作 $a$ 劣于平均表现，应当降低其选择概率。

由式 (3) 与式 (4) 立即可得一条后续反复使用的关键恒等式——<strong>当前策略下的期望优势恒为零</strong>：

$$
\mathbb{E}_{a \sim \pi(\cdot|s)}[A_\pi(s,a)] = \sum_{a\in\mathcal{A}} \pi(a|s) Q_\pi(s,a) - V_\pi(s) \sum_{a\in\mathcal{A}} \pi(a|s) = V_\pi(s) - V_\pi(s) = 0. \tag{5}
$$

::: tex-amber 补充说明：为什么当前策略下的期望优势恒为 0？
从直觉上理解，优势函数 $A_\pi(s,a)$ 刻画的是“换用某个动作 $a$”相对于“按原策略 $\pi$ 行事”所带来的超额收益。当我们对当前策略 $\pi$ 自身求期望优势 $\mathbb{E}_{a \sim \pi(\cdot|s)}[A_\pi(s,a)]$ 时，意味着在每个状态下执行的动作分布与原策略 $\pi$ 完全一致，<strong>策略本身没有任何动作上的改变</strong>——既然行为没有变化，自然不可能相对于自己产生任何额外的优势或劣势，因此期望优势恒等于 $0$。从统计学角度看，它等价于一个随机变量减去自身期望后的“零均值中心化”性质。
:::

### 2.2 性能差异引理（原文式 1–2）的详细推导

对任意两个策略 $\pi$（旧策略）与 $\tilde{\pi}$（新策略），新策略 $\tilde{\pi}$ 的真实期望折扣总回报满足如下精确恒等式：

$$
\eta( \tilde{\pi}) = \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right].
    \tag{原文 1}
$$

<strong>恒等式来源与含义</strong>：该公式被称为<strong>性能差异引理（Performance Difference Lemma）</strong>，最早由 Kakade & Langford (2002) 在经典论文 <em>Approximately Optimal Approximate Reinforcement Learning</em> 中提出，并被 TRPO 原文作为第 2 节式 (1)（及附录 A 的 Lemma 1）直接引用为全篇理论分析的起点。其中 $\tau = (s_0, a_0, s_1, a_1, \dots) \sim  \tilde{\pi}$ 表示由新策略 $\tilde{\pi}$ 与环境交互生成的完整轨迹（即 $s_0 \sim \rho_0,\; a_t \sim  \tilde{\pi}(\cdot|s_t),\; s_{t+1} \sim P(\cdot|s_t, a_t)$），而求和项中的 $A_\pi(s_t, a_t)$ 则是用<strong>旧策略 $\pi$</strong> 评估出的优势函数。它表明：新策略的真实回报，精确等于旧策略的回报加上“沿新策略轨迹累积的、用旧策略衡量的折扣优势期望”。

::: math-toolbox 数学工具箱：全期望公式、期望线性性与望远镜求和
下方推导需要用到两条概率与级数基础工具：

1. <strong>全期望公式与期望的线性性</strong>：对任意随机变量序列 $\{X_t\}$（满足绝对可积条件），有 $\mathbb{E}[\sum_{t=0}^\infty X_t] = \sum_{t=0}^\infty  \mathbb{E}[X_t]$；以及嵌套期望性质 $\mathbb{E}_{s,a,s'}[f(s,a,s')] =  \mathbb{E}_{s,a}\big[ \mathbb{E}_{s'|s,a}[f(s,a,s')]\big]$。
2. <strong>望远镜求和（Telescoping Sum / 裂项相消）</strong>：对任意收敛序列 $\{u_t\}_{t=0}^\infty$（满足 $\lim_{T\to\infty} u_T = 0$），

$$
\sum_{t=0}^\infty (u_{t+1} - u_t) = \lim_{T\to\infty} (u_{T+1} - u_0) = -u_0.
$$

  在折扣 MDP 中，令 $u_t = \gamma^t V_\pi(s_t)$，由于 $0<\gamma<1$ 且 $V_\pi$ 有界，当 $t\to\infty$ 时 $\gamma^t V_\pi(s_t)\to 0$，因此可以直接裂项相消。

:::

::: math-deriv 性能差异恒等式的逐步详细推导
下面我们完全从基本定义出发，逐步证明原文式 (1)，即证：

$$
\eta( \tilde{\pi}) = \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right],
$$

它直观地表示：<strong>新策略性能 $=$ 原策略性能 $+$ 新策略轨迹上的累计优势</strong>。

<strong>第一步：将优势函数改写为单层条件期望（哪些项可以放进期望符号内）</strong>

由 2.1 节的定义，优势函数为 $A_\pi(s,a) = Q_\pi(s,a) - V_\pi(s)$，而动作价值函数满足贝尔曼一步展开关系：

$$
Q_\pi(s,a) = r(s) + \gamma\, \mathbb{E}_{s' \sim P(\cdot|s,a)}\big[ V_\pi(s') \big].
$$

注意到：在给定当前状态 $s$ 时，即时奖励 $r(s)$ 与状态价值 $V_\pi(s)$ 都<strong>不依赖于下一状态 $s'$ 的随机性</strong>（对内层期望 $\mathbb{E}_{s'\sim P(\cdot|s,a)}$ 而言它们相当于常数）。因此，可以将 $r(s)$ 与 $-V_\pi(s)$ <strong>直接放进期望符号内部</strong>，将 $A_\pi(s,a)$ 合并写成单个条件期望：

$$
\boxed{A_\pi(s,a) =  \mathbb{E}_{s' \sim P(\cdot|s,a)} \big[ r(s) + \gamma V_\pi(s') - V_\pi(s) \big].
    }
    \tag{1}
$$

<strong>第二步：代入累计优势期望并消去内层期望（全期望定律）</strong>

从待证恒等式右侧的累计优势项出发，将式 (1) 代入，并利用期望的线性性（同时将确定性常数 $\gamma^t$ 放在求和与外层期望之间）：

$$
\begin{aligned}
 \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right]
    &= \sum_{t=0}^{\infty} \gamma^t \,  \mathbb{E}_{\tau \sim  \tilde{\pi}} \big[ A_\pi(s_t, a_t) \big] \\
    &= \sum_{t=0}^{\infty} \gamma^t \,  \mathbb{E}_{\tau \sim  \tilde{\pi}} \Big[  \mathbb{E}_{s_{t+1} \sim P(\cdot|s_t, a_t)} \big[ r(s_t) + \gamma V_\pi(s_{t+1}) - V_\pi(s_t) \big] \Big].
\end{aligned}
$$

观察上述双层嵌套期望：外层轨迹 $\tau \sim  \tilde{\pi}$ 的生成过程已经包含了“在给定 $(s_t, a_t)$ 后，按照环境转移概率 $P(\cdot|s_t, a_t)$ 采样下一状态 $s_{t+1}$”的随机性（环境动力学 $P$ 与策略 $\pi$ 或 $\tilde{\pi}$ 无关）。因此，根据<strong>全期望定律（塔性质）</strong> $\mathbb{E}_{s_t, a_t}[ \mathbb{E}_{s_{t+1}|s_t, a_t}[\,\cdot\,]] =  \mathbb{E}_{s_t, a_t, s_{t+1}}[\,\cdot\,]$，<strong>内层条件期望可以直接消去</strong>，只保留外层轨迹期望；再由期望的线性性将求和号收回到期望内部，得：

$$
\boxed{\mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right]
        =  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t \Big( r(s_t) + \gamma V_\pi(s_{t+1}) - V_\pi(s_t) \Big) \right].
    }
    \tag{2}
$$

<em>注意</em>：此处轨迹 $\tau$ 由新策略 $\tilde{\pi}$ 生成，但价值函数 $V_\pi$ 仍然属于原策略 $\pi$，两者并不矛盾。

<strong>第三步：期望内部做望远镜求和（裂项相消）</strong>

先将式 (2) 期望符号内部的无穷级数按 $t=0,1,2,\dots$ 逐项展开：

$$
\begin{aligned}
\sum_{t=0}^{\infty} \gamma^t \Big( r(s_t) + \gamma V_\pi(s_{t+1}) - V_\pi(s_t) \Big)
    &= r(s_0) + \gamma V_\pi(s_1) - V_\pi(s_0) \\
    &  + \gamma r(s_1) + \gamma^2 V_\pi(s_2) - \gamma V_\pi(s_1) \\
    &  + \gamma^2 r(s_2) + \gamma^3 V_\pi(s_3) - \gamma^2 V_\pi(s_2) + \cdots.
\end{aligned}
$$

可以看到，相邻时间步的价值函数项两两抵消：

$$
-\!V_\pi(s_0) + \cancel{\gamma V_\pi(s_1)} - \cancel{\gamma V_\pi(s_1)} + \cancel{\gamma^2 V_\pi(s_2)} - \cancel{\gamma^2 V_\pi(s_2)} + \cdots.
$$

更严谨地，对任意有限截断步数 $T$：

$$
\sum_{t=0}^{T} \gamma^t \big[ \gamma V_\pi(s_{t+1}) - V_\pi(s_t) \big] = -V_\pi(s_0) + \gamma^{T+1} V_\pi(s_{T+1}).
$$

当 $0 \le \gamma < 1$ 且 $V_\pi$ 有界时，$\lim_{T\to\infty} \gamma^{T+1} V_\pi(s_{T+1}) = 0$，因此全部价值函数项之和精确坍缩为 $-V_\pi(s_0)$：

$$
\sum_{t=0}^{\infty} \gamma^t \big[ \gamma V_\pi(s_{t+1}) - V_\pi(s_t) \big] = -V_\pi(s_0).
$$

代回式 (2) 的期望内部，即化简为：

$$
\boxed{\mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right]
        =  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ -V_\pi(s_0) + \sum_{t=0}^{\infty} \gamma^t r(s_t) \right].
    }
    \tag{3}
$$

<strong>第四步：拆解期望符号并还原策略性能定义</strong>

对式 (3) 右侧利用<strong>期望的线性性</strong>，把括号内的两项拆成两个独立的期望，并将负号 $-1$ 作为常数提到期望符号之外：

$$
\mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ -V_\pi(s_0) + \sum_{t=0}^{\infty} \gamma^t r(s_t) \right]
    = - \mathbb{E}_{\tau \sim  \tilde{\pi}}\big[ V_\pi(s_0) \big] +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t r(s_t) \right].
$$

接着逐项化简：

- <strong>第一项</strong>：$-V_\pi(s_0)$ <strong>只依赖于初始状态 $s_0$</strong>，与轨迹后续的动作和状态 $(a_0, s_1, a_1, \dots)$ 毫无关系。因此对后续所有随机变量求期望（边际化）的结果均为 $1$，轨迹期望 $\mathbb{E}_{\tau \sim  \tilde{\pi}}$ 自动退化为仅对初始状态分布 $s_0 \sim \rho_0$ 的期望；又因初始分布 $\rho_0$ 与采用哪个策略无关，故：

$$
- \mathbb{E}_{\tau \sim  \tilde{\pi}}\big[ V_\pi(s_0) \big] = - \mathbb{E}_{s_0 \sim \rho_0}\big[ V_\pi(s_0) \big] = -\eta(\pi).
$$

- <strong>第二项</strong>：对照期望折扣总回报的定义，$\mathbb{E}_{\tau \sim  \tilde{\pi}}\left[\sum_{t=0}^{\infty} \gamma^t r(s_t)\right]$ 恰好等于新策略的真实回报 $\eta( \tilde{\pi})$。

将两项合并，得：

$$
\boxed{\mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right] = -\eta(\pi) + \eta( \tilde{\pi}).
    }
    \tag{4}
$$

最后将 $-\eta(\pi)$ 移至等式左侧，即证得性能差异恒等式：

$$
\boxed{\eta( \tilde{\pi}) = \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right].
    }
$$
:::

接下来，定义策略 $\pi$ 下的<strong>未归一化折扣状态访问频率</strong>（Unnormalized Discounted Visitation Frequencies）：

$$
\rho_\pi(s) = \sum_{t=0}^{\infty} \gamma^t  \mathbb{P}(s_t = s \mid \pi) =  \mathbb{P}(s_0=s) + \gamma  \mathbb{P}(s_1=s\mid\pi) + \gamma^2  \mathbb{P}(s_2=s\mid\pi) + \cdots.
$$

下面将原文式 (1) 中的轨迹期望逐步拆解为显式连加。首先利用期望的线性性，将无穷求和与常数 $\gamma^t$ 提到期望外；由于第 $t$ 步的 $A_\pi(s_t, a_t)$ 只依赖于该时刻的状态-动作对 $(s_t, a_t)$，按离散随机变量的期望定义，结合联合概率分解 $\mathbb{P}(s_t=s, a_t=a \mid  \tilde{\pi}) =  \mathbb{P}(s_t=s \mid  \tilde{\pi})\, \tilde{\pi}(a|s)$，<strong>先遍历所有可能的状态 $s \in \mathcal{S}$，再在给定状态 $s$ 下遍历所有可能的动作 $a \in \mathcal{A}$</strong>；最后交换按时间步 $t$ 与按状态 $s$ 的求和次序，并将与 $t$ 相关的项归并为 $\rho_{\tilde{\pi}}(s)$：

$$
\begin{align}

    \eta( \tilde{\pi})
    &= \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right]  \\
    &= \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t \,  \mathbb{E}_{s_t, a_t \sim  \tilde{\pi}} \big[ A_\pi(s_t, a_t) \big]  \\
    &= \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t \sum_{s \in \mathcal{S}}  \mathbb{P}(s_t = s \mid  \tilde{\pi}) \sum_{a \in \mathcal{A}}  \tilde{\pi}(a|s) A_\pi(s,a)  \\
    &= \eta(\pi) + \sum_{s \in \mathcal{S}} \underbrace{\left( \sum_{t=0}^{\infty} \gamma^t  \mathbb{P}(s_t = s \mid  \tilde{\pi}) \right)}_{\rho_{\tilde{\pi}}(s)} \sum_{a \in \mathcal{A}}  \tilde{\pi}(a|s) A_\pi(s,a)  \\
    &= \eta(\pi) + \sum_{s \in \mathcal{S}} \rho_{\tilde{\pi}}(s) \sum_{a \in \mathcal{A}}  \tilde{\pi}(a|s) A_\pi(s,a).
    \tag{原文 2}
    

\end{align}
$$

### 2.3 局部一阶代理目标 $L_\pi( \tilde{\pi})$（原文式 3–4）

原文式 (2) 精确刻画了 $\eta( \tilde{\pi})$，但存在一个致命的计算困难：<strong>新策略的状态访问频率 $\rho_{\tilde{\pi}}(s)$ 复杂地依赖于未知的新策略 $\tilde{\pi}$</strong>——我们还没更新出 $\tilde{\pi}$，就无法知道它在环境中会访问哪些状态！

因此，论文提出用旧策略的状态访问频率 $\rho_\pi(s)$ 替换 $\rho_{\tilde{\pi}}(s)$，定义局部代理函数：

$$
L_\pi( \tilde{\pi}) = \eta(\pi) + \sum_{s \in \mathcal{S}} \rho_\pi(s) \sum_{a \in \mathcal{A}}  \tilde{\pi}(a|s) A_\pi(s,a).
    \tag{原文 3}
$$

::: math-toolbox 数学工具箱：函数的一阶匹配（First-Order Agreement）
若两个可微函数 $f(\theta)$ 与 $g(\theta)$ 在点 $\theta_0$ 处满足 $f(\theta_0)=g(\theta_0)$ 且 $\nabla f(\theta_0)=\nabla g(\theta_0)$，则由一阶泰勒展开 $f(\theta_0+\Delta\theta) - g(\theta_0+\Delta\theta) = o(\|\Delta\theta\|)$ 可知，只要步长 $\|\Delta\theta\|$ 足够小，使 $g$ 严格增大的方向必然也使 $f$ 严格增大。
:::

对于可微的参数化策略 $\pi_\theta(a|s)$，论文指出 $L_{\pi_{\theta_0}}(\pi_\theta)$ 在 $\theta=\theta_0$ 处与真实目标 $\eta(\pi_\theta)$ <strong>一阶精确匹配</strong>（原文式 4）：

$$
L_{\pi_{\theta_0}}(\pi_{\theta_0}) = \eta(\pi_{\theta_0}),  
    \left. \nabla_\theta L_{\pi_{\theta_0}}(\pi_\theta) \right|_{\theta=\theta_0}
    = \left. \nabla_\theta \eta(\pi_\theta) \right|_{\theta=\theta_0}.
    \tag{原文 4}
$$

::: math-deriv 式 (4) 一阶精确匹配的详细验证
<strong>1. 零阶相等（函数值相等）</strong>：令 $\theta=\theta_0$，代入原文式 (3) 并利用式 (5)（当前策略下期望优势恒为零 $\sum_a \pi_{\theta_0}(a|s) A_{\pi_{\theta_0}}(s,a) = 0$），立得：

$$
L_{\pi_{\theta_0}}(\pi_{\theta_0})
    = \eta(\pi_{\theta_0}) + \sum_s \rho_{\pi_{\theta_0}}(s) \underbrace{\sum_a \pi_{\theta_0}(a|s) A_{\pi_{\theta_0}}(s,a)}_{=\,0}
    = \eta(\pi_{\theta_0}).
$$

<strong>2. 一阶梯度相等（斜率相等）</strong>：对精确公原文式 (2) 两边关于 $\theta$ 求梯度（固定旧策略 $\pi = \pi_{\theta_0}$，令新策略 $\tilde{\pi} = \pi_\theta$），因 $\eta(\pi_{\theta_0})$ 为常数其梯度为 $0$，对乘积项使用乘积求导法则：

$$
\begin{aligned}
\nabla_\theta \eta(\pi_\theta)
    &= \sum_s \big(\nabla_\theta \rho_{\pi_\theta}(s)\big) \underbrace{\sum_a \pi_\theta(a|s) A_{\pi_{\theta_0}}(s,a)}_{\text{在 }\theta=\theta_0\text{处为 }0}
     + \sum_s \rho_{\pi_\theta}(s) \sum_a \big(\nabla_\theta \pi_\theta(a|s)\big) A_{\pi_{\theta_0}}(s,a).
\end{aligned}
$$

令 $\theta=\theta_0$，第一项因括号内期望优势为 $0$ 而<strong>精确消失</strong>！余下的第二项为：

$$
\left.\nabla_\theta \eta(\pi_\theta)\right|_{\theta=\theta_0}
    = \sum_s \rho_{\pi_{\theta_0}}(s) \sum_a \left.\nabla_\theta \pi_\theta(a|s)\right|_{\theta=\theta_0} A_{\pi_{\theta_0}}(s,a)
    = \left.\nabla_\theta L_{\pi_{\theta_0}}(\pi_\theta)\right|_{\theta=\theta_0}.
$$
:::

原文式 (4) 验证了两者在 $\theta=\theta_0$ 处一阶相等，但当参数离开 $\theta_0$ 时，误差究竟从何而来？为了直观暴露差异根源，先定义新策略 $\tilde{\pi}$ 在状态 $s$ 下的<strong>平均优势函数</strong>：

$$
\bar{A}(s) =  \mathbb{E}_{a \sim  \tilde{\pi}(\cdot|s)}[A_\pi(s,a)] = \sum_{a \in \mathcal{A}}  \tilde{\pi}(a|s) A_\pi(s,a). \tag{7}
$$

（注意区分：$A_\pi(s,a)$ 是某个具体动作的优势，而 $\bar{A}(s)$ 是按新策略 $\tilde{\pi}$ 的动作概率对优势函数求期望，只依赖于状态 $s$。）借助 $\bar{A}(s)$，真实目标 $\eta( \tilde{\pi})$ 与代理目标 $L_\pi( \tilde{\pi})$ 可以统一改写为如下两条轨迹期望形式：

$$
\begin{aligned}
    \eta( \tilde{\pi}) &= \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t \bar{A}(s_t) \right], \\
    L_\pi( \tilde{\pi}) &= \eta(\pi) +  \mathbb{E}_{\tau \sim \pi} \left[ \sum_{t=0}^{\infty} \gamma^t \bar{A}(s_t) \right].
\end{aligned} \tag{8}
$$

<strong>核心结论（误差来源一目了然）</strong>：对照式 (8) 中的两个表达式，两者唯一的区别仅在于<strong>生成状态轨迹的策略不同</strong>——真实目标按新策略轨迹 $\tau \sim  \tilde{\pi}$ 求期望，而代理目标按旧策略轨迹 $\tau \sim \pi$ 求期望。当且仅当 $\tilde{\pi}$ 与 $\pi$ 足够接近时，两条轨迹的状态分布才会接近，两个期望之间的误差才会足够小。

::: math-deriv 式 (8) 两条轨迹期望形式的详细推导
<strong>第一步：将真实目标 $\eta( \tilde{\pi})$ 改写为 $\bar{A}(s_t)$ 的轨迹期望</strong>

从原文式 (1) 出发，先由期望的线性性将期望移入无穷求和内部，并把确定性常数 $\gamma^t$ 提到期望符号之外：

$$
\eta( \tilde{\pi})
    = \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t) \right]
    = \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t \,  \mathbb{E}_{\tau \sim  \tilde{\pi}}\big[ A_\pi(s_t, a_t) \big].
$$

对第 $t$ 步的期望 $\mathbb{E}_{\tau \sim  \tilde{\pi}}[A_\pi(s_t, a_t)]$，利用<strong>全期望定律</strong>按“先采状态 $s_t$、再按新策略采动作 $a_t \sim  \tilde{\pi}(\cdot|s_t)$”拆成两层期望，并代入式 (7)：

$$
\mathbb{E}_{\tau \sim  \tilde{\pi}}\big[ A_\pi(s_t, a_t) \big]
    =  \mathbb{E}_{s_t \sim  \tilde{\pi}}\Big[  \mathbb{E}_{a_t \sim  \tilde{\pi}(\cdot|s_t)}[A_\pi(s_t, a_t)] \Big]
    =  \mathbb{E}_{s_t \sim  \tilde{\pi}}\big[ \bar{A}(s_t) \big].
$$

代回上式，再由期望的线性性把求和与常数 $\gamma^t$ 重新收回到轨迹期望符号内部，即得（状态分布仍由新策略 $\tilde{\pi}$ 生成）：

$$
\eta( \tilde{\pi}) = \eta(\pi) +  \mathbb{E}_{\tau \sim  \tilde{\pi}} \left[ \sum_{t=0}^{\infty} \gamma^t \bar{A}(s_t) \right].
$$

<strong>第二步：将代理目标 $L_\pi( \tilde{\pi})$ 同样改写为轨迹期望</strong>

将式 (7) 与折扣状态访问频率 $\rho_\pi(s) = \sum_{t=0}^{\infty} \gamma^t  \mathbb{P}(s_t = s \mid \pi)$ 代入代理目标定义原文式 (3)，交换对 $s$ 与 $t$ 的求和次序：

$$
\begin{aligned}
L_\pi( \tilde{\pi})
    &= \eta(\pi) + \sum_s \rho_\pi(s)\bar{A}(s)
     = \eta(\pi) + \sum_s \sum_{t=0}^{\infty} \gamma^t  \mathbb{P}(s_t = s \mid \pi)\bar{A}(s) \\
    &= \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t \underbrace{\sum_s  \mathbb{P}(s_t = s \mid \pi)\bar{A}(s)}_{=\, \mathbb{E}_{s_t \sim \pi}[\bar{A}(s_t)]}.
\end{aligned}
$$

再次利用期望的线性性把求和与 $\gamma^t$ 合并回轨迹期望内部，即得：

$$
L_\pi( \tilde{\pi}) = \eta(\pi) +  \mathbb{E}_{\tau \sim \pi} \left[ \sum_{t=0}^{\infty} \gamma^t \bar{A}(s_t) \right].
$$
:::

结合上述对比，我们可以用图 2 直观理解代理目标 $L_{\pi_{\theta_0}}(\pi_\theta)$ 作为真实目标 $\eta(\pi_\theta)$ <strong>一阶局部近似</strong>的几何含义：两者在旧参数 $\theta_0$ 处一阶相切（函数值与梯度均相等）；但一旦参数 $\theta$ 远离 $\theta_0$，由于状态轨迹分布发生偏移，两者便会迅速出现偏差。

![图 2：替代目标与真实目标的局部一阶匹配示意图](/images/reading-notes/trpo/fig03_surrogate.png)

<strong>承上启下：为什么必须继续推导误差上界与性能下界？</strong>
由上述轨迹期望对比与图 2 可以清楚地看到核心隐患：一阶精确匹配只告诉我们“在 $\theta_0$ 附近迈出<strong>极小一步</strong>时，提升 $L$ 就能提升 $\eta$”。然而在用旧策略的状态访问频率 $\rho_\pi$ 替代真实的新策略状态访问频率 $\rho_{\tilde{\pi}}$ 之后，<strong>一旦参数 $\theta$ 离 $\theta_0$ 再远一点，我们并不知道这种替代所带来的近似误差 $|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|$ 究竟能有多大</strong>——如果盲目最大化 $L_{\pi_{\theta_0}}(\pi_\theta)$ 而步子迈得太大，极可能落入图中右侧区域，出现“代理目标一路走高、真实性能却断崖式下跌”的灾难。

因此，接下来最关键的问题就是：<strong>能否严格刻画出替换误差 $|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|$ 的数学上界，从而给出真实性能 $\eta( \tilde{\pi})$ 的保证下界，让我们知道步子最多可以迈多大，才能既让代理目标提升、又保证真实性能单调不降？</strong>下面 2.4 节先回顾保守策略迭代（CPI）在这一方向上的经典下界，第 3 节则正式推导出适用于一般随机策略的 TRPO 单调改进保证。

### 2.4 保守策略迭代（CPI）与 $\alpha$-耦合性能下界推导

::: math-toolbox 数学工具箱：概率分布的凸组合（混合分布）及其证明
若 $p, q$ 为同支撑空间上的概率分布，权重 $\alpha \in [0,1]$，则它们的凸组合（混合分布）

$$
r(x) = (1-\alpha)p(x) + \alpha q(x)
$$

依然是一个合法的概率分布。

<strong>证明</strong>（逐条验证概率分布的两条公理）：

- <strong>非负性</strong>：因为 $p, q$ 是合法概率分布，故对任意 $x$ 均有 $p(x)\ge 0$ 与 $q(x)\ge 0$；又因 $\alpha\in[0,1]$，故 $1-\alpha\ge 0$ 且 $\alpha\ge 0$。非负数乘积之和必非负：

$$
r(x) = (1-\alpha)p(x) + \alpha q(x) \ge 0,   \forall x.
$$

- <strong>归一性（总概率为 $1$）</strong>：对所有可能取值 $x$ 求和（连续分布将求和号 $\sum$ 换为积分 $\int$ 即可），利用求和的线性性及 $\sum_x p(x)=1,\; \sum_x q(x)=1$：

$$
\sum_x r(x)
        = \sum_x \big[(1-\alpha)p(x) + \alpha q(x)\big]
        = (1-\alpha)\sum_x p(x) + \alpha\sum_x q(x)
        = (1-\alpha)\cdot 1 + \alpha\cdot 1
        = 1.
$$

因此 $r$ 严格构成合法概率分布。
:::

原文式 (4) 虽然说明“只要步长足够小，提升 $L_{\pi_{\theta_0}}$ 就一定能提升 $\eta$”，但没有告诉我们<strong>步长究竟可以迈多大</strong>。Kakade & Langford (2002) 针对显式混合策略更新（保守策略迭代，CPI）：

$$
\pi_{\mathrm{new}}(a|s) = (1-\alpha) \pi_{\mathrm{old}}(a|s) + \alpha \pi'(a|s),   \pi' =  \operatorname*{arg\,max}_{\pi'} L_{\pi_{\mathrm{old}}}(\pi'),
    \tag{原文 5}
$$

证明了下界（原文式 6）：

$$
\eta( \pi_{\mathrm{new}}) \ge L_{\pi_{\mathrm{old}}}( \pi_{\mathrm{new}}) - \frac{2\epsilon\gamma}{(1-\gamma)^2}\alpha^2,
      \epsilon = \max_s \left|  \mathbb{E}_{a\sim \pi'(\cdot|s)}[A_\pi(s,a)] \right|.
    \tag{原文 6}
$$

然而，式 (5) 要求每次迭代维护旧策略与新贪心策略的显式线性混合，这在神经网络等参数化策略类中极难实现。为了将这一思想推广到<strong>任意一般随机策略</strong>，我们引入更通用的概率工具——<strong>$\alpha$-耦合</strong>：

::: math-toolbox 数学工具箱：$\alpha$-耦合（$\alpha$-Coupled）策略对
若对任意状态 $s\in\mathcal{S}$，两个策略 $\pi$ 与 $\tilde{\pi}$ 可以构造一个联合动作分布 $(a, \tilde{a})\mid s$，使其边缘分布分别为 $\pi(\cdot|s)$ 与 $\tilde{\pi}(\cdot|s)$，且满足

$$
\mathbb{P}(a \neq \tilde{a} \mid s) \le \alpha,   \forall s \in \mathcal{S}, \tag{9}
$$

则称 $(\pi,  \tilde{\pi})$ 是<strong>$\alpha$-耦合</strong>的。直观理解：在相同状态 $s$ 下进行联合采样时，两策略选出不同动作的概率至多为 $\alpha$（至少以 $1-\alpha$ 的概率选出相同动作）；两策略越接近，$\alpha$ 越小。
:::

<strong>推导路线总览：三步递进路线与“上界/下界”方向说明</strong>

下面我们基于 $\alpha$-耦合（式 (9)），按<strong>“单步平均优势上界 $\to$ 第 $t$ 步状态偏移误差上界 $\to$ 全轨迹总误差上界与真实性能下界”</strong>的三步路线展开严格推导：

- <strong>为什么按这三步从里往外拆解？</strong>回顾式 (8)，真实目标与代理目标的总误差是各时间步期望差的折现累加：

$$
|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|
        = \left| \sum_{t=0}^{\infty} \gamma^t \Big(  \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)] \Big) \right|.
$$

  想给整个无穷级数封顶，最自然的方法就是<strong>从最里层逐层往外放缩</strong>：
  1. <strong>第一步（单步平均优势上界）</strong>：先封顶最里层函数 $|\bar{A}(s)|$ 的单点幅度（利用 $\alpha$-耦合得 $|\bar{A}(s)| \le 2\alpha\epsilon$，凑出第 1 个 $\alpha$）；
  2. <strong>第二步（第 $t$ 步状态偏移误差上界）</strong>：再封顶求和号内第 $t$ 项的期望差 $| \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)]|$（仅在前 $t$ 步分歧时非零，分歧概率 $\le 1-(1-\alpha)^t$，乘上第一步幅度的 2 倍，凑出第 2 个 $\alpha$）；
  3. <strong>第三步（全轨迹总误差上界 $\implies$ 真实性能下界）</strong>：将所有时刻 $t=0,1,\dots$ 的上界乘 $\gamma^t$ 求无穷等比级数和，得到总误差的二阶上界 $|\eta( \tilde{\pi})-L_\pi( \tilde{\pi})|\le \frac{4\alpha^2\gamma\epsilon}{(1-\gamma)^2}$，最后拆开绝对值即得真实性能下界。
- <strong>为什么一会儿上界、一会儿下界？</strong>我们的最终目标，是给<strong>真实性能 $\eta( \tilde{\pi})$</strong> 找一个<strong>下界</strong>（保证新策略最差也不会低于多少：$\eta( \tilde{\pi}) \ge L_\pi( \tilde{\pi}) - \Delta$）。而要给性能“兜底”，必须先把近似误差 $|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|$ “封顶”——只要证出<strong>误差上界</strong>

$$
|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})| \le \Delta
        \;\Longleftrightarrow\;
        -\Delta \le \eta( \tilde{\pi}) - L_\pi( \tilde{\pi}) \le \Delta,
$$

  取左侧不等式移项，立刻就能翻出<strong>真实性能的下界</strong>：$\eta( \tilde{\pi}) \ge L_\pi( \tilde{\pi}) - \Delta$。一句话总结：<strong>前面全是给“误差”求上界（误差最多多大），最后拆绝对值转化为“性能”的下界（性能至少多好）</strong>。

::: tex-theorem 引理（单步平均优势上界）
若 $(\pi,  \tilde{\pi})$ 是 $\alpha$-耦合策略对，则对任意状态 $s \in \mathcal{S}$，新策略的平均优势 $\bar{A}(s) =  \mathbb{E}_{\tilde{a}\sim \tilde{\pi}(\cdot|s)}[A_\pi(s,\tilde{a})]$ 满足：

$$
|\bar{A}(s)| \le 2\alpha \max_{s,a} |A_\pi(s,a)|. \tag{10}
$$
:::

::: math-deriv 式 (10) 单步平均优势上界的逐步推导
<strong>第一步：利用原策略的期望优势为零，合并为联合期望</strong>

由式 (5) 可知，原策略在任意状态 $s$ 下的期望优势恒为零：$\mathbb{E}_{a\sim\pi(\cdot|s)}[A_\pi(s,a)] = 0$。将其从 $\bar{A}(s)$ 中减去，结果不变：

$$
\bar{A}(s)
    =  \mathbb{E}_{\tilde{a}\sim \tilde{\pi}(\cdot|s)}[A_\pi(s,\tilde{a})] -  \mathbb{E}_{a\sim\pi(\cdot|s)}[A_\pi(s,a)].
$$

由于耦合联合分布 $(a, \tilde{a}) \sim (\pi,  \tilde{\pi})$ 的两个边缘分布恰好分别为 $\pi(\cdot|s)$ 和 $\tilde{\pi}(\cdot|s)$，按期望的线性性可将两个单变量期望合并为同一个联合期望：

$$
\boxed{\bar{A}(s) =  \mathbb{E}_{(a,\tilde{a})\sim(\pi, \tilde{\pi})}\big[ A_\pi(s,\tilde{a}) - A_\pi(s,a) \big].
    }
    \tag{1}
$$

<strong>第二步：按 $a=\tilde{a}$ 与 $a\neq\tilde{a}$ 分类展开</strong>

对式 (1) 应用全期望定律，按两个动作是否一致将联合期望拆成两项：

$$
\begin{aligned}
\bar{A}(s)
    &=  \mathbb{P}(a=\tilde{a}\mid s)\, \mathbb{E}\big[ A_\pi(s,\tilde{a}) - A_\pi(s,a) \mid a=\tilde{a}, s \big] \\
    &  +  \mathbb{P}(a\neq\tilde{a}\mid s)\, \mathbb{E}\big[ A_\pi(s,\tilde{a}) - A_\pi(s,a) \mid a\neq\tilde{a}, s \big].
\end{aligned}
$$

当 $a=\tilde{a}$ 时，$A_\pi(s,\tilde{a}) - A_\pi(s,a) = 0$，因此第一项精确为零，仅保留第二项：

$$
\boxed{\bar{A}(s) =  \mathbb{P}(a\neq\tilde{a}\mid s)\, \mathbb{E}_{(a,\tilde{a})\sim(\pi, \tilde{\pi})\mid a\neq\tilde{a}}\big[ A_\pi(s,\tilde{a}) - A_\pi(s,a) \big].
    }
    \tag{2}
$$

这直观表明：<strong>只有当两个策略选出不同动作时，才会对 $\bar{A}(s)$ 产生非零贡献</strong>。

<strong>第三步：放缩绝对值并代入 $\alpha$-耦合定义</strong>

对式 (2) 两边取绝对值，利用不等式 $| \mathbb{E}[X]| \le  \mathbb{E}[|X|]$ 以及绝对值三角不等式 $|A_\pi(s,\tilde{a}) - A_\pi(s,a)| \le |A_\pi(s,\tilde{a})| + |A_\pi(s,a)| \le 2\max_{s,a}|A_\pi(s,a)|$：

$$
\begin{aligned}
|\bar{A}(s)|
    &\le  \mathbb{P}(a\neq\tilde{a}\mid s)\, \mathbb{E}\big[ |A_\pi(s,\tilde{a}) - A_\pi(s,a)| \mid a\neq\tilde{a}, s \big] \\
    &\le 2\, \mathbb{P}(a\neq\tilde{a}\mid s)\max_{s,a}|A_\pi(s,a)|.
\end{aligned}
$$

最后代入 $\alpha$-耦合定义 $\mathbb{P}(a\neq\tilde{a}\mid s) \le \alpha$，即证得式 (10)：

$$
\boxed{|\bar{A}(s)| \le 2\alpha \max_{s,a}|A_\pi(s,a)|.
    }
$$
:::

::: tex-theorem 引理（第 $t$ 步状态分布偏移引起的期望优势差上界）
在 $\alpha$-耦合条件下，两个策略在时刻 $t$ 的状态分布不同所导致的期望优势差异满足：

$$
\left|  \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)] \right|
    \le 4\alpha\big(1 - (1-\alpha)^t\big) \max_{s,a}|A_\pi(s,a)|. \tag{11}
$$
:::

为证明式 (11)，先将两条策略生成的轨迹进行耦合：从同一初始状态 $s_0$ 出发，只要两策略当前处于相同状态且选出相同动作，就使用相同的环境转移随机性使下一状态也完全相同。定义随机变量 $n_t$ 为<strong>时刻 $t$ 之前（即 $i=0,1,\dots,t-1$）两条耦合轨迹发生动作分歧的总次数</strong>：

$$
n_t = \sum_{i=0}^{t-1} \mathbb{I}(a_i \neq \tilde{a}_i),
      \text{其中} 
    \mathbb{I}(a_i \neq \tilde{a}_i) = \begin{cases} 1, & a_i \neq \tilde{a}_i, \\ 0, & a_i = \tilde{a}_i. \end{cases}
$$

注意 $n_t$ 只统计 $i<t$ 的历史步数，不包含当前时刻 $t$。例如下表展示了一条耦合轨迹在前 $4$ 步（$i=0,1,2,3$）的动作对照，其中仅在 $i=2$ 时发生一次分歧，故 $n_4 = 1$：

| 时间步 $i$ | 原策略动作 $a_i$ | 新策略动作 $\tilde{a}_i$ | 是否不同 $\mathbb{I}(a_i\neq\tilde{a}_i)$ |
| :--- | :--- | :--- | :--- |
| $0$ | 左 | 左 | $0$（否） |
| $1$ | 上 | 上 | $0$（否） |
| $2$ | 左 | 右 | $1$（是） |
| $3$ | 下 | 下 | $0$（否） |

由此立得两条关键性质：$n_t = 0$ 表示前 $t$ 步从未分歧，两条轨迹在时刻 $t$ 所处的状态必然完全相同；$n_t > 0$ 表示前 $t$ 步至少发生过一次分歧。

::: math-deriv 式 (11) 第 $t$ 步期望优势差上界的逐步推导
<strong>第一步：按 $n_t=0$ 与 $n_t>0$ 划分期望并相减消元</strong>

以互补事件 $\{n_t=0\}$ 和 $\{n_t>0\}$ 为划分，分别对新策略 $\tilde{\pi}$ 与原策略 $\pi$ 应用全期望定律 $\mathbb{E}[X] =  \mathbb{P}(B) \mathbb{E}[X\mid B] +  \mathbb{P}(B^c) \mathbb{E}[X\mid B^c]$：

$$
\begin{aligned}
 \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)]
    &=  \mathbb{P}(n_t=0)\, \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t=0}[\bar{A}(s_t)]
     +  \mathbb{P}(n_t>0)\, \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t>0}[\bar{A}(s_t)], \\
     \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)]
    &=  \mathbb{P}(n_t=0)\, \mathbb{E}_{s_t\sim\pi\mid n_t=0}[\bar{A}(s_t)]
     +  \mathbb{P}(n_t>0)\, \mathbb{E}_{s_t\sim\pi\mid n_t>0}[\bar{A}(s_t)].
\end{aligned}
$$

当事件 $n_t=0$ 发生时，两条耦合轨迹满足 $a_0=\tilde{a}_0, \dots, a_{t-1}=\tilde{a}_{t-1}$，从同一初始状态出发且每一步环境转移完全同步，因此在时刻 $t$ 必然处于完全相同的状态，从而对同一函数 $\bar{A}(s_t)$ 的条件期望严格相等：

$$
\mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t=0}[\bar{A}(s_t)] =  \mathbb{E}_{s_t\sim\pi\mid n_t=0}[\bar{A}(s_t)].
$$

将上述两式相减，$n_t=0$ 对应的第一大项精确抵消，只剩下 $n_t>0$ 这一项：

$$
\boxed{\mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)]
        =  \mathbb{P}(n_t>0)\Big(  \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t>0}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi\mid n_t>0}[\bar{A}(s_t)] \Big).
    }
    \tag{1}
$$

这说明：<strong>只有此前已经发生过动作分歧（$n_t>0$）的轨迹，才会导致时刻 $t$ 的期望优势出现差异</strong>。

<strong>第二步：求分歧概率 $\mathbb{P}(n_t>0)$ 的上界</strong>

由 $\alpha$-耦合定义 $\mathbb{P}(a_i\neq\tilde{a}_i\mid s_i)\le \alpha$，可得每一步在相同状态下动作保持一致的条件概率至少为 $\mathbb{P}(a_i=\tilde{a}_i\mid s_i) \ge 1-\alpha$。只要前面步骤动作一直相同，两策略就仍处于相同状态；按条件概率的连乘法则（不要求各步独立）：

$$
\mathbb{P}(n_t=0) =  \mathbb{P}(a_0=\tilde{a}_0, \dots, a_{t-1}=\tilde{a}_{t-1})
    \ge \underbrace{(1-\alpha)(1-\alpha)\cdots(1-\alpha)}_{t\text{个}} = (1-\alpha)^t.
$$

又因 $\mathbb{P}(n_t>0) = 1 -  \mathbb{P}(n_t=0)$，故有：

$$
\boxed{\mathbb{P}(n_t>0) \le 1 - (1-\alpha)^t.
    }
    \tag{2}
$$

<strong>第三步：控制括号内两个条件期望的差异</strong>

对式 (1) 右侧括号取绝对值，先用三角不等式 $|x-y| \le |x| + |y|$：

$$
\Big|  \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t>0}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi\mid n_t>0}[\bar{A}(s_t)] \Big|
    \le \Big|  \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t>0}[\bar{A}(s_t)] \Big| + \Big|  \mathbb{E}_{s_t\sim\pi\mid n_t>0}[\bar{A}(s_t)] \Big|.
$$

由式 (10) 可知 $|\bar{A}(s)| \le 2\alpha\max_{s,a}|A_\pi(s,a)|$ 对所有状态 $s$ 一致成立，因此无论对何种条件分布求期望，两项绝对值均不超过 $2\alpha\max_{s,a}|A_\pi(s,a)|$。两者相加得：

$$
\boxed{\Big|  \mathbb{E}_{s_t\sim \tilde{\pi}\mid n_t>0}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi\mid n_t>0}[\bar{A}(s_t)] \Big|
        \le 4\alpha\max_{s,a}|A_\pi(s,a)|.
    }
    \tag{3}
$$

<strong>第四步：合并上界</strong>

对式 (1) 两边取绝对值，并将式 (2) 与式 (3) 代入，即证得式 (11)：

$$
\boxed{\left|  \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)] \right|
        \le 4\alpha\big(1 - (1-\alpha)^t\big)\max_{s,a}|A_\pi(s,a)|.
    }
$$
:::

::: tex-theorem 命题（$\alpha$-耦合策略对的总误差上界与改进下界）
记最大绝对优势 $\epsilon = \max_{s,a}|A_\pi(s,a)|$。对任意 $\alpha$-耦合策略对 $(\pi,  \tilde{\pi})$，真实目标与代理目标的总误差满足如下二阶上界：

$$
|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})| \le \frac{4\alpha^2\gamma\epsilon}{(1-\gamma)^2},
      \text{从而} 
    \eta( \tilde{\pi}) \ge L_\pi( \tilde{\pi}) - \frac{4\alpha^2\gamma\epsilon}{(1-\gamma)^2}. \tag{12}
$$
:::

::: math-deriv 式 (12) 策略性能改进下界的逐步推导
<strong>第一步：作差并代入第 $t$ 步优势差上界</strong>

将式 (8) 中两式相减，利用期望的线性性把常数 $\gamma^t$ 与无穷求和提到外层，再对无穷级数应用三角不等式 $\big|\sum_{t=0}^\infty x_t\big| \le \sum_{t=0}^\infty |x_t|$：

$$
\begin{aligned}
|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|
    &= \left| \sum_{t=0}^{\infty} \gamma^t \Big(  \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)] \Big) \right| \\
    &\le \sum_{t=0}^{\infty} \gamma^t \left|  \mathbb{E}_{s_t\sim \tilde{\pi}}[\bar{A}(s_t)] -  \mathbb{E}_{s_t\sim\pi}[\bar{A}(s_t)] \right|.
\end{aligned}
$$

代入式 (11) 及记号 $\epsilon = \max_{s,a}|A_\pi(s,a)|$，得：

$$
|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})|
    \le \sum_{t=0}^{\infty} \gamma^t \cdot 4\epsilon\alpha\big(1 - (1-\alpha)^t\big).
    \tag{1}
$$

<strong>第二步：拆分为两个无穷等比级数求和</strong>

将与 $t$ 无关的常数 $4\epsilon\alpha$ 提出求和号外，展开括号并利用 $\gamma^t(1-\alpha)^t = [\gamma(1-\alpha)]^t$：

$$
\begin{aligned}
\sum_{t=0}^{\infty} \gamma^t \cdot 4\epsilon\alpha\big(1 - (1-\alpha)^t\big)
    &= 4\epsilon\alpha \left( \sum_{t=0}^{\infty} \gamma^t - \sum_{t=0}^{\infty} \big[\gamma(1-\alpha)\big]^t \right).
\end{aligned}
$$

由等比级数求和公式 $\sum_{t=0}^{\infty} x^t = \frac{1}{1-x}$（因 $0\le\gamma<1$ 且 $0\le\alpha\le 1$，两个公比均严格小于 $1$），分别求和得：

$$
\boxed{= 4\epsilon\alpha \left( \frac{1}{1-\gamma} - \frac{1}{1-\gamma(1-\alpha)} \right).
    }
    \tag{2}
$$

<strong>第三步：通分合并（出现关键的 $\alpha^2$ 项）</strong>

对括号内两项通分，分子化简为 $\big(1 - \gamma(1-\alpha)\big) - (1-\gamma) = 1 - \gamma + \gamma\alpha - 1 + \gamma = \gamma\alpha$，代入式 (2) 得：

$$
\boxed{4\epsilon\alpha \cdot \frac{\gamma\alpha}{(1-\gamma)\big(1-\gamma(1-\alpha)\big)}
        = \frac{4\alpha^2\gamma\epsilon}{(1-\gamma)\big(1-\gamma(1-\alpha)\big)}.
    }
    \tag{3}
$$

<strong>第四步：放宽分母得到简洁终式</strong>

由于 $0\le\alpha\le 1$ 且 $\gamma\ge 0$，有 $\gamma\alpha \ge 0$，故分母中的因子满足 $1 - \gamma(1-\alpha) = 1 - \gamma + \gamma\alpha \ge 1 - \gamma > 0$。将分母缩小为 $(1-\gamma)^2$ 会使整个分式放大，由此证得式 (12)：

$$
\boxed{|\eta( \tilde{\pi}) - L_\pi( \tilde{\pi})| \le \frac{4\alpha^2\gamma\epsilon}{(1-\gamma)^2}.
    }
$$
:::

## 3. 一般随机策略的单调改进保证（Monotonic Improvement Guarantee for General Stochastic Policies）

### 3.1 核心定理：从 $\alpha$-耦合到最大全变差距离下界（原文式 7–8）

<strong>一般随机策略与混合策略（CPI）的本质区别</strong>：在 2.4 节中，保守策略迭代（CPI）使用显式线性混合策略 $\pi_{\mathrm{new}} = (1-\alpha) \pi_{\mathrm{old}} + \alpha\pi'$，天然自带一个明确给定的混合步长 $\alpha$；但在神经网络等<strong>一般随机策略</strong>中，参数更新后得到的新策略 $\tilde{\pi}$ 并不写成旧策略与另一策略的线性组合——我们面对的是<strong>任意两个给定的随机策略 $\pi$ 与 $\tilde{\pi}$</strong>，并没有现成的混合系数 $\alpha$。

2.4 节已经对任意 $\alpha$-耦合策略对证得了误差下界式 (12)，但要将其推广到任意一般随机策略，还必须回答一个核心问题：<strong>如何保证任意两个给定策略 $\pi, \tilde{\pi}$ 一定存在 $\alpha$-耦合？其中的 $\alpha$ 又该如何用可直接计算的分布距离来刻画？</strong>答案正是<strong>全变差距离（Total Variation Divergence, TV）</strong>。

::: math-toolbox 数学工具箱：全变差距离（Total Variation Divergence, TV）
对两个离散概率分布 $p_X, p_Y$，其全变差距离定义为：

$$
D_{\mathrm{TV}}(p_X \| p_Y) = \frac{1}{2} \sum_a |p_X(a) - p_Y(a)| \in [0, 1].
$$

它等于两概率向量差值的 $\ell_1$ 范数的一半，直观衡量“把分布 $p_X$ 搬运改造成分布 $p_Y$ 所需挪动的总概率质量”。

<strong>简单例子（两枚硬币）</strong>：设均匀硬币 $p_X = (0.5, 0.5)$、偏心硬币 $p_Y = (0.8, 0.2)$，则

$$
D_{\mathrm{TV}}(p_X \| p_Y) = \frac{1}{2}\big(|0.5 - 0.8| + |0.5 - 0.2|\big) = \frac{1}{2}(0.3 + 0.3) = 0.3.
$$

直观上，只需从“反面”挪走 $0.3$ 的概率质量放到“正面”，就能把 $p_X$ 变成 $p_Y$，这个搬运总量正是 $0.3$。
:::

在给出严格定理前，先通过一个具体数值算例直观感受：<strong>为什么“构造联合分布（耦合）”能把两个策略的动作分歧概率压低，且恰好压到全变差距离？</strong>

::: tex-amber 数值算例：独立采样 vs. 构造耦合联合分布：动作分歧概率如何从 $0.46$ 降至 $0.10$
假设在某状态 $s$ 下只有两个动作 $a_1, a_2$，两个策略的概率分布分别为：

$$
\pi(a_1|s) = 0.6,  \pi(a_2|s) = 0.4;  
     \tilde{\pi}(a_1|s) = 0.7,   \tilde{\pi}(a_2|s) = 0.3.
$$

1. <strong>若两者独立采样</strong>（$a\sim\pi(\cdot|s)$ 与 $\tilde{a}\sim \tilde{\pi}(\cdot|s)$ 相互独立），则选出不同动作的概率为：

$$
\mathbb{P}(a \neq \tilde{a} \mid s)
        =  \mathbb{P}(a=a_1, \tilde{a}=a_2 \mid s) +  \mathbb{P}(a=a_2, \tilde{a}=a_1 \mid s)
        = 0.6\times 0.3 + 0.4\times 0.7 = 0.46.
$$

2. <strong>若巧妙构造联合采样分布</strong>：在不改变两个策略各自边缘概率的前提下，按如下联合分布表同时采样 $(a,\tilde{a})$：

| $(a=a_1, \tilde{a}=a_1)$ | $(a=a_1, \tilde{a}=a_2)$ | $(a=a_2, \tilde{a}=a_1)$ | $(a=a_2, \tilde{a}=a_2)$ |
| :--- | :--- | :--- | :--- |
| $0.6$ | $0$ | $0.1$ | $0.3$ |

  验证边缘分布：$\mathbb{P}(a=a_1|s)=0.6+0=0.6,\;  \mathbb{P}(a=a_2|s)=0.1+0.3=0.4$（完全符合 $\pi$）；$\mathbb{P}(\tilde{a}=a_1|s)=0.6+0.1=0.7,\;  \mathbb{P}(\tilde{a}=a_2|s)=0+0.3=0.3$（完全符合 $\tilde{\pi}$）。但此时两者的动作分歧概率骤降为：

$$
\mathbb{P}(a \neq \tilde{a} \mid s) = 0 + 0.1 = 0.1.
$$

3. <strong>对照全变差距离</strong>：代入定义计算两策略在状态 $s$ 的 TV 距离：

$$
D_{\mathrm{TV}}\big(\pi(\cdot|s) \|  \tilde{\pi}(\cdot|s)\big)
        = \frac{1}{2}\big(|0.6 - 0.7| + |0.4 - 0.3|\big) = \frac{1}{2}(0.1 + 0.1) = 0.1.
$$

<strong>关键发现</strong>：策略本身丝毫未变，仅通过重新设计联合采样关系，就把分歧概率从 $0.46$ 降到了 $0.1$——且正好等于两者的全变差距离 $D_{\mathrm{TV}}\big(\pi(\cdot|s)\| \tilde{\pi}(\cdot|s)\big)$！
:::

上面的巧合并非偶然，而是概率论中著名的<strong>最大耦合（Maximal Coupling）</strong>定理（Levin et al., 2009, Proposition 4.7）：

::: tex-theorem 命题（最大耦合定理：TV 距离等于最小不一致概率）
对任意两个离散概率分布 $p_X, p_Y$，记 $\alpha =  D_{\mathrm{TV}}(p_X \| p_Y)$，则所有边缘分布分别为 $p_X, p_Y$ 的合法联合分布 $(X, Y)$ 均满足 $\mathbb{P}(X \neq Y) \ge \alpha$；并且<strong>必然存在</strong>一个合法联合分布 $(X, Y)$ 精确取到等号：

$$
\mathbb{P}(X \neq Y) =  D_{\mathrm{TV}}(p_X \| p_Y) = \alpha
     \Longleftrightarrow 
     \mathbb{P}(X = Y) = 1 - \alpha. \tag{13}
$$
:::

::: math-deriv 式 (13) 最大耦合定理的直观图示与详细证明
<strong>直观图示（三动作概率质量内部转移）</strong>：设两个分布各有三个动作 $a_1, a_2, a_3$，分别为 $p_X=(0.5,\; 0.3,\; 0.2)$ 与 $p_Y=(0.2,\; 0.4,\; 0.4)$。要把 $p_X$ 改造成 $p_Y$，只需在 $p_X$ 内部把 $a_1$ 多出来的概率质量用<strong>红线</strong>转移给自己的 $a_2$ 和 $a_3$，其余公共质量原地保留即可：

![三动作概率质量内部转移与最大耦合示意图](/images/reading-notes/trpo/fig04_coupling.png)

下面分四步严格证明最大耦合定理（式 (13)）：

<strong>第一步：定义公共概率质量 $m(a)$，严格证明 $\sum_a m(a) = 1 -  D_{\mathrm{TV}}(p_X\|p_Y)$</strong>

对每个动作 $a$，定义两分布共同拥有的概率质量 $m(a) = \min\{p_X(a), p_Y(a)\}$。先验证一个初等恒等式：

$$
\min(x, y) = \frac{x + y - |x - y|}{2}.
$$

分情况验证如下：

- 当 $x \le y$ 时，$|x-y| = y-x$，右端为 $\frac{x+y-(y-x)}{2} = x = \min(x,y)$；
- 当 $x > y$ 时，$|x-y| = x-y$，右端为 $\frac{x+y-(x-y)}{2} = y = \min(x,y)$。

将 $x=p_X(a),\; y=p_Y(a)$ 代入并对所有动作 $a$ 求和，利用 $\sum_a p_X(a) = \sum_a p_Y(a) = 1$：

$$
\begin{aligned}
\sum_a m(a)
    &= \sum_a \frac{p_X(a) + p_Y(a) - |p_X(a) - p_Y(a)|}{2} \\
    &= \frac{1}{2}\left( \sum_a p_X(a) + \sum_a p_Y(a) - \sum_a |p_X(a) - p_Y(a)| \right) \\
    &= \frac{1}{2}\left( 2 - \sum_a |p_X(a) - p_Y(a)| \right)
     = 1 - \frac{1}{2}\sum_a |p_X(a) - p_Y(a)|
     = 1 -  D_{\mathrm{TV}}(p_X \| p_Y).
\end{aligned}
$$

记 $\alpha =  D_{\mathrm{TV}}(p_X\|p_Y)$，则公共质量之和恰好为 $\sum_a m(a) = 1 - \alpha$（如上图中的 $0.2+0.3+0.2=0.7=1-0.3$）。

<strong>第二步：证明理论下界——任意合法联合分布均有 $\mathbb{P}(X\neq Y) \ge \alpha$</strong>

考虑任意一个边缘分布分别为 $p_X, p_Y$ 的合法联合分布 $\mathbb{P}(X=a, Y=b)$。联合事件 $\{X=a, Y=a\}$ 是单事件 $\{X=a\}$ 与 $\{Y=a\}$ 的交集，其概率不可能超过各自边缘概率：

$$
\mathbb{P}(X=a, Y=a) \le  \mathbb{P}(X=a) = p_X(a),  
     \mathbb{P}(X=a, Y=a) \le  \mathbb{P}(Y=a) = p_Y(a).
$$

因此对每个 $a$ 必有 $\mathbb{P}(X=a, Y=a) \le \min\{p_X(a), p_Y(a)\} = m(a)$。对所有 $a$ 求和并代入第一步结论：

$$
\mathbb{P}(X = Y) = \sum_a  \mathbb{P}(X=a, Y=a) \le \sum_a m(a) = 1 - \alpha.
$$

两边取补事件，立得任意合法耦合都无法突破的理论下界：

$$
\mathbb{P}(X \neq Y) = 1 -  \mathbb{P}(X = Y) \ge \alpha =  D_{\mathrm{TV}}(p_X \| p_Y).
$$

<strong>第三步：显式构造精确取等号的联合采样分布（证明下界可达）</strong>

先看两个退化边界情形：

- <strong>当 $\alpha = 0$ 时</strong>：$p_X \equiv p_Y$（两分布完全相同），直接令 $X = Y \sim p_X$，即有 $\mathbb{P}(X\neq Y) = 0 = \alpha$；
- <strong>当 $\alpha = 1$ 时</strong>：$m(a) \equiv 0$（两分布完全不重叠），直接独立采样 $X \sim p_X,\; Y \sim p_Y$，必有 $\mathbb{P}(X\neq Y) = 1 = \alpha$。

对一般情形 $0<\alpha<1$，我们的目标是用一个具体的“两阶段抽签流程”同时产出 $(X,Y)$：先抛一枚偏心硬币，以概率 $1-\alpha$ 进入<strong>重合分支</strong>（强制 $X=Y$），以概率 $\alpha$ 进入<strong>分歧分支</strong>（各自补齐多出来的剩余概率）。具体对应上图中的“黄色高亮圆（保留）”与“红线（转移）”：

1. <strong>以概率 $1-\alpha$ 进入重合分支（同步采样公共部分）</strong>：各个动作的公共质量 $m(a)$ 加起来等于 $1-\alpha$（还不是 $1$），因此先整体除以 $1-\alpha$ 归一化成一个合法的概率分布：

$$
p_{\mathrm{common}}(a) = \frac{m(a)}{1-\alpha}   \left(\text{验证和为 }1\text{：}\sum_a p_{\mathrm{common}}(a) = \frac{\sum_a m(a)}{1-\alpha} = \frac{1-\alpha}{1-\alpha} = 1\right),
$$

  从中抽一个动作 $a$，令 $X = Y = a$。
2. <strong>以概率 $\alpha$ 进入分歧分支（各自采样剩余部分）</strong>：把公共质量 $m(a)$ 扣掉后，两个分布各自还剩下 $p_X(a)-m(a)$ 和 $p_Y(a)-m(a)$ 的“多余质量”，它们的总和恰好都是 $1-(1-\alpha)=\alpha$。各自除以 $\alpha$ 归一化成两个剩余分布：

$$
p_X^{\mathrm{res}}(a) = \frac{p_X(a) - m(a)}{\alpha},  
        p_Y^{\mathrm{res}}(a) = \frac{p_Y(a) - m(a)}{\alpha}.
$$

  因 $p_X(a)\ge \min\{p_X(a),p_Y(a)\}=m(a)$，分子均非负且归一化后总和为 $1$，都是合法分布。接着分别独立采样 $X \sim p_X^{\mathrm{res}}$ 与 $Y \sim p_Y^{\mathrm{res}}$。

<strong>代入上图的 3 动作例子逐项算一遍</strong>：已知 $p_X=(0.5,\,0.3,\,0.2)$，$p_Y=(0.2,\,0.4,\,0.4)$，第一步已算出公共质量 $m=(0.2,\,0.3,\,0.2)$，重合总概率 $1-\alpha=0.7$，分歧总概率 $\alpha=0.3$。现在照着上面两步代入数字：

- <strong>算重合分支（触发概率 $1-\alpha=0.7$）</strong>：把 3 个黄色高亮圆除以总和 $0.7$，得归一化公共分布

$$
p_{\mathrm{common}} = \left(\frac{0.2}{0.7},\;\frac{0.3}{0.7},\;\frac{0.2}{0.7}\right) = \left(\frac{2}{7},\;\frac{3}{7},\;\frac{2}{7}\right).
$$

  该分支触发后强制 $X=Y$，因此落在对角线上的三个联合概率恰好还原出黄色圆的数值：

$$
\begin{aligned}
 \mathbb{P}(X=a_1,Y=a_1) &= 0.7\times\frac{2}{7}=\mathbf{0.2}, \\
         \mathbb{P}(X=a_2,Y=a_2) &= 0.7\times\frac{3}{7}=\mathbf{0.3}, \\
         \mathbb{P}(X=a_3,Y=a_3) &= 0.7\times\frac{2}{7}=\mathbf{0.2}.
\end{aligned}
$$

- <strong>算分歧分支（触发概率 $\alpha=0.3$）</strong>：各自扣掉 $m=(0.2,\,0.3,\,0.2)$ 再除以 $0.3$：

$$
\begin{aligned}
p_X - m &= (0.5-0.2,\; 0.3-0.3,\; 0.2-0.2) = (0.3,\; 0,\; 0) \\
        &\Longrightarrow\; p_X^{\mathrm{res}} = \left(\frac{0.3}{0.3},\; 0,\; 0\right) = (1,\; 0,\; 0), \\[4pt]
        p_Y - m &= (0.2-0.2,\; 0.4-0.3,\; 0.4-0.2) = (0,\; 0.1,\; 0.2) \\
        &\Longrightarrow\; p_Y^{\mathrm{res}} = \left(0,\; \frac{0.1}{0.3},\; \frac{0.2}{0.3}\right) = \left(0,\; \frac{1}{3},\; \frac{2}{3}\right).
\end{aligned}
$$

  看出来了吗？$p_X^{\mathrm{res}}$ 把 $100\%$ 押在 $a_1$ 上，$p_Y^{\mathrm{res}}$ 只在 $a_2, a_3$ 上有概率，<strong>二者完全不撞车</strong>！以概率 $0.3$ 进入此分支后独立抽 $X\sim p_X^{\mathrm{res}}$ 和 $Y\sim p_Y^{\mathrm{res}}$，只可能抽到两种配对：

$$
\mathbb{P}(X=a_1,Y=a_2) = 0.3\times 1\times\frac{1}{3} = \mathbf{0.1},  
         \mathbb{P}(X=a_1,Y=a_3) = 0.3\times 1\times\frac{2}{3} = \mathbf{0.2}.
$$

  这正好就是上图中那两条红色转移箭头（$a_1\to a_2$ 搬走 $0.1$，$a_1\to a_3$ 搬走 $0.2$）！
- <strong>把两个分支拼成一张 $3\times 3$ 联合概率表</strong>，核对行和、列和与对角线之和：

| $\mathbb{P}(X=a_i, Y=a_j)$ | $Y=a_1$ | $Y=a_2$ | $Y=a_3$ | 行和 $= p_X$ |
| :--- | :--- | :--- | :--- | :--- |
| $X=a_1$ | <strong><strong>0.2</strong></strong> | <strong>0.1</strong> | <strong>0.2</strong> | $\mathbf{0.5}$ |
| $X=a_2$ | $0$ | <strong><strong>0.3</strong></strong> | $0$ | $\mathbf{0.3}$ |
| $X=a_3$ | $0$ | $0$ | <strong><strong>0.2</strong></strong> | $\mathbf{0.2}$ |
| 列和 $= p_Y$ | $\mathbf{0.2}$ | $\mathbf{0.4}$ | $\mathbf{0.4}$ | 总和 $= 1.0$ |

  由表可直接看出：每行之和严格等于 $p_X$，每列之和严格等于 $p_Y$，黄色对角线之和 $\mathbb{P}(X=Y)=0.2+0.3+0.2=0.7$，红色非对角线之和 $\mathbb{P}(X\neq Y)=0.1+0.2=0.3= D_{\mathrm{TV}}(p_X\|p_Y)$！

<strong>第四步：严格验证两条核心性质（(i) 分歧概率精确为 $\alpha$；(ii) 边缘分布精确还原）</strong>

- <strong>验证 $\mathbb{P}(X\neq Y)=\alpha$</strong>：由于 $m(a)=\min\{p_X(a),p_Y(a)\}$，对任意动作 $a$，若 $p_X(a)\le p_Y(a)$ 则 $p_X(a)-m(a)=0$；若 $p_X(a)>p_Y(a)$ 则 $p_Y(a)-m(a)=0$。故恒有

$$
\big[p_X(a) - m(a)\big]\big[p_Y(a) - m(a)\big] = 0,   \forall a.
$$

  这表明两个剩余分布的支集<strong>完全互斥</strong>（不可能同时给同一个动作 $a$ 赋正概率），因此从剩余部分采出的 $X$ 与 $Y$ <strong>必然不同</strong>：$\mathbb{P}(X=Y \mid \text{剩余部分}) = 0$。于是该联合分布精确满足 $\mathbb{P}(X=Y) = 1-\alpha$ 与 $\mathbb{P}(X\neq Y) = \alpha$。
- <strong>验证边缘分布仍为 $p_X$ 与 $p_Y$</strong>：由全概率公式，对任意动作 $a$：

$$
\begin{aligned}
 \mathbb{P}(X=a)
        &= (1-\alpha)\,p_{\mathrm{common}}(a) + \alpha\,p_X^{\mathrm{res}}(a) \\
        &= (1-\alpha)\cdot\frac{m(a)}{1-\alpha} + \alpha\cdot\frac{p_X(a)-m(a)}{\alpha}
         = m(a) + p_X(a) - m(a) = p_X(a).
\end{aligned}
$$

  同理可得 $\mathbb{P}(Y=a) = p_Y(a)$。至此，最大耦合定理证毕！

:::

<strong>为什么最终必须取全状态最大全变差距离 $D_{\mathrm{TV}}^{\max}(\pi,  \tilde{\pi})$？</strong>
将上述最大耦合定理分别应用到每个固定状态 $s$ 上的动作分布 $\pi(\cdot|s)$ 与 $\tilde{\pi}(\cdot|s)$，只能得到逐状态等式 $\mathbb{P}(a\neq\tilde{a}\mid s) =  D_{\mathrm{TV}}\big(\pi(\cdot|s)\| \tilde{\pi}(\cdot|s)\big)$。然而 2.4 节的 $\alpha$-耦合定义（式 (9)）要求<strong>同一个常数 $\alpha$ 对所有状态 $s\in\mathcal{S}$ 同时成立</strong>。为此，论文定义两个策略在所有状态上的<strong>最大全变差距离</strong>与<strong>最大 KL 散度</strong>（原文式 7）：

$$
D_{\mathrm{TV}}^{\max}(\pi,  \tilde{\pi}) = \max_{s \in \mathcal{S}}  D_{\mathrm{TV}}\big(\pi(\cdot|s) \|  \tilde{\pi}(\cdot|s)\big),  
     D_{\mathrm{KL}}^{\max}(\pi,  \tilde{\pi}) = \max_{s \in \mathcal{S}}  D_{\mathrm{KL}}\big(\pi(\cdot|s) \|  \tilde{\pi}(\cdot|s)\big).
    \tag{原文 7}
$$

::: tex-amber 数值算例：具体数值计算：3 个状态 $\times$ 3 个动作，为什么必须取 $\max$？
假设环境共有 3 个状态 $\mathcal{S}=\{s_1, s_2, s_3\}$，每个状态下均有 3 个可选动作 $\mathcal{A}=\{a_1, a_2, a_3\}$。旧策略 $\pi$ 与新策略 $\tilde{\pi}$ 在三个状态下的动作概率分布及逐状态全变差距离计算如下：

| 状态 $s$ | 旧策略 $\pi(\cdot\mid s)$ | 新策略 $\tilde{\pi}(\cdot\mid s)$ | 绝对差之和 $\sum_a \mid \pi- \tilde{\pi}\mid$ | $D_{\mathrm{TV}}(\pi\Vert  \tilde{\pi})$ |
| :--- | :--- | :--- | :--- | :--- |
| $s_1$ | $(0.60,\, 0.30,\, 0.10)$ | $(0.50,\, 0.40,\, 0.10)$ | $0.10+0.10+0.00 = 0.20$ | $\frac{1}{2}\times 0.20 = \mathbf{0.10}$ |
| $s_2$ | $(0.50,\, 0.30,\, 0.20)$ | $(0.20,\, 0.40,\, 0.40)$ | $0.30+0.10+0.20 = 0.60$ | $\frac{1}{2}\times 0.60 =$ <strong><strong>0.30</strong></strong> |
| $s_3$ | $(0.20,\, 0.50,\, 0.30)$ | $(0.25,\, 0.45,\, 0.30)$ | $0.05+0.05+0.00 = 0.10$ | $\frac{1}{2}\times 0.10 = \mathbf{0.05}$ |

由最大耦合定理，我们在三个状态上能做到的<strong>最小分歧概率</strong>分别为：

$$
\mathbb{P}(a\neq\tilde{a}\mid s_1) = 0.10,  
     \mathbb{P}(a\neq\tilde{a}\mid s_2) = 0.30,  
     \mathbb{P}(a\neq\tilde{a}\mid s_3) = 0.05.
$$

现在核对 2.4 节的 $\alpha$-耦合定义（要求<strong>同一个</strong> $\alpha$ 对所有状态 $s$ 均满足 $\mathbb{P}(a\neq\tilde{a}\mid s)\le\alpha$）：

- 若取平均值 $\alpha = \frac{0.10+0.30+0.05}{3} = 0.15$（或只取 $s_1$ 的 $0.10$），则在状态 $s_2$ 处有 $\mathbb{P}(a\neq\tilde{a}\mid s_2) = 0.30 > 0.15$，<strong>直接违背 $\alpha$-耦合条件</strong>，后续 2.4 节的不等式链全部失效；
- 只有取所有状态中的<strong>最大值</strong>（即上表黄色高亮项）：

$$
\alpha =  D_{\mathrm{TV}}^{\max}(\pi,  \tilde{\pi}) = \max\{0.10,\; \mathbf{0.30},\; 0.05\} = \mathbf{0.30},
$$

  才能对三个状态<strong>同时成立</strong>：$0.10 \le 0.30$、$0.30 \le 0.30$、$0.05 \le 0.30$，从而严格保证 $(\pi,  \tilde{\pi})$ 构成 $\alpha$-耦合！

:::

直接将 $\alpha =  D_{\mathrm{TV}}^{\max}( \pi_{\mathrm{old}},  \pi_{\mathrm{new}})$ 代入 2.4 节已证得的 $\alpha$-耦合改进下界式 (12)，便立刻完成论文核心定理的证明：

::: tex-theorem 定理（原文 Theorem 1，一般随机策略的单调改进下界）
令 $\alpha =  D_{\mathrm{TV}}^{\max}( \pi_{\mathrm{old}},  \pi_{\mathrm{new}})$，定义最大绝对优势 $\epsilon = \max_{s,a} |A_{\pi_{\mathrm{old}}}(s,a)|$，则对任意两个一般随机策略 $\pi_{\mathrm{old}},  \pi_{\mathrm{new}}$，有：

$$
\eta( \pi_{\mathrm{new}}) \ge L_{\pi_{\mathrm{old}}}( \pi_{\mathrm{new}}) - \frac{4\epsilon\gamma}{(1-\gamma)^2} \alpha^2.
    \tag{原文 8}
$$
:::

::: tex-amber 为什么误差是二阶小量 $O(\alpha^2)$？（小王 vs. 老王路口分叉图解）
<strong>问题背景</strong>：假设<strong>老王</strong>（旧策略 $\pi$）和<strong>小王</strong>（新策略 $\tilde{\pi}$）同时从起点 <strong>A 路口</strong>出发去走迷宫赚赏金，每到一个路口都要选一个方向走。现在我们要评估“新策略小王”在第 $t$ 步能带来的平均优势收益，把真实目标和代理目标在第 $t$ 步要算的式子并排放在一起：

$$
\text{真实目标第 } t \text{步：}\;  \mathbb{E}_{{s_t \sim  \tilde{\pi}}}\big[\,\bar{A}(s_t)\,\big],
     
    \text{代理目标第 } t \text{步：}\;  \mathbb{E}_{{s_t \sim \pi}}\big[\,\bar{A}(s_t)\,\big].
$$

注意两式的异同：<strong>括号里一模一样</strong>，都是 $\bar{A}(s_t)= \mathbb{E}_{\tilde{a}\sim \tilde{\pi}(\cdot|s_t)}[A_\pi(s_t,\tilde{a})]$（即在当前路口 $s_t$ 上，让<strong>新策略小王</strong>选动作带来的平均优势）；<strong>唯一不同只在下标</strong>——真实目标看小王站在哪（$s_t\sim \tilde{\pi}$），代理目标看老王站在哪（$s_t\sim\pi$）。

假设从 $t=0$ 到 $t=1$，小王和老王每一步都选得一模一样（前 2 步未分歧，$n_2=0$），直到 $t=2$ 在 <strong>C 路口</strong>小王才首次产生动作分歧（老王往左、小王往右，多赚 $+10$ 元，即 $\bar{A}(\text{C})=+10$）。整条轨迹的演进与误差产生时机如下图所示：

![小王 vs. 老王路口分叉与二阶误差产生时机示意图](/images/reading-notes/trpo/fig05_fork.png)

结合图示可以明确以下三个要点：

- <strong>为什么 $t=2$（首次分歧）没有误差？</strong>因为到达 $t=2$ 时两人同站 C 路口，真实目标算 $\bar{A}(\text{C})=+10$，代理目标也算 $\bar{A}(\text{C})=+10$，两项相减严格为 $0$——小王首次动作分歧带来的 $+10$ 元收益，已经被代理目标准确地计入了（对应 2.4 节 $n_t=0$ 项精确抵消）。
- <strong>首次动作分歧带来的状态轨迹偏移体现在哪一步？</strong>状态轨迹偏移发生在下一步 $t=3$：小王走到 D 路口、老王走到 E 路口（$n_3=1>0$，该状态偏移事件发生的概率本身为 $O(\alpha)$）。即便状态偏移，在 $t=3$ 步要想让 $\bar{A}(\text{D}) - \bar{A}(\text{E}) \neq 0$，小王还必须在当前路口<strong>再次与老王选出不同动作</strong>（由单步界 $|\bar{A}(s)|\le 2\alpha\epsilon$，单步平均优势差本身也为 $O(\alpha)$）。两重小概率相乘，总误差严格为 $O(\alpha)\times O(\alpha) = O(\alpha^2)$！
- <strong>深度追问：如果分叉后（如 $t+1$ 步分别落到不同状态 $\tilde{s}_{t+1}$ 与 $s_{t+1}$），两策略在该步动作分布完全相同，既然所处状态与后续转移不同，为什么这一步依然没有误差？</strong>
  一方面，从数学上看，若在分叉后的状态上不再分歧（$\tilde{\pi}(\cdot|s)=\pi(\cdot|s)$），由式 (5)（当前策略下期望优势恒为零）立得：

$$
\bar{A}(\tilde{s}_{t+1}) =  \mathbb{E}_{a\sim\pi(\cdot|\tilde{s}_{t+1})}[A_\pi(\tilde{s}_{t+1}, a)] = 0,
         
        \bar{A}(s_{t+1}) =  \mathbb{E}_{a\sim\pi(\cdot|s_{t+1})}[A_\pi(s_{t+1}, a)] = 0,
$$

  故该步误差 $\bar{A}(\tilde{s}_{t+1}) - \bar{A}(s_{t+1}) = 0$。另一方面，<strong>分叉后未来全部状态转移与收益的差价去哪了？</strong>其实早在第 $t$ 步首次分歧的优势函数

$$
A_\pi(s_t, \tilde{a}_t) = Q_\pi(s_t, \tilde{a}_t) - V_\pi(s_t)
$$

  里就已经一次性全算进去了：$Q_\pi(s_t, \tilde{a}_t)$ 本身的定义就是“在 $s_t$ 采取 $\tilde{a}_t$ 进入 $\tilde{s}_{t+1}$，<strong>并从此永远按旧策略 $\pi$ 走下去</strong>的全部未来期望总回报”，而 $V_\pi(s_t)$ 是“按旧策略 $\pi$ 进入 $s_{t+1}$ 并永远按 $\pi$ 走下去”的未来总回报。两者之差已 $100\%$ 打包了后续按 $\pi$ 行走的全部状态转移差价！因此，只要从 $t+1$ 起新策略不再“二次分歧”，后续步骤便严格遵循 $Q_\pi$ 预设的剧本、误差恒为 $0$；唯有在分叉后的状态上<strong>再次偏离 $\pi$</strong> 打破原剧本，才会产生 $O(\alpha)$ 的单步偏差，从而形成 $O(\alpha^2)$ 的二阶总误差。

:::

### 3.2 从全变差距离到 KL 散度下界（原文式 9）

Theorem 1（原文式 8）已经给出了基于最大全变差距离 $D_{\mathrm{TV}}^{\max}$ 的严格下界，但 TRPO 论文进一步将其改写为基于 <strong>KL 散度</strong> 的下界。为什么要做这一步替换？主要基于两大原因：

1. <strong>可微性与二阶光滑性</strong>：全变差距离 $D_{\mathrm{TV}}(p\|q) = \frac{1}{2}\sum_a |p(a)-q(a)|$ 含有绝对值符号，在 $p=q$（即当前策略 $\theta= \theta_{\mathrm{old}}$ 处）<strong>不可微</strong>，既难以直接求导，也无法做二阶泰勒展开；而 KL 散度在 $\theta= \theta_{\mathrm{old}}$ 处二阶连续可微，其二阶海森矩阵恰好就是半正定的 <strong>Fisher 信息矩阵</strong>（这是第 6 节共轭梯度高效求解的基石）。
2. <strong>解析闭式计算友好</strong>：对于强化学习中最常用的连续高斯策略 $\mathcal{N}(\mu_\theta, \Sigma_\theta)$ 等参数化分布，全变差距离通常没有简单的解析表达式，而 KL 散度拥有简洁的闭式公式，极易结合样本估计与自动微分。

::: math-toolbox 数学工具箱：KL 散度（Kullback-Leibler Divergence）与 Pinsker 不等式

1. <strong>KL 散度的定义</strong>：对同一离散动作空间上的两个概率分布 $p$ 与 $q$（连续情形将 $\sum$ 换为积分 $\int$），定义 $p$ 相对 $q$ 的 KL 散度（相对熵）为：

$$
D_{\mathrm{KL}}(p \| q) = \sum_a p(a)\log\frac{p(a)}{q(a)} =  \mathbb{E}_{a\sim p}\left[\log\frac{p(a)}{q(a)}\right] \ge 0.
$$

  其中等号成立当且仅当 $p \equiv q$。注意 KL 散度<strong>不满足对称性</strong>（一般有 $D_{\mathrm{KL}}(p\|q)\neq  D_{\mathrm{KL}}(q\|p)$），例如沿用 $\pi=(0.6,0.4)$ 与 $\tilde{\pi}=(0.7,0.3)$（取自然对数 $\ln$）：

$$
\begin{aligned}
 D_{\mathrm{KL}}(\pi \|  \tilde{\pi}) &= 0.6\ln\frac{0.6}{0.7} + 0.4\ln\frac{0.4}{0.3} \approx 0.0226, \\
         D_{\mathrm{KL}}( \tilde{\pi} \| \pi) &= 0.7\ln\frac{0.7}{0.6} + 0.3\ln\frac{0.3}{0.4} \approx 0.0216 \neq  D_{\mathrm{KL}}(\pi\| \tilde{\pi}).
\end{aligned}
$$

2. <strong>Pinsker 不等式</strong>：沟通全变差距离与 KL 散度的经典桥梁（Pollard, 2000）：

$$
D_{\mathrm{TV}}(p \| q)^2 \le \frac{1}{2} D_{\mathrm{KL}}(p \| q) \le  D_{\mathrm{KL}}(p \| q).
$$

  以上例验算：$D_{\mathrm{TV}}(\pi\| \tilde{\pi})^2 = 0.1^2 = 0.01 \le \frac{1}{2} D_{\mathrm{KL}}(\pi\| \tilde{\pi}) \approx 0.0113 \le  D_{\mathrm{KL}}(\pi\| \tilde{\pi}) \approx 0.0226$。（论文式 9 直接采用了更简洁的右侧形式 $D_{\mathrm{TV}}(p\|q)^2 \le  D_{\mathrm{KL}}(p\|q)$。）

:::

::: math-deriv 深度解析：KL 散度中 $\log$ 的信息论起源、编码长度含义与四大数学优势
<strong>一、为什么必然出现 $\log$？——“编码长度”的严格含义与香农公理</strong>

在信息论中，“事件 $a$ 的<strong>编码长度</strong>”指的是：用二进制 $0/1$ 串为所有可能结果设计一套<strong>唯一可译（无歧义）</strong>的编码方案时，表示事件 $a$ 需要消耗多少个比特（bit）。

- <strong>等概率情形</strong>：若随机变量有 $N$ 种等概率结果（每种概率 $p = \frac{1}{N}$），用长度均为 $L$ 比特的二进制串最多能区分 $2^L$ 种结果。为唯一标识这 $N$ 种结果，必须满足 $2^L = N = \frac{1}{p}$，解得每个结果所需编码长度为

$$
L = \log_2 N = \log_2\frac{1}{p} = -\log_2 p.
$$

  例如 $N=8$ 种等概率动作（$p=\frac{1}{8}$），恰好需要 $-\log_2(\frac{1}{8}) = 3$ 比特（<code>000</code> 至 <code>111</code>）。
- <strong>一般非均匀概率情形</strong>：当不同动作的概率 $p(a)$ 不相等时，为了缩短<strong>平均</strong>编码长度，应当给高频事件分配短码、给低频事件分配长码。由信息论中的 <strong>Kraft 不等式</strong>（任意前缀无歧义二进制码的码长 $L(a)$ 必满足 $\sum_a 2^{-L(a)} \le 1$）与香农信源编码定理可知，使平均码长最小的<strong>理论最优码长</strong>恰好满足 $2^{-L^*(a)} = p(a)$，即

$$
L^*(a) = -\log_2 p(a).
$$

- <strong>从香农三条公理看 $\log$ 的唯一性</strong>：更一般地，香农（Shannon, 1948）从公理化角度规定，衡量概率为 $p$ 的事件所含信息量（自信息）的函数 $I(p)$ 必须满足：(i) <strong>单调性与零点</strong>（概率越小越意外，信息量越大；必然事件 $p=1$ 不含新信息，故 $I(1)=0$）；(ii) <strong>连续性</strong>（$I(p)$ 在 $(0,1]$ 上连续）；(iii) <strong>独立事件可加性</strong>（两个独立事件同时发生，联合概率相乘为 $p_1 p_2$，总信息量应为各自之和：$I(p_1 p_2) = I(p_1) + I(p_2)$）。在连续单调递减函数中，唯一满足柯西函数方程 $f(xy)=f(x)+f(y)$ 的函数族就是<strong>对数函数</strong>，因此自信息必然唯一取形式 $I(a) = -\log p(a)$（取 $\log_2$ 单位为 bit，取自然对数 $\ln$ 单位为 nat，两者仅差常数因子 $\ln 2$）。

<strong>二、从信息熵与交叉熵严格推出 KL 散度</strong>

- <strong>信息熵（Entropy）</strong>：真实分布为 $p$ 且使用其最优码长 $-\log p(a)$ 编码时，所能达到的<strong>最小平均编码长度</strong>：

$$
H(p) =  \mathbb{E}_{a\sim p}\big[-\log p(a)\big] = -\sum_a p(a)\log p(a).
$$

- <strong>交叉熵（Cross-Entropy）</strong>：事件实际仍按真实分布 $p$ 出现，但我们却误按另一个分布 $q$ 的最优码长 $-\log q(a)$ 来编码，此时付出的<strong>实际平均编码长度</strong>：

$$
H(p, q) =  \mathbb{E}_{a\sim p}\big[-\log q(a)\big] = -\sum_a p(a)\log q(a).
$$

- <strong>KL 散度（相对熵）</strong>：错用近似分布 $q$ 替代真实分布 $p$ 所<strong>额外多付出的平均冗余编码长度</strong>，两式相减即严格推得 KL 散度公式：

$$
\begin{aligned}
 D_{\mathrm{KL}}(p \| q) &= H(p, q) - H(p)
        = \sum_a p(a)\Big[\big(-\log q(a)\big) - \big(-\log p(a)\big)\Big] \\
        &= \sum_a p(a)\log\frac{p(a)}{q(a)}
        =  \mathbb{E}_{a\sim p}\left[\log\frac{p(a)}{q(a)}\right].
\end{aligned}
$$

<strong>三、引入 $\log$ 带来的四大核心数学优势（附推导）</strong>

1. <strong>非负性与唯一零点（Gibbs 不等式证明）</strong>：利用初等不等式 $\ln x \le x - 1$（当且仅当 $x=1$ 取等号），令 $x=\frac{q(a)}{p(a)}$（对 $p(a)>0$ 求和）：

$$
\begin{aligned}
- D_{\mathrm{KL}}(p\|q) &= \sum_a p(a)\ln\frac{q(a)}{p(a)}
        \le \sum_a p(a)\left(\frac{q(a)}{p(a)} - 1\right) \\
        &= \sum_a q(a) - \sum_a p(a) = 1 - 1 = 0.
\end{aligned}
$$

  两边同乘 $-1$ 立得 $D_{\mathrm{KL}}(p\|q) \ge 0$，且等号成立当且仅当 $q\equiv p$（在编码意义上即：任何错误编码方案的平均码长都不可能短于最优码长 $H(p)$）。
2. <strong>独立联合分布的可加性（化乘为加）</strong>：若两分布均可分解为独立乘积 $p(x,y)=p_1(x)p_2(y),\; q(x,y)=q_1(x)q_2(y)$，由 $\log(uv)=\log u+\log v$ 直接推得：

$$
\begin{aligned}
 D_{\mathrm{KL}}(p_1 p_2 \| q_1 q_2)
        &= \sum_{x,y} p_1(x)p_2(y)\left(\log\frac{p_1(x)}{q_1(x)} + \log\frac{p_2(y)}{q_2(y)}\right) \\
        &= \sum_x p_1(x)\log\frac{p_1(x)}{q_1(x)}\underbrace{\sum_y p_2(y)}_{=\,1}
         + \underbrace{\sum_x p_1(x)}_{=\,1}\sum_y p_2(y)\log\frac{p_2(y)}{q_2(y)} \\
        &=  D_{\mathrm{KL}}(p_1\|q_1) +  D_{\mathrm{KL}}(p_2\|q_2).
\end{aligned}
$$

  这使高维连续控制中各独立动作维度的 KL 散度可直接按维相加。
3. <strong>二阶光滑性与 Fisher 信息矩阵</strong>：令 $f(\theta)= D_{\mathrm{KL}}(\pi_{\theta_0}\|\pi_\theta)$，在 $\theta=\theta_0$ 处：

$$
\begin{aligned}
\nabla_\theta f(\theta)\big|_{\theta=\theta_0}
        &= -\sum_a \pi_{\theta_0}(a|s)\,\frac{\nabla_\theta \pi_\theta(a|s)}{\pi_\theta(a|s)}\bigg|_{\theta=\theta_0} \\
        &= -\nabla_\theta\left(\sum_a \pi_\theta(a|s)\right)\bigg|_{\theta=\theta_0}
         = -\nabla_\theta(1) = \mathbf{0},
\end{aligned}
$$

  再求一次导即得半正定海森矩阵 $\nabla_\theta^2 f(\theta_0) =  \mathbb{E}_{a\sim\pi_{\theta_0}}[\nabla_\theta\log\pi_\theta \nabla_\theta\log\pi_\theta^\top] = F(\theta_0) \succeq 0$（Fisher 信息矩阵），这是第 6 节二阶信赖域展开的基石；而 TV 距离因含绝对值，在 $\theta=\theta_0$ 处甚至不可微。
4. <strong>指数族与高斯策略的闭式解析性</strong>：神经网络常用的 Softmax 分类策略与高斯策略均含 $\exp(\cdot)$ 结构，$\log$ 恰好将其“脱壳”化为多项式或二次型，避免数值积分并支持自动微分。

:::

<strong>数学上为什么可以直接取代而不破坏下界？</strong>
由 Pinsker 不等式对所有状态 $s \in \mathcal{S}$ 取最大值，立得：

$$
D_{\mathrm{TV}}^{\max}(\pi,  \tilde{\pi})^2 \le  D_{\mathrm{KL}}^{\max}(\pi,  \tilde{\pi}).
$$

在原文式 (8) 中，$\alpha^2 =  D_{\mathrm{TV}}^{\max}(\pi, \tilde{\pi})^2$ 出现在<strong>减号之后</strong>且系数 $C = \frac{4\epsilon\gamma}{(1-\gamma)^2} \ge 0$。用<strong>更大</strong>的 $D_{\mathrm{KL}}^{\max}(\pi, \tilde{\pi})$ 取代 $D_{\mathrm{TV}}^{\max}(\pi, \tilde{\pi})^2$，只会使不等式右侧变得更小（更保守），从而保证下界依然严格成立：

$$
\eta( \tilde{\pi}) \ge L_\pi( \tilde{\pi}) - C\, D_{\mathrm{TV}}^{\max}(\pi,  \tilde{\pi})^2 \ge L_\pi( \tilde{\pi}) - C\, D_{\mathrm{KL}}^{\max}(\pi,  \tilde{\pi}).
$$

由此正式得到 TRPO 最核心的 KL 散度单调改进下界（原文式 9）：

$$
\eta( \tilde{\pi}) \ge L_\pi( \tilde{\pi}) - C  D_{\mathrm{KL}}^{\max}(\pi,  \tilde{\pi}),
      \text{其中}  C = \frac{4\epsilon\gamma}{(1-\gamma)^2}.
    \tag{原文 9}
$$

### 3.3 理论上的单调策略迭代算法（Algorithm 1 与 MM 框架）

::: math-toolbox 数学工具箱：MM 算法（Minorization-Maximization）
若目标函数 $\eta(\pi)$ 难以直接优化，但在当前点 $\pi_i$ 处能构造一个下界代理函数 $M_i(\pi)$，满足：
(i) <strong>处处下界（Minorize）</strong>：$\forall \pi,\; \eta(\pi) \ge M_i(\pi)$；
(ii) <strong>当前点相切（Tangent）</strong>：$\eta(\pi_i) = M_i(\pi_i)$。
则令 $\pi_{i+1} =  \operatorname*{arg\,max}_\pi M_i(\pi)$ 必然保证真实目标单调不减：$\eta(\pi_{i+1}) \ge M_i(\pi_{i+1}) \ge M_i(\pi_i) = \eta(\pi_i)$。著名的 EM 算法也是 MM 算法的特例。
:::

基于原文式 (9)，定义在第 $i$ 步迭代时的代理下界函数：

$$
M_i(\pi) = L_{\pi_i}(\pi) - C  D_{\mathrm{KL}}^{\max}(\pi_i, \pi).
$$

在每次迭代中令 $\pi_{i+1} =  \operatorname*{arg\,max}_\pi M_i(\pi)$（即原文 Algorithm 1），便严格满足如下单调改进不等式（原文式 10）：

$$
\eta(\pi_{i+1}) - \eta(\pi_i) \ge M_i(\pi_{i+1}) - M_i(\pi_i) \ge 0.
    \tag{原文 10}
$$

由此，Algorithm 1 严格保证期望回报单调不减：$\eta(\pi_0) \le \eta(\pi_1) \le \eta(\pi_2) \le \cdots$。

::: math-deriv 原文式 (10) 单调不减性质的逐步推导
<strong>第一步：验证处处下界条件（Minorize）</strong>

将原文式 (9) 直接应用于旧策略 $\pi_i$ 与任意候选策略 $\pi$，可得：

$$
\eta(\pi) \ge L_{\pi_i}(\pi) - C D_{\mathrm{KL}}^{\max}(\pi_i, \pi) = M_i(\pi),   \forall \pi.
$$

特别地，代入第 $i+1$ 步更新得到的新策略 $\pi = \pi_{i+1}$，立得：

$$
\eta(\pi_{i+1}) \ge M_i(\pi_{i+1}).
    \tag{1}
$$

<strong>第二步：验证当前点精确相等条件（Tangent）</strong>

将当前策略 $\pi = \pi_i$ 代入 $M_i(\pi)$ 的定义，分别计算两项：

- <strong>代理目标项</strong>：由式 (5) 知 $\sum_a \pi_i(a|s) A_{\pi_i}(s,a) = 0$，故

$$
L_{\pi_i}(\pi_i) = \eta(\pi_i) + \sum_s \rho_{\pi_i}(s)\underbrace{\sum_a \pi_i(a|s) A_{\pi_i}(s,a)}_{=\,0} = \eta(\pi_i).
$$

- <strong>KL 惩罚项</strong>：对任意状态 $s$，有 $D_{\mathrm{KL}}\big(\pi_i(\cdot|s)\|\pi_i(\cdot|s)\big) = \sum_a \pi_i(a|s)\log\frac{\pi_i(a|s)}{\pi_i(a|s)} = \sum_a \pi_i(a|s)\log 1 = 0$，因此全状态最大值 $D_{\mathrm{KL}}^{\max}(\pi_i, \pi_i) = 0$。

两项合并即得当前点处精确相切：

$$
M_i(\pi_i) = L_{\pi_i}(\pi_i) - C \cdot 0 = \eta(\pi_i).
    \tag{2}
$$

<strong>第三步：结合最大化更新规则，证得单调不减</strong>

因为 Algorithm 1 令 $\pi_{i+1} =  \operatorname*{arg\,max}_\pi M_i(\pi)$，而当前策略 $\pi_i$ 本身也在可行策略集合中，所以全局最大值必然不小于当前点处的取值：

$$
M_i(\pi_{i+1}) \ge M_i(\pi_i)
    \;\Longleftrightarrow\;
    M_i(\pi_{i+1}) - M_i(\pi_i) \ge 0.
    \tag{3}
$$

将式 (1) 两边同时减去等式 (2) 的对应两边（即 $\eta(\pi_{i+1}) - \eta(\pi_i) \ge M_i(\pi_{i+1}) - M_i(\pi_i)$），再衔接式 (3)，即证得原文式 (10)：

$$
\boxed{\eta(\pi_{i+1}) - \eta(\pi_i) \ge M_i(\pi_{i+1}) - M_i(\pi_i) \ge 0.
    }
$$

由此可得 $\eta(\pi_{i+1}) \ge \eta(\pi_i)$；对 $i=0,1,2,\dots$ 依次递推，即有 $\eta(\pi_0) \le \eta(\pi_1) \le \eta(\pi_2) \le \cdots$。不仅如此，上式还说明：<strong>代理下界 $M_i$ 每次提升的幅度，直接构成了真实性能增幅的兜底下界</strong>。
:::

::: tex-amber 从第 3 节跨向第 4–7 节的三个实际问题
尽管 Algorithm 1 在理论上无懈可击，但在实际工程中完全<strong>无法直接运行</strong>，原因在于三个巨大障碍：

1. <strong>步长陷阱</strong>：理论惩罚系数 $C = \frac{4\epsilon\gamma}{(1-\gamma)^2}$ 极大，直接优化 $M_i$ 几乎原地踏步（$\Rightarrow$ 第 4 节解决）；
2. <strong>无穷/海量状态与未知转移</strong>：$D_{\mathrm{KL}}^{\max}$ 需要在所有状态上取最大值，且 $L_\pi$ 中的期望与 $A_\pi$ 无法解析计算（$\Rightarrow$ 第 4、5 节解决）；
3. <strong>高维非线性优化难题</strong>：当 $\pi_\theta$ 是拥有数万参数的深度神经网络时，如何高效求解带 KL 约束的优化问题（$\Rightarrow$ 第 6 节解决）？

下面进入本文的<strong>核心重点——第 4 至第 7 节</strong>！
:::

## 4. 参数化策略的优化（Optimization of Parameterized Policies）

从本节开始，我们正式离开“理想化的全状态表格世界”，迈入 TRPO 走向实用算法的第一大步：如何将第 3 节中面向任意策略函数 $\pi$、且假设能在所有状态上精确计算的理论下界，转化为面向<strong>参数化策略 $\pi_\theta(a|s)$</strong>（例如深度神经网络）的可解优化问题。

### 4.1 将惩罚项 $C$ 改写为信赖域约束——摆脱保守步长与奖励量纲（式 11）

::: math-toolbox 数学工具箱：参数化策略的记号重载与信赖域思想

1. <strong>参数化概率分布与记号重载（Notation Overloading）</strong>：
  在连续或大规模状态空间中，策略不再是一张查找表，而是由实向量 $\theta \in  \mathbb{R}^d$ 决定的可微函数 $\pi_\theta(a|s)$（例如用神经网络输出高斯分布的均值或离散动作的 Softmax 概率）。为书写简洁，论文将策略函数空间上的泛函重载为参数空间 $\mathbb{R}^d$ 上的普通多元函数：

$$
\eta(\theta) := \eta(\pi_\theta),  
        L_{\theta}(\tilde{\theta}) := L_{\pi_\theta}(\pi_{\tilde{\theta}}),  
         D_{\mathrm{KL}}(\theta \| \tilde{\theta}) :=  D_{\mathrm{KL}}(\pi_\theta \| \pi_{\tilde{\theta}}).
$$

  记 $\theta_{\mathrm{old}}$ 为当前待改进的旧策略参数。
2. <strong>信赖域方法（Trust Region Method）</strong>：
  数值优化中的经典策略：当我们用一个局部近似模型 $L_{\theta_{\mathrm{old}}}(\theta)$ 替代复杂的真实目标 $\eta(\theta)$ 时，该近似模型只在当前点 $\theta_{\mathrm{old}}$ 附近的某个“可信区域（Trust Region）”内可靠。因此，我们不直接无限制地最大化近似模型，而是在信赖域 $\{\theta : D( \theta_{\mathrm{old}}, \theta) \le \delta\}$ 内寻找最优点。

:::

将第 3 节的理论下界（原文式 9）改写为参数 $\theta$ 的形式，我们有：

$$
\eta(\theta) \ge L_{\theta_{\mathrm{old}}}(\theta) - C  D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}}, \theta),  
    C = \frac{4\epsilon\gamma}{(1-\gamma)^2}, \tag{14}
$$

且在 $\theta =  \theta_{\mathrm{old}}$ 处严格取等号。基于这一单调改进下界，在参数空间中控制策略更新幅度有两种经典优化写法：

- <strong>写法 A（无约束惩罚问题）</strong>：直接把 KL 散度乘上惩罚系数 $C$ 放进目标函数：

$$
\max_{\theta} \Big[ L_{\theta_{\mathrm{old}}}(\theta) - C  D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}}, \theta) \Big]. \tag{15}
$$

- <strong>写法 B（硬信赖域约束问题，原文式 11）</strong>：不在目标函数中扣分，而是直接给策略变化划定一个允许范围（信赖域半径 $\delta > 0$）：

$$
\begin{aligned}
            \max_{\theta}   & L_{\theta_{\mathrm{old}}}(\theta) \\
            \text{subject to}   &  D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}}, \theta) \le \delta.
        \end{aligned}
        \tag{原文 11}
$$

::: tex-amber 等价关系直观对比：惩罚形式（写法 A）与硬约束形式（写法 B）
假设你是跑高速送货的司机，车速 $v \ge 0$ 对应策略的更新步幅：开得越快送单收益越高（近似线性增长 $f(v)=10v$），而风阻带来的额外能耗随车速<strong>平方增长</strong>（$g(v)=\frac{1}{2}v^2$，恰好对应 KL 散度在 $\theta_{\mathrm{old}}$ 附近的二次增长特性）。交警或车队希望把车速精准控制在 $100\text{km/h}$，有两种机制：

- <strong>写法 A（软惩罚形式（按惩罚系数 $C$ 扣减））</strong>：不设硬性上限，但每消耗 1 单位能耗收取 $C$ 元费用，司机最大化净收益 $10v - \frac{C}{2}v^2$。令导数 $10 - Cv = 0$ 得最优车速 $v^* = \frac{10}{C}$——只要油价恰好定为 $C = 0.1$，司机会主动停在 $100\text{km/h}$。但一旦旺季运费暴涨 $10$ 倍（$f(v)=100v$），原油价 $C=0.1$ 会随即失效，司机将猛飙到 $1000\text{km/h}$ 酿成事故！
- <strong>写法 B（硬约束形式（直接限制上限））</strong>：直接规定能耗上限 $g(v)\le\delta$（等价于限速 $v \le 100\text{km/h}$）。为了多赚钱，司机会加速到刚好贴着 $100\text{km/h}$ 停下；且<strong>无论运费涨跌 $10$ 倍还是 $100$ 倍，限速牌始终稳健有效</strong>！

:::

既然两种写法都能控制步长，TRPO 为什么放弃理论推导直接给出的惩罚写法 A，转而采用约束写法 B？先看理论惩罚系数 $C$ 的实际量级：

::: tex-amber 数值直觉：理论常数 $C$ 到底有多“保守”？
在常见的深度强化学习任务（如 MuJoCo 机器人控制或 Atari 游戏）中，折扣因子通常取 $\gamma = 0.99$，最大绝对优势值 $\epsilon = \max_{s,a}|A_{\theta_{\mathrm{old}}}(s,a)|$ 往往在 $10 \sim 100$ 量级。代入 $C$ 的表达式算一下：

$$
C = \frac{4\epsilon\gamma}{(1-\gamma)^2}
    \approx \frac{4 \times 10 \times 0.99}{(0.01)^2}
    \approx 3.96 \times 10^5   (\text{近四十万！})
$$

为什么会这么大？因为我们在证明 Theorem 1 时多次做了最坏情况放大（Worst-Case Bounding）：对所有状态和动作取 $\max_{s,a}|A|$、对所有状态取 $\max_s  D_{\mathrm{TV}}$、再用 Pinsker 不等式放大。如果真的把 $C \approx 4\times 10^5$ 放进目标函数 (15)，KL 惩罚项的权重将完全压倒代理收益项 $L_{\theta_{\mathrm{old}}}(\theta)$，导致每一步参数只能移动微不足道的距离，训练几乎完全停滞！
:::

既然不能照搬理论的 $C$，一个自然想法是“把 $C$ 当作超参数手动调小一点”。但论文指出，由于<strong>惩罚系数 $C$ 带有奖励量纲</strong>，不仅在不同任务间毫无泛化性，甚至在同一个任务的训练过程中也必须不停重调：

::: tex-amber 数值算例：为什么手动调小 $C$ 也没有泛化性？（跨任务与训练前后的尺度灾难）
在惩罚写法 A（$\max_\theta [L_{\theta_{\mathrm{old}}}(\theta) - C  D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}},\theta)]$）中，为了把单步更新控制在安全范围 $D_{\mathrm{KL}} \approx 0.01$，惩罚项 $C\cdot D_{\mathrm{KL}}$ 必须与代理收益项 $L_{\theta_{\mathrm{old}}}$ 处于同一量级：

- <strong>跨任务完全无法通用</strong>：假设在<strong>任务 1（平衡车 CartPole）</strong>中，单步奖励为 $+1$，$L_{\theta_{\mathrm{old}}}$ 的典型增益约 $0.5$。我们反复调参找到合适的 $C = 50$，此时在 $D_{\mathrm{KL}} = 0.01$ 处惩罚项 $50 \times 0.01 = 0.5$，恰好与收益项平衡。现在把同一个 $C=50$ 搬到<strong>任务 2（高分 Atari 射击游戏）</strong>，单步奖励高达 $+1000$，$L_{\theta_{\mathrm{old}}}$ 增益放大 $1000$ 倍变成 $500$：若仍用 $C=50$，惩罚项要等到 $D_{\mathrm{KL}} = 10$（策略已面目全非！）才能拦住收益项，一步更新直接崩盘；反之若把 $C$ 改成 $50{,}000$ 拿回任务 1，又会完全锁死训练。
- <strong>同一任务内部也必须不断改大小</strong>：即便只训练一个机器人走路任务，<strong>训练前期</strong>机器人刚走两步就摔倒，优势函数幅度 $|A|\approx 1$；到了<strong>训练后期</strong>机器人能稳走数百步，累积回报与优势幅度涨到 $|A|\approx 100$（量级放大 $100$ 倍！）。前期刚合适的 $C$ 到后期会严重欠约束、引发已学步态突然崩溃；后期合适的 $C$ 放在前期又会寸步难行，导致训练全程都得不停手动调整 $C$。

<strong>对比硬约束 $\delta$ 的无量纲泛化性</strong>：改用约束写法 B（$D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}},\theta)\le\delta$）后，约束条件<strong>只度量新旧策略概率分布变了多少，与奖励是 $+1$ 还是 $+1000$ 完全无关</strong>！因此一个统一的 $\delta=0.01$ 就能不改参数地适用于各类任务与整个训练周期。
:::

因此，TRPO 在参数化策略优化中迈出的<strong>第一步关键转化</strong>，就是放弃惩罚写法 A，转为求解<strong>信赖域约束写法 B（原文式 (11)）</strong>——论文第 8 节的所有机器人与 Atari 实验中几乎无需调参，统一取 $\delta = 0.01$ 即可稳定收敛！

::: math-deriv 数学深究：带约束的优化问题究竟怎么求解？（拉格朗日乘子法与 KKT 条件）
关于约束优化的一个基本问题是：<strong>为何不能直接令目标函数梯度为零求解极值，而必须引入拉格朗日乘子 $\lambda$ 构造拉格朗日函数 $\mathcal{L}(\theta,\lambda)$ 去求导？又为什么惩罚写法 A 和约束写法 B 在数学上是等价的？</strong>下面从纯微积分与几何的底层逻辑完整走一遍推导。

<strong>一、为什么不能直接对原函数 $f(\theta)$ 令梯度为零？</strong>

设我们要在约束 $g(\theta)=\delta$（好比画在山坡上的一圈围栏）下，寻找海拔高度 $f(\theta)$ 的最高点 $\theta^*$（如下图所示）：

1. <strong>无约束极值法则失效</strong>：在无约束优化中，最高点处所有方向的坡度均为 $0$（$\nabla f(\theta^*)=\mathbf{0}$）。但在约束问题中，真正的山顶 $\theta_{\mathrm{peak}}$ 往往落在围栏外面，围栏上的最高点 $\theta^*$ 依然处于<strong>半山腰的斜坡上</strong>——它的梯度 $\nabla f(\theta^*)\neq \mathbf{0}$！直接令 $\nabla f(\theta)=\mathbf{0}$ 算出的点根本不在围栏上。
2. <strong>沿边界的“受限方向导数”必为零</strong>：虽然在 $\theta^*$ 处山坡整体还在往上倾斜，但只要被迫沿着围栏走，沿围栏任意切向量 $\mathbf{v}$ 做微小移动时，高度变化率必为 $0$（否则朝高处挪一小步就能找到更高的点）：

$$
\nabla f(\theta^*)^\top \mathbf{v} = 0,   \forall\,\mathbf{v} \in \text{围栏在 }\theta^*\text{处的切空间}.
        \tag{1}
$$

![约束优化可行域边界与拉格朗日乘子几何示意图](/images/reading-notes/trpo/fig06_kkt.png)

<strong>二、三步推导拉格朗日函数 $\mathcal{L}(\theta,\lambda)$ 的由来</strong>

1. <strong>刻画合法切向量 $\mathbf{v}$ 的方程</strong>：设沿围栏的光滑曲线 $\theta(t)$ 经过最优点 $\theta(0)=\theta^*$，切向量为 $\mathbf{v}=\theta'(0)$。因曲线始终留在围栏上，恒有 $g(\theta(t))\equiv\delta$。两边在 $t=0$ 处用链式法则求导：

$$
\frac{d}{dt}g(\theta(t))\bigg|_{t=0} = \nabla g(\theta^*)^\top \theta'(0) = \nabla g(\theta^*)^\top \mathbf{v} = 0.
        \tag{2}
$$

  这表明：<strong>围栏的梯度（外法向量）$\nabla g(\theta^*)$ 与所有切向量 $\mathbf{v}$ 垂直（正交）</strong>。
2. <strong>由正交补空间唯一性推出梯度共线</strong>：对照式 (1) 与式 (2)，任何合法切向量 $\mathbf{v}$ 只要满足 $\mathbf{v}\perp\nabla g(\theta^*)$，就必然同时满足 $\mathbf{v}\perp\nabla f(\theta^*)$。在线性代数中，同一点处垂直于整个切超平面的<strong>法线方向是一维的（唯一一条直线）</strong>，因此 $\nabla f(\theta^*)$ 与 $\nabla g(\theta^*)$ 必然共线（线性相关），即存在标量倍数 $\lambda$ 使得：

$$
\nabla f(\theta^*) = \lambda\,\nabla g(\theta^*)
        \;\Longleftrightarrow\;
        \nabla f(\theta^*) - \lambda\,\nabla g(\theta^*) = \mathbf{0}.
        \tag{3}
$$

3. <strong>“逆向工程”拼装拉格朗日函数</strong>：将共线条件 (3) 与边界条件 $g(\theta^*)-\delta=0$ 合并，数学家通过巧妙的形式封装，把 $\lambda$ 也视作自变量，定义<strong>拉格朗日函数</strong>：

$$
\mathcal{L}(\theta, \lambda) := f(\theta) - \lambda\big(g(\theta) - \delta\big).
$$

  直接对 $\mathcal{L}(\theta,\lambda)$ 的全部变量求偏导并令其为零：

$$
\begin{cases}
            \nabla_\theta \mathcal{L}(\theta, \lambda) = \nabla_\theta f(\theta) - \lambda\nabla_\theta g(\theta) = \mathbf{0}, \\[3pt]
            \dfrac{\partial \mathcal{L}(\theta, \lambda)}{\partial \lambda} = -\big(g(\theta) - \delta\big) = 0.
        \end{cases}
$$

  它导出的方程组与上述“梯度共线 $+$ 落在边界”完全一致。由此可见，拉格朗日函数本质上是将边界约束下的几何极值条件统一表达为无约束驻点方程的代数形式。

<strong>三、拓展到不等式约束 $g(\theta)\le\delta$（KKT 条件与互补松弛）</strong>

在 TRPO 中，约束是小于等于号 $g(\theta)\le\delta$（围栏内部和边界都能走），此时只需分两种情形讨论：

- <strong>情形 A（山顶在围栏内部，$g(\theta^*)<\delta$）</strong>：围栏根本没有拦住你，直接满足无约束极值条件 $\nabla f(\theta^*)=\mathbf{0}$，相当于令 $\lambda=0$；
- <strong>情形 B（山顶在围栏外部，顶死在边界上，$g(\theta^*)=\delta$）</strong>：退化为等式约束，满足 $\nabla f(\theta^*)=\lambda\nabla g(\theta^*)$。而且你想继续往高处走却被围栏挡住，说明上升方向 $\nabla f$ 必须指向围栏<strong>外侧</strong>（与外法线 $\nabla g$ 同向而非反向），这就强制乘子严格为正：$\lambda>0$。

将两种情形合二为一，即得著名的 <strong>KKT 互补松弛条件</strong>：

$$
\lambda\big(g(\theta^*) - \delta\big) = 0,   \lambda \ge 0
      \text{（要么没撞墙 $\lambda=0$，要么撞墙了 $g(\theta^*)=\delta$）}.
$$

<strong>四、一阶必要性对照：为什么惩罚写法 A 与约束写法 B 等价？</strong>

设最优点 $\theta^*$ 落在约束边界 $g(\theta^*)=\delta$ 上（$\nabla g(\theta^*)\neq\mathbf{0}$），把两种写法的一阶极值必要条件并排对比：

1. <strong>写法 A（惩罚问题 $\max_\theta [f(\theta)-Cg(\theta)]$）的驻点条件</strong>：对无约束目标直接求梯度令零：

$$
\nabla f(\theta^*) - C\nabla g(\theta^*) = \mathbf{0}
        \;\Longleftrightarrow\;
        \nabla f(\theta^*) = C\,\nabla g(\theta^*).
        \tag{4}
$$

  物理含义：在最优点处，<strong>边际收益梯度 $\nabla f(\theta^*)$ 恰好与边际惩罚梯度 $C\nabla g(\theta^*)$ 平衡</strong>。
2. <strong>写法 B（约束问题 $\max_\theta f(\theta)\text{s.t. } g(\theta)\le\delta$）的 KKT 条件</strong>：

$$
\begin{cases}
            \nabla f(\theta^*) = \lambda\,\nabla g(\theta^*)   (\lambda \ge 0), \\
            g(\theta^*) = \delta.
        \end{cases}
        \tag{5}
$$

对照式 (4) 与式 (5) 可见，<strong>二者的平衡方程完全一致</strong>，唯一差别在于“谁是预设超参数、谁是待求量”：

- <strong>惩罚写法 A（正问题）</strong>：预先给定带量纲的惩罚系数 $C$，由 $\nabla f(\theta)=C\nabla g(\theta)$ 解出 $\theta^*(C)$，而实际迈出的步幅 $\delta=g(\theta^*(C))$ 是事后隐含决定的；
- <strong>约束写法 B（反问题）</strong>：预先给定无量纲的步幅上限 $\delta$，由边界与共线条件共同定出 $\theta^*(\delta)$，同时解出的乘子 $\lambda^*(\delta)$ 正是与之等价的惩罚系数 $C$！

因此，只要取 $C = \lambda^*(\delta)$，两种写法在驻点处满足完全相同的方程组。更重要的是看清背后的核心落点：<strong>转为硬约束写法 B 并没有背离前文单调改进的初衷——在信赖域围栏 $g(\theta)\le\delta$ 内求极值，本质上照样是在严格限制策略每次更新的步长</strong>，防止参数跨出局部近似有效的区域而导致真实性能塌方（与第 1–3 节反复强调的“步长控制”主线前后呼应，也为第 6 节利用这套拉格朗日框架直接解出解析步长埋下伏笔）。
:::

### 4.2 将最大 KL 约束松弛为平均 KL 约束——将无穷约束坍缩为单个可微约束（式 12）

::: math-toolbox 数学工具箱：一致上界（$\ell_\infty$ 逐点约束）到期望约束的松弛
对非负函数 $h(s) \ge 0$ 与任意概率分布 $p(s)$，恒有不等式

$$
\mathbb{E}_{s \sim p}[h(s)] = \sum_{s \in \mathcal{S}} p(s) h(s) \le \max_{s \in \mathcal{S}} h(s).
$$

这意味着“平均 KL 散度 $\le \delta$”比“最大 KL 散度 $\le \delta$”是一个更宽松（松弛）的集合，但它在数学上把<strong>无穷/海量个约束</strong>（每个状态 $s$ 对应一个不等式约束）坍缩成了<strong>单个标量约束</strong>。
:::

仔细观察原文式 (11) 中的约束条件：

$$
D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}}, \theta) = \max_{s \in \mathcal{S}}  D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big) \le \delta.
$$

等价地，这要求<strong>状态空间中的每一个状态 $s \in \mathcal{S}$ 都必须满足</strong>：

$$
D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big) \le \delta,   \forall s \in \mathcal{S}.
$$

这在实际计算中会遇到两大死胡同：

1. <strong>约束数量爆炸</strong>：当状态空间 $\mathcal{S}$ 非常庞大（如 Atari 图像空间）或是连续空间（如机器人关节位置与速度 $\mathcal{S} \subset  \mathbb{R}^{18}$）时，这是海量甚至<strong>不可数无穷多个</strong>非线性不等式约束，任何数值优化器都无法直接处理；
2. <strong>样本无法估计最大值</strong>：即使采用采样，有限样本中出现的最大 KL 散度统计量不仅方差极大，而且对 $\theta$ 是不可微的（$\max$ 函数在切换点处不可导），更无法覆盖未被采样到的状态。

为此，论文做出了<strong>第二个关键启发式近似（Heuristic Approximation）</strong>：引入关于状态分布 $\rho$ 的<strong>平均 KL 散度（Average KL Divergence）</strong>：

$$
\bar{D}_{\mathrm{KL}}^{\rho}(\theta_1, \theta_2) :=  \mathbb{E}_{s \sim \rho} \Big[  D_{\mathrm{KL}}\big(\pi_{\theta_1}(\cdot|s) \| \pi_{\theta_2}(\cdot|s)\big) \Big]. \tag{16}
$$

用旧策略状态分布 $\rho_{\theta_{\mathrm{old}}}$ 下的平均 KL 散度替换最大 KL 散度，由此得到 TRPO 的核心优化问题——原文式 (12)：

$$
\begin{aligned}
        \max_{\theta}   & L_{\theta_{\mathrm{old}}}(\theta) \\
        \text{subject to}   &  \bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}}, \theta) \le \delta.
    \end{aligned}
    \tag{原文 12}
$$

::: tex-amber 数值算例：共享参数神经网络下低频状态对最大 KL 约束的制约
除了约束数量无穷多、无法采样估计之外，最大 KL 约束在深度学习实践中还有一个显著的<strong>低频状态主导约束</strong>问题。假设一辆自动驾驶汽车使用参数共享的神经网络策略 $\pi_\theta(a|s)$ 在两种动作（保持车道 / 轻打方向）之间做决策，旧策略 $\pi_{\theta_{\mathrm{old}}}$ 访问三种路况状态的概率及某次更新前后的动作分布如下：

| 路况状态 $s$ | 访问概率 | 旧策略 $\pi_{\theta_{\mathrm{old}}}$ | 新策略 $\pi_\theta$ | 逐状态 $D_{\mathrm{KL}}(\pi_{\theta_{\mathrm{old}}}\Vert \pi_\theta)$ |
| :--- | :--- | :--- | :--- | :--- |
| $s_1$（日常直道） | $60%$ | $(0.70,0.30)$ | $(0.75,0.25)$ | $0.70\ln\frac{0.70}{0.75}+0.30\ln\frac{0.30}{0.25}\approx\mathbf{0.0064}$ |
| $s_2$（常规弯道） | $39%$ | $(0.50,0.50)$ | $(0.55,0.45)$ | $0.50\ln\frac{0.50}{0.55}+0.50\ln\frac{0.50}{0.45}\approx\mathbf{0.0050}$ |
| $s_3$（暴雨积水弯道） | $1%$ | $(0.50,0.50)$ | $(0.66,0.34)$ | $0.50\ln\frac{0.50}{0.66}+0.50\ln\frac{0.50}{0.34}\approx$ <strong><strong>0.0540</strong></strong> |

为什么冷门状态 $s_3$ 的概率变化比 $s_1, s_2$ 大？因为在神经网络中所有状态共享同一套权重 $\theta$：当我们为了优化占 $99\%$ 频次的 $s_1, s_2$ 而微调权重时，网络在几乎没见过样本的边缘状态 $s_3$ 上会产生轻微的外推波动。现在设定信赖域阈值 $\delta = 0.01$，对比两种约束的判决结果：

- <strong>最大 KL 约束（原文式 (11)）——受 $1\%$ 低频状态约束限制</strong>：

$$
D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}}, \theta) = \max\{0.0064,\; 0.0050,\; \mathbf{0.0540}\} = \mathbf{0.0540} > 0.01.
$$

  尽管在占总访问量 $99\%$ 的核心路况（$s_1, s_2$）上动作概率仅稳健微调了 $5\%$、且带来了可观收益，但仅因出现概率仅 $1\%$ 的冷门状态 $s_3$ 超标，整次更新就被直接否决（或被迫把步长缩小近 $5$ 倍，使核心状态几乎原地踏步）。在连续状态空间中，总能找到某些极端冷门状态让网络外推超标，从而完全拖垮训练效率。
- <strong>平均 KL 约束（原文式 (12)）——按访问频率加权，抓住主要矛盾</strong>：

$$
\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}}, \theta)
        = 0.60\times 0.0064 + 0.39\times 0.0050 + 0.01\times 0.0540
        = \mathbf{0.00633} \le 0.01.
$$

  更新顺利通过！由于 $s_3$ 访问概率极低，其对整体真实回报 $\eta(\theta)$ 的影响微乎其微；平均 KL 约束自动把步长预算集中在高频核心状态上，既稳健控制了整体策略偏移，又避免了罕见边缘状态对整体步长的过度限制。

:::

::: math-deriv 关于记号 $s \sim \rho_{\theta_{\mathrm{old}}}$ 的细致说明
在第 2 节中，论文定义 $\rho_\pi(s) = \sum_{t=0}^\infty \gamma^t  \mathbb{P}(s_t=s \mid \pi)$ 是<strong>未归一化</strong>的折扣访问频率，它<strong>不是</strong>一个合法的概率分布——对所有状态求和，结果不是 $1$，而是 $\frac{1}{1-\gamma}$：

$$
\sum_{s \in \mathcal{S}} \rho_\pi(s)
    = \sum_{t=0}^\infty \gamma^t \underbrace{\sum_{s \in \mathcal{S}}  \mathbb{P}(s_t=s \mid \pi)}_{=\,1}
    = \sum_{t=0}^\infty \gamma^t = \frac{1}{1-\gamma}.
$$

因此，当第 4 节式 (16) 及第 5 节写 $s \sim \rho_{\theta_{\mathrm{old}}}$ 表示“按状态分布采样并取期望”时，论文默认使用的是乘上系数 $(1-\gamma)$ 后的<strong>归一化折扣状态分布</strong>：

$$
\tilde{\rho}_{\theta_{\mathrm{old}}}(s) := (1-\gamma)\rho_{\theta_{\mathrm{old}}}(s),
      \text{满足 } \sum_{s \in \mathcal{S}} \tilde{\rho}_{\theta_{\mathrm{old}}}(s) = (1-\gamma)\cdot\frac{1}{1-\gamma} = 1.
$$

由此立得第 5 节由求和改写为期望的关键恒等式（对任意状态函数 $h(s)$）：

$$
\sum_{s \in \mathcal{S}} \rho_{\theta_{\mathrm{old}}}(s)\,h(s)
    = \frac{1}{1-\gamma}\sum_{s \in \mathcal{S}} \underbrace{(1-\gamma)\rho_{\theta_{\mathrm{old}}}(s)}_{\tilde{\rho}_{\theta_{\mathrm{old}}}(s)}\,h(s)
    = \frac{1}{1-\gamma}\, \mathbb{E}_{s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}}\big[h(s)\big].
$$

<strong>5 状态具体数值例子</strong>：设环境共有 $5$ 个状态 $\mathcal{S}=\{s_1,s_2,s_3,s_4,s_5\}$，折扣因子 $\gamma=0.5$（故总频率 $\frac{1}{1-\gamma}=2$，归一化因子 $1-\gamma=0.5$），各状态的折扣访问频率与逐状态 KL 散度 $h(s)= D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s)\|\pi_\theta(\cdot|s)\big)$ 如下表所示：

| 状态 $s$ | $s_1$ | $s_2$ | $s_3$ | $s_4$ | $s_5$ | 总和 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 未归一化频率 $\rho_{\theta_{\mathrm{old}}}(s)$ | $0.80$ | $0.50$ | $0.30$ | $0.24$ | $0.16$ | $\mathbf{2.00}=\frac{1}{1-\gamma}$ |
| 归一化概率 $\tilde{\rho}_{\theta_{\mathrm{old}}}(s) = 0.5\rho_{\theta_{\mathrm{old}}}(s)$ | $0.40$ | $0.25$ | $0.15$ | $0.12$ | $0.08$ | $\mathbf{1.00}$ |
| 逐状态 KL 散度 $h(s)$ | $0.005$ | $0.010$ | $0.020$ | $0.005$ | <strong><strong>0.050</strong></strong> | 最大值 $=0.050$ |

对比直接用 $\rho_{\theta_{\mathrm{old}}}$ 求和与用归一化分布 $\tilde{\rho}_{\theta_{\mathrm{old}}}$ 求期望的结果：

- <strong>未归一化加权和</strong>：$\sum_{k=1}^5 \rho_{\theta_{\mathrm{old}}}(s_k)h(s_k) = 0.80\times 0.005 + 0.50\times 0.010 + 0.30\times 0.020 + 0.24\times 0.005 + 0.16\times 0.050 = \mathbf{0.0242}$；
- <strong>归一化期望（平均 KL 散度）</strong>：$\mathbb{E}_{s\sim\tilde{\rho}_{\theta_{\mathrm{old}}}}[h(s)] = 0.40\times 0.005 + 0.25\times 0.010 + 0.15\times 0.020 + 0.12\times 0.005 + 0.08\times 0.050 = \mathbf{0.0121}$。

精确核验：$0.0242 = \frac{1}{1-0.5}\times 0.0121 = 2\times 0.0121$！若不归一化就直接把 $\rho_{\theta_{\mathrm{old}}}$ 当概率分布算平均 KL，结果会被凭空放大 $\frac{1}{1-\gamma}$ 倍（当 $\gamma=0.99$ 时会被放大 $100$ 倍！）。同时从表中也可直观看到：虽然罕见状态 $s_5$（访问概率仅 $8\%$）的 KL 达到最大值 $0.050$，但平均 KL 仅为 $0.0121 \le 0.050$。论文在第 8 节（Cart-Pole 对比实验）中也验证了：用平均 KL 约束原文式 (12) 与理论上更严格的最大 KL 约束原文式 (11) 具有非常相近的经验表现，且收敛速度往往更快。
:::

## 5. 目标函数与约束的基于样本估计（Sample-Based Estimation of the Objective and Constraint）

第 4 节给出了优美的期望形式优化问题（原文式 12），但我们并不知道环境转移概率 $P(s'|s,a)$，也无法精确计算所有状态的期望和优势函数 $A_{\theta_{\mathrm{old}}}(s,a)$。本节解决的核心问题是：<strong>如何仅仅通过与环境（或仿真器）交互采集有限条轨迹，用蒙特卡洛（Monte Carlo）方法无偏且低方差地估计式 (12) 中的目标函数和约束条件？</strong>

### 5.1 将解析求和改写为重要性采样期望——打通“无模型采样估计”之路（式 13 $\to$ 式 14）

::: math-toolbox 数学工具箱：优化问题的常数平移与正数缩放不变性
对任意与优化变量 $\theta$ 无关的常数 $c \in  \mathbb{R}$ 和正常数 $k > 0$，由于 $k f(\theta) + c \le k f(\theta^*) + c \iff f(\theta) \le f(\theta^*)$，最大化 $k f(\theta) + c$ 与最大化 $f(\theta)$ 具有<strong>完全相同的最优解集合</strong>（且梯度仅相差正倍数 $k$）：

$$
\operatorname*{arg\,max}_\theta \big(k f(\theta) + c\big) =  \operatorname*{arg\,max}_\theta f(\theta).
$$
:::

先将原文式 (12) 中的 $L_{\theta_{\mathrm{old}}}(\theta) = \eta( \theta_{\mathrm{old}}) + \sum_s \rho_{\theta_{\mathrm{old}}}(s)\sum_a \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a)$ 展开。因为 $\eta( \theta_{\mathrm{old}})$ 与待优化变量 $\theta$ 无关，删去它不改变最优解，于是得到原文式 (13)：

$$
\begin{aligned}
        \max_{\theta}   & \sum_{s \in \mathcal{S}} \rho_{\theta_{\mathrm{old}}}(s) \sum_{a \in \mathcal{A}} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a) \\
        \text{subject to}   &  \bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}}, \theta) \le \delta.
    \end{aligned}
    \tag{原文 13}
$$

<strong>等价改写的三步路线</strong>：原文式 (13) 里仍带有对所有状态 $s$ 与动作 $a$ 的解析求和以及未知的优势函数 $A_{\theta_{\mathrm{old}}}$。为了让它能直接用蒙特卡洛样本均值估计，我们按<strong>“（1）未归一化状态求和 $\to$ 归一化期望 $\to$ （2）优势函数 $A$ 替换为动作价值 $Q$ $\to$ （3）动作求和改写为重要性采样期望”</strong>的三步路线做严格等价变换：

<strong>第一步：将未归一化状态求和改写为归一化分布期望</strong> 
如第 4.2 节所述，令归一化折扣状态访问分布为 $\tilde{\rho}_{\theta_{\mathrm{old}}}(s) = (1-\gamma)\rho_{\theta_{\mathrm{old}}}(s)$，则 $\rho_{\theta_{\mathrm{old}}}(s) = \frac{1}{1-\gamma}\tilde{\rho}_{\theta_{\mathrm{old}}}(s)$。代入目标函数：

$$
\begin{align}

    \sum_{s} \rho_{\theta_{\mathrm{old}}}(s) \sum_{a} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a)
    &= \frac{1}{1-\gamma} \sum_{s} \tilde{\rho}_{\theta_{\mathrm{old}}}(s) \sum_{a} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a)  \\
    &= \frac{1}{1-\gamma}  \mathbb{E}_{s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}} \left[ \sum_{a} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a) \right].
    
 \tag{17}
\end{align}
$$

（论文记号中仍将归一化采样简记为 $s \sim \rho_{\theta_{\mathrm{old}}}$。）由于 $\frac{1}{1-\gamma} > 0$ 是与 $\theta$ 无关的正常数，在最大化问题中可以直接省去。

<strong>第二步：用动作价值 $Q_{\theta_{\mathrm{old}}}$ 替换优势函数 $A_{\theta_{\mathrm{old}}}$</strong> 
由优势函数定义 $A_{\theta_{\mathrm{old}}}(s,a) = Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s)$，可将内层对动作 $a$ 的求和拆开：

$$
\begin{align}

    \sum_{a \in \mathcal{A}} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a)
    &= \sum_{a \in \mathcal{A}} \pi_\theta(a|s) \Big( Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s) \Big)  \\
    &= \sum_{a \in \mathcal{A}} \pi_\theta(a|s) Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s) \underbrace{\sum_{a \in \mathcal{A}} \pi_\theta(a|s)}_{= 1\text{（对任意 }\theta\text{恒成立！）}}  \\
    &= \sum_{a \in \mathcal{A}} \pi_\theta(a|s) Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s).
    
 \tag{18}
\end{align}
$$

再对外层关于 $s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}$ 取期望：

$$
\mathbb{E}_{s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}} \left[ \sum_{a} \pi_\theta(a|s) A_{\theta_{\mathrm{old}}}(s,a) \right]
    =  \mathbb{E}_{s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}} \left[ \sum_{a} \pi_\theta(a|s) Q_{\theta_{\mathrm{old}}}(s,a) \right]
    - \underbrace{\mathbb{E}_{s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}} \big[ V_{\theta_{\mathrm{old}}}(s) \big]}_{\text{与 }\theta\text{完全无关的常数！}}.
$$

因此，<strong>在理论期望意义下</strong>，将 $A_{\theta_{\mathrm{old}}}(s,a)$ 替换为 $Q_{\theta_{\mathrm{old}}}(s,a)$ 仅仅将整个目标函数向下或向上平移了一个常数，<strong>最优解 $\theta^*$ 与精确梯度 $\nabla_\theta$ 完全不变</strong>！

::: math-deriv 理论期望等价 vs. 有限样本方差：把 $A$ 换成 $Q$ 后，为何工程上常再减基线 $V$？
务必区分“精确期望”与“有限样本估计”两个层面：

- <strong>为什么本步（原文式 13 $\to$ 下文原文式 14）可以把 $A_{\theta_{\mathrm{old}}}$ 换成 $Q_{\theta_{\mathrm{old}}}$？</strong>因为在精确期望意义下两者仅差与 $\theta$ 无关的常数 $- \mathbb{E}[V_{\theta_{\mathrm{old}}}(s)]$，优化完全等价；写作 $Q_{\theta_{\mathrm{old}}}$ 是为了方便下文直接用单条轨迹的折扣总回报 $\hat{Q}$ 做蒙特卡洛估计；
- <strong>为什么实际工程实现（如结合 GAE 或 5.3 节原文式 16）又常减去基线 $V(s)$ 回到优势 $A$？</strong>因为在有限样本估计中，<strong>减去基线 $V(s)$ 虽然不改变期望梯度，却能把有限样本方差压低数个数量级</strong>！

<strong>数值对比</strong>：设在固定状态 $s$ 下有两个可选动作 $a_1, a_2$，各物理量设定如下：

- 旧策略动作概率：$\pi_{\theta_{\mathrm{old}}}(a_1|s) = 0.5,\; \pi_{\theta_{\mathrm{old}}}(a_2|s) = 0.5$；
- 动作价值：$Q(s,a_1) = 102,\; Q(s,a_2) = 98$；
- 状态价值（基线）：$V(s) = 0.5\times 102 + 0.5\times 98 = 100$；
- 优势函数：$A(s,a_1) = Q(s,a_1) - V(s) = +2,\; A(s,a_2) = Q(s,a_2) - V(s) = -2$；
- 策略对数梯度：$\nabla_\theta\log\pi(a_1|s) = +1,\; \nabla_\theta\log\pi(a_2|s) = -1$。

采样单个动作 $a$ 构造策略梯度估计时，分别定义<strong>不减基线的单样本梯度估计</strong> $g(a) := \nabla_\theta\log\pi(a|s)\,Q(s,a)$，以及<strong>减去基线 $V(s)$ 后的单样本梯度估计</strong> $g'(a) := \nabla_\theta\log\pi(a|s)\,A(s,a)$。逐项计算如下：

- <strong>不减基线（直接用动作价值 $Q$）</strong>：

$$
\begin{aligned}
\text{抽到 } a_1 \text{时的单样本梯度 } g(a_1) &= (+1)\times 102 = +102, \\
        \text{抽到 } a_2 \text{时的单样本梯度 } g(a_2) &= (-1)\times 98 = -98, \\
        \text{单样本梯度的期望 }  \mathbb{E}[g] &= 0.5\times 102 + 0.5\times(-98) = \mathbf{+2}, \\
        \text{单样本梯度的方差 }  \operatorname{Var}(g) &= 0.5\times(102-2)^2 + 0.5\times(-98-2)^2 = \mathbf{10{,}000}.
\end{aligned}
$$

  可见标准差高达 $100$，噪声是真实梯度信号 $+2$ 的 $50$ 倍！
- <strong>减去基线 $V(s)=100$（改用优势函数 $A=Q-V$）</strong>：

$$
\begin{aligned}
\text{抽到 } a_1 \text{时的减基线单样本梯度 } g'(a_1) &= (+1)\times (+2) = +2, \\
        \text{抽到 } a_2 \text{时的减基线单样本梯度 } g'(a_2) &= (-1)\times (-2) = +2, \\
        \text{减基线单样本梯度的期望 }  \mathbb{E}[g'] &= 0.5\times 2 + 0.5\times 2 = \mathbf{+2}   (\text{严格无偏！}), \\
        \text{减基线单样本梯度的方差 }  \operatorname{Var}(g') &= 0.5\times(2-2)^2 + 0.5\times(2-2)^2 = \mathbf{0}!
\end{aligned}
$$

因此现代实现（如 GAE）以及本文 5.3 节的<strong>自归一化估计器（原文式 16）</strong>都通过消除基线来大幅压缩有限样本方差。
:::

<strong>第三步：用重要性采样改写动作求和</strong> 
在前两步把目标化为 $\mathbb{E}_{s\sim\tilde{\rho}_{\theta_{\mathrm{old}}}}\big[\sum_a \pi_\theta(a|s)Q_{\theta_{\mathrm{old}}}(s,a)\big]$ 后，外层已经是关于状态的期望，但内层仍然是对<strong>不断变化的新策略 $\pi_\theta$</strong> 的解析求和。为了真正把这一步变成“可采样估计”的期望形式，我们先不急着套公式，而是先把<strong>“这里的采样到底在采什么、提议分布 $q$ 到底是什么”</strong>推导清楚：

::: tex-amber 采样对象与提议分布 $q$ 的界定
我们最终要估计的双重求和是：

$$
J(\theta) := \sum_{s \in \mathcal{S}} \tilde{\rho}_{\theta_{\mathrm{old}}}(s) \sum_{a \in \mathcal{A}} \pi_\theta(a|s)\, Q_{\theta_{\mathrm{old}}}(s,a).
$$

由于环境状态空间很大且转移概率未知，我们无法把所有 $(s,a)$ 穷举出来硬算，只能通过<strong>“抽样 + 求平均”</strong>来估计它。这里包含<strong>两层采样</strong>：

1. <strong>外层采样（抽状态 $s \sim \tilde{\rho}_{\theta_{\mathrm{old}}}$）</strong>：外层权重 $\tilde{\rho}_{\theta_{\mathrm{old}}}(s)$ 是固定不变的（与待优化参数 $\theta$ 无关）。只需让旧策略 $\pi_{\theta_{\mathrm{old}}}$ 在环境里跑，收集到的状态自然就服从 $\tilde{\rho}_{\theta_{\mathrm{old}}}$。
2. <strong>内层采样（抽动作 $a$）遇到的问题</strong>：在某个抽到的状态 $s$ 下，我们想算的是<strong>新策略 $\pi_\theta(\cdot|s)$</strong> 下的加权平均 $\sum_a \pi_\theta(a|s)Q_{\theta_{\mathrm{old}}}(s,a)$。但在优化过程中，新策略参数 $\theta$ 会不断更新尝试成百上千次——如果每换一个候选 $\theta$，都要按新的 $\pi_\theta(\cdot|s)$ 重新去环境里抽动作、重新测回报 $Q_{\theta_{\mathrm{old}}}(s,a)$，交互代价根本承受不起！

<strong>解决思路——引入固定的动作抽样分布 $q(\cdot|s)$</strong>：
与其每改一次 $\theta$ 就重新抽动作，不如在优化开始前，先在每个状态 $s$ 下选定一个<strong>固定不变、且概率值已知的动作抽样分布 $q(\cdot|s)$</strong>（可以将它想象成状态 $s$ 下的“抽签箱”），一次性按 $q(\cdot|s)$ 抽出一批动作样本，并测好它们对应的旧策略动作价值 $Q_{\theta_{\mathrm{old}}}(s,a)$。

<strong>一句话分清 $q(a|s)$ 与旧策略 $\pi_{\theta_{\mathrm{old}}}(a|s)$ 的区别</strong>：

- <strong>$q(a|s)$ 的职责</strong>：<strong>只负责决定在状态 $s$ 处“按什么概率抽动作 $a$ 来测试”</strong>；它一经选定就固定不动，不随优化变量 $\theta$ 改变。
- <strong>$\pi_{\theta_{\mathrm{old}}}$ 的职责</strong>：决定外层状态访问分布 $\tilde{\rho}_{\theta_{\mathrm{old}}}$，以及<strong>在测试动作 $a$ 执行完毕后，按旧策略继续运行所得的动作价值 $Q_{\theta_{\mathrm{old}}}(s,a)$</strong>。
- <strong>二者的关系</strong>：最自然、最省事的做法是直接拿旧策略本身当抽签箱（即令 $q(a|s)=\pi_{\theta_{\mathrm{old}}}(a|s)$）；但从数学原理上讲，<strong>$q(a|s)$ 完全不必等于旧策略</strong>——例如你也可以用均匀分布 $q(a|s)=1/|\mathcal{A}|$ 等概率抽动作来加强探索。只要每个抽出来的动作 $a$ 都乘上纠偏权重 $\frac{\pi_\theta(a|s)}{q(a|s)}$，就能把“按 $q$ 抽出来的样本”精确换算成“按新策略 $\pi_\theta$ 应得的期望”！

:::

理解了“为什么要引入固定的抽样分布 $q$”之后，下面我们先把<strong>重要性采样（Importance Sampling, IS）</strong>的通用数学原理（抽象 $p, q$ 版）逐行推清楚，再立即给出<strong>动作采样版</strong>的严格对照推导：

::: math-toolbox 数学工具箱：重要性采样（Importance Sampling, IS）的逐行详细推导（抽象 $p, q$ 版）
<strong>要解决的问题</strong>：我们想算目标分布 $p$ 下的期望 $\mu :=  \mathbb{E}_{x\sim p}[f(x)]$，但不想每次改变 $p$ 就重新采样，手里只有从另一个固定分布 $q$ 独立采出的样本 $x_1,\dots,x_K \sim q$；同时对任意已采样本 $x$，我们可以算出它在两个分布下的概率值 $p(x)$ 与 $q(x)$。

<strong>先弄清一个术语——什么是“支集”与“支集覆盖”？</strong>

- <strong>支集（Support）</strong>：直观而言，即“某个分布有可能抽到的全部样本点集合”。把分布 $q$ 概率严格大于 $0$ 的所有点收集起来，记作集合 $\mathcal{X}_q := \{x : q(x) > 0\}$（概率为 $0$ 的点永远抽不到，不在支集内）。
- <strong>支集覆盖前提</strong>：要求“凡是新分布 $p$ 可能抽到的点（$p(x)>0$），抽样分布 $q$ 也必须有正概率能抽到（$q(x)>0$）”。原因有二：(i) 下面推导中 $q(x)$ 要做分母，必须不为 $0$；(ii) 若某点 $p(x)>0$ 但 $q(x)=0$，抽样分布永远采不到它，必然漏算这一块。

在此前提下，分三步逐行推导：

1. <strong>第一步：把“按 $p$ 算期望”严格改写成“按 $q$ 算期望”</strong>（连续分布将 $\sum$ 换为积分 $\int$）：

$$
\begin{aligned}
\mu :=  \mathbb{E}_{x \sim p}[f(x)]
        &= \sum_{x \in \mathcal{X}_q} p(x) f(x) && \text{（期望定义；所有 } p(x)>0 \text{均落在 } \mathcal{X}_q \text{内）} \\
        &= \sum_{x \in \mathcal{X}_q} \frac{q(x)}{q(x)} \cdot p(x) f(x) && \text{（分子分母同乘 } q(x)>0\text{，数值不变）} \\
        &= \sum_{x \in \mathcal{X}_q} q(x) \cdot \left[\frac{p(x)}{q(x)} f(x)\right] && \text{（重新分组：把 } q(x) \text{拆出来当作抽样概率）} \\
        &=  \mathbb{E}_{x \sim q}\big[ w(x) f(x) \big] && \text{（对照期望定义，记纠偏权重 } w(x):=\tfrac{p(x)}{q(x)}\text{）}.
\end{aligned}
$$

2. <strong>第二步：构造 $K$ 样本估计量 $\hat{\mu}_{\mathrm{IS}}$，并逐行证明它严格无偏</strong>

  从抽样分布 $q$ 独立同分布采样 $x_1, x_2, \dots, x_K \sim q$，把第一步的期望换成样本均值，定义重要性采样估计量：

$$
\hat{\mu}_{\mathrm{IS}} := \frac{1}{K}\sum_{k=1}^{K} w(x_k) f(x_k),
          \text{其中 } w(x_k) := \frac{p(x_k)}{q(x_k)}.
$$

  逐行验证它的期望恰好等于真值 $\mu$：

$$
\begin{aligned}
 \mathbb{E}_{x_1,\dots,x_K \sim q}\big[\hat{\mu}_{\mathrm{IS}}\big]
        &=  \mathbb{E}\left[\frac{1}{K}\sum_{k=1}^{K} w(x_k) f(x_k)\right] && \text{（代入 } \hat{\mu}_{\mathrm{IS}} \text{定义）} \\
        &= \frac{1}{K}\sum_{k=1}^{K}  \mathbb{E}_{x_k \sim q}\big[w(x_k) f(x_k)\big] && \text{（期望线性性：提出常数与求和）} \\
        &= \frac{1}{K}\sum_{k=1}^{K} \mu && \text{（由第一步，每项期望均为 } \mu\text{）} \\
        &= \frac{1}{K}\cdot (K\mu) = \mu && \text{（} K \text{个 } \mu \text{相加为 } K\mu\text{，约去 } K\text{）}.
\end{aligned}
$$

3. <strong>第三步：推导单样本方差公式（看清为何 $p$ 与 $q$ 不能差太远）</strong>

  记单样本估计项为随机变量 $Z := w(x)f(x)$（其中 $x\sim q$），由第一步知 $\mathbb{E}_q[Z] = \mu$。利用方差公式 $\operatorname{Var}(Z)= \mathbb{E}[Z^2]-( \mathbb{E}[Z])^2$ 逐行展开：

$$
\begin{aligned}
 \operatorname{Var}_{x\sim q}(Z)
        &=  \mathbb{E}_{x\sim q}\big[Z^2\big] - \big( \mathbb{E}_{x\sim q}[Z]\big)^2 && \text{（方差定义公式）} \\
        &= \sum_{x\in\mathcal{X}_q} q(x)\left(\frac{p(x)}{q(x)}f(x)\right)^2 - \mu^2 && \text{（展开期望定义与 } Z=\tfrac{p(x)}{q(x)}f(x)\text{）} \\
        &= \sum_{x\in\mathcal{X}_q} \cancel{q(x)}\,\frac{p(x)^2}{q(x)^{\cancel{2}}}\,f(x)^2 - \mu^2 && \text{（分子分母约去一个 } q(x)\text{）} \\
        &= \sum_{x\in\mathcal{X}_q} p(x)\left[\frac{p(x)}{q(x)}\,f(x)^2\right] - \mu^2 && \text{（拆出一个 } p(x) \text{还原为按 } p \text{取期望）} \\
        &=  \mathbb{E}_{x\sim p}\left[\frac{p(x)}{q(x)}\,f(x)^2\right] - \mu^2.
\end{aligned}
$$

  一目了然：一旦某处新概率 $p(x)$ 较大而抽样概率 $q(x)$ 极小，比值 $\frac{p(x)}{q(x)}$ 就会剧烈放大方差——这正与 TRPO 用 KL 信赖域限制 $\pi_\theta$ 不能远离 $\pi_{\theta_{\mathrm{old}}}$ 前后呼应！

:::

::: math-deriv 逐行对照：将抽象 $p,q$ 推导翻译为“动作采样”版本
下面把上面的抽象推导直接“翻译”到强化学习的动作采样场景中，方便与上文 $w(x)f(x)$ 逐行对照。

<strong>1. 符号一一对照表（固定某一个状态 $s$）</strong>：

| <strong>概念</strong> | <strong>抽象 $p,q$ 版</strong> | <strong>通用动作采样版（任意 $q$）</strong> | <strong>常见特例（$q=\pi_{\theta_{\mathrm{old}}}$）</strong> |
| :--- | :--- | :--- | :--- |
| 随机变量 | $x$ | 动作 $a$ | 动作 $a$ |
| 目标分布（想评估谁） | $p(x)$ | 新策略 $\pi_\theta(a\mid s)$ | 新策略 $\pi_\theta(a\mid s)$ |
| 采样分布（谁来抽动作） | $q(x)$ | 固定抽样分布 $q(a\mid s)$ | 旧策略 $\pi_{\theta_{\mathrm{old}}}(a\mid s)$ |
| 被求期望的函数 | $f(x)$ | 动作价值 $Q_{\theta_{\mathrm{old}}}(s,a)$ | 动作价值 $Q_{\theta_{\mathrm{old}}}(s,a)$ |
| 纠偏权重 | $w(x)=\frac{p(x)}{q(x)}$ | $w(a\mid s)=\frac{\pi_\theta(a\mid s)}{q(a\mid s)}$ | $w(a\mid s)=\frac{\pi_\theta(a\mid s)}{\pi_{\theta_{\mathrm{old}}}(a\mid s)}$ |

<strong>2. 动作采样版逐行推导（以常见情形 $q(a|s)=\pi_{\theta_{\mathrm{old}}}(a|s)$ 为例，与抽象版三步一一对应）</strong>：

固定状态 $s$，记旧策略动作支集 $\mathcal{A}_{\mathrm{old}}(s):=\{a:\pi_{\theta_{\mathrm{old}}}(a|s)>0\}$，纠偏权重 $w(a|s):=\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}$，目标真值 $\mu(s):= \mathbb{E}_{a\sim\pi_\theta(\cdot|s)}[Q_{\theta_{\mathrm{old}}}(s,a)]$。

1. <strong>第一步（期望等价改写——对照 $\mathbb{E}_p[f]= \mathbb{E}_q[wf]$）</strong>：

$$
\begin{aligned}
\mu(s)
        &:=  \mathbb{E}_{a\sim\pi_\theta(\cdot|s)}\big[Q_{\theta_{\mathrm{old}}}(s,a)\big]
          = \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \pi_\theta(a|s)\,Q_{\theta_{\mathrm{old}}}(s,a)
          && \text{（式 13 的内层动作求和）} \\
        &= \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \frac{\pi_{\theta_{\mathrm{old}}}(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\cdot \pi_\theta(a|s)\,Q_{\theta_{\mathrm{old}}}(s,a)
          && \text{（同乘同除旧策略概率）} \\
        &= \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \pi_{\theta_{\mathrm{old}}}(a|s)\cdot \left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\,Q_{\theta_{\mathrm{old}}}(s,a)\right]
          && \text{（拆出抽样概率与权重 } w \text{）} \\
        &=  \mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}(\cdot|s)}\big[w(a|s)\,Q_{\theta_{\mathrm{old}}}(s,a)\big].
          && \text{（对照 } \mathbb{E}_{x\sim q}[w(x)f(x)]\text{）}
\end{aligned}
$$

2. <strong>第二步（$K$ 样本估计量与无偏性证明——对照 $\hat{\mu}_{\mathrm{IS}}$）</strong>：
  在状态 $s$ 下按旧策略独立采样动作 $a_1,\dots,a_K \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)$，构造估计量

$$
\hat{\mu}_{\mathrm{IS}}(s) := \frac{1}{K}\sum_{k=1}^{K} \frac{\pi_\theta(a_k|s)}{\pi_{\theta_{\mathrm{old}}}(a_k|s)}\,Q_{\theta_{\mathrm{old}}}(s,a_k).
$$

  逐行验证无偏性：

$$
\begin{aligned}
 \mathbb{E}_{a_1,\dots,a_K\sim\pi_{\theta_{\mathrm{old}}}}\big[\hat{\mu}_{\mathrm{IS}}(s)\big]
        &= \frac{1}{K}\sum_{k=1}^{K} \mathbb{E}_{a_k\sim\pi_{\theta_{\mathrm{old}}}}\big[w(a_k|s)\,Q_{\theta_{\mathrm{old}}}(s,a_k)\big]
          && \text{（期望线性性）} \\
        &= \frac{1}{K}\sum_{k=1}^{K}\mu(s) = \mu(s).
          && \text{（由第一步，严格无偏！）}
\end{aligned}
$$

3. <strong>第三步（单样本方差推导——对照 $\operatorname{Var}_q(Z)$）</strong>：
  记单次动作采样项 $Z(s,a):=w(a|s)\,Q_{\theta_{\mathrm{old}}}(s,a)=\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}Q_{\theta_{\mathrm{old}}}(s,a)$（其中 $a\sim\pi_{\theta_{\mathrm{old}}}(\cdot|s)$），由第一步知 $\mathbb{E}[Z(s,a)]=\mu(s)$：

$$
\begin{aligned}
 \operatorname{Var}_{a\sim\pi_{\theta_{\mathrm{old}}}(\cdot|s)}\big(Z(s,a)\big)
        &=  \mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}(\cdot|s)}\big[Z(s,a)^2\big] - \mu(s)^2 \\
        &= \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \pi_{\theta_{\mathrm{old}}}(a|s)\left(\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\,Q_{\theta_{\mathrm{old}}}(s,a)\right)^2 - \mu(s)^2 \\
        &= \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \cancel{\pi_{\theta_{\mathrm{old}}}(a|s)}\,\frac{\pi_\theta(a|s)^2}{\pi_{\theta_{\mathrm{old}}}(a|s)^{\cancel{2}}}\,Q_{\theta_{\mathrm{old}}}(s,a)^2 - \mu(s)^2 \\
        &= \sum_{a\in\mathcal{A}_{\mathrm{old}}(s)} \pi_\theta(a|s)\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\,Q_{\theta_{\mathrm{old}}}(s,a)^2\right] - \mu(s)^2 \\
        &=  \mathbb{E}_{a\sim\pi_\theta(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\,Q_{\theta_{\mathrm{old}}}(s,a)^2\right] - \mu(s)^2.
\end{aligned}
$$

将上述三步中的旧策略 $\pi_{\theta_{\mathrm{old}}}(a|s)$ 替换为任意满足支集覆盖的固定抽样分布 $q(a|s)$，全部结论原样成立！
:::

将上述恒等式应用于任意给定状态 $s_n$ 上的动作求和（取目标分布 $p=\pi_\theta(\cdot|s_n)$、固定抽样分布为 $q(\cdot|s_n)$）：

$$
\sum_{a \in \mathcal{A}} \pi_\theta(a|s_n) Q_{\theta_{\mathrm{old}}}(s_n, a)
    = \sum_{a \in \mathcal{A}} q(a|s_n) \frac{\pi_\theta(a|s_n)}{q(a|s_n)} Q_{\theta_{\mathrm{old}}}(s_n, a)
    =  \mathbb{E}_{a \sim q(\cdot|s_n)} \left[ \frac{\pi_\theta(a|s_n)}{q(a|s_n)} Q_{\theta_{\mathrm{old}}}(s_n, a) \right]. \tag{19}
$$

::: tex-amber 数值算例：三状态三动作完整算例：状态采样、动作采样 $q$ 与重要性加权逐项列式计算
下面构造一个包含<strong>3 个状态</strong> $\mathcal{S}=\{s_1, s_2, s_3\}$、每个状态有<strong>3 个动作</strong> $\mathcal{A}=\{a_1, a_2, a_3\}$ 的环境，逐项列式验证<strong>两套不同的动作抽样分布 $q$</strong> 如何还原同一个新策略目标真值。

<strong>环境与策略设定</strong>：设旧策略的归一化状态访问分布为 $\tilde{\rho}_{\theta_{\mathrm{old}}}(s_1)=0.5,\; \tilde{\rho}_{\theta_{\mathrm{old}}}(s_2)=0.3,\; \tilde{\rho}_{\theta_{\mathrm{old}}}(s_3)=0.2$；各状态-动作对的旧策略价值 $Q_{\theta_{\mathrm{old}}}(s_i, a_j)$、新策略 $\pi_\theta(a_j|s_i)$ 与旧策略 $\pi_{\theta_{\mathrm{old}}}(a_j|s_i)$ 如下表所示：

| <strong>状态 $s_i$</strong> | <strong>状态概率 $\tilde{\rho}_{\theta_{\mathrm{old}}}(s_i)$</strong> | <strong>动作价值 $Q_{\theta_{\mathrm{old}}}(s_i, a_{1,2,3})$</strong> | <strong>新策略 $\pi_\theta(\cdot\mid s_i)$</strong> | <strong>旧策略 $\pi_{\theta_{\mathrm{old}}}(\cdot\mid s_i)$</strong> |
| :--- | :--- | :--- | :--- | :--- |
| $s_1$ | $0.5$ | $(10,\; 4,\; 0)$ | $(0.6,\; 0.3,\; 0.1)$ | $(0.2,\; 0.5,\; 0.3)$ |
| $s_2$ | $0.3$ | $(6,\; 12,\; 2)$ | $(0.2,\; 0.7,\; 0.1)$ | $(0.4,\; 0.3,\; 0.3)$ |
| $s_3$ | $0.2$ | $(2,\; 5,\; 15)$ | $(0.1,\; 0.2,\; 0.7)$ | $(0.3,\; 0.5,\; 0.2)$ |

<strong>第 1 步：先列式算出我们要估计的精确理论真值 $J(\theta)$</strong>

先写出单状态期望 $\mu(s_i) := \sum_{j=1}^3 \pi_\theta(a_j|s_i)\,Q_{\theta_{\mathrm{old}}}(s_i,a_j)$ 与全局目标 $J(\theta) := \sum_{i=1}^3 \tilde{\rho}_{\theta_{\mathrm{old}}}(s_i)\,\mu(s_i)$，再逐行代入：

$$
\begin{aligned}
\mu(s_1) &= \pi_\theta(a_1|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_1) + \pi_\theta(a_2|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_2) + \pi_\theta(a_3|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_3) \\
         &= 0.6\times 10 + 0.3\times 4 + 0.1\times 0 = \mathbf{7.2}, \\
\mu(s_2) &= \pi_\theta(a_1|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_1) + \pi_\theta(a_2|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_2) + \pi_\theta(a_3|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_3) \\
         &= 0.2\times 6 + 0.7\times 12 + 0.1\times 2 = \mathbf{9.8}, \\
\mu(s_3) &= \pi_\theta(a_1|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_1) + \pi_\theta(a_2|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_2) + \pi_\theta(a_3|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_3) \\
         &= 0.1\times 2 + 0.2\times 5 + 0.7\times 15 = \mathbf{11.7}, \\
J(\theta) &= \tilde{\rho}_{\theta_{\mathrm{old}}}(s_1)\mu(s_1) + \tilde{\rho}_{\theta_{\mathrm{old}}}(s_2)\mu(s_2) + \tilde{\rho}_{\theta_{\mathrm{old}}}(s_3)\mu(s_3) \\
          &= 0.5\times 7.2 + 0.3\times 9.8 + 0.2\times 11.7 = 3.60 + 2.94 + 2.34 = \mathbf{8.88}.
\end{aligned}
$$

<strong>第 2 步：抽样方式 A——用旧策略当动作抽样分布（$q = \pi_{\theta_{\mathrm{old}}}$，总样本数 $N=100$）</strong>

<em>（1）逐状态计算样本数</em>（公式：$N(s_i) = N\cdot \tilde{\rho}_{\theta_{\mathrm{old}}}(s_i)$，$N(s_i, a_j) = N(s_i)\cdot q(a_j|s_i)$）：

- <strong>$s_1$ 的样本数</strong>：$N(s_1) = 100\times 0.5 = 50$；对应各动作样本数 $N(s_1,a_1)=50\times 0.2=10$，$N(s_1,a_2)=50\times 0.5=25$，$N(s_1,a_3)=50\times 0.3=15$。
- <strong>$s_2$ 的样本数</strong>：$N(s_2) = 100\times 0.3 = 30$；对应各动作样本数 $N(s_2,a_1)=30\times 0.4=12$，$N(s_2,a_2)=30\times 0.3=9$，$N(s_2,a_3)=30\times 0.3=9$。
- <strong>$s_3$ 的样本数</strong>：$N(s_3) = 100\times 0.2 = 20$；对应各动作样本数 $N(s_3,a_1)=20\times 0.3=6$，$N(s_3,a_2)=20\times 0.5=10$，$N(s_3,a_3)=20\times 0.2=4$。

<em>（2）逐状态计算重要性权重</em>（公式：$w(a_j|s_i) = \dfrac{\pi_\theta(a_j|s_i)}{q(a_j|s_i)}$）：

- <strong>$s_1$ 各动作权重</strong>：$w(a_1|s_1) = \dfrac{0.6}{0.2} = 3.0$，$w(a_2|s_1) = \dfrac{0.3}{0.5} = 0.6$，$w(a_3|s_1) = \dfrac{0.1}{0.3} = \dfrac{1}{3}$。
- <strong>$s_2$ 各动作权重</strong>：$w(a_1|s_2) = \dfrac{0.2}{0.4} = 0.5$，$w(a_2|s_2) = \dfrac{0.7}{0.3} = \dfrac{7}{3}$，$w(a_3|s_2) = \dfrac{0.1}{0.3} = \dfrac{1}{3}$。
- <strong>$s_3$ 各动作权重</strong>：$w(a_1|s_3) = \dfrac{0.1}{0.3} = \dfrac{1}{3}$，$w(a_2|s_3) = \dfrac{0.2}{0.5} = 0.4$，$w(a_3|s_3) = \dfrac{0.7}{0.2} = 3.5$。

<em>（3）先看“不加权直接平均”为什么错</em>（公式：$S_{\text{直}}(s_i) := \sum_{j=1}^3 N(s_i,a_j)\,Q_{\theta_{\mathrm{old}}}(s_i,a_j)$，$\hat{J}_{\text{直}}^{(\text{A})} := \frac{1}{N}\sum_{i=1}^3 S_{\text{直}}(s_i)$）：

$$
\begin{aligned}
S_{\text{直}}(s_1) &= N(s_1,a_1)Q_{\theta_{\mathrm{old}}}(s_1,a_1) + N(s_1,a_2)Q_{\theta_{\mathrm{old}}}(s_1,a_2) + N(s_1,a_3)Q_{\theta_{\mathrm{old}}}(s_1,a_3) \\
                 &= 10\times 10 + 25\times 4 + 15\times 0 = 100 + 100 + 0 = 200, \\
S_{\text{直}}(s_2) &= N(s_2,a_1)Q_{\theta_{\mathrm{old}}}(s_2,a_1) + N(s_2,a_2)Q_{\theta_{\mathrm{old}}}(s_2,a_2) + N(s_2,a_3)Q_{\theta_{\mathrm{old}}}(s_2,a_3) \\
                 &= 12\times 6 + 9\times 12 + 9\times 2 = 72 + 108 + 18 = 198, \\
S_{\text{直}}(s_3) &= N(s_3,a_1)Q_{\theta_{\mathrm{old}}}(s_3,a_1) + N(s_3,a_2)Q_{\theta_{\mathrm{old}}}(s_3,a_2) + N(s_3,a_3)Q_{\theta_{\mathrm{old}}}(s_3,a_3) \\
                 &= 6\times 2 + 10\times 5 + 4\times 15 = 12 + 50 + 60 = 122, \\
\hat{J}_{\text{直}}^{(\text{A})} &= \frac{S_{\text{直}}(s_1) + S_{\text{直}}(s_2) + S_{\text{直}}(s_3)}{N} = \frac{200 + 198 + 122}{100} = \frac{520}{100} = \mathbf{5.20}.
\end{aligned}
$$

（这只是旧策略回报，而非新策略真值 $8.88$。）

<em>（4）再看“乘上重要性权重 $w(a_j|s_i)$ 后再求均值”</em>（公式：$S_{\mathrm{IS}}(s_i) := \sum_{j=1}^3 N(s_i,a_j)\,w(a_j|s_i)\,Q_{\theta_{\mathrm{old}}}(s_i,a_j)$，$\hat{J}_{\mathrm{IS}}^{(\text{A})} := \frac{1}{N}\sum_{i=1}^3 S_{\mathrm{IS}}(s_i)$）：

$$
\begin{aligned}
S_{\mathrm{IS}}(s_1) &= N(s_1,a_1)w(a_1|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_1) + N(s_1,a_2)w(a_2|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_2) + N(s_1,a_3)w(a_3|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_3) \\
                     &= 10\times 3.0\times 10 + 25\times 0.6\times 4 + 15\times \tfrac{1}{3}\times 0 = 300 + 60 + 0 = 360, \\
S_{\mathrm{IS}}(s_2) &= N(s_2,a_1)w(a_1|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_1) + N(s_2,a_2)w(a_2|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_2) + N(s_2,a_3)w(a_3|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_3) \\
                     &= 12\times 0.5\times 6 + 9\times \tfrac{7}{3}\times 12 + 9\times \tfrac{1}{3}\times 2 = 36 + 252 + 6 = 294, \\
S_{\mathrm{IS}}(s_3) &= N(s_3,a_1)w(a_1|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_1) + N(s_3,a_2)w(a_2|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_2) + N(s_3,a_3)w(a_3|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_3) \\
                     &= 6\times \tfrac{1}{3}\times 2 + 10\times 0.4\times 5 + 4\times 3.5\times 15 = 4 + 20 + 210 = 234, \\
\hat{J}_{\mathrm{IS}}^{(\text{A})} &= \frac{S_{\mathrm{IS}}(s_1) + S_{\mathrm{IS}}(s_2) + S_{\mathrm{IS}}(s_3)}{N} = \frac{360 + 294 + 234}{100} = \frac{888}{100} = \mathbf{8.88}!
\end{aligned}
$$

<strong>第 3 步：抽样方式 B——改用完全不同的均匀分布抽动作（$q(\cdot|s_i) = (\tfrac{1}{3},\, \tfrac{1}{3},\, \tfrac{1}{3})$，总样本数 $N=30$）</strong>

保持外层状态分布 $\tilde{\rho}_{\theta_{\mathrm{old}}}=(0.5, 0.3, 0.2)$ 不变，在每个抽到的状态下改用均匀分布 $q(a_j|s_i)=\tfrac{1}{3}$ 抽动作：

<em>（1）逐状态计算样本数</em>（公式：$N(s_i) = N\cdot \tilde{\rho}_{\theta_{\mathrm{old}}}(s_i)$，$N(s_i, a_j) = N(s_i)\cdot \tfrac{1}{3}$）：

- <strong>$s_1$ 的样本数</strong>：$N(s_1) = 30\times 0.5 = 15$；对应各动作样本数 $N(s_1,a_1)=N(s_1,a_2)=N(s_1,a_3)=15\times\tfrac{1}{3}=5$。
- <strong>$s_2$ 的样本数</strong>：$N(s_2) = 30\times 0.3 = 9$；对应各动作样本数 $N(s_2,a_1)=N(s_2,a_2)=N(s_2,a_3)=9\times\tfrac{1}{3}=3$。
- <strong>$s_3$ 的样本数</strong>：$N(s_3) = 30\times 0.2 = 6$；对应各动作样本数 $N(s_3,a_1)=N(s_3,a_2)=N(s_3,a_3)=6\times\tfrac{1}{3}=2$。

<em>（2）逐状态计算重要性权重</em>（公式：$w(a_j|s_i) = \dfrac{\pi_\theta(a_j|s_i)}{1/3} = 3\pi_\theta(a_j|s_i)$）：

- <strong>$s_1$ 各动作权重</strong>：$w(a_1|s_1) = \dfrac{0.6}{1/3} = 1.8$，$w(a_2|s_1) = \dfrac{0.3}{1/3} = 0.9$，$w(a_3|s_1) = \dfrac{0.1}{1/3} = 0.3$。
- <strong>$s_2$ 各动作权重</strong>：$w(a_1|s_2) = \dfrac{0.2}{1/3} = 0.6$，$w(a_2|s_2) = \dfrac{0.7}{1/3} = 2.1$，$w(a_3|s_2) = \dfrac{0.1}{1/3} = 0.3$。
- <strong>$s_3$ 各动作权重</strong>：$w(a_1|s_3) = \dfrac{0.1}{1/3} = 0.3$，$w(a_2|s_3) = \dfrac{0.2}{1/3} = 0.6$，$w(a_3|s_3) = \dfrac{0.7}{1/3} = 2.1$。

<em>（3）不加权直接平均</em>（逐状态先列字母式再代入）：

$$
\begin{aligned}
S_{\text{直}}(s_1) &= N(s_1,a_1)Q_{\theta_{\mathrm{old}}}(s_1,a_1) + N(s_1,a_2)Q_{\theta_{\mathrm{old}}}(s_1,a_2) + N(s_1,a_3)Q_{\theta_{\mathrm{old}}}(s_1,a_3) \\
                 &= 5\times 10 + 5\times 4 + 5\times 0 = 50 + 20 + 0 = 70, \\
S_{\text{直}}(s_2) &= N(s_2,a_1)Q_{\theta_{\mathrm{old}}}(s_2,a_1) + N(s_2,a_2)Q_{\theta_{\mathrm{old}}}(s_2,a_2) + N(s_2,a_3)Q_{\theta_{\mathrm{old}}}(s_2,a_3) \\
                 &= 3\times 6 + 3\times 12 + 3\times 2 = 18 + 36 + 6 = 60, \\
S_{\text{直}}(s_3) &= N(s_3,a_1)Q_{\theta_{\mathrm{old}}}(s_3,a_1) + N(s_3,a_2)Q_{\theta_{\mathrm{old}}}(s_3,a_2) + N(s_3,a_3)Q_{\theta_{\mathrm{old}}}(s_3,a_3) \\
                 &= 2\times 2 + 2\times 5 + 2\times 15 = 4 + 10 + 30 = 44, \\
\hat{J}_{\text{直}}^{(\text{B})} &= \frac{S_{\text{直}}(s_1) + S_{\text{直}}(s_2) + S_{\text{直}}(s_3)}{N} = \frac{70 + 60 + 44}{30} = \frac{174}{30} = \mathbf{5.80}.
\end{aligned}
$$

（显著偏离真值 $8.88$。）

<em>（4）重要性加权平均</em>（逐状态先列字母式再代入）：

$$
\begin{aligned}
S_{\mathrm{IS}}(s_1) &= N(s_1,a_1)w(a_1|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_1) + N(s_1,a_2)w(a_2|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_2) + N(s_1,a_3)w(a_3|s_1)Q_{\theta_{\mathrm{old}}}(s_1,a_3) \\
                     &= 5\times 1.8\times 10 + 5\times 0.9\times 4 + 5\times 0.3\times 0 = 90.0 + 18.0 + 0 = 108.0, \\
S_{\mathrm{IS}}(s_2) &= N(s_2,a_1)w(a_1|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_1) + N(s_2,a_2)w(a_2|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_2) + N(s_2,a_3)w(a_3|s_2)Q_{\theta_{\mathrm{old}}}(s_2,a_3) \\
                     &= 3\times 0.6\times 6 + 3\times 2.1\times 12 + 3\times 0.3\times 2 = 10.8 + 75.6 + 1.8 = 88.2, \\
S_{\mathrm{IS}}(s_3) &= N(s_3,a_1)w(a_1|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_1) + N(s_3,a_2)w(a_2|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_2) + N(s_3,a_3)w(a_3|s_3)Q_{\theta_{\mathrm{old}}}(s_3,a_3) \\
                     &= 2\times 0.3\times 2 + 2\times 0.6\times 5 + 2\times 2.1\times 15 = 1.2 + 6.0 + 63.0 = 70.2, \\
\hat{J}_{\mathrm{IS}}^{(\text{B})} &= \frac{S_{\mathrm{IS}}(s_1) + S_{\mathrm{IS}}(s_2) + S_{\mathrm{IS}}(s_3)}{N} = \frac{108.0 + 88.2 + 70.2}{30} = \frac{266.4}{30} = \mathbf{8.88}!
\end{aligned}
$$

<strong>由该三状态算例可归纳出三点结论</strong>：

1. <strong>$q$ 的真正身份</strong>：无论是方式 A（$q=\pi_{\theta_{\mathrm{old}}}$）还是方式 B（$q=\text{均匀分布}$），只要分母严格对应“<strong>这批动作样本当初究竟是谁抽出来的</strong>”，最终都能精准还原出同一个新策略真值 $8.88$。
2. <strong>样本复用价值</strong>：一旦我们手里存好了这批样本 $(s_n, a_n)$、对应的抽样概率 $q(a_n|s_n)$ 以及测得的 $Q_{\theta_{\mathrm{old}}}(s_n,a_n)$，接下来无论把新策略 $\pi_\theta$ 调整成什么新参数，只需重新计算分子 $\pi_\theta(a_n|s_n)$ 即可随即估出新目标，<strong>全程无需再碰环境</strong>。
3. <strong>边界警示</strong>：若某状态下存在动作满足 $\pi_\theta(a|s)>0$ 但 $q(a|s)=0$（违反支集覆盖），样本里永远抽不到该动作，估计必然失真；若 $q(a|s)$ 极小而 $\pi_\theta(a|s)$ 较大，权重会剧烈放大，导致单样本方差爆炸。

:::

将上述三步（式 (17)–(19)）合并，我们就得到了与原文式 (13) <strong>完全等价</strong>的期望形式优化问题——原文式 (14)：

$$
\begin{aligned}
        \max_{\theta}   &  \mathbb{E}_{s \sim \rho_{\theta_{\mathrm{old}}},\; a \sim q} \left[ \frac{\pi_\theta(a|s)}{q(a|s)} Q_{\theta_{\mathrm{old}}}(s,a) \right] \\
        \text{subject to}   &  \mathbb{E}_{s \sim \rho_{\theta_{\mathrm{old}}}} \Big[  D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big) \Big] \le \delta.
    \end{aligned}
    \tag{原文 14}
$$

至此，剩下的工作非常清晰：<strong>把原文式 (14) 中的期望 $\mathbb{E}[\cdot]$ 替换为样本均值，把真实的 $Q_{\theta_{\mathrm{old}}}(s,a)$ 替换为蒙特卡洛经验估计 $\hat{Q}(s,a)$</strong>！

::: math-toolbox 数学工具箱：蒙特卡洛估计（Monte Carlo Estimation）
若需计算分布 $p$ 下的期望 $\mu =  \mathbb{E}_{x \sim p}[f(x)]$ 但无法解析求和/积分，只需独立采样 $x_1, \dots, x_N \sim p$，用样本均值

$$
\hat{\mu}_N = \frac{1}{N} \sum_{n=1}^{N} f(x_n)
$$

作为无偏估计量（$\mathbb{E}[\hat{\mu}_N] = \frac{1}{N}\sum_{n=1}^N  \mathbb{E}[f(x_n)] = \mu$）；由大数定律，当样本数 $N \to \infty$ 时 $\hat{\mu}_N \to \mu$。
:::

论文为此设计了两种经典的采样方案：<strong>Single Path（单路径法）</strong> 与 <strong>Vine（藤蔓法）</strong>，如图 3 所示。

![图 3：Single Path（左）与 Vine（右）两种采样方案结构对比（论文原图 Fig. 1）](/images/reading-notes/trpo/paper_fig01.png)

### 5.2 单路径采样法（Single Path）——无需重置环境的通用采样方案

这是策略梯度方法中最经典、最通用的采样方式：

1. <strong>收集轨迹</strong>：从初始分布采样 $s_0 \sim \rho_0$，使用旧策略 $\pi_{\theta_{\mathrm{old}}}$ 与环境交互，生成若干条完整轨迹：

$$
\tau = (s_0, a_0, s_1, a_1, \dots, s_{T-1}, a_{T-1}, s_T).
$$

  由于所有动作都是直接由旧策略采样的，因此提议分布就是旧策略本身：

$$
q(a|s) = \pi_{\theta_{\mathrm{old}}}(a|s).
$$

2. <strong>估计 $Q$ 值</strong>：对轨迹上的每一个状态-动作对 $(s_t, a_t)$，直接计算从该时刻起的未来折扣回报之和作为蒙特卡洛无偏估计：

$$
\hat{Q}_{\theta_{\mathrm{old}}}(s_t, a_t) = \sum_{l=0}^{T-t-1} \gamma^l r(s_{t+l}). \tag{20}
$$

  （注：若轨迹按未折扣方式等权平均采样自多条定长轨迹，实践中常结合时间步加权或直接作为 $\rho_{\theta_{\mathrm{old}}}$ 的近似样本，并用优势估计 $\hat{A}_t$ 减方差。）
3. <strong>构造样本目标与约束</strong>：将收集到的全部 $N$ 个状态-动作对 $\{(s_n, a_n)\}_{n=1}^N$ 代入原文式 (14)，得到经验优化问题：

$$
\begin{aligned}
            \max_{\theta}   & \frac{1}{N} \sum_{n=1}^{N} \frac{\pi_\theta(a_n | s_n)}{\pi_{\theta_{\mathrm{old}}}(a_n | s_n)} \hat{Q}_{\theta_{\mathrm{old}}}(s_n, a_n) \\
            \text{subject to}   & \frac{1}{N} \sum_{n=1}^{N}  D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s_n) \| \pi_\theta(\cdot|s_n)\big) \le \delta.
        \end{aligned} \tag{21}
$$

<strong>优缺点剖析</strong>：Single Path 最大的优点是<strong>完全无模型（Model-Free）且无需环境状态重置</strong>，可以直接部署在真实物理机器人上；缺点是每个状态 $s_n$ 只尝试了一个动作 $a_n$，且只跑了一条随机轨迹，因此 $\hat{Q}$ 的估计方差很高（难以分辨某次高回报究竟是因为选了好动作，还是因为碰巧遇到顺风噪声）。

::: tex-amber 数值算例：Single Path 估计受环境随机噪声影响的高方差算例
设机器人在有随机阵风的跑道上行走，在状态 $s$ 下有两个动作 $a_1, a_2$：

- <strong>真实动作价值</strong>：$Q(s,a_1) = 10$，$Q(s,a_2) = 8$（$a_1$ 明显更优，真实差距 $\Delta Q := Q(s,a_1) - Q(s,a_2) = \mathbf{+2}$）；
- <strong>环境阵风噪声</strong>：每条轨迹随机遭遇均值为 $0$ 的阵风 $\xi \in \{-15,\; +15\}$（逆风、顺风各占 $50\%$ 概率），其均值与方差为：

$$
\mathbb{E}[\xi] = 0.5\times(-15) + 0.5\times(+15) = 0, \qquad
\operatorname{Var}(\xi) = 0.5\times(-15)^2 + 0.5\times(+15)^2 - 0^2 = \mathbf{225}.
$$

<strong>第 1 步：列举 Single Path 的全部 4 种独立噪声组合</strong>

在 Single Path 下，测试 $a_1$ 与 $a_2$ 处于两条<strong>各自独立</strong>的轨迹中，分别遭遇独立阵风 $\xi_1 \perp \xi_2$，因此单轨迹回报估计为 $\hat{Q}_1 = 10 + \xi_1$、$\hat{Q}_2 = 8 + \xi_2$，两者差值估计为 $\Delta\hat{Q} := \hat{Q}_1 - \hat{Q}_2 = 2 + (\xi_1 - \xi_2)$。全部 4 种等概率结果（每种概率均为 $0.5\times 0.5 = 25\%$）如下表所示：

| <strong>情形</strong> | <strong>概率</strong> | <strong>阵风 $(\xi_1,\xi_2)$</strong> | <strong>$\hat{Q}_1$</strong> | <strong>$\hat{Q}_2$</strong> | <strong>差值 $\Delta\hat{Q} = \hat{Q}_1 - \hat{Q}_2$ 与判断结果</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 情形 1 | $25\%$ | $(+15,\; +15)$ | $+25$ | $+23$ | $+2$（准确反映真实差距） |
| 情形 2 | $25\%$ | $(-15,\; -15)$ | $-5$ | $-7$ | $+2$（准确反映真实差距） |
| 情形 3 | $25\%$ | $(+15,\; -15)$ | $+25$ | $-7$ | $+32$（将真实差距夸大 $16$ 倍） |
| 情形 4 | $25\%$ | $(-15,\; +15)$ | $-5$ | $+23$ | $\mathbf{-28}$（<strong>完全颠倒</strong>，误判 $a_2$ 更好 $28$ 分） |

<strong>第 2 步：逐项计算期望、方差与信噪比（分析“无偏但高方差”的本质）</strong>

- <strong>期望（严格无偏）</strong>：

$$
\mathbb{E}[\Delta\hat{Q}] = \frac{1}{4}\big[(+2) + (+2) + (+32) + (-28)\big] = \frac{8}{4} = \mathbf{+2} = \Delta Q.
$$

- <strong>方差（两种方式验证）</strong>：按定义逐项展开，并用独立变量方差公式对照：

$$
\begin{aligned}
\operatorname{Var}(\Delta\hat{Q}) &= \frac{1}{4}\Big[(2-2)^2 + (2-2)^2 + (32-2)^2 + (-28-2)^2\Big]
                                     = \frac{0 + 0 + 900 + 900}{4} = \mathbf{450}; \\
\operatorname{Var}(\Delta\hat{Q}) &= \operatorname{Var}(\hat{Q}_1) + \operatorname{Var}(\hat{Q}_2) - 2\underbrace{\operatorname{Cov}(\hat{Q}_1,\hat{Q}_2)}_{=0\text{（独立轨迹）}}
                                     = 225 + 225 - 0 = \mathbf{450}.
\end{aligned}
$$

- <strong>标准差与信噪比</strong>：单次对比的噪声标准差高达 $\sigma(\Delta\hat{Q}) = \sqrt{450} \approx \mathbf{21.21}$，是真实信号 $+2$ 的 <strong>$10.6$ 倍</strong>（信噪比仅为 $2 / 21.21 \approx 0.094$），真实优劣被环境噪声严重淹没。

<strong>第 3 步：高方差对策略更新与样本量的直接冲击</strong>

1. <strong>高达 $25\%$ 概率把策略推向反方向</strong>：一旦落入情形 4（$\hat{Q}_1=-5,\; \hat{Q}_2=+23$），将其代入 Single Path 样本目标 (21) 优化时，算法会大幅提高劣动作 $a_2$ 的概率、压低好动作 $a_1$ 的概率，导致策略性能剧烈震荡。
2. <strong>仅凭“多跑轨迹”压方差代价极高</strong>：若独立采样 $M$ 组轨迹取平均，差值均值的标准差为 $\sigma_M = \frac{\sqrt{450}}{\sqrt{M}}$。要让噪声标准差压到真实信号 $+2$ 以下（$\sigma_M < 2$），至少需要：

$$
\frac{\sqrt{450}}{\sqrt{M}} < 2
\implies M > \frac{450}{4} = 112.5
\implies M \ge \mathbf{113}\text{ 组独立轨迹}.
$$

仅仅为了在<strong>一个状态</strong>上可靠分辨两个动作的优劣，Single Path 就需要上百条独立轨迹——这正是下一节 Vine 引入“状态重置 + 公共随机数（CRN）”来抵消环境噪声的直接动机。
:::

### 5.3 藤蔓采样法（Vine）——借助重置、CRN 与 SNIS 大幅压缩估计方差

为有效降低优势函数（即同一状态下不同动作的 $Q$ 值之差）的估计方差，论文提出了名为 <strong>Vine（藤蔓）</strong> 的方法——主干轨迹像藤蔓的主茎，在选定的节点处分叉出多条短枝：

1. <strong>生成主干轨迹与展开集合（Rollout Set）</strong>：用当前策略 $\pi_{\theta_i}$ 跑若干条“主干轨迹（Trunk Trajectories）”，从中选取一个包含 $N$ 个状态的集合 $\{s_1, s_2, \dots, s_N\}$，称为<strong>展开集合</strong>。
2. <strong>多动作采样与状态重置分支展开</strong>：对展开集合中的每一个状态 $s_n$，从提议分布 $q(\cdot|s_n)$ 中独立采样 $K$ 个动作 $a_{n,1}, a_{n,2}, \dots, a_{n,K}$（论文经验：连续控制如机器人取 $q = \pi_{\theta_i}$ 效果好；离散控制如 Atari 取均匀分布 $q = \mathrm{Uniform}(\mathcal{A})$ 探索更充分）。随后，将仿真器<strong>反复重置回状态 $s_n$</strong>，分别执行动作 $a_{n,k}$ 并模拟一段短轨迹（Branch Rollout），得到经验估计 $\hat{Q}_{\theta_i}(s_n, a_{n,k})$。
3. <strong>公共随机数（CRN）方差缩减</strong>：对同一个状态 $s_n$ 伸出的 $K$ 条分支，强制使用<strong>完全相同的随机数种子序列</strong> $\xi$ 来驱动后续的策略采样和环境转移噪声。

::: math-toolbox 数学工具箱：公共随机数（Common Random Numbers, CRN）方差缩减原理
欲比较两个随机估计量 $X$ 和 $Y$ 的差值 $X - Y$（例如同一状态下选动作 $a_{n,1}$ 和 $a_{n,2}$ 的回报之差 $\Delta\hat{Q} = \hat{Q}(s_n,a_{n,1};\xi) - \hat{Q}(s_n,a_{n,2};\xi)$），其方差满足：

$$
\operatorname{Var}(X - Y) =  \operatorname{Var}(X) +  \operatorname{Var}(Y) - 2 \operatorname{Cov}(X, Y).
$$

当两条分支共享相同的随机种子 $\xi$（相当于在“同一个平行宇宙的同样风速和干扰下”测试两个不同动作）时，外部随机扰动高度同向，使得协方差 $\operatorname{Cov}(X,Y) > 0$ 且数值很大，从而让噪声在差值中大幅抵消！
:::

::: tex-amber 数值算例：续上例：CRN 如何把阵风噪声的方差从 $450$ 压到 $0$？
承接 5.2 节的阵风跑道例子（$Q(s,a_1)=10,\; Q(s,a_2)=8$，随机阵风 $\xi\in\{-15,+15\},\;  \operatorname{Var}(\xi)=225$）：

- <strong>独立随机种子（Single Path）</strong>：两次测试遇到独立阵风 $\xi_1 \perp \xi_2$，协方差 $\operatorname{Cov}=0$，差值方差高达 $\operatorname{Var}(\hat{Q}_1-\hat{Q}_2) = 225 + 225 = \mathbf{450}$（标准差 $\approx 21.2$），把 $+2$ 的真实差距完全淹没；
- <strong>公共随机数（Vine $+$ CRN）</strong>：重置到状态 $s$ 后，强制让两条分支共用同一阵风 $\xi$，于是 $\hat{Q}_1-\hat{Q}_2 = (10+\xi)-(8+\xi) \equiv \mathbf{+2}$！此时 $\operatorname{Cov}=225$，差值方差 $\operatorname{Var}(\hat{Q}_1-\hat{Q}_2) = 225 + 225 - 2\times 225 = \mathbf{0}$，一次对比就能精准识别出 $a_1$ 更优！

:::

在得到单个状态 $s_n$ 上 $K$ 个动作的估计 $\hat{Q}(s_n, a_{n,k})$ 后，如何构造该状态对代理目标 $L_{\theta_{\mathrm{old}}}(\theta)$ 的局部贡献 $L_n(\theta)$？论文分两种动作空间给出公式：

<strong>情形一：小规模有限离散动作空间（原文式 15）</strong> 
若动作空间 $\mathcal{A} = \{a_1, a_2, \dots, a_K\}$ 很小，我们可以直接对<strong>每一个可能动作</strong>都做一次分支展开，不再需要重要性采样，直接精确求和：

$$
L_n(\theta) = \sum_{k=1}^{K} \pi_\theta(a_k | s_n) \hat{Q}(s_n, a_k).
    \tag{原文 15}
$$

<strong>情形二：大规模或连续动作空间——自归一化估计器（原文式 16）</strong> 

::: math-toolbox 数学工具箱：自归一化重要性采样（SNIS）的严格证明与直觉
普通 IS 估计量把 $K$ 个加权样本除以样本数 $K$：$\hat{\mu}_{\mathrm{IS}} = \frac{1}{K}\sum_{k=1}^K w(x_k) f(x_k)$（其中 $w(x_k) = \frac{p(x_k)}{q(x_k)}$），而 SNIS 将分母替换为<strong>实际采样权重之和</strong>：

$$
\hat{\mu}_{\mathrm{SNIS}} = \frac{\sum_{k=1}^K w(x_k) f(x_k)}{\sum_{k=1}^K w(x_k)}
= \sum_{k=1}^{K} \tilde{w}_k\, f(x_k),
\qquad \text{其中归一化权重 } \tilde{w}_k := \frac{w(x_k)}{\sum_{j=1}^K w(x_j)}.
$$

<strong>（a）数学推导与强一致性证明</strong>：

- <em>第一步（权重的期望恒等于 $1$）</em>：在支集覆盖前提下，

$$
\mathbb{E}_{x \sim q}\big[w(x)\big] = \sum_{x \in \mathcal{X}_q} q(x)\,\frac{p(x)}{q(x)} = \sum_{x \in \mathcal{X}_q} p(x) = 1.
$$

  因此真值 $\mu = \mathbb{E}_{x\sim p}[f(x)]$ 可改写为<strong>两个期望之商</strong>：

$$
\mu = \frac{\mu}{1} = \frac{\mathbb{E}_{x\sim q}[w(x) f(x)]}{\mathbb{E}_{x\sim q}[w(x)]}.
$$

- <em>第二步（分子分母同用样本均值估计，$\frac{1}{K}$ 自动约去）</em>：从 $q$ 独立采样 $x_1,\dots,x_K\sim q$，对分子的期望 $\mathbb{E}_q[wf]$ 和分母的期望 $\mathbb{E}_q[w]$ <strong>同时</strong>用样本均值替代，两处的 $\frac{1}{K}$ 恰好约去：

$$
\hat{\mu}_{\mathrm{SNIS}}
= \frac{\frac{1}{K}\sum_{k=1}^K w(x_k) f(x_k)}{\frac{1}{K}\sum_{k=1}^K w(x_k)}
= \frac{\sum_{k=1}^K w(x_k) f(x_k)}{\sum_{k=1}^K w(x_k)}.
$$

- <em>第三步（强一致性）</em>：由强大数定律（SLLN），当 $K\to\infty$ 时，分子 $\frac{1}{K}\sum_{k=1}^K w(x_k)f(x_k) \xrightarrow{\text{a.s.}} \mu$，分母 $\frac{1}{K}\sum_{k=1}^K w(x_k) \xrightarrow{\text{a.s.}} 1$；再由连续映射定理，

$$
\hat{\mu}_{\mathrm{SNIS}} \xrightarrow{\text{a.s.}} \frac{\mu}{1} = \mu \qquad (K \to \infty).
$$

  （注：因有限样本下 $\mathbb{E}[A/B]\ne \mathbb{E}[A]/\mathbb{E}[B]$，SNIS 存在微小的 $O(1/K)$ 有限样本偏差，但随 $K$ 增大迅速消失。）

<strong>（b）核心直觉：为何有限小样本下不宜硬除以 $K$，而要除以 $\sum w_k$？（沿用机器人跑道两动作例子）</strong>

沿用 5.2 节机器人跑道行走算例：状态 $s$ 下两动作的真实价值为 $Q(s,a_1)=10,\; Q(s,a_2)=8$；设<strong>提议分布（旧策略）</strong>为 $q(\cdot|s)=\pi_{\theta_{\mathrm{old}}}(\cdot|s)=(0.5,\;0.5)$，想评估的<strong>目标分布（新策略）</strong>为 $\pi_\theta(\cdot|s)=(0.8,\;0.2)$。此时新策略理论真值为 $\mu = 0.8\times 10 + 0.2\times 8 = \mathbf{9.6}$，两动作的重要性权重为 $w(a_1)=\frac{0.8}{0.5}=1.6,\; w(a_2)=\frac{0.2}{0.5}=0.4$。现在按旧策略 $q$ 独立抽 $K=2$ 个动作，权重和的理论期望应为 $2$，但在有限小样本下极易偏离：

- <strong>碰巧两次都抽到 $a_1$（权重 $1.6,\; 1.6$，权重和为 $3.2$）</strong>：普通 IS 硬除以 $K=2$ 得到 $\frac{1.6\times 10 + 1.6\times 10}{2} = \mathbf{16.0}$ 分——两动作最高仅 $10$ 分，却被放大成了 $16.0$ 分；而 SNIS 除以实际权重和 $3.2$ 得到 $\frac{1.6\times 10 + 1.6\times 10}{1.6+1.6} = \mathbf{10.0}$ 分，紧贴真值 $9.6$；
- <strong>碰巧两次都抽到 $a_2$（权重 $0.4,\; 0.4$，权重和为 $0.8$）</strong>：普通 IS 硬除以 $K=2$ 得到 $\frac{0.4\times 8 + 0.4\times 8}{2} = \mathbf{3.2}$ 分——两动作最低也有 $8$ 分，却缩水成了 $3.2$ 分；而 SNIS 除以实际权重和 $0.8$ 得到 $\frac{0.4\times 8 + 0.4\times 8}{0.4+0.4} = \mathbf{8.0}$ 分，依然落在合理范围内。

可见，普通 IS 在有限小样本下相当于用“总和并不等于 $100\%$ 的权重”（上例中一会儿 $160\%$、一会儿 $40\%$）去做平均，导致估计值剧烈抖动；而 SNIS 除以实际权重之和 $\sum w_k$，强行把这批样本的权重总和归一化为 $100\%$（$\sum \tilde{w}_k \equiv 1$），消除了这种整体放大或缩水的失真（全部 4 种抽样结果的完整方差对比见下文数值算例）。
:::

当动作空间连续或极大时，无法遍历所有动作，此时对从 $q = \pi_{\theta_{\mathrm{old}}}$ 采样的 $K$ 个动作使用上述 SNIS 估计器（Owen, 2013, Ch. 9）：

$$
L_n(\theta) = \frac{\displaystyle \sum_{k=1}^{K} \frac{\pi_\theta(a_{n,k} | s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k} | s_n)} \hat{Q}(s_n, a_{n,k})}{\displaystyle \sum_{k=1}^{K} \frac{\pi_\theta(a_{n,k} | s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k} | s_n)}}.
    \tag{原文 16}
$$

再对展开集合中的 $N$ 个状态取平均 $\hat{L}_{\theta_{\mathrm{old}}}(\theta) = \frac{1}{N}\sum_{n=1}^N L_n(\theta)$，即得完整目标估计及其梯度。

::: math-deriv 推导分析：为什么式 (16) 自动免去了对 $Q$ 值减基线（Baseline）？（与式 (18) 及普通 IS 期望/样本形式直接对照）
论文指出：“This self-normalized estimator removes the need to use a baseline for the $Q$-values (note that the gradient is unchanged by adding a constant to the $Q$-values).” 为了和 5.1 节式 (18) 中“用 $Q_{\theta_{\mathrm{old}}}(s,a)$ 替换 $A_{\theta_{\mathrm{old}}}(s,a) = Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s)$”完全对应，我们<strong>直接沿用原公式 $A_{\theta_{\mathrm{old}}}(s,a) = Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s)$</strong>，将普通重要性采样（IS）与自归一化重要性采样（SNIS）的<strong>期望形式</strong>和<strong>有限 $K$ 样本形式</strong>逐行对比：

1. <strong>对照一：普通重要性采样（IS）——期望下能消掉 $V_{\theta_{\mathrm{old}}}(s)$，但有限样本下消不掉</strong>

   - <em>理论期望形式</em>（对应 5.1 节式 (18) 与式 (19)）：

$$
\begin{aligned}
&\mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)} A_{\theta_{\mathrm{old}}}(s,a)\right]
= \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\Big(Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s)\Big)\right] \\
&\qquad = \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)} Q_{\theta_{\mathrm{old}}}(s,a)\right]
   - V_{\theta_{\mathrm{old}}}(s)\underbrace{\mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]}_{=\,\sum_a \pi_\theta(a|s) \equiv\, 1}.
\end{aligned}
$$

     在<strong>精确期望</strong>下，基线项退化为与 $\theta$ 无关的常数 $-V_{\theta_{\mathrm{old}}}(s)$，故理论公式里写 $Q_{\theta_{\mathrm{old}}}$ 与写 $A_{\theta_{\mathrm{old}}}$ 等价。

   - <em>落到有限 $K$ 样本形式（除以 $K$）</em>：

$$
\begin{aligned}
&\frac{1}{K}\sum_{k=1}^{K}\frac{\pi_\theta(a_k|s)}{\pi_{\theta_{\mathrm{old}}}(a_k|s)}\Big(\hat{Q}_{\theta_{\mathrm{old}}}(s,a_k) - V_{\theta_{\mathrm{old}}}(s)\Big) \\
&\qquad = \frac{1}{K}\sum_{k=1}^{K}\frac{\pi_\theta(a_k|s)}{\pi_{\theta_{\mathrm{old}}}(a_k|s)}\hat{Q}_{\theta_{\mathrm{old}}}(s,a_k)
   - V_{\theta_{\mathrm{old}}}(s)\underbrace{\left(\frac{1}{K}\sum_{k=1}^{K}\frac{\pi_\theta(a_k|s)}{\pi_{\theta_{\mathrm{old}}}(a_k|s)}\right)}_{\text{有限样本下 }\neq 1\text{，且依赖 }\theta}.
\end{aligned}
$$

     对 $\theta$ 求梯度，直接用 $\hat{Q}_{\theta_{\mathrm{old}}}$ 比用 $\hat{A}_{\theta_{\mathrm{old}}}=\hat{Q}_{\theta_{\mathrm{old}}}-V_{\theta_{\mathrm{old}}}$ 多出了非零噪声梯度：

$$
V_{\theta_{\mathrm{old}}}(s)\cdot\frac{1}{K}\sum_{k=1}^{K}\frac{\nabla_\theta \pi_\theta(a_k|s)}{\pi_{\theta_{\mathrm{old}}}(a_k|s)} \neq \mathbf{0},
$$

     虽然该项期望为 $\mathbf{0}$，但在有限样本下并不为 $\mathbf{0}$ 且方差很大，因此普通 IS 实际实现时<strong>必须减去基线 $V_{\theta_{\mathrm{old}}}(s)$</strong>。

2. <strong>对照二：自归一化重要性采样（SNIS）——期望形式与有限 $K$ 样本形式下都能精确约成 $1$</strong>

   - <em>理论期望形式</em>（分子分母同写成期望之商）：

$$
\begin{aligned}
&\frac{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)} A_{\theta_{\mathrm{old}}}(s,a)\right]}{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]}
= \frac{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\Big(Q_{\theta_{\mathrm{old}}}(s,a) - V_{\theta_{\mathrm{old}}}(s)\Big)\right]}{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]} \\
&\qquad = \frac{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)} Q_{\theta_{\mathrm{old}}}(s,a)\right]}{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]}
   - V_{\theta_{\mathrm{old}}}(s)\cdot\underbrace{\frac{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]}{\displaystyle \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)}\left[\frac{\pi_\theta(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)}\right]}}_{\equiv\, 1}.
\end{aligned}
$$

   - <em>落到有限 $K$ 样本形式（原文式 (16)，分子分母同用样本均值估计、约去 $\frac{1}{K}$）</em>：

$$
\begin{aligned}
&\frac{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}\Big(\hat{Q}(s_n,a_{n,k}) - V_{\theta_{\mathrm{old}}}(s_n)\Big)}{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}} \\
&\qquad = \underbrace{\frac{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}\hat{Q}(s_n,a_{n,k})}{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}}}_{=\, L_n(\theta)\text{（原文式 16）}}
   - V_{\theta_{\mathrm{old}}}(s_n)\cdot\underbrace{\frac{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}}{\displaystyle \sum_{k=1}^{K}\frac{\pi_\theta(a_{n,k}|s_n)}{\pi_{\theta_{\mathrm{old}}}(a_{n,k}|s_n)}}}_{\equiv\, 1\text{（对任意有限 }K\text{ 与 }\theta\text{ 恒成立）}} \\
&\qquad = L_n(\theta) - V_{\theta_{\mathrm{old}}}(s_n).
\end{aligned}
$$

     两边对参数 $\theta$ 求梯度，由于 $-V_{\theta_{\mathrm{old}}}(s_n)$ 不依赖 $\theta$，其导数恒为 $\mathbf{0}$——也就是说，<strong>哪怕在任意有限样本 $K$ 下，直接用 $\hat{Q}(s_n,a_{n,k})$ 与减去基线 $V_{\theta_{\mathrm{old}}}(s_n)$ 改用 $\hat{A}(s_n,a_{n,k})$ 得到的梯度严格一致</strong>，从而自动免去了减基线。
:::

::: tex-amber 数值算例：普通 IS（除以 $K$）vs. 自归一化 SNIS（除以权重之和）：机器人跑道两动作方差对比算例
沿用 5.2 节机器人跑道行走算例（状态 $s$ 下有 2 个动作 $a_1, a_2$）：

- <strong>动作价值</strong>：$Q(s,a_1) = 10$，$Q(s,a_2) = 8$（两个动作的价值均在 $[8, 10]$ 内）；
- <strong>提议分布（旧策略）与目标分布（新策略）</strong>：$q(\cdot|s) = \pi_{\theta_{\mathrm{old}}}(\cdot|s) = (0.5,\; 0.5)$，$\pi_\theta(\cdot|s) = (0.8,\; 0.2)$；
- <strong>理论真值与权重</strong>：

$$
\begin{aligned}
\mu &= 0.8\times 10 + 0.2\times 8 = 8.0 + 1.6 = \mathbf{9.6}, \\
w(a_1) &= \frac{0.8}{0.5} = \mathbf{1.6}, \qquad w(a_2) = \frac{0.2}{0.5} = \mathbf{0.4} \qquad (\mathbb{E}_q[w] = 0.5\times 1.6 + 0.5\times 0.4 = 1.0).
\end{aligned}
$$

<strong>第 1 步：从旧策略 $q$ 独立采样 $K=2$ 个动作，列出全部 4 种等概率结果（各占 $25\%$）</strong>

| <strong>样本 $(a^{(1)},a^{(2)})$</strong> | <strong>概率</strong> | <strong>权重 $(w_1,w_2)$</strong> | <strong>权重和</strong> | <strong>普通 IS（除以 $K=2$）</strong> | <strong>SNIS（除以权重和）</strong> |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $(a_1, a_1)$ | $25\%$ | $(1.6,\, 1.6)$ | $3.2$ | $\frac{1.6\times 10 + 1.6\times 10}{2} = \mathbf{16.0}$ | $\frac{1.6\times 10 + 1.6\times 10}{3.2} = \mathbf{10.0}$ |
| $(a_1, a_2)$ | $25\%$ | $(1.6,\, 0.4)$ | $2.0$ | $\frac{1.6\times 10 + 0.4\times 8}{2} = \mathbf{9.6}$ | $\frac{1.6\times 10 + 0.4\times 8}{2.0} = \mathbf{9.6}$ |
| $(a_2, a_1)$ | $25\%$ | $(0.4,\, 1.6)$ | $2.0$ | $\frac{0.4\times 8 + 1.6\times 10}{2} = \mathbf{9.6}$ | $\frac{0.4\times 8 + 1.6\times 10}{2.0} = \mathbf{9.6}$ |
| $(a_2, a_2)$ | $25\%$ | $(0.4,\, 0.4)$ | $0.8$ | $\frac{0.4\times 8 + 0.4\times 8}{2} = \mathbf{3.2}$ | $\frac{0.4\times 8 + 0.4\times 8}{0.8} = \mathbf{8.0}$ |

可见，当抽到 $(a_1,a_1)$ 时权重和为 $3.2 \neq 2$，普通 IS 硬除以 $2$ 估出 $\mathbf{16.0}$（远超最高分 $10$）；抽到 $(a_2,a_2)$ 时权重和仅 $0.8$，普通 IS 又骤降至 $\mathbf{3.2}$（远低于最低分 $8$）。而 SNIS 除以实际权重和后，所有估计值均落在 $[8, 10]$ 内。

<strong>第 2 步：逐项对比期望、方差与均方误差（$\mathrm{MSE} = \operatorname{Var} + \text{偏差}^2$）</strong>

- <strong>普通 IS（除以 $K=2$）</strong>：

$$
\begin{aligned}
\mathbb{E}[\hat{\mu}_{\mathrm{IS}}] &= \frac{16.0 + 9.6 + 9.6 + 3.2}{4} = \mathbf{9.6} \quad (\text{偏差 } = 0), \\
\operatorname{Var}(\hat{\mu}_{\mathrm{IS}}) &= \frac{(16.0-9.6)^2 + 0 + 0 + (3.2-9.6)^2}{4} = \frac{40.96 + 40.96}{4} = \mathbf{20.48}, \\
\mathrm{MSE}_{\mathrm{IS}} &= 20.48 + 0^2 = \mathbf{20.48} \quad (\text{标准差 } \approx 4.53).
\end{aligned}
$$

- <strong>自归一化 SNIS（除以 $\sum w_k$）</strong>：

$$
\begin{aligned}
\mathbb{E}[\hat{\mu}_{\mathrm{SNIS}}] &= \frac{10.0 + 9.6 + 9.6 + 8.0}{4} = \mathbf{9.3} \quad (\text{微小偏差 } = -0.3), \\
\operatorname{Var}(\hat{\mu}_{\mathrm{SNIS}}) &= \frac{(10.0-9.3)^2 + 2\times(9.6-9.3)^2 + (8.0-9.3)^2}{4} = \frac{2.36}{4} = \mathbf{0.59}, \\
\mathrm{MSE}_{\mathrm{SNIS}} &= 0.59 + (-0.3)^2 = \mathbf{0.68} \quad (\text{标准差 } \approx 0.77).
\end{aligned}
$$

<strong>结论</strong>：在 $K=2$ 的小样本下，SNIS 仅付出了 $-0.3$ 的微小偏差，却换来了<strong>方差下降 $34.7$ 倍（$20.48 \to 0.59$）、均方误差下降 $30.1$ 倍（$20.48 \to 0.68$）</strong>的显著收益——这正是 TRPO 在连续动作 Vine 采样（原文式 16）中采用自归一化估计器的根本原因。
:::

### 5.4 Single Path 与 Vine 的全面对比与适用场景

表 2 总结了两种采样估计方案的核心异同：

<strong>Single Path 与 Vine 采样估计方案对比</strong>

| <strong>对比维度</strong> | <strong>Single Path（单路径法）</strong> | <strong>Vine（藤蔓法）</strong> |
| :--- | :--- | :--- |
| <strong>环境要求</strong> | 无需状态重置，完全无模型，可直接用于真实物理系统 | <strong>必须支持将环境重置到任意历史状态</strong>，通常仅适用于仿真器 |
| <strong>提议分布 $q$</strong> | 固定为 $q(a\mid s) = \pi_{\theta_{\mathrm{old}}}(a\mid s)$ | 灵活可选（连续控制选 $\pi_{\theta_{\mathrm{old}}}$，离散控制可选均匀分布以增强探索） |
| <strong>估计方差</strong> | 较高（每个状态仅采样 1 个动作，难以区分状态好坏与动作好坏） | <strong>显著更低</strong>（同状态多动作对比 + CRN 消除环境噪声 + SNIS 自动消基线） |
| <strong>仿真开销</strong> | 每采集 1 个 $Q$ 值样本只需 1 步前向（轨迹上所有步复用） | 为获得 1 个展开状态的局部估计需执行 $K$ 条分支展开，仿真步数开销大 |
| <strong>典型优势场景</strong> | 样本采集受限、无法重置环境、真实机器人部署 | 高方差/强探索需求仿真任务（如 Atari Q*bert、Breakout 等） |

::: math-deriv 第 1–5 章核心公式演变全景：从“最大化期望收益”到 TRPO 最终理论与样本公式
前五章构成了 TRPO 从原始强化学习目标到可执行样本优化问题的完整推导链条。下面按逻辑顺序串联核心公式组，并标明每一步属于<strong>严格等价</strong>、<strong>理论放缩</strong>还是<strong>启发式/采样近似</strong>：

1. <strong>第 2 章起点：原始目标（原文式 1）$\longrightarrow$ 性能差恒等式（原文式 2）</strong>

$$
\max_{\pi}\;\eta(\pi)
\quad\xrightarrow{\text{严格恒等}}\quad
\eta(\tilde{\pi}) = \eta(\pi) + \sum_{s} \rho_{\tilde{\pi}}(s)\sum_{a}\tilde{\pi}(a|s) A_\pi(s,a).
$$

   <em>痛点</em>：右侧仍包含未知的新策略状态访问分布 $\rho_{\tilde{\pi}}(s)$，无法直接优化。

2. <strong>第 2 章核心近似：构造局部代理目标 $L_\pi(\tilde{\pi})$（原文式 3）</strong>

$$
L_\pi(\tilde{\pi}) = \eta(\pi) + \sum_{s} \rho_{\pi}(s)\sum_{a}\tilde{\pi}(a|s) A_\pi(s,a).
$$

   <em>使用的近似</em>：<strong>一阶局部状态分布近似</strong>——用已知的旧状态分布 $\rho_\pi$ 直接替换未知的新状态分布 $\rho_{\tilde{\pi}}$（在 $\tilde{\pi}=\pi$ 处与 $\eta(\tilde{\pi})$ 函数值及一阶梯度严格相等，但远离 $\pi$ 时误差增大）。

3. <strong>第 2–3 章理论下界演变：从混合系数 $\alpha$ $\longrightarrow$ $D_{\mathrm{TV}}^{\max}$ $\longrightarrow$ $D_{\mathrm{KL}}^{\max}$（原文式 6 $\to$ 式 8 $\to$ 式 9）</strong>

$$
\begin{aligned}
\eta(\pi_{\mathrm{new}})
&\ge L_{\pi_{\mathrm{old}}}(\pi_{\mathrm{new}}) - \frac{2\epsilon\gamma}{(1-\gamma)^2}\,\alpha^2
  && \text{（CPI 混合策略，式 6）} \\
\eta(\pi_{\mathrm{new}})
&\ge L_{\pi_{\mathrm{old}}}(\pi_{\mathrm{new}}) - \frac{4\epsilon\gamma}{(1-\gamma)^2}\,\big(D_{\mathrm{TV}}^{\max}(\pi_{\mathrm{old}},\pi_{\mathrm{new}})\big)^2
  && \text{（}\alpha\text{-耦合，式 8）} \\
\eta(\pi_{\mathrm{new}})
&\ge L_{\pi_{\mathrm{old}}}(\pi_{\mathrm{new}}) - C\,D_{\mathrm{KL}}^{\max}(\pi_{\mathrm{old}},\pi_{\mathrm{new}}),
\quad C = \frac{4\epsilon\gamma}{(1-\gamma)^2}
  && \text{（Pinsker 放缩，式 9）}.
\end{aligned}
$$

   <em>使用的变化与放缩</em>：先借 <strong>$\alpha$-耦合</strong>把受限的混合策略推广到任意随机策略（$\alpha\to D_{\mathrm{TV}}^{\max}$）；再借<strong>Pinsker 不等式放缩</strong>（$(D_{\mathrm{TV}}^{\max})^2\le D_{\mathrm{KL}}^{\max}$），把在 $\pi_{\mathrm{new}}=\pi_{\mathrm{old}}$ 处不可微的 $D_{\mathrm{TV}}^{\max}$ 换成二阶光滑可微的 $D_{\mathrm{KL}}^{\max}$，从而建立 MM 单调改进框架（原文式 10）。

4. <strong>第 4 章实用化松弛：惩罚改约束（原文式 11）$\longrightarrow$ 最大 KL 改平均 KL（原文式 12）</strong>

$$
\max_{\theta}\; L_{\theta_{\mathrm{old}}}(\theta)\;\;\text{s.t.}\;D_{\mathrm{KL}}^{\max}(\theta_{\mathrm{old}},\theta)\le\delta
\quad\xrightarrow{\text{启发式近似}}\quad
\max_{\theta}\; L_{\theta_{\mathrm{old}}}(\theta)\;\;\text{s.t.}\;\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}(\theta_{\mathrm{old}},\theta)\le\delta.
$$

   <em>使用的两步启发式近似</em>：（i）<strong>惩罚项 $\to$ 硬约束 $\delta$</strong>：因理论惩罚系数 $C$ 过大导致步长微乎其微，改用步长超参 $\delta$ 直接限定信赖域；（ii）<strong>最大 KL $\to$ 平均 KL</strong>：高维/连续状态空间无法对所有状态施加 $\max_s D_{\mathrm{KL}} \le \delta$，改用旧状态分布下的平均 KL 散度 $\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}(\theta_{\mathrm{old}},\theta)=\mathbb{E}_{s\sim\rho_{\theta_{\mathrm{old}}}}[D_{\mathrm{KL}}(\pi_{\theta_{\mathrm{old}}}(\cdot|s)\|\pi_\theta(\cdot|s))]$ 近似最坏情况约束。

5. <strong>第 5 章严格等价改写：解析求和（原文式 13）$\longrightarrow$ TRPO 最终理论优化公式（原文式 14）</strong>

$$
\max_{\theta} \; \mathbb{E}_{s \sim \rho_{\theta_{\mathrm{old}}},\; a \sim q}\left[\frac{\pi_\theta(a|s)}{q(a|s)} Q_{\theta_{\mathrm{old}}}(s,a)\right],
\qquad \text{s.t. }\; \mathbb{E}_{s \sim \rho_{\theta_{\mathrm{old}}}}\Big[D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big)\Big] \le \delta.
$$

   <em>使用的变换（全部严格等价，零近似误差）</em>：删去常数 $\eta(\theta_{\mathrm{old}})$（得式 13）$\to$ 归一化状态分布省去 $\frac{1}{1-\gamma}$ $\to$ 用 $Q_{\theta_{\mathrm{old}}}$ 替换 $A_{\theta_{\mathrm{old}}}=Q_{\theta_{\mathrm{old}}}-V_{\theta_{\mathrm{old}}}$ 省去常数 $-\mathbb{E}[V_{\theta_{\mathrm{old}}}]$ $\to$ 引入固定提议分布 $q(a|s)$ 做<strong>重要性采样（IS）</strong>恒等改写。

6. <strong>第 5 章样本落地：从式 (14) 到可执行样本优化（Single Path / Vine）</strong>

   用<strong>蒙特卡洛样本均值</strong>替代 $\mathbb{E}[\cdot]$、用轨迹回报 $\hat{Q}$ 替代真实 $Q_{\theta_{\mathrm{old}}}$：

   - <strong>Single Path（式 (21)）</strong>：取 $q=\pi_{\theta_{\mathrm{old}}}$，用完整轨迹单步复用近似（无偏、高方差，工程常减基线 $V$）；
   - <strong>Vine 离散（原文式 15）与连续（原文式 16）</strong>：展开集均值 + 状态重置短分支 + <strong>公共随机数（CRN）</strong>压方差；连续动作再引入<strong>自归一化重要性采样（SNIS）</strong>近似（$O(1/K)$ 微小偏差、极低方差、自动免基线）。

| <strong>演变环节</strong> | <strong>数学性质</strong> | <strong>核心变化 / 所用近似</strong> |
| :--- | :--- | :--- |
| $\eta(\pi)\to$ 式 (2) | 严格恒等 | 性能差恒等式（含未知 $\rho_{\tilde{\pi}}$） |
| 式 (2) $\to$ 式 (3) | <strong>局部近似</strong> | 用旧状态分布 $\rho_\pi$ 近似 $\rho_{\tilde{\pi}}$，构造代理目标 $L_\pi(\tilde{\pi})$ |
| $\alpha \to D_{\mathrm{TV}}^{\max} \to D_{\mathrm{KL}}^{\max}$（式 6–9） | <strong>理论放缩</strong> | $\alpha$-耦合推广 + Pinsker 不等式 $(D_{\mathrm{TV}}^{\max})^2\le D_{\mathrm{KL}}^{\max}$（保下界） |
| 式 (9–10) $\to$ 式 (11) $\to$ 式 (12) | <strong>启发式近似</strong> | 惩罚系数 $C\to$ 硬约束 $\delta$；最坏状态 $D_{\mathrm{KL}}^{\max} \to$ 平均 $\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}$ |
| 式 (12) $\to$ 式 (13) $\to$ 式 (14) | 严格等价 | 去常数/缩放 + $A\to Q$ + 重要性采样（<strong>TRPO 最终理论公式</strong>） |
| 式 (14) $\to$ 式 (21) / 式 (15–16) | <strong>采样近似</strong> | 蒙特卡洛样本均值 + 轨迹 $\hat{Q}$（Vine 另加截断短分支、CRN 与 SNIS） |
:::

## 6. 实用算法与高效数值求解（Practical Algorithm）

第 5 节已将抽象理论优化转化为基于样本的经验约束优化问题（式 (21) 或 Vine 形式）。当策略 $\pi_\theta$ 为包含数万参数的神经网络时，原文式 (14) 的样本版仍是<strong>高维、非凸、带非线性不等式约束</strong>的优化问题。本章结合论文附录 C，按<strong>“完整算法流程 $\to$ 各步骤落地目标 $\to$ 所需数学工具 $\to$ 详细推导”</strong>的顺序，说明 TRPO 如何以接近单次普通梯度的计算代价近似求解该约束优化问题。

### 6.1 TRPO 实用算法流程与步骤拆解

先列出 TRPO 实用算法的完整执行流程，以便对照后续各小节分别对应的算法行号与工程目标：

::: tex-theorem 算法流程：TRPO 实用算法完整流程（综合原文第 5、6 节与附录 C）
<strong>输入</strong>：初始策略参数 $\theta_0$，信赖域半径 $\delta$（如 $0.01$），CG 迭代次数 $k$（如 $10$），线性搜索衰减率 $\alpha \in (0,1)$，最大回溯步数 $J_{\max}$。

1. <strong>For</strong> $i = 0, 1, 2, \dots$ 直至收敛 <strong>do</strong>：
2. &nbsp;&nbsp;&nbsp;&nbsp;令 $\theta_{\mathrm{old}} \leftarrow \theta_i$。
3. &nbsp;&nbsp;&nbsp;&nbsp;使用 <strong>Single Path</strong> 或 <strong>Vine</strong> 采样，收集样本集 $\mathcal{D} = \{(s_n, a_n, \hat{Q}_n)\}_{n=1}^N$。
4. &nbsp;&nbsp;&nbsp;&nbsp;构造经验代理目标 $\hat{L}_{\theta_{\mathrm{old}}}(\theta)$ 与经验平均 KL 散度 $\widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}}, \theta)$。
5. &nbsp;&nbsp;&nbsp;&nbsp;计算策略梯度 $g \leftarrow \left.\nabla_\theta \hat{L}_{\theta_{\mathrm{old}}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}}$。
6. &nbsp;&nbsp;&nbsp;&nbsp;（可选）从 $\mathcal{D}$ 中子采样 $10\%$ 状态用于构造解析 Fisher-向量积算子 $y \mapsto Ay$。
7. &nbsp;&nbsp;&nbsp;&nbsp;使用 $k$ 步<strong>共轭梯度法（CG）</strong>近似求解 $A s = g$，得到搜索方向 $s \approx A^{-1} g$。
8. &nbsp;&nbsp;&nbsp;&nbsp;计算初始最大步长 $\beta \leftarrow \sqrt{\dfrac{2\delta}{s^\top A s}}$。
9. &nbsp;&nbsp;&nbsp;&nbsp;<strong>For</strong> $j = 0, 1, \dots, J_{\max}$ <strong>do</strong>（回溯线性搜索）：
10. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;令候选参数 $\theta_{\mathrm{cand}} \leftarrow \theta_{\mathrm{old}} + \alpha^j \beta s$。
11. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>If</strong> $\hat{L}_{\theta_{\mathrm{old}}}(\theta_{\mathrm{cand}}) > \hat{L}_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}})$ <strong>and</strong> $\widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}}, \theta_{\mathrm{cand}}) \le \delta$ <strong>then</strong>：
12. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;接受更新：$\theta_{i+1} \leftarrow \theta_{\mathrm{cand}}$，并 <strong>break</strong>。
13. &nbsp;&nbsp;&nbsp;&nbsp;<strong>End For</strong>
:::

对照上述算法流程，第 3–4 行（采样与构造经验目标/约束）已在第 5 节完成；本节的核心是逐一拆解<strong>第 5–13 行（如何从高维非凸约束优化中算出下一步参数 $\theta_{i+1}$）</strong>，分为环环相扣的四步：

1. <strong>第 6.2 节（对应第 5–6 行）——局部近似建模</strong>：高维非凸约束优化无法直接求解，本节将其在 $\theta_{\mathrm{old}}$ 处近似为“线性目标 + 二次 KL 约束”子问题，并证明二次型矩阵 $A$ 正是解析 Fisher 信息矩阵；
2. <strong>第 6.3 节（对应第 7–8 行）——闭式解出方向与最大步长</strong>：求解上述局部二次子问题，推导出算法第 7 行的方程 $As=g$ 与第 8 行的最大步长公式 $\beta = \sqrt{\frac{2\delta}{s^\top A s}}$；
3. <strong>第 6.4 节（对应第 6–7 行工程落地）——免存矩阵、免求逆</strong>：解决数万参数网络存不下矩阵 $A$、算不动 $A^{-1}$ 的瓶颈，用<strong>共轭梯度（CG）+ Fisher-向量积（FVP）+ 10% 子采样</strong>高效解出 $s \approx A^{-1}g$；
4. <strong>第 6.5 节（对应第 9–13 行）——回溯线性搜索兜底</strong>：检验真实非线性目标提升与真实 KL 约束 $\le \delta$，防止泰勒近似误差导致策略性能退化。

### 6.2 步骤一：将非线性约束优化简化为局部线性-二次问题（对应算法第 5–6 行）

::: tex-amber 本节目标与算法对应
<strong>问题</strong>：第 5 节得到的经验约束优化 $\max_\theta \hat{L}_{\theta_{\mathrm{old}}}(\theta)\;\text{s.t.}\;\widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}},\theta)\le\delta$ 对神经网络参数 $\theta$ 高度非凸，无法直接求解析解。

<strong>落地目标</strong>：在当前参数 $\theta_{\mathrm{old}}$ 附近做<strong>局部近似</strong>——对目标 $\hat{L}_{\theta_{\mathrm{old}}}(\theta)$ 做一阶线性展开（对应算法第 5 行梯度 $g$），对约束 $\widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}},\theta)$ 做二阶泰勒展开（对应算法第 6 行矩阵 $A$），将原问题化为<strong>局部线性-二次规划（QCQP）</strong>。下文先列出所需数学工具，再推导为何 KL 约束的零阶项与一阶项均为零，而二阶海森矩阵恰好等于 Fisher 信息矩阵 $A$。
:::

::: math-toolbox 本节所需数学工具：多元二阶泰勒展开的矩阵形式与 Fisher 信息矩阵（FIM）
1. <strong>多元函数的二阶泰勒展开：从标量偏导逐步改写为矩阵形式</strong>

   先以最直观的<strong>二维参数</strong>（$d=2$）为例，明确所有变量的含义与维度：

   - 参数向量（列向量）：$\theta = \begin{pmatrix}\theta_1 \\ \theta_2\end{pmatrix} \in \mathbb{R}^{2\times 1}$，旧参数 $\theta_{\mathrm{old}} = \begin{pmatrix}\theta_{1,\mathrm{old}} \\ \theta_{2,\mathrm{old}}\end{pmatrix} \in \mathbb{R}^{2\times 1}$；
   - 参数位移（列向量）：$\Delta\theta := \theta - \theta_{\mathrm{old}} = \begin{pmatrix}\Delta\theta_1 \\ \Delta\theta_2\end{pmatrix} \in \mathbb{R}^{2\times 1}$，其中 $\Delta\theta_1 = \theta_1 - \theta_{1,\mathrm{old}}$，$\Delta\theta_2 = \theta_2 - \theta_{2,\mathrm{old}}$；
   - 目标标量函数：$f(\theta_1, \theta_2) \in \mathbb{R}$ 在 $\theta_{\mathrm{old}}$ 处二阶连续可微（为简洁，下述偏导均在 $\theta_{\mathrm{old}}$ 处取值）。

   <strong>第一步（标量形式的二元二阶泰勒展开）</strong>：由多元微积分，

$$
\begin{aligned}
f(\theta_{1,\mathrm{old}}+\Delta\theta_1,\; \theta_{2,\mathrm{old}}+\Delta\theta_2)
&= f(\theta_{\mathrm{old}})
 + \left(\frac{\partial f}{\partial \theta_1}\Delta\theta_1 + \frac{\partial f}{\partial \theta_2}\Delta\theta_2\right) \\
&\quad + \frac{1}{2}\left(
    \frac{\partial^2 f}{\partial \theta_1^2}\Delta\theta_1^2
  + \frac{\partial^2 f}{\partial \theta_1 \partial \theta_2}\Delta\theta_1\Delta\theta_2
  + \frac{\partial^2 f}{\partial \theta_2 \partial \theta_1}\Delta\theta_2\Delta\theta_1
  + \frac{\partial^2 f}{\partial \theta_2^2}\Delta\theta_2^2
\right)
+ o(\|\Delta\theta\|^2).
\end{aligned}
$$

   （此处刻意将混合二阶偏导拆成对称的两项，而非合并写作 $2\frac{\partial^2 f}{\partial \theta_1\partial\theta_2}\Delta\theta_1\Delta\theta_2$，以便与矩阵乘法逐项对应。）

   <strong>第二步（一阶项写成向量内积 $\nabla f(\theta_{\mathrm{old}})^\top \Delta\theta$）</strong>：将两个一阶偏导竖排成<strong>梯度列向量</strong> $\nabla f(\theta_{\mathrm{old}}) \in \mathbb{R}^{2\times 1}$，其转置 $\nabla f(\theta_{\mathrm{old}})^\top \in \mathbb{R}^{1\times 2}$ 为行向量：

$$
\nabla f(\theta_{\mathrm{old}}) := \begin{pmatrix} \dfrac{\partial f}{\partial \theta_1} \\[8pt] \dfrac{\partial f}{\partial \theta_2} \end{pmatrix}, \qquad
\nabla f(\theta_{\mathrm{old}})^\top = \begin{pmatrix} \dfrac{\partial f}{\partial \theta_1} & \dfrac{\partial f}{\partial \theta_2} \end{pmatrix}.
$$

   按矩阵乘法“$(1\times 2)$ 行向量乘 $(2\times 1)$ 列向量得 $(1\times 1)$ 标量”展开：

$$
\nabla f(\theta_{\mathrm{old}})^\top \Delta\theta
= \begin{pmatrix} \dfrac{\partial f}{\partial \theta_1} & \dfrac{\partial f}{\partial \theta_2} \end{pmatrix}
  \begin{pmatrix} \Delta\theta_1 \\ \Delta\theta_2 \end{pmatrix}
= \frac{\partial f}{\partial \theta_1}\Delta\theta_1 + \frac{\partial f}{\partial \theta_2}\Delta\theta_2,
$$

   与第一步的一阶项完全一致。

   <strong>第三步（二阶项写成二次型矩阵形式 $\Delta\theta^\top \nabla^2 f(\theta_{\mathrm{old}})\,\Delta\theta$）</strong>：将 4 个二阶偏导按“第 $i$ 行、第 $j$ 列为 $\frac{\partial^2 f}{\partial \theta_i \partial \theta_j}$”排成 $2\times 2$ <strong>海森矩阵（Hessian Matrix）</strong> $H := \nabla^2 f(\theta_{\mathrm{old}}) \in \mathbb{R}^{2\times 2}$：

$$
H = \nabla^2 f(\theta_{\mathrm{old}}) := \begin{pmatrix}
    \dfrac{\partial^2 f}{\partial \theta_1^2} & \dfrac{\partial^2 f}{\partial \theta_1 \partial \theta_2} \\[10pt]
    \dfrac{\partial^2 f}{\partial \theta_2 \partial \theta_1} & \dfrac{\partial^2 f}{\partial \theta_2^2}
\end{pmatrix}.
$$

   先算右侧矩阵乘列向量 $H\Delta\theta$（维度 $(2\times 2)(2\times 1) = 2\times 1$）：

$$
H\Delta\theta
= \begin{pmatrix}
    \dfrac{\partial^2 f}{\partial \theta_1^2} & \dfrac{\partial^2 f}{\partial \theta_1 \partial \theta_2} \\[10pt]
    \dfrac{\partial^2 f}{\partial \theta_2 \partial \theta_1} & \dfrac{\partial^2 f}{\partial \theta_2^2}
  \end{pmatrix}
  \begin{pmatrix} \Delta\theta_1 \\ \Delta\theta_2 \end{pmatrix}
= \begin{pmatrix}
    \dfrac{\partial^2 f}{\partial \theta_1^2}\Delta\theta_1 + \dfrac{\partial^2 f}{\partial \theta_1 \partial \theta_2}\Delta\theta_2 \\[10pt]
    \dfrac{\partial^2 f}{\partial \theta_2 \partial \theta_1}\Delta\theta_1 + \dfrac{\partial^2 f}{\partial \theta_2^2}\Delta\theta_2
  \end{pmatrix}.
$$

   再左乘行向量 $\Delta\theta^\top = \begin{pmatrix}\Delta\theta_1 & \Delta\theta_2\end{pmatrix}$（维度 $(1\times 2)(2\times 1) = 1\times 1$ 标量）：

$$
\begin{aligned}
\Delta\theta^\top H \Delta\theta
&= \begin{pmatrix}\Delta\theta_1 & \Delta\theta_2\end{pmatrix}
   \begin{pmatrix}
      \dfrac{\partial^2 f}{\partial \theta_1^2}\Delta\theta_1 + \dfrac{\partial^2 f}{\partial \theta_1 \partial \theta_2}\Delta\theta_2 \\[10pt]
      \dfrac{\partial^2 f}{\partial \theta_2 \partial \theta_1}\Delta\theta_1 + \dfrac{\partial^2 f}{\partial \theta_2^2}\Delta\theta_2
   \end{pmatrix} \\
&= \Delta\theta_1\left(\frac{\partial^2 f}{\partial \theta_1^2}\Delta\theta_1 + \frac{\partial^2 f}{\partial \theta_1 \partial \theta_2}\Delta\theta_2\right)
 + \Delta\theta_2\left(\frac{\partial^2 f}{\partial \theta_2 \partial \theta_1}\Delta\theta_1 + \frac{\partial^2 f}{\partial \theta_2^2}\Delta\theta_2\right) \\
&= \frac{\partial^2 f}{\partial \theta_1^2}\Delta\theta_1^2
 + \frac{\partial^2 f}{\partial \theta_1 \partial \theta_2}\Delta\theta_1\Delta\theta_2
 + \frac{\partial^2 f}{\partial \theta_2 \partial \theta_1}\Delta\theta_2\Delta\theta_1
 + \frac{\partial^2 f}{\partial \theta_2^2}\Delta\theta_2^2,
\end{aligned}
$$

   与第一步的二阶项逐项完全一致。

   <strong>推广到一般 $d$ 维参数 $\theta \in \mathbb{R}^{d\times 1}$</strong>：记 $\nabla f(\theta_{\mathrm{old}}) \in \mathbb{R}^{d\times 1}$ 的第 $i$ 个分量为 $\frac{\partial f}{\partial \theta_i}$，海森矩阵 $H = \nabla^2 f(\theta_{\mathrm{old}}) \in \mathbb{R}^{d\times d}$ 的第 $(i,j)$ 个元素为 $H_{ij} = \frac{\partial^2 f}{\partial \theta_i \partial \theta_j}$，则二阶泰勒展开统一写作：

$$
f(\theta_{\mathrm{old}} + \Delta\theta)
= f(\theta_{\mathrm{old}}) + \underbrace{\nabla f(\theta_{\mathrm{old}})^\top \Delta\theta}_{\text{一阶线性项（标量）}}
  + \frac{1}{2} \underbrace{\Delta\theta^\top \nabla^2 f(\theta_{\mathrm{old}}) \Delta\theta}_{\text{二阶二次项（标量）}}
  + o(\|\Delta\theta\|^2).
$$

2. <strong>向量外积与 Fisher 信息矩阵（Fisher Information Matrix, FIM）</strong>

   对参数化概率分布 $p_\theta(a)$（$\theta \in \mathbb{R}^{d\times 1}$），其对数似然梯度称为<strong>得分函数（列向量）</strong>：

$$
u := \nabla_\theta \log p_\theta(a)
= \begin{pmatrix}
    \dfrac{\partial \log p_\theta(a)}{\partial \theta_1} &
    \cdots &
    \dfrac{\partial \log p_\theta(a)}{\partial \theta_d}
  \end{pmatrix}^\top \in \mathbb{R}^{d\times 1},
$$

   其转置 $u^\top \in \mathbb{R}^{1\times d}$ 为行向量。转置位置不同，乘法结果维度完全不同：

   - <strong>内积 $u^\top u$</strong>：$(1\times d)(d\times 1) \to 1\times 1$ <strong>标量</strong>，即 $u^\top u = \sum_{i=1}^d u_i^2$；
   - <strong>外积 $u u^\top$</strong>：$(d\times 1)(1\times d) \to d\times d$ <strong>方阵</strong>，第 $(i,j)$ 个元素为 $u_i u_j = \frac{\partial \log p_\theta(a)}{\partial \theta_i}\frac{\partial \log p_\theta(a)}{\partial \theta_j}$。

   仍以<strong>二维参数</strong> $\theta = (\theta_1, \theta_2)^\top$ 为例，记 $u_1 := \frac{\partial \log p_\theta(a)}{\partial \theta_1}$，$u_2 := \frac{\partial \log p_\theta(a)}{\partial \theta_2}$，按矩阵乘法“第 $i$ 行乘第 $j$ 列”逐步展开外积 $u u^\top$：

$$
\begin{aligned}
\nabla_\theta \log p_\theta(a)\,\nabla_\theta \log p_\theta(a)^\top
&= u u^\top
= \begin{pmatrix} u_1 \\ u_2 \end{pmatrix} \begin{pmatrix} u_1 & u_2 \end{pmatrix}
= \begin{pmatrix} u_1 \cdot u_1 & u_1 \cdot u_2 \\ u_2 \cdot u_1 & u_2 \cdot u_2 \end{pmatrix} \\
&= \begin{pmatrix}
    \left(\dfrac{\partial \log p_\theta(a)}{\partial \theta_1}\right)^2 &
    \dfrac{\partial \log p_\theta(a)}{\partial \theta_1}\dfrac{\partial \log p_\theta(a)}{\partial \theta_2} \\[10pt]
    \dfrac{\partial \log p_\theta(a)}{\partial \theta_2}\dfrac{\partial \log p_\theta(a)}{\partial \theta_1} &
    \left(\dfrac{\partial \log p_\theta(a)}{\partial \theta_2}\right)^2
  \end{pmatrix} \in \mathbb{R}^{2\times 2}.
\end{aligned}
$$

   对上述 $d\times d$ 外积矩阵关于 $a \sim p_\theta$ 取期望，即定义为 <strong>Fisher 信息矩阵</strong>：

$$
F(\theta) := \mathbb{E}_{a \sim p_\theta} \Big[ \nabla_\theta \log p_\theta(a) \, \nabla_\theta \log p_\theta(a)^\top \Big] \in \mathbb{R}^{d\times d}.
$$

   它对称半正定（对任意 $v \in \mathbb{R}^{d\times 1}$，有 $v^\top F(\theta) v = \mathbb{E}_{a\sim p_\theta}[(v^\top u)^2] \ge 0$），且下文将证明：<strong>FIM 恰好等于 KL 散度在 $\theta=\theta_{\mathrm{old}}$ 处的二阶海森矩阵</strong>。
:::

设单个状态 $s$ 下的条件 KL 散度为 $f_s(\theta) := D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big)$。下面在 $\theta = \theta_{\mathrm{old}}$ 处逐阶计算它的零阶值、一阶梯度和二阶海森矩阵：

<strong>1. 零阶值（函数值）</strong> 
当 $\theta =  \theta_{\mathrm{old}}$ 时，两个分布完全相同：

$$
f_s( \theta_{\mathrm{old}}) = \sum_{a} \pi_{\theta_{\mathrm{old}}}(a|s) \log \frac{\pi_{\theta_{\mathrm{old}}}(a|s)}{\pi_{\theta_{\mathrm{old}}}(a|s)} = \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \cdot 0 = 0. \tag{22}
$$

<strong>2. 一阶梯度（在 $\theta= \theta_{\mathrm{old}}$ 处恒为零！）</strong> 
先将 KL 散度拆成两项：

$$
f_s(\theta) = \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \log \pi_{\theta_{\mathrm{old}}}(a|s) - \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \log \pi_\theta(a|s).
$$

第一项与 $\theta$ 无关，求导为 $0$。对第二项关于 $\theta$ 求梯度（使用 $\nabla_\theta \log \pi_\theta = \frac{\nabla_\theta \pi_\theta}{\pi_\theta}$）：

$$
\nabla_\theta f_s(\theta)
    = - \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \nabla_\theta \log \pi_\theta(a|s)
    = - \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \frac{\nabla_\theta \pi_\theta(a|s)}{\pi_\theta(a|s)}. \tag{23}
$$

代入 $\theta =  \theta_{\mathrm{old}}$，分子分母中的 $\pi_{\theta_{\mathrm{old}}}(a|s)$ 恰好约去！利用概率之和恒为 $1$（$\sum_a \pi_\theta(a|s) \equiv 1 \implies \nabla_\theta \sum_a \pi_\theta(a|s) = \mathbf{0}$）：

$$
\left. \nabla_\theta f_s(\theta) \right|_{\theta= \theta_{\mathrm{old}}}
    = - \sum_a \left. \nabla_\theta \pi_\theta(a|s) \right|_{\theta= \theta_{\mathrm{old}}}
    = - \left. \nabla_\theta \left( \sum_a \pi_\theta(a|s) \right) \right|_{\theta= \theta_{\mathrm{old}}}
    = - \nabla_\theta (1) = \mathbf{0}. \tag{24}
$$

（几何上这也显而易见：因为 $f_s(\theta) \ge 0$ 且在 $\theta_{\mathrm{old}}$ 处取得全局最小值 $0$，所以 $\theta_{\mathrm{old}}$ 必然是驻点，一阶梯度为零！）

<strong>3. 二阶海森矩阵（严格等于 Fisher 信息矩阵）</strong> 

对式 (23) 再关于 $\theta$ 求一次导，关键在于计算对数概率的海森矩阵 $\nabla_\theta^2 \log \pi_\theta(a|s) \in \mathbb{R}^{d\times d}$。下面先按分量逐步推导（为简洁，暂简记 $\pi_\theta := \pi_\theta(a|s)$）：

- <strong>步骤 3.1（单个元素 $(i,j)$ 的二阶偏导）</strong>：先对 $\theta_i$ 求一阶偏导，得 $\frac{\partial \log \pi_\theta}{\partial \theta_i} = \frac{1}{\pi_\theta}\frac{\partial \pi_\theta}{\partial \theta_i}$；再对 $\theta_j$ 求偏导，按一元商的求导法则 $\big(\frac{u}{v}\big)' = \frac{u' v - u v'}{v^2}$ 展开：

$$
\begin{aligned}
\frac{\partial^2 \log \pi_\theta}{\partial \theta_i \partial \theta_j}
&= \frac{\partial}{\partial \theta_j}\left(\frac{\frac{\partial \pi_\theta}{\partial \theta_i}}{\pi_\theta}\right)
 = \frac{\frac{\partial^2 \pi_\theta}{\partial \theta_i \partial \theta_j}\cdot \pi_\theta - \frac{\partial \pi_\theta}{\partial \theta_i}\cdot \frac{\partial \pi_\theta}{\partial \theta_j}}{\pi_\theta^2} \\
&= \frac{1}{\pi_\theta}\frac{\partial^2 \pi_\theta}{\partial \theta_i \partial \theta_j}
 - \left(\frac{1}{\pi_\theta}\frac{\partial \pi_\theta}{\partial \theta_i}\right)\left(\frac{1}{\pi_\theta}\frac{\partial \pi_\theta}{\partial \theta_j}\right) \\
&= \frac{1}{\pi_\theta}\frac{\partial^2 \pi_\theta}{\partial \theta_i \partial \theta_j}
 - \frac{\partial \log \pi_\theta}{\partial \theta_i}\frac{\partial \log \pi_\theta}{\partial \theta_j}.
\end{aligned}
$$

- <strong>步骤 3.2（以二维参数 $\theta=(\theta_1,\theta_2)^\top$ 排成 $2\times 2$ 矩阵）</strong>：将 $i,j \in \{1,2\}$ 对应的 4 个分量按矩阵位置 $(i,j)$ 填入：

$$
\nabla_\theta^2 \log \pi_\theta
= \frac{1}{\pi_\theta}
  \begin{pmatrix}
      \dfrac{\partial^2 \pi_\theta}{\partial \theta_1^2} & \dfrac{\partial^2 \pi_\theta}{\partial \theta_1 \partial \theta_2} \\[10pt]
      \dfrac{\partial^2 \pi_\theta}{\partial \theta_2 \partial \theta_1} & \dfrac{\partial^2 \pi_\theta}{\partial \theta_2^2}
  \end{pmatrix}
- \begin{pmatrix}
      \left(\dfrac{\partial \log \pi_\theta}{\partial \theta_1}\right)^2 & \dfrac{\partial \log \pi_\theta}{\partial \theta_1}\dfrac{\partial \log \pi_\theta}{\partial \theta_2} \\[10pt]
      \dfrac{\partial \log \pi_\theta}{\partial \theta_2}\dfrac{\partial \log \pi_\theta}{\partial \theta_1} & \left(\dfrac{\partial \log \pi_\theta}{\partial \theta_2}\right)^2
  \end{pmatrix}.
$$

  对照本节数学工具箱中的海森矩阵与外积定义可知，上式第一项即 $\frac{\nabla_\theta^2 \pi_\theta}{\pi_\theta}$，第二项即得分函数外积 $\nabla_\theta \log \pi_\theta\,\nabla_\theta \log \pi_\theta^\top$。因此对一般 $d$ 维参数均成立：

$$
\nabla_\theta^2 \log \pi_\theta(a|s)
= \frac{\nabla_\theta^2 \pi_\theta(a|s)}{\pi_\theta(a|s)}
  - \nabla_\theta \log \pi_\theta(a|s)\,\nabla_\theta \log \pi_\theta(a|s)^\top.
$$

将上式代入 $\nabla_\theta^2 f_s(\theta) = -\sum_a \pi_{\theta_{\mathrm{old}}}(a|s)\,\nabla_\theta^2 \log \pi_\theta(a|s)$：

$$
\begin{aligned}
\nabla_\theta^2 f_s(\theta)
    &= - \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \nabla_\theta^2 \log \pi_\theta(a|s) \\
    &= - \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \left( \frac{\nabla_\theta^2 \pi_\theta(a|s)}{\pi_\theta(a|s)} - \nabla_\theta \log \pi_\theta(a|s)\, \nabla_\theta \log \pi_\theta(a|s)^\top \right).
\end{aligned}
$$

令 $\theta =  \theta_{\mathrm{old}}$，第一项中 $\pi_{\theta_{\mathrm{old}}}(a|s)$ 再次约去，且 $\sum_a \nabla_\theta^2 \pi_\theta(a|s) = \nabla_\theta^2 \left(\sum_a \pi_\theta(a|s)\right) = \nabla_\theta^2(1) = \mathbf{0}$！于是第一项完全消失，仅余第二项：

$$
\begin{align}

    \left. \nabla_\theta^2  D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s) \| \pi_\theta(\cdot|s)\big) \right|_{\theta= \theta_{\mathrm{old}}}
    &= \sum_a \pi_{\theta_{\mathrm{old}}}(a|s) \Big[ \nabla_\theta \log \pi_\theta(a|s)\, \nabla_\theta \log \pi_\theta(a|s)^\top \Big]_{\theta= \theta_{\mathrm{old}}}  \\
    &=  \mathbb{E}_{a \sim \pi_{\theta_{\mathrm{old}}}(\cdot|s)} \Big[ \nabla_\theta \log \pi_\theta(a|s)\, \nabla_\theta \log \pi_\theta(a|s)^\top \Big]_{\theta= \theta_{\mathrm{old}}}
    =: F_s( \theta_{\mathrm{old}}).
    
 \tag{25}
\end{align}
$$

再对状态分布 $s \sim \rho_{\theta_{\mathrm{old}}}$ 取平均（样本版为对采集到的 $N$ 个状态 $s_1,\dots,s_N$ 求均值），就得到平均 KL 散度的二阶海森矩阵——即平均 Fisher 信息矩阵 $A( \theta_{\mathrm{old}})$：

$$
A_{ij}( \theta_{\mathrm{old}})
    = \left. \frac{\partial^2}{\partial \theta_i \partial \theta_j}  \bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}}, \theta) \right|_{\theta= \theta_{\mathrm{old}}}
    \approx \frac{1}{N} \sum_{n=1}^{N} \left. \frac{\partial^2}{\partial \theta_i \partial \theta_j}  D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|s_n) \| \pi_\theta(\cdot|s_n)\big) \right|_{\theta= \theta_{\mathrm{old}}}. \tag{26}
$$

<strong>4. 汇总：得到局部线性-二次规划（QCQP）子问题</strong>

记策略梯度向量 $g := \left.\nabla_\theta L_{\theta_{\mathrm{old}}}(\theta)\right|_{\theta=\theta_{\mathrm{old}}} \in \mathbb{R}^d$（对应算法第 5 行），参数更新步长为 $\Delta\theta := \theta - \theta_{\mathrm{old}} \in \mathbb{R}^d$。利用式 (22)、(24) 和 (25)，目标一阶展开与约束二阶展开分别为：

$$
\begin{aligned}
L_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}} + \Delta\theta) &\approx L_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}}) + g^\top \Delta\theta, \\
\bar{D}_{\mathrm{KL}}(\theta_{\mathrm{old}}, \theta_{\mathrm{old}} + \Delta\theta) &\approx 0 + \mathbf{0}^\top \Delta\theta + \frac{1}{2} \Delta\theta^\top A \Delta\theta = \frac{1}{2} \Delta\theta^\top A \Delta\theta.
\end{aligned}
$$

删去常数 $L_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}})$，原文式 (14) 在局部就转化为规整的<strong>二次约束线性规划（QCQP）</strong>：

$$
\begin{aligned}
    \max_{\Delta\theta \in \mathbb{R}^d}   & g^\top \Delta\theta \\
    \text{subject to}   & \frac{1}{2} \Delta\theta^\top A \Delta\theta \le \delta.
\end{aligned} \tag{27}
$$

::: math-deriv 原文第 6 节关键细节：解析 FIM（Analytic FIM）vs 经验 FIM（Empirical FIM）
根据式 (25)，估计矩阵 $A_{ij}$ 似乎有两种天然途径：

- <strong>经验 FIM（Empirical FIM）</strong>：用轨迹中实际采样到的动作 $a_n$ 近似内层期望 $\mathbb{E}_{a\sim\pi_{\theta_{\mathrm{old}}}}$，构造梯度外积协方差矩阵：

$$
A_{ij}^{\mathrm{emp}} = \frac{1}{N} \sum_{n=1}^{N} \left(\frac{\partial}{\partial\theta_i} \log \pi_\theta(a_n|s_n)\right) \left(\frac{\partial}{\partial\theta_j} \log \pi_\theta(a_n|s_n)\right).
$$

- <strong>解析 FIM（Analytic FIM，TRPO 采用）</strong>：直接对已知分布形式的 KL 散度解析式（如两个高斯分布或两个离散 Categorical 分布的闭式 KL 公式）关于 $\theta$ 求二阶导（式 (26)）。

<strong>为什么 TRPO 坚持使用解析 FIM？</strong>

1. <strong>消除动作采样方差</strong>：解析 KL 公式内部已经把动作 $a$ 精确积分/求和掉了，不依赖随机采样的单个动作 $a_n$，估计精度更高；
2. <strong>大规模计算与内存优势</strong>：经验 FIM 若要算矩阵-向量积，需要逐样本存储所有策略梯度（否则无法直接算每个样本的梯度外积再求和），在数万参数网络和大批量样本下内存开销巨大；而解析 FIM 可以直接把 $N$ 个状态的标量 KL 均值求出来，只需一次标准自动微分（或 $J^\top M J$）就能算出矩阵-向量积，既省内存又快。

:::

### 6.3 步骤二：求解局部子问题，确定搜索方向 $s$ 与最大步长 $\beta$（对应算法第 7–8 行）

::: tex-amber 本节目标与算法对应
<strong>落地目标</strong>：在 6.2 节已将原优化问题化为局部二次约束子问题 (27) 的基础上，算法第 7–8 行需要求解：<strong>（1）最优更新方向 $s$；（2）在二次椭球约束 $\delta$ 内的最大允许步长 $\beta$</strong>。下文先列出带不等式约束的求解工具（拉格朗日乘子法与 KKT 条件），再推导出算法第 7–8 行的闭式公式。
:::

::: math-toolbox 本节所需数学工具：拉格朗日乘子法与 KKT 条件
求解不等式约束优化 $\max_x f(x) \text{ s.t. } g(x) \le \delta$ 时，构造拉格朗日函数 $\mathcal{L}(x, \lambda) = f(x) - \lambda(g(x)-\delta)$（$\lambda \ge 0$）。在最优解处满足：(i) 驻点条件 $\nabla_x \mathcal{L} = 0$；(ii) 原始可行性 $g(x)\le \delta$；(iii) 互补松弛性 $\lambda(g(x)-\delta)=0$。
:::

::: math-deriv 证明：用拉格朗日乘子法严格求解式 (27)
假设 $A$ 对称正定（实践中若半正定可加微小阻尼项 $A + \epsilon_{\mathrm{damp}} I$ 保证正定性，如 $\epsilon_{\mathrm{damp}} = 10^{-2}$），且 $g \neq \mathbf{0}$。

<strong>第一步：构造拉格朗日函数</strong>（引入乘子 $\lambda \ge 0$）：

$$
\mathcal{L}(\Delta\theta, \lambda) = g^\top \Delta\theta - \lambda \left( \frac{1}{2}\Delta\theta^\top A \Delta\theta - \delta \right).
$$

<strong>第二步：求一阶驻点条件</strong>（对 $\Delta\theta$ 求梯度并令其为零）：

$$
\nabla_{\Delta\theta} \mathcal{L}(\Delta\theta, \lambda) = g - \lambda A \Delta\theta = \mathbf{0}.
$$

由于 $g \neq \mathbf{0}$，必有 $\lambda > 0$（否则推出 $g = \mathbf{0}$，矛盾）。于是解得：

$$
\Delta\theta^* = \frac{1}{\lambda} A^{-1} g. \tag{28}
$$

<strong>第三步：利用互补松弛条件确定 $\lambda$ 与最大步长 $\beta$</strong>。
因为 $\lambda > 0$，由 KKT 互补松弛条件可知不等式约束必然取等号（最优解一定落在椭球边界上！）：

$$
\frac{1}{2} (\Delta\theta^*)^\top A (\Delta\theta^*) = \delta.
$$

记搜索方向（即未缩放的自然梯度方向，对应算法第 7 行）为：

$$
s := A^{-1} g   \Longleftrightarrow   A s = g, \tag{29}
$$

并令步长标量 $\beta := \frac{1}{\lambda} > 0$，于是 $\Delta\theta^* = \beta s$。代入边界等式：

$$
\frac{1}{2} (\beta s)^\top A (\beta s) = \frac{1}{2} \beta^2 (s^\top A s) = \delta.
$$

因为 $A$ 正定且 $s\neq\mathbf{0}$，故 $s^\top A s > 0$，直接解出<strong>最大允许步长 $\beta$</strong>（对应算法第 8 行与论文附录 C）：

$$
\beta = \sqrt{\frac{2\delta}{s^\top A s}} = \sqrt{\frac{2\delta}{g^\top A^{-1} g}}. \tag{30}
$$

从而局部二次近似问题的精确闭式解为：

$$
\Delta\theta^* = \beta s = \sqrt{\frac{2\delta}{s^\top A s}} \, s,   \text{其中 } As = g. \tag{31}
$$
:::

### 6.4 步骤三：免存矩阵、免求逆——共轭梯度与 Fisher-向量积（对应算法第 6–7 行工程落地）

::: tex-amber 本节目标与算法对应
<strong>工程瓶颈</strong>：6.3 节给出闭式解 $s = A^{-1}g$，但对深度神经网络无法直接计算。以论文第 8.2 节的 Atari 卷积网络（$d = 33{,}500$ 参数）为例：

- 矩阵 $A \in \mathbb{R}^{d \times d}$ 有 $d^2 \approx 1.12 \times 10^9$ 个浮点数，仅单精度存储即需约 <strong>4.5 GB 显存/内存</strong>；
- 直接求逆 $A^{-1}$ 需 $O(d^3) \approx 3.7 \times 10^{13}$ 次浮点运算，单次迭代耗时数小时。

<strong>落地目标</strong>：实现算法第 6–7 行——<strong>不显式构造或存储矩阵 $A$、不做矩阵求逆</strong>，仅通过“输入向量 $y$、输出乘积 $Ay$”的黑箱算子（FVP）配合 $k=10$ 步共轭梯度（CG）与 10% 数据子采样，以约 1 次普通梯度的代价算出近似方向 $s \approx A^{-1}g$。
:::

::: math-toolbox 本节所需数学工具：共轭梯度法（CG）与海森/Fisher-向量积（HVP / FVP）

1. <strong>共轭梯度法（Conjugate Gradient, CG）</strong>：
  用于求解大型对称正定线性方程组 $A x = g$（$A\in \mathbb{R}^{d\times d}$，$d$ 可达数万）。直接求逆 $A^{-1}$ 需 $O(d^3)$ 时间与 $O(d^2)$ 内存；而 CG 只需提供计算<strong>矩阵-向量积</strong> $y \mapsto Ay$ 的函数，沿两两 $A$-共轭方向迭代搜索，<strong>无需显式构造或存储矩阵 $A$</strong>，通常仅迭代 $k \approx 10$ 步就能获得高精度近似解 $x \approx A^{-1}g$。
2. <strong>反向模式自动微分与海森/Fisher-向量积（HVP / FVP）</strong>：
  计算海森矩阵 $H = \nabla^2 h(\theta)$ 与任意常向量 $y\in \mathbb{R}^d$ 的乘积 $Hy$，无需先算 $H$ 再乘 $y$。利用恒等式

$$
H y = \nabla_\theta^2 h(\theta) \, y = \nabla_\theta \Big( \nabla_\theta h(\theta)^\top y \Big),
$$

  只需先反向传播算出梯度 $u(\theta) = \nabla_\theta h(\theta)$，做内积得标量 $u(\theta)^\top y$，再做一次反向传播求梯度即可，计算代价仅相当于两次普通梯度计算（$O(d)$ 时间和内存）。

:::

#### 1. 用共轭梯度法（CG）免求逆解 $As = g$（算法第 7 行）

由于 $A$ 是对称正定矩阵，求解线性方程组 $As = g$ 严格等价于最小化凸二次函数 $\phi(x) = \frac{1}{2}x^\top A x - g^\top x$（令 $\nabla\phi(x) = Ax - g = 0$）。共轭梯度法从 $x_0 = \mathbf{0}$、残差 $r_0 = g$、初始共轭方向 $p_0 = r_0$ 出发，每一步只需调用一次黑箱子程序计算<strong>Fisher-向量积</strong> $z_k = A p_k$：

$$
\begin{aligned}
\alpha_k &= \frac{r_k^\top r_k}{p_k^\top z_k}   (\text{沿 } p_k \text{的精确最优步长}), \\
    x_{k+1} &= x_k + \alpha_k p_k,   r_{k+1} = r_k - \alpha_k z_k, \\
    \mu_k &= \frac{r_{k+1}^\top r_{k+1}}{r_k^\top r_k},   p_{k+1} = r_{k+1} + \mu_k p_k   (\text{构造与之前方向 } A\text{-共轭的新方向}).
\end{aligned}
$$

虽然理论上最多 $d$ 步得到精确解，但论文发现对于 TRPO，<strong>仅运行 $k = 10$ 步 CG 迭代</strong>得到的近似方向 $s = x_{10} \approx A^{-1}g$ 就已经完全足够有效，继续增加 $k$ 并不会加快策略提升！并且，$s^\top A s$ 也可以通过一次额外的矩阵-向量积（或直接利用 CG 中间结果）轻松算得。

#### 2. 不构造 $A$ 而计算 Fisher-向量积 $y \mapsto Ay$（算法第 6 行，原文附录 C.1）

论文附录 C.1 给出了两种计算 $y \mapsto Ay$ 的方法，我们来详细推导其中最精妙的<strong>高斯-牛顿 / 雅可比分解法（原文式 56–57）</strong>！

假设参数化策略网络将输入状态 $x$（即 $s$）确定性地映射为一个“分布参数向量” $\mu_\theta(x) \in  \mathbb{R}^m$（例如高斯策略的均值与标准差向量，或离散策略的 Softmax 概率向量），该分布参数完全决定了动作分布 $\pi_\theta(\cdot|x)$。于是单样本的 KL 散度可以写成关于分布参数的复合函数（原文式 56）：

$$
D_{\mathrm{KL}}\big(\pi_{\theta_{\mathrm{old}}}(\cdot|x) \| \pi_\theta(\cdot|x)\big) = \mathrm{kl}\big(\mu_\theta(x),\, \mu_{\mathrm{old}}\big),
    \tag{原文 56}
$$

其中 $\mu_{\mathrm{old}} := \mu_{\theta_{\mathrm{old}}}(x)$ 被视为固定常量。

现在对原文式 (56) 关于参数 $\theta_i, \theta_j$ 应用<strong>多元链式求导法则</strong>求二阶偏导（采用爱因斯坦求和约定，对重复下标 $a,b \in \{1,\dots,m\}$ 自动求和）：

- <strong>一阶偏导</strong>：

$$
\frac{\partial}{\partial \theta_i} \mathrm{kl}(\mu_\theta(x), \mu_{\mathrm{old}})
        = \sum_{a=1}^m \frac{\partial \mu_a(x)}{\partial \theta_i} \, \mathrm{kl}'_a\big(\mu_\theta(x), \mu_{\mathrm{old}}\big),
$$

  其中 $\mathrm{kl}'_a$ 表示 $\mathrm{kl}(\cdot, \mu_{\mathrm{old}})$ 对第一个参数的第 $a$ 个分量的偏导数。
- <strong>二阶偏导</strong>（对上式关于 $\theta_j$ 用乘积法则与链式法则，即原文式 57）：

$$
\frac{\partial^2}{\partial \theta_i \partial \theta_j} \mathrm{kl}(\mu_\theta(x), \mu_{\mathrm{old}})
        = \sum_{a,b} \frac{\partial \mu_a(x)}{\partial \theta_i} \frac{\partial \mu_b(x)}{\partial \theta_j} \, \mathrm{kl}''_{ab}\big(\mu_\theta(x), \mu_{\mathrm{old}}\big)
          + \sum_a \frac{\partial^2 \mu_a(x)}{\partial \theta_i \partial \theta_j} \, \mathrm{kl}'_a\big(\mu_\theta(x), \mu_{\mathrm{old}}\big).
        \tag{原文 57}
$$

::: math-deriv 关键推导：为什么式 (57) 的第二项在 $\theta= \theta_{\mathrm{old}}$ 处严格为零？
当我们在 $\theta =  \theta_{\mathrm{old}}$ 处求值时，有 $\mu_\theta(x) = \mu_{\mathrm{old}}$。而作为分布参数 $\mu$ 的函数，$\mathrm{kl}(\mu, \mu_{\mathrm{old}}) \ge 0$ 且在 $\mu = \mu_{\mathrm{old}}$ 处取到全局最小值 $0$，因此它关于第一个参数的一阶偏导数<strong>全为零</strong>：

$$
\mathrm{kl}'_a(\mu_{\mathrm{old}}, \mu_{\mathrm{old}}) = 0,   \forall a = 1, \dots, m!
$$

这意味着原文式 (57) 中计算代价高昂的神经网络二阶导数项 $\frac{\partial^2 \mu_a(x)}{\partial \theta_i \partial \theta_j}$ 乘以 $0$ <strong>完全消失</strong>！
:::

令 $J \in  \mathbb{R}^{m \times d}$ 为神经网络输出关于参数的雅可比矩阵 $J_{ai} := \frac{\partial \mu_a(x)}{\partial \theta_i}$，令 $M \in  \mathbb{R}^{m \times m}$ 为分布参数空间上的小矩阵 $M_{ab} := \mathrm{kl}''_{ab}(\mu_{\mathrm{old}}, \mu_{\mathrm{old}})$（例如对独立对角高斯分布 $M$ 仅是一个极简单的对角阵！）。则原文式 (57) 化简为极其优美的三明治矩阵形式：

$$
A = J^\top M J.
$$

于是计算 Fisher-向量积 $y \mapsto Ay$ 只需三步高效流水线（完全不用拼出 $A$）：

$$
y \;\xrightarrow{\text{前向雅可比-向量积 } Jv}\; J y \in  \mathbb{R}^m
      \;\xrightarrow{\text{乘小矩阵 } M}\; M J y \in  \mathbb{R}^m
      \;\xrightarrow{\text{标准反向传播 } J^\top u}\; J^\top M J y \in  \mathbb{R}^d.
$$

<strong>替代方案（通用自动微分法，现代 PyTorch/JAX 最常用）</strong>：直接对平均 KL 散度标量 $\bar{D}_{\mathrm{KL}}( \theta_{\mathrm{old}}, \theta)$ 使用两次反向传播（Pearlmutter 技巧）：

$$
A y = \nabla_\theta \Big( \big(\nabla_\theta  \bar{D}_{\mathrm{KL}}( \theta_{\mathrm{old}}, \theta)\big)^\top y \Big)\Big|_{\theta= \theta_{\mathrm{old}}},
$$

虽然没有跳过二阶导数计算略慢一点，但只需两行自动微分代码，实现极为简洁！

<strong>10% 数据子采样加速（算法第 6 行，Appendix C.1 末尾）</strong> 
如果执行 $k = 10$ 步 CG，每次都要在全部样本上算一次 FVP（每次 FVP 耗时约等于算一次梯度 $g$），那 90% 以上的时间都会耗在 CG 上。论文提出了一个高效的加速技巧：由于 Fisher 信息矩阵 $A$ 仅仅充当参数空间中的<strong>局部几何度量（Metric）</strong>，对噪声并不像一阶梯度 $g$ 那样敏感，因此可以只<strong>随机子采样 10% 的数据</strong>来计算每次 FVP。这样 10 次 FVP 的总计算量就约等于 $10 \times 10\% = 1$ 次全量梯度计算，使得求解自然梯度步长 $A^{-1}g$ 的总额外耗时几乎与计算普通策略梯度 $g$ 持平。

### 6.5 步骤四：回溯线性搜索——用真实非线性检验为更新兜底（对应算法第 9–13 行）

::: tex-amber 本节目标与算法对应
<strong>为何不能直接使用第 7–8 行算出的 $\theta_{\mathrm{old}} + \beta s$？</strong>因为方向 $s$ 与步长 $\beta$ 均基于<strong>线性近似的目标</strong>和<strong>二次近似的 KL 约束</strong>。对于深度神经网络，真实的 $\hat{L}_{\theta_{\mathrm{old}}}(\theta)$ 与 $\widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}}, \theta)$ 高度非线性，高阶泰勒余项在步长较大时可能导致：（1）真实平均 KL 散度超过 $\delta$（超出信赖域）；（2）真实代理目标反而下降 $\hat{L}_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}}+\beta s) < \hat{L}_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}})$（导致性能退化）。

<strong>落地目标</strong>：实现算法第 9–13 行的<strong>回溯线性搜索</strong>，沿方向 $s$ 从最大步长 $\beta$ 开始按指数衰减试探，用<strong>真实非线性目标与真实 KL 散度</strong>做最终校验。
:::

::: math-toolbox 本节所需数学工具：回溯线性搜索（Backtracking Line Search）
沿求得的搜索方向 $s$，从初始最大步长 $\beta$ 出发，按指数比例 $\beta, \alpha\beta, \alpha^2\beta, \dots$（如 $\alpha=0.5$）逐步缩短步长，直到真正满足非线性目标提升且不违反真实非线性约束为止。
:::

具体地，TRPO 在求出方向 $s$ 和初始最大步长 $\beta$ 后，在如下带硬约束指示惩罚的目标上执行<strong>指数衰减回溯线性搜索</strong>：

$$
\hat{L}_{\theta_{\mathrm{old}}}(\theta) - \mathcal{X}\Big[ \widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}}, \theta) \le \delta \Big],
      \qquad \text{其中 } \mathcal{X}[\text{真}] = 0,\; \mathcal{X}[\text{假}] = +\infty.
$$

选定衰减因子 $\alpha \in (0,1)$（常用 $\alpha = 0.5$），依次尝试候选参数：

$$
\theta^{(j)} = \theta_{\mathrm{old}} + \alpha^j \beta s, \qquad j = 0, 1, 2, \dots, J_{\max},
$$

取<strong>第一个同时满足以下两条检验条件</strong>的 $\theta^{(j)}$ 作为 $\theta_{\mathrm{new}}$：

$$
\begin{aligned}
    &\text{(1) 真实代理目标严格提升：} \hat{L}_{\theta_{\mathrm{old}}}(\theta^{(j)}) > \hat{L}_{\theta_{\mathrm{old}}}(\theta_{\mathrm{old}}), \\
    &\text{(2) 真实 KL 约束满足：} \widehat{\bar{D}_{\mathrm{KL}}}(\theta_{\mathrm{old}}, \theta^{(j)}) \le \delta.
\end{aligned} \tag{32}
$$

若搜索至 $J_{\max}$ 仍找不到满足条件的点，则放弃本次更新（保持 $\theta_{\mathrm{new}} = \theta_{\mathrm{old}}$），确保更新安全。

### 6.6 回顾反思：从第 3 节严格理论到第 6 节实用算法的三处近似

在原文第 6 节末尾，作者坦诚而清晰地总结了实用算法 TRPO 与第 3 节理论保证之间的三处偏离（表 3）：

<strong>第 3 节理论算法（Algorithm 1）与第 6 节实用算法（TRPO）之间的三处关键近似</strong>

| <strong>差异维度</strong> | <strong>第 3 节理论保证</strong> | <strong>第 6 节实用 TRPO 近似及原因</strong> |
| :--- | :--- | :--- |
| <strong>1. 惩罚 vs 约束</strong> | 目标函数带固定惩罚项 $-C D_{\mathrm{KL}}^{\max}$，$C=\frac{4\epsilon\gamma}{(1-\gamma)^2}$ | 理论 $C$ 过大导致步长微乎其微，调小 $C$ 又缺乏跨任务鲁棒性 $\Rightarrow$ 改用无量纲硬约束 $\le \delta$ |
| <strong>2. 最大 vs 平均 KL</strong> | 约束所有状态上的最大 KL 散度 $D_{\mathrm{KL}}^{\max}( \theta_{\mathrm{old}},\theta)$ | 无法在连续/大状态空间上枚举最大值并求导 $\Rightarrow$ 松弛为状态分布上的平均 KL 散度 $\bar{D}_{\mathrm{KL}}( \theta_{\mathrm{old}},\theta)$ |
| <strong>3. 优势估计误差</strong> | 假设精确已知真实优势函数 $A_\pi(s,a)$ | 实际采用蒙特卡洛有限样本估计 $\hat{Q}/\hat{A}$，存在统计估计误差（理论上可仿照 Kakade & Langford (2002) 将误差纳入下界，文中为简洁略去） |

尽管存在这三处偏离，正如论文摘要和第 8 节实验所示：得益于信赖域机制和线性搜索的双重保护，TRPO 在实践中依然表现出惊人的<strong>近乎单调的性能提升</strong>，且几乎不需要繁琐的超参数调节。

## 7. 与前人工作的联系（Connections with Prior Work）

第 7 节堪称全篇画龙点睛的理论升华之笔。作者向我们展示：<strong>TRPO 的核心优化问题（原文式 12）并非孤立的新算法，而是一个宏大的“统一框架”</strong>——只要对目标函数和信赖域约束做不同的近似或改变约束度量，就能精确推导出强化学习历史上最著名的三大支柱算法：<strong>自然策略梯度（NPG）</strong>、<strong>标准策略梯度（VPG）</strong> 和 <strong>精确策略迭代（PI）</strong>！

### 7.1 特例一：自然策略梯度（Natural Policy Gradient, Kakade 2002，原文式 17）

::: math-toolbox 数学工具箱：欧氏度量 vs. Fisher-Rao 黎曼度量与广义最速上升方向

1. <strong>欧氏度量（$\ell_2$）vs 黎曼/Fisher 度量（信息几何）</strong>：
  在参数空间 $\mathbb{R}^d$ 中，普通欧氏距离平方 $\|\Delta\theta\|_2^2 = \Delta\theta^\top I \Delta\theta$ 把所有参数维度“一视同仁”。然而神经网络中不同权重对输出概率分布 $\pi_\theta(a|s)$ 的敏感度天差地别——用 Fisher 信息矩阵 $A( \theta_{\mathrm{old}})$ 定义的二次型 $\Delta\theta^\top A( \theta_{\mathrm{old}}) \Delta\theta \approx 2 \bar{D}_{\mathrm{KL}}( \theta_{\mathrm{old}},\theta)$ 实际上是在参数空间引入了<strong>Fisher-Rao 黎曼度量</strong>，使局部几何精确反映<strong>概率分布空间中的真实变化距离</strong>！
2. <strong>最速上升方向的广义定义</strong>：
  在任意正定矩阵 $M$ 定义的椭球约束 $\frac{1}{2}\Delta\theta^\top M \Delta\theta \le \delta$ 下，最大化线性目标 $g^\top \Delta\theta$ 的最速上升方向是 $M^{-1} g$：取欧氏单位阵 $M = I$ 时为普通梯度 $g$；取 Fisher 信息矩阵 $M = A( \theta_{\mathrm{old}})$ 时即为<strong>自然梯度（Natural Gradient）</strong> $A( \theta_{\mathrm{old}})^{-1} g$。

:::

对 TRPO 的核心优化问题（式 12）：

$$
\max_\theta L_{\theta_{\mathrm{old}}}(\theta)   \text{s.t.}    \bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}}, \theta) \le \delta,
$$

将目标函数 $L_{\theta_{\mathrm{old}}}(\theta)$ 做<strong>一阶线性近似</strong>，将平均 KL 约束 $\bar{D}_{\mathrm{KL}}$ 做<strong>二阶二次近似</strong>，就得到原文式 (17)：

$$
\begin{aligned}
        \max_{\theta}   & \left[ \left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}} \cdot (\theta -  \theta_{\mathrm{old}}) \right] \\
        \text{subject to}   & \frac{1}{2} ( \theta_{\mathrm{old}} - \theta)^\top A( \theta_{\mathrm{old}}) ( \theta_{\mathrm{old}} - \theta) \le \delta,
    \end{aligned}
    \tag{原文 17}
$$

其中矩阵 $A( \theta_{\mathrm{old}})$ 的元素正是平均 KL 散度的二阶偏导（Fisher 信息矩阵）：

$$
A( \theta_{\mathrm{old}})_{ij} = \left. \frac{\partial}{\partial \theta_i} \frac{\partial}{\partial \theta_j}  \mathbb{E}_{s \sim \rho_\pi} \Big[  D_{\mathrm{KL}}\big(\pi(\cdot|s,  \theta_{\mathrm{old}}) \| \pi(\cdot|s, \theta)\big) \Big] \right|_{\theta= \theta_{\mathrm{old}}}.
$$

如我们在第 6.3 节用拉格朗日乘子法推导的那样，原文式 (17) 的驻点满足：

$$
\left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}} - \lambda A( \theta_{\mathrm{old}})(\theta -  \theta_{\mathrm{old}}) = \mathbf{0}
      \Longrightarrow  
    \theta_{\mathrm{new}} =  \theta_{\mathrm{old}} + \frac{1}{\lambda} A( \theta_{\mathrm{old}})^{-1} \left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}}.
$$

这恰好就是 Kakade (2002) 提出的<strong>自然策略梯度（NPG）更新公式</strong>！

::: tex-amber 关键差异：TRPO 相对于经典自然策略梯度（NPG）的三项改进
从更新方向看，TRPO 与 NPG 指向完全相同的自然梯度方向 $s = A( \theta_{\mathrm{old}})^{-1}g$，但两者在<strong>步长控制机制</strong>上有着决定成败的本质差异：

- <strong>经典 NPG</strong>：把拉格朗日乘子的倒数 $\frac{1}{\lambda}$ 当作一个<strong>预先固定的超参数步长</strong>（等价于在目标函数里固定了惩罚系数 $\lambda$）。一旦某次迭代中梯度 $g$ 突然变大，或二阶近似不准，固定步长 $\frac{1}{\lambda}$ 就会导致新旧策略的真实 KL 散度剧烈暴涨，策略直接崩盘！
- <strong>TRPO</strong>：在<strong>每一次迭代</strong>中动态计算 $\frac{1}{\lambda} = \beta = \sqrt{\frac{2\delta}{s^\top A s}}$ 来强制控制二次近似 KL 等于 $\delta$，并且<strong>追加回溯线性搜索</strong>校验真实非线性 KL 散度 $\le \delta$ 且代理目标严格上升！

论文第 8.1 节的实验铁证如山：即使把 NPG 的固定步长精细网格搜索到最优，NPG 也只能在简单的 Cart-Pole 和 Swimmer 上收敛，在复杂的 Hopper 和 Walker 机器人行走任务中完全失败；而 TRPO 凭借强制 KL 约束 + 线性搜索，轻松学会了所有高难度步态！
:::

### 7.2 特例二：标准策略梯度（Standard Policy Gradient，原文式 18）

如果在原文式 (17) 中，我们不再使用反映概率分布几何的 Fisher 信息矩阵 $A( \theta_{\mathrm{old}})$，而是把它粗暴地替换为<strong>单位矩阵 $I$</strong>（即改用参数空间中的欧氏 $\ell_2$ 球约束），就得到原文式 (18)：

$$
\begin{aligned}
        \max_{\theta}   & \left[ \left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}} \cdot (\theta -  \theta_{\mathrm{old}}) \right] \\
        \text{subject to}   & \frac{1}{2} \|\theta -  \theta_{\mathrm{old}}\|_2^2 \le \delta.
    \end{aligned}
    \tag{原文 18}
$$

::: math-deriv 证明：严格推导其等价于经典策略梯度上升（REINFORCE）
记 $g = \left.\nabla_\theta L_{\theta_{\mathrm{old}}}(\theta)\right|_{\theta= \theta_{\mathrm{old}}}$，构造拉格朗日函数 $\mathcal{L}(\theta, \lambda) = g^\top (\theta -  \theta_{\mathrm{old}}) - \frac{\lambda}{2} \|\theta -  \theta_{\mathrm{old}}\|_2^2 + \lambda\delta$。对 $\theta$ 求梯度并令其为零：

$$
g - \lambda (\theta -  \theta_{\mathrm{old}}) = \mathbf{0}
      \Longrightarrow  
    \theta_{\mathrm{new}} =  \theta_{\mathrm{old}} + \frac{1}{\lambda} \left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}}.
$$

再根据第 2 节证明的一阶匹配性质（原文式 4）：

$$
\left. \nabla_\theta L_{\theta_{\mathrm{old}}}(\theta) \right|_{\theta= \theta_{\mathrm{old}}}
    = \left. \nabla_\theta \eta(\theta) \right|_{\theta= \theta_{\mathrm{old}}},
$$

代入即得经典的<strong>标准策略梯度上升更新</strong>：

$$
\theta_{\mathrm{new}} =  \theta_{\mathrm{old}} + \alpha \left. \nabla_\theta \eta(\theta) \right|_{\theta= \theta_{\mathrm{old}}},   \alpha = \frac{1}{\lambda} = \frac{\sqrt{2\delta}}{\|g\|_2}.
$$
:::

::: math-deriv 一维高斯策略对比：$\ell_2$ 约束（标准策略梯度）与 KL 约束（TRPO）的尺度敏感性
考虑一个最简单的一维高斯策略 $\pi_\theta(a) = \mathcal{N}(\theta, \sigma^2)$（方差 $\sigma^2$ 固定，均值参数为 $\theta$）。从 $\theta_{\mathrm{old}}$ 走到 $\theta =  \theta_{\mathrm{old}} + \Delta\theta$：

- <strong>欧氏 $\ell_2$ 距离</strong>：$\frac{1}{2}(\Delta\theta)^2$，完全无视 $\sigma$ 的大小！
- <strong>KL 散度</strong>：可精确算出 $D_{\mathrm{KL}}\big(\mathcal{N}( \theta_{\mathrm{old}},\sigma^2) \| \mathcal{N}( \theta_{\mathrm{old}}+\Delta\theta,\sigma^2)\big) = \frac{(\Delta\theta)^2}{2\sigma^2}$！

对比两种情形：

1. 当 $\sigma = 10$（策略很宽泛）时，均值移动 $\Delta\theta = 0.1$ 对分布几乎毫无影响（$D_{\mathrm{KL}} = 5\times 10^{-5}$）；
2. 当 $\sigma = 0.01$（策略很集中）时，均值同样移动 $\Delta\theta = 0.1$ 会使新旧两个高斯分布几乎完全不重叠（$D_{\mathrm{KL}} = 50$，策略分布发生剧烈偏移）。

$\ell_2$ 约束把这两者当成“一样大的步子”，而 KL / Fisher 约束（这里 $A = 1/\sigma^2$）能自动感知分布的敏感度，在 $\sigma$ 很小时自动缩小参数步长 $\Delta\theta \propto \sigma\sqrt{2\delta}$！图 4 直观展示了二维参数空间中两种信赖域和上升方向的几何差异。
:::

![图 4：参数空间中标准策略梯度（ℓ₂ 球约束）与 TRPO/NPG（Fisher 椭球约束）的几何对比](/images/reading-notes/trpo/fig08_l2_kl.png)

### 7.3 特例三：精确策略迭代（Policy Iteration, PI）

如果我们完全<strong>移除信赖域约束</strong>（等价于令信赖域半径 $\delta \to +\infty$），在非参数化的全体策略空间上直接无约束最大化代理目标 $L_{\pi_{\mathrm{old}}}(\pi)$（原文式 3）：

$$
\max_{\pi} L_{\pi_{\mathrm{old}}}(\pi)
    = \max_{\pi} \left[ \eta( \pi_{\mathrm{old}}) + \sum_{s \in \mathcal{S}} \rho_{\pi_{\mathrm{old}}}(s) \sum_{a \in \mathcal{A}} \pi(a|s) A_{\pi_{\mathrm{old}}}(s,a) \right].
$$

由于各状态 $s$ 之间的策略选择 $\pi(\cdot|s)$ 相互独立，且 $\rho_{\pi_{\mathrm{old}}}(s) \ge 0$，最大化总和等价于对每个状态 $s$ <strong>逐点最大化内层加权和</strong> $\sum_a \pi(a|s) A_{\pi_{\mathrm{old}}}(s,a)$。因为 $\pi(a|s)\ge 0$ 且 $\sum_a \pi(a|s)=1$，将全部概率质量 $1$ 集中到优势最大的那个动作上必然达到最大值：

$$
\pi_{\mathrm{new}}(s) =  \operatorname*{arg\,max}_{a \in \mathcal{A}} A_{\pi_{\mathrm{old}}}(s,a) =  \operatorname*{arg\,max}_{a \in \mathcal{A}} \big(Q_{\pi_{\mathrm{old}}}(s,a) - V_{\pi_{\mathrm{old}}}(s)\big) =  \operatorname*{arg\,max}_{a \in \mathcal{A}} Q_{\pi_{\mathrm{old}}}(s,a).
$$

这正是动态规划教科书中最经典的<strong>精确策略迭代（Policy Iteration）的贪心策略改进步</strong>！

由此可见，信赖域半径 $\delta$ 巧妙地在“极保守的一阶梯度小步（$\delta\to 0$）”与“一步到位的贪心策略迭代（$\delta\to +\infty$）”之间架起了一座连续桥梁！

### 7.4 与其他前沿 KL 约束方法的联系与区别

::: math-toolbox 数学工具箱：联合分布与条件分布的 KL 散度链式法则
对两个联合概率分布 $p(s,a)=p(s)\pi(a|s)$ 与 $q(s,a)=q(s)\pi'(a|s)$，其 KL 散度满足分解：

$$
D_{\mathrm{KL}}\big(p(s,a) \| q(s,a)\big)
    = \underbrace{D_{\mathrm{KL}}\big(p(s) \| q(s)\big)}_{\text{状态边缘分布差异}}
      + \underbrace{\mathbb{E}_{s \sim p(s)}\Big[ D_{\mathrm{KL}}\big(\pi(\cdot|s) \| \pi'(\cdot|s)\big)\Big]}_{\text{条件策略平均 KL 散度}}.
$$

这条链式法则一针见血地揭示了 REPS（约束左端联合分布）与 TRPO（仅约束右端第二项条件分布）的数学区别！
:::

论文第 7 节最后还精准对比了三项同样运用 KL 散度或 Kakade-Langford 理论的前人工作：

1. <strong>相对熵策略搜索（REPS, Peters et al., 2010）</strong>：
  - <strong>数学区别</strong>：REPS 约束的是新旧策略诱导的<strong>状态-动作联合边缘分布（State-Action Marginals）</strong>的 KL 散度 $D_{\mathrm{KL}}\big(p_{\mathrm{new}}(s,a) \| p_{\mathrm{old}}(s,a)\big) \le \delta$，同时要求 $p_{\mathrm{new}}(s,a)$ 满足平稳流守恒约束；而 TRPO 约束的是<strong>条件动作分布（Conditionals）</strong>的平均 KL 散度 $\mathbb{E}_{s\sim\rho_{\mathrm{old}}}[ D_{\mathrm{KL}}(\pi_{\mathrm{old}}(a|s) \| \pi(a|s))] \le \delta$。
  - <strong>计算优势</strong>：REPS 为了维护联合分布的平稳一致性，必须在内循环中求解一个昂贵的对偶非线性优化问题；而 TRPO 通过局部代理目标和共轭梯度法，完全避开了高昂的内循环非线性求解。
2. <strong>引导策略搜索（Guided Policy Search, Levine & Abbeel, 2014）</strong>：
  同样使用了 KL 散度约束，但<strong>出发点截然不同</strong>：GPS 是基于模型的（Model-Based），其 KL 约束旨在防止新策略偏离“局部线性动力学模型拟合有效”的区域；而 TRPO 是完全无模型的（Model-Free），不显式估计环境动力学模型，其 KL 约束直接源于无模型策略性能单调改进的理论下界。
3. <strong>安全策略迭代（Safe Policy Iteration, Pirotta et al., 2013）</strong>：
  同样建立在推广 Kakade & Langford (2002) 的单调改进下界之上，但从不同角度推导了不同的步长选择与策略更新算法。

### 7.5 统一对比总结表：TRPO 框架下的经典策略优化算法谱系

最后，表 4 将第 7 节讨论的全部算法统一在“代理目标 + 约束/度量 + 求解手段”的清晰框架下，方便你一目了然地建立全局知识图谱。

<strong>TRPO 统一视角下的经典策略优化方法全面对比（总结原文第 7 节）</strong>

| <strong>算法名称</strong> | <strong>代理目标近似</strong> | <strong>约束 / 几何度量</strong> | <strong>核心更新机制与特点</strong> |
| :--- | :--- | :--- | :--- |
| <strong>标准策略梯度 (VPG)</strong> | 一阶线性 $g^\top \Delta\theta$ | 欧氏球 $\frac{1}{2}\Vert \Delta\theta\Vert _2^2 \le \delta$（度量 $I$） | $\theta_{\mathrm{old}} + \alpha g$；简单但对参数尺度与步长极敏感，易崩盘 |
| <strong>自然策略梯度 (NPG)</strong> | 一阶线性 $g^\top \Delta\theta$ | Fisher 椭球 $\frac{1}{2}\Delta\theta^\top A \Delta\theta$（固定惩罚 $\lambda$） | $\theta_{\mathrm{old}} + \frac{1}{\lambda} A^{-1} g$；具分布几何不变性，但固定 $1/\lambda$ 在大模型上仍难稳健控制真实 KL |
| <strong>精确策略迭代 (PI)</strong> | 精确 $L_{\pi_{\mathrm{old}}}(\pi)$ | 无约束（$\delta \to +\infty$） | $\pi(s) =  \operatorname*{arg\,max}_a A_{\pi_{\mathrm{old}}}(s,a)$；表格下收敛极快，带函数逼近误差时易剧烈震荡 |
| <strong>REPS</strong> | 期望回报 | 联合分布 $D_{\mathrm{KL}}(p(s,a)\Vert p_{\mathrm{old}}(s,a))\le\delta$ | 约束状态-动作联合分布，需在内循环解昂贵的非线性对偶优化 |
| <strong>TRPO（本文方法）</strong> | 精确非线性 $L_{\theta_{\mathrm{old}}}(\theta)$（局部线性求方向，非线性线搜） | 条件平均 $\bar{D}_{\mathrm{KL}}^{\rho_{\theta_{\mathrm{old}}}}( \theta_{\mathrm{old}},\theta) \le \delta$（局部二次近似 $A$ + 真实 KL 校验） | <strong>CG 免求逆算 $A^{-1}g$ + 自适应 $\beta=\sqrt{2\delta/s^\top As}$ + 回溯线搜</strong>；可扩展至数万参数神经网络，近乎单调提升且少调参 |

::: tex-amber 小结与后续演进（从 TRPO 到 PPO）
学完第 1–7 节，你已经完全掌握了现代深度策略梯度算法的<strong>理论核心与数学骨架</strong>！如果未来你继续学习 John Schulman 在 2017 年提出的 <strong>PPO（Proximal Policy Optimization）</strong>，你会发现一切水到渠成：PPO 正是为了消除 TRPO 第 6 节中“二阶 Fisher-向量积 + 共轭梯度 + 线性搜索”的实现复杂度，直接把式 (14) 中的重要性采样比率 $r_t(\theta) = \frac{\pi_\theta(a_t|s_t)}{\pi_{\theta_{\mathrm{old}}}(a_t|s_t)}$ 用裁剪函数 $\mathrm{clip}(r_t(\theta), 1-\varepsilon, 1+\varepsilon)$ 限制在信赖域内，从而只用一阶随机梯度上升（Adam）就能复现 TRPO 的大部分稳健优势！
:::
