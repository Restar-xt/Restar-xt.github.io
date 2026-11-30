// 论文阅读笔记（独立于个人 Publications 板块；期刊名不带年份，IEEE Trans 使用简写）
export const readingNotes = [
  {
    id: "note-oe2022-compact-pal",
    year: 2022,
    venue: "Optics Express",
    badge: "Optics Express",
    title: {
      en: "Compact and lightweight panoramic annular lens for computer vision tasks",
      zh: "用于计算机视觉任务的紧凑轻型全景环带镜头",
    },
    authors: "Shaohua Gao, Lei Sun, Qi Jiang, Hao Shi, Jia Wang, Kaiwei Wang, Jian Bai",
    image: "/images/pubs/oe2022-compact-pal.png",
    tags: ["PAL", "Optical Design"],
    summary: {
      zh: "梳理基于匹兹凡和校正的光焦度分配理论、光学指标（360°×(25°–100°) 视场、总长 29.2 mm、重 20 g）与 PAL-Restormer 图像增强思路。",
      en: "Structured notes on Petzval-sum focal power distribution theory, optical specs (360° × (25°–100°) FoV, 29.2 mm length, 20 g weight), and PAL-Restormer.",
    },
    doi: "10.1364/OE.465888",
    post: "/posts/2025/OE22：Compact and lightweight panoramic annular lens for computer vision tasks",
    noteDate: "2025.10",
  },
  {
    id: "note-tim2022-pal-review",
    year: 2022,
    venue: "IEEE TIM",
    badge: "IEEE TIM",
    title: {
      en: "Review on panoramic imaging and its applications in scene understanding",
      zh: "全景环带光学系统—面临的挑战与设计参数（综述精读）",
    },
    authors: "Shaohua Gao, Kailun Yang, Hao Shi, Kaiwei Wang, Jian Bai",
    image: "/images/pubs/tim2022-pal-review.png",
    tags: ["PAL", "Review"],
    summary: {
      zh: "总结全景环带光学系统的核心设计参数（FoV、F/#、焦距、畸变、盲区比等）与系统设计面临的关键挑战。",
      en: "Summary of key panoramic annular optical design parameters, system trade-offs, and open challenges in panoramic imaging.",
    },
    doi: "10.1109/TIM.2022.3216675",
    post: "/posts/2025/全景环带光学系统—面临的挑战与设计参数",
    noteDate: "2025.10",
  },
];

export default readingNotes;
