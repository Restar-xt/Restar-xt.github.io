// 个人发表论文与专利数据（仅放本人成果；论文阅读笔记请放在 data/readingNotes.mjs）
// `me` 用于在作者列表中自动加粗并高亮下划线显示自己的名字
export const me = ["Xiaotong Zhang", "张笑通"];

export const publications = [
  {
    id: "zhang2026photonicsasia-pal",
    type: "conference", // journal | conference | patent | preprint | thesis
    status: "accepted", // published | accepted | under-review | granted | substantive-examination
    selected: true,
    highlight: false,
    year: 2026,
    badge: "Photonics Asia 2026",
    venue: {
      en: "SPIE/COS Photonics Asia, 2026",
      zh: "SPIE/COS Photonics Asia, 2026",
    },
    title: {
      en: "Broadband panoramic annular lens design assisted by Q-adaptive particle swarm optimization",
    },
    authors: [
      { name: "Xiaotong Zhang" },
      { name: "Ning Pan" },
      { name: "Jian Bai", corresponding: true },
    ],
    // 左侧展示图
    image: "/images/pubs/photonics-asia-2026-pal.png",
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
    bibtex: `@inproceedings{zhang2026broadband,
  title     = {Broadband panoramic annular lens design assisted by Q-adaptive particle swarm optimization},
  author    = {Zhang, Xiaotong and Pan, Ning and Bai, Jian},
  booktitle = {SPIE/COS Photonics Asia},
  year      = {2026}
}`,
    abstract: {
      en: "",
      zh: "",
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
