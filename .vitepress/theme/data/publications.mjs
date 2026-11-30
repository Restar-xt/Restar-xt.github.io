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
    selected: false,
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
      { name: "张萍" },
      { name: "燕淼" },
      { name: "章浩飞" },
      { name: "张敬敏" },
      { name: "罗广文" },
      { name: "辛友林" },
      { name: "张笑通" },
      { name: "刘霖" },
      { name: "刘娟秀" },
      { name: "张静" },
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
  title        = {一种基于坐标信息的时空自适应热红外跟踪方法},
  author       = {张萍 and 燕淼 and 章浩飞 and 张敬敏 and 罗广文 and 辛友林 and 张笑通 and 刘霖 and 刘娟秀 and 张静},
  howpublished = {中国发明专利, CN118429385B},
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
    selected: false,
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
      { name: "张笑通" },
      { name: "辛友林" },
      { name: "蒋天琪" },
      { name: "李宸煜" },
      { name: "郝如茜" },
      { name: "杜晓辉" },
      { name: "刘霖" },
      { name: "芮竞航" },
      { name: "汤朝凯" },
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
  title        = {一种基于双视野的矿井人员行为检测与危险等级划分方法},
  author       = {张笑通 and 辛友林 and 蒋天琪 and 李宸煜 and 郝如茜 and 杜晓辉 and 刘霖 and 芮竞航 and 汤朝凯},
  howpublished = {中国发明专利, CN118230418A},
  year         = {2024}
}`,
    abstract: {
      en: "",
      zh: "",
    },
  },
];

export default publications;
