// 个人发表论文与专利数据（仅放本人成果；论文阅读笔记请放在 data/readingNotes.mjs）
// `me` 用于在作者列表中自动加粗并高亮下划线显示自己的名字
export const me = ["Xiaotong Zhang", "张笑通"];

export const publications = [
  {
    id: "zhang2026photonicsasia-pal",
    type: "conference", // journal | conference | patent | preprint | thesis
    status: "published", // published | accepted | under-review | granted | substantive-examination
    selected: true,
    highlight: false,
    year: 2026,
    badge: "Photonics Asia 2026",
    venue: {
      en: "Proc. SPIE 14332, SPIE/COS Photonics Asia, 2026",
      zh: "Proc. SPIE 14332, SPIE/COS Photonics Asia 亚洲光电子会议, 2026",
    },
    title: {
      en: "Broadband panoramic annular lens design assisted by Q-adaptive particle swarm optimization",
      zh: "基于 Q 自适应粒子群优化的宽波段全景环带镜头设计",
    },
    authors: [
      { name: "Xiaotong Zhang" },
      { name: "Ning Pan" },
      { name: "Jian Bai", corresponding: true },
    ],
    // 左侧展示图
    image: "/images/pubs/photonics-asia-2026-pal.png",
    journalLogo: "/images/journals/photonics-asia-2026.png",
    summary: {
      en: "To address time-consuming manual initial-structure selection in panoramic annular lens (PAL) design, we introduce Q-learning into particle swarm optimization (Q-adaptive PSO) to dynamically tune search parameters from optical states, automatically generating a visible-band initial relay with a 7.23 µm mean RMS spot radius. Further broadband and aluminum-barrel athermal optimization yields an F/2.5 VIS (486–656 nm) / NIR (750–950 nm) PAL over a 360°×(30°–100°) FoV with an 8.8 µm VIS–NIR focal shift at 20 °C, maintaining minimum MTF ≈ 0.59 at 150 lp/mm (VIS) and 0.54 at 130 lp/mm (NIR) across −40, 20, and 80 °C.",
      zh: "针对传统全景环带镜头（PAL）中继初始结构高度依赖人工经验且选型耗时的问题，本文将强化学习 Q-learning 引入粒子群优化（Q-adaptive PSO），依据光学搜索状态自适应调节优化参数，在可见光波段自动寻优得到平均 RMS 弥散斑半径 7.23 µm 的中继初始结构。进一步结合宽波段与铝制镜筒无热化优化，设计出 F/2.5、视场 360°×(30°–100°)、覆盖可见光（486–656 nm）与近红外（750–950 nm）双波段的 PAL 系统，20 °C 下双波段焦移仅 8.8 µm；在 −40、20 与 80 °C 温度范围内，采样视场最低 MTF 在可见光（150 lp/mm）与近红外（130 lp/mm）波段分别稳定保持约 0.59 与 0.54。",
    },
    award: null,
    links: {
      pdf: "",
      doi: "https://doi.org/10.1117/12.3121298",
      code: "",
      project: "",
      slides: "",
      video: "",
      post: "",
    },
    bibtex: `@inproceedings{zhang2026broadband,
  title     = {Broadband panoramic annular lens design assisted by Q-adaptive particle swarm optimization},
  author    = {Zhang, Xiaotong and Pan, Ning and Bai, Jian},
  booktitle = {Proceedings of SPIE (SPIE/COS Photonics Asia)},
  volume    = {14332},
  year      = {2026},
  doi       = {10.1117/12.3121298}
}`,
    abstract: {
      en: "Conventional panoramic annular lens (PAL) design relies on existing relay lens configurations and designer experience, making initial-structure selection time-consuming. We introduce Q-learning, a reinforcement learning method, to adjust particle swarm optimization (PSO) control parameters according to the optical search state. The resulting Q-adaptive PSO algorithm searches at visible wavelengths and yields an initial relay structure with a mean root-mean-square (RMS) spot radius of 7.23 µm. Subsequent broadband optimization produces an F/2.5 PAL covering the visible (VIS, 486–656 nm) and near-infrared (NIR, 750–950 nm) bands over a 360°×(30°–100°) field of view. The VIS-to-NIR focal shift is 8.8 µm at 20 °C. Athermal designs are achieved for both spectral configurations using an aluminum lens barrel. At −40, 20, and 80 °C, the minimum modulation transfer function (MTF) across sampled fields remains approximately 0.59 at 150 lp/mm for VIS and 0.54 at 130 lp/mm for NIR.",
      zh: "传统全景环带镜头（PAL）设计依赖既有中继透镜构型与设计经验，初始结构选型耗时较长。本文引入强化学习方法 Q-learning，根据光学搜索状态自适应调节粒子群优化（PSO）控制参数。所提出的 Q-adaptive PSO 算法在可见光波段自动搜索得到平均均方根（RMS）弥散斑半径为 7.23 µm 的初始中继结构；经宽波段优化后，获得 F/2.5、视场 360°×(30°–100°)、覆盖可见光（486–656 nm）与近红外（750–950 nm）双波段的 PAL 系统，20 °C 下双波段焦移仅 8.8 µm。采用铝制镜筒实现了双波段无热化设计，在 −40、20 与 80 °C 下，采样视场最低 MTF 在可见光波段（150 lp/mm）保持约 0.59，在近红外波段（130 lp/mm）保持约 0.54。",
    },
  },
  {
    id: "patent-cn118429385b",
    type: "patent",
    status: "granted",
    selected: true,
    highlight: false,
    year: 2024,
    badge: "CN118429385B",
    venue: {
      zh: "中国发明专利 · 专利号 CN118429385B",
      en: "Chinese Invention Patent · No. CN118429385B",
    },
    title: {
      zh: "一种基于坐标信息的时空自适应热红外跟踪方法",
      en: "Spatiotemporal Adaptive Thermal Infrared Tracking Method Based on Coordinate Information",
    },
    authors: [
      { name: { zh: "张萍", en: "Ping Zhang" } },
      { name: { zh: "燕淼", en: "Miao Yan" } },
      { name: { zh: "章浩飞", en: "Haofei Zhang" } },
      { name: { zh: "张敬敏", en: "Jingmin Zhang" } },
      { name: { zh: "罗广文", en: "Guangwen Luo" } },
      { name: { zh: "辛友林", en: "Youlin Xin" } },
      { name: { zh: "张笑通", en: "Xiaotong Zhang" } },
      { name: { zh: "刘霖", en: "Lin Liu" } },
      { name: { zh: "刘娟秀", en: "Juanxiu Liu" } },
      { name: { zh: "张静", en: "Jing Zhang" } },
    ],
    image: "",
    award: null,
    links: {
      pdf: "",
      doi: "",
      code: "",
      project: "",
      slides: "",
      video: "",
      post: "",
    },
    bibtex: `@misc{zhang2024cn118429385b,
  title        = {Spatiotemporal Adaptive Thermal Infrared Tracking Method Based on Coordinate Information},
  author       = {Zhang, Ping and Yan, Miao and Zhang, Haofei and Zhang, Jingmin and Luo, Guangwen and Xin, Youlin and Zhang, Xiaotong and Liu, Lin and Liu, Juanxiu and Zhang, Jing},
  howpublished = {Chinese Invention Patent, CN118429385B},
  year         = {2024}
}`,
    abstract: {
      en: "",
      zh: "",
    },
  },
  {
    id: "patent-cn118230418a",
    type: "patent",
    status: "substantive-examination",
    selected: true,
    highlight: false,
    year: 2024,
    badge: "CN118230418A",
    venue: {
      zh: "中国发明专利 · 公开号 CN118230418A",
      en: "Chinese Invention Patent · Pub. No. CN118230418A",
    },
    title: {
      zh: "一种基于双视野的矿井人员行为检测与危险等级划分方法",
      en: "Dual-FoV Mine Personnel Behavior Detection and Hazard Level Classification Method",
    },
    authors: [
      { name: { zh: "张笑通", en: "Xiaotong Zhang" } },
      { name: { zh: "辛友林", en: "Youlin Xin" } },
      { name: { zh: "蒋天琪", en: "Tianqi Jiang" } },
      { name: { zh: "李宸煜", en: "Chenyu Li" } },
      { name: { zh: "郝如茜", en: "Ruqian Hao" } },
      { name: { zh: "杜晓辉", en: "Xiaohui Du" } },
      { name: { zh: "刘霖", en: "Lin Liu" } },
      { name: { zh: "芮竞航", en: "Jinghang Rui" } },
      { name: { zh: "汤朝凯", en: "Chaokai Tang" } },
    ],
    image: "",
    award: null,
    links: {
      pdf: "",
      doi: "",
      code: "",
      project: "",
      slides: "",
      video: "",
      post: "",
    },
    bibtex: `@misc{zhang2024cn118230418a,
  title        = {Dual-FoV Mine Personnel Behavior Detection and Hazard Level Classification Method},
  author       = {Zhang, Xiaotong and Xin, Youlin and Jiang, Tianqi and Li, Chenyu and Hao, Ruqian and Du, Xiaohui and Liu, Lin and Rui, Jinghang and Tang, Chaokai},
  howpublished = {Chinese Invention Patent, CN118230418A},
  year         = {2024}
}`,
    abstract: {
      en: "",
      zh: "",
    },
  },
];

export default publications;
