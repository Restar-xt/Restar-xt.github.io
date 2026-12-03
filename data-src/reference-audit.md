# 全部文献原文参数与书目核对报告（第二轮全量精校）

核对日期：2026-12-03。对象：`pal-literature.json` 全部 **76 条**文献。
本轮直接对接本地 `F:\Zotero` 文献库，提取并逐篇对照了 **73 篇 PDF 全文**（其中 `paper2010-qj3adfxk` 文本层缺字，已逐页渲染原 PDF 图像人工核读），其余 **3 篇无本地 PDF 附件**的文献（`liu2019-design-of-cemented`、`wang2019-design-of-high`、`wang2021-design-of-a`）通过出版社/摘要页面交叉核验。

## 一、全库质量对比

| 指标 | 修正前 | 修正后 |
|---|---|---|
| 文献总数 | 76 | 76（73 篇全文逐项核实 + 3 篇出版社/摘要核实） |
| 顶层 `specs` 参数字段数 | 723 | **814**（+91 项原文明确报告参数） |
| 缺失 `specsMeta` 字段数 | 9 | **0** |
| 低置信度 (`low`) 参数数 | 5 | **0** |
| `pal-validate.mjs` 校验 | 0 errors, 0 warnings | **0 errors, 0 warnings** |
| 本轮通过脚本应用修正数 | — | **182 处**（脚本见 `scripts/pal-audit-fix-all.mjs`） |

## 二、核心光学参数修正与补全

| 条目 | 问题/遗漏 | 修正结果与原文依据 |
|---|---|---|
| `pan2025-design-of-a` | 主通道 `fno` 原为 `2.8`（错取 ToF 通道，与 `efl`/`distortion`/`mtf` 错配），中文摘要两通道 F 数写反 | 修正主通道 `fno = 2.977`（可见光 AR 棱镜通道），补 `fnoRange = [2.8, 2.977]` 与 `wavebandNm = [486, 656]`，同步修正正文描述（PDF p.11 Table 3 & Sec. 4.1–4.2） |
| `paper2010-qj3adfxk` | 因 PDF 文本层丢弃数字，原 `specs` 全空 `{}` | 渲染原 PDF p.61/62/67/118/119 核读，补全主工程样机 12 项参数：`360°×(50°–100°)`、`efl=10.6`、`fno=3.77`、`ttl=165`、`palDiameter=90`、`elementCount=12`、`distortion=2` (`f-theta`)、`wavebandNm=[486,656]`、`materials` |
| `wang2021-design-of-a` | 缺 `fnoRange` | 补 `fnoRange = [4.22, 6.51]`（Publisher Table 1，广角 F/4.22 此前已修正） |
| `paper2016-paejehz6` | 原文中文摘要/第 3 节与结论/英文摘要存在两套缩放参数冲突，且缺 `imageHeight`/`wavebandNm` | 补 `imageHeight = 3.6`、`wavebandNm = [486, 656]`，并将冲突项置信度标为 `medium` 且在 `specsMeta.note` 明示两套数值 |
| `yao2016-design-of-a` | `GASIR1_M` 误标为 `crystal`；缺 `specsMeta.wavebandNm` | 修正材料类别为 `glass`（硫系红外玻璃），补全 `specsMeta.wavebandNm` |
| `paper2014-pal` | 漏录标定实测畸变 | 补 `distortion = 2.98`（上 PAL 2.98%，下 PAL 1.95%）、`distortionModel = "f-theta"`（PDF p.30 Sec. 4.1.1） |
| `zhang2024-broadband-panoramic-annular` | 漏录波段、弥散斑均值、镜片数；摘要误写“铝制镜筒被动无热化” | 补 `wavebandNm = [486, 950]`、`meanSpotRadius = 0.777`、`elementCount = 8`；在 `mtf` 备注全配置下界 `>0.47 @ 150 lp/mm`；删除无依据的“铝制镜筒”描述 |
| `paper2021-66zichht` | 误标 `pal-diffractive-meta`；漏录波段与 RMS 均值 | 改为 `pal-multi-block`，补 `wavebandNm = [486, 656]`、`meanSpotRadius = 1.11`，修正 `innovation.zh` |
| `paper2019-6qr9a7zn` | 漏录 PAL 通道镜片数 | 补 `elementCount = 5`（第 4 章 PAL 通道 1 块 PAL + 4 片后继镜） |
| `paper2019-fd5qh2hd` | 误标 `pal-diffractive-meta`；漏录 `distortionModel`、`meanSpotRadius`、`specsMeta.wavebandNm` | 改为 `pal-multi-block`，补 `distortionModel = "f-theta"`、`meanSpotRadius = 1.59` 及 `specsMeta.wavebandNm` |
| `zhou2020-design-and-implementation` | 漏录半像高与波段 | 补 `imageHeight = 5.632`（11.264 mm / 2）、`wavebandNm = [486, 656]` |
| `paper2012-7lifj2n4`、`paper2014-ui6wg88a`、`ma2015-master-report-review` | 漏录多通道 `fnoRange` | 分别补 `[3.18, 3.22]`、`[3.18, 3.22]`、`[5.8, 7.4]` |
| 全库 44+ 篇文献 | 漏录原文明确报告的 `wavebandNm` | 逐篇按原文 Table/正文补齐精确 `wavebandNm` 及 `specsMeta` |
| 全库 9 处缺 `specsMeta` 字段 | `yao2012` 等 8 篇共 9 处缺溯源元数据 | 全部补齐，当前缺失数为 **0** |

## 三、书目、机构与正文数值错误修正

1. **年份修正（6 篇，以原 PDF 封面/刊期为准）**：
   - `paper2017-y6gdz7ub` (`2017 -> 2016`)、`paper2019-6qr9a7zn` (`2019 -> 2018`)、`paper2019-fd5qh2hd` (`2019 -> 2018`)、`paper2021-amchdknx` (`2021 -> 2020`)、`paper2024-68dlc5qn` (`2024 -> 2019`，同时补全 3 位作者与 DOI `10.3788/LOP56.182201`)、`paper2024-vladlcix` (`2024 -> 2023`)。
2. **作者与标题修正**：
   - `matthys1991-endoscopic-measurement-using` 补全 3 位作者；`ma2015-master-report-review` 移除导师 `Rongguang Liang` 并改 `venueType` 为 `thesis`；`niu2007-design-of-a` 补全作者全名与 DOI `10.1364/AO.46.007850`；`xiangdong2015-small-distortion-panoramic` 修正作者拼接与中文题名、`language -> zh`；`paper2006-5ypvw232` / `paper2010-nric2523` / `paper2010-qj3adfxk` 统一中文作者名“牛爽”；`yao2012-design-of-a` 修正 `Zhi Huang`；`yang2023-design-of-a` 修正 `Gaussian` 大小写；`tsyganok2024-investigation-and-design` 补全 `Darya D. Trishina`。
3. **机构/国家错误修正（21+ 篇）**：
   - 清除被误抽入的 `TU Budapest (HU)`（8 篇）及外审评阅人单位（`paper2010-qj3adfxk`）。
   - 将误标为 `International Optical Inst. (US)` 或 `TU Budapest (HU)` 的条目修正为原文真实单位与国家（如复旦大学、苏州大学、北理工、福建师大、浙大、MIT Lincoln Lab、INAF Padova [IT]、ITMO [RU]、MIIGAiK & LPI RAS [RU] 等）。
   - 规范 `author2024-4k-high-resolution` 的 `affiliations` 对象数组格式，并补全多篇共同署名单位（如华中光电技术研究所、杭州幻骏科技等）。
4. **正文数值与事实错误修正**：
   - `author2024-4k-high-resolution`：`总长 6.0 mm -> 106.0 mm`
   - `huang2012-design-of-panoramic` / `paper2012-7lifj2n4`：`总长 100.0 mm -> 218.0 mm`
   - `pan2023-design-of-a-2`：`总长 114.0 mm -> 侧视通道总长 65.9 mm（整机 81.1 mm）`
   - `ma2015-master-report-review`：`视场 360°×(0.0°–60.0°) -> 全视场 360°×270°（前向 0°–60°、侧向 PAL 60°–85°、后向 75°–135°）`
   - `cheng2016-design-of-an`：补全空的 `digest.zh`
   - `luo2016-non-blind-area`、`johnson2022-multi-spectral-panoramic`、`paper2024-vladlcix`、`tsyganok2024-investigation-and-design`、`wei2025-design-of-a`：移除原文不存在的“无热化设计”等错误模板描述。

## 四、说明与边界

- **焦距正负号约定**：全库 `specs.efl` 统一存储正数绝对值（适配图表与数值排序），凡原文报告为负焦距的条目均已在 `specsMeta.efl.note` 中明确注明原始有符号值。
- **仍缺本地 PDF 的 3 篇**：`liu2019-design-of-cemented`、`wang2019-design-of-high`、`wang2021-design-of-a` 已基于出版社/摘要记录核实核心参数（`confidence` 已如实标注为 `medium`/`high`），若后续将这 3 篇全文 PDF 补入 Zotero 可再做最终逐表复核。
- **验证**：`node scripts/pal-validate.mjs` 通过（76 papers, 0 errors, 0 warnings）；`node scripts/pal-build-data.mjs` 成功重建全部公开 JSON 产物。
