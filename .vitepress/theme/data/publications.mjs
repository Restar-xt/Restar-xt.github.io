// 个人发表论文与专利数据（仅放本人成果；论文阅读笔记请放在 data/readingNotes.mjs）
// `me` 用于在作者列表中自动加粗并高亮下划线显示自己的名字
export const me = ["Xiaotong Zhang", "张笑通"];

export const publications = [
  {
    id: "zhang2026photonicsasia-pal",
    type: "conference", // journal | conference | patent | preprint | thesis
    status: "accepted", // published | accepted | under-review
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
    // 左侧展示图：可直接替换 public/images/pubs/ 下的真实光路/方法框图（推荐 webp，宽约 800px）
    image: "/images/pubs/photonics-asia-2026-pal.svg",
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
];

export default publications;
