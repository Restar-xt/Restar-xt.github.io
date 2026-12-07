// 主题配置（默认英文 /，中文 /zh/）
export const navEn = [
  { text: "Home", link: "/" },
  { text: "Publications", link: "/publications" },
  { text: "Reading", link: "/reading-notes" },
  { text: "PAL Survey", link: "/pal-survey" },
  {
    text: "Blog",
    items: [
      { text: "All Posts", link: "/blog", icon: "article" },
      { text: "Categories", link: "/pages/categories", icon: "folder" },
      { text: "Tags", link: "/pages/tags", icon: "hashtag" },
      { text: "Archives", link: "/pages/archives", icon: "time" },
    ],
  },
  { text: "Optical Tools", link: "/tools" },
  { text: "About", link: "/pages/about" },
];

export const navZh = [
  { text: "首页", link: "/zh/" },
  { text: "出版物", link: "/zh/publications" },
  { text: "文献阅读", link: "/zh/reading-notes" },
  { text: "全景环带", link: "/zh/pal-survey" },
  {
    text: "博客",
    items: [
      { text: "文章列表", link: "/zh/blog", icon: "article" },
      { text: "全部分类", link: "/pages/categories", icon: "folder" },
      { text: "全部标签", link: "/pages/tags", icon: "hashtag" },
      { text: "文章归档", link: "/pages/archives", icon: "time" },
    ],
  },
  { text: "光学工具", link: "/zh/tools" },
  { text: "关于", link: "/zh/about" },
];

export const sitemapEn = [
  {
    text: "Academic",
    items: [
      { text: "Home", link: "/" },
      { text: "Publications", link: "/publications" },
      { text: "Reading Notes", link: "/reading-notes" },
      { text: "PAL Survey", link: "/pal-survey" },
      { text: "Optical Tools", link: "/tools" },
      { text: "About & CV", link: "/pages/about" },
    ],
  },
  {
    text: "Blog",
    items: [
      { text: "All Posts", link: "/blog" },
      { text: "Categories", link: "/pages/categories" },
      { text: "Tags", link: "/pages/tags" },
      { text: "Archives", link: "/pages/archives" },
    ],
  },
  {
    text: "Site",
    items: [
      { text: "简体中文", link: "/zh/" },
      { text: "License", link: "/pages/cc" },
    ],
  },
];

export const sitemapZh = [
  {
    text: "学术",
    items: [
      { text: "学术主页", link: "/zh/" },
      { text: "出版物", link: "/zh/publications" },
      { text: "论文阅读笔记", link: "/zh/reading-notes" },
      { text: "全景环带发展", link: "/zh/pal-survey" },
      { text: "光学工具箱", link: "/zh/tools" },
      { text: "关于与简历", link: "/zh/about" },
    ],
  },
  {
    text: "博客",
    items: [
      { text: "近期文章", link: "/zh/blog" },
      { text: "全部分类", link: "/pages/categories" },
      { text: "全部标签", link: "/pages/tags" },
      { text: "文章归档", link: "/pages/archives" },
    ],
  },
  {
    text: "本站",
    items: [
      { text: "English", link: "/" },
      { text: "版权协议", link: "/pages/cc" },
    ],
  },
];

export const themeConfig = {
  // 站点信息
  siteMeta: {
    // 站点标题
    title: "Starbling's Blog",
    // 站点描述
    description: "Optical Design · Panoramic Annular Imaging",
    // 站点logo
    logo: "/images/logo/logo.webp",
    // GitHub Pages 绑定的自定义域名
    site: "https://starbling.blog",
    // 语言
    lang: "en-US",
    // 作者
    author: {
      name: "张笑通",
      enName: "Xiaotong Zhang",
      cover: "/images/avatar.jpg",
      email: "xiaotongzhang.zxt@gmail.com",
      link: "https://restar-xt.github.io",
    },
  },
  // 建站日期
  since: "2025-07-31",
  // 每页文章数据
  postSize: 8,
  // inject
  inject: {
    // 头部
    // https://vitepress.dev/zh/reference/site-config#head
    header: [
      // favicon
      ["link", { rel: "icon", href: "/favicon.ico" }],
      // RSS
      [
        "link",
        {
          rel: "alternate",
          type: "application/rss+xml",
          title: "RSS",
          href: "/rss.xml",
        },
      ],
      // 预载 CDN
      [
        "link",
        {
          crossorigin: "",
          rel: "preconnect",
          href: "https://s1.hdslb.com",
        },
      ],
      [
        "link",
        {
          crossorigin: "",
          rel: "preconnect",
          href: "https://mirrors.sustech.edu.cn",
        },
      ],
      ["link", { rel: "preconnect", href: "https://use.sevencdn.com" }],
      ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
      // HarmonyOS Sans SC（中文无衬线）
      [
        "link",
        {
          crossorigin: "anonymous",
          rel: "stylesheet",
          href: "https://s1.hdslb.com/bfs/static/jinkela/long/font/regular.css",
        },
      ],
      // 霞鹜文楷（可选阅读字体）
      [
        "link",
        {
          crossorigin: "anonymous",
          rel: "stylesheet",
          href: "https://mirrors.sustech.edu.cn/cdnjs/ajax/libs/lxgw-wenkai-screen-webfont/1.7.0/style.css",
        },
      ],
      // Inter + Source Serif 4 + Noto Serif SC + Fira Code（国内镜像按 unicode-range 切片）
      [
        "link",
        {
          crossorigin: "anonymous",
          href: "https://use.sevencdn.com/css2?family=Fira+Code:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Noto+Serif+SC:wght@600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,600;0,8..60,700;1,8..60,400&display=swap",
          rel: "stylesheet",
        },
      ],
      // iconfont
      [
        "link",
        {
          crossorigin: "anonymous",
          rel: "stylesheet",
          href: "https://cdn2.codesign.qq.com/icons/g5ZpEgx3z4VO6j2/latest/iconfont.css",
        },
      ],
    ],
  },
  // 导航栏菜单（默认英文，中文 locale 在 config.mjs 中覆盖）
  nav: navEn,
  // 封面配置
  cover: {
    // 是否开启双栏布局
    twoColumns: false,
    // 是否开启封面显示
    showCover: {
      // 是否开启封面显示 文章不设置cover封面会显示异常，可以设置下方默认封面
      enable: true,
      // 封面布局方式: left | right | both
      coverLayout: "right",
      // Zemax 相关文章专用封面
      zemaxCover: "/images/blog/zemax.png",
      // 其余文章默认封面（按文章 ID 确定性交替展示）
      defaultCover: ["/images/blog/1.png", "/images/blog/2.png"],
    },
  },
  // 页脚信息
  footer: {
    // 社交链接（支持内置 SVG 图标：email / github / scholar / orcid）
    social: [
      {
        icon: "email",
        label: "Email",
        link: "mailto:xiaotongzhang.zxt@gmail.com",
      },
      {
        icon: "github",
        label: "GitHub",
        link: "https://github.com/Restar-xt/",
      },
      // 如有 Google Scholar / ORCID，取消注释并填入链接即可在页脚自动展示：
      // { icon: "scholar", label: "Google Scholar", link: "https://scholar.google.com/citations?user=YOUR_ID" },
      // { icon: "orcid", label: "ORCID", link: "https://orcid.org/0000-0000-0000-0000" },
    ],
    // sitemap
    sitemap: sitemapEn,
  },
  // 侧边栏
  aside: {
    // 站点简介
    hello: {
      enable: true,
      text: "这里有关于<strong>光学设计</strong>相关的问题和看法，也会有一些<strong>论文研究方法</strong>的分享，其中大部分内容会侧重于<strong>全景环带成像</strong>。希望你可以在这里找到对你有用的知识和教程。",
    },
    // 目录
    toc: {
      enable: true,
    },
    // 标签
    tags: {
      enable: true,
    },
    // 站点数据
    siteData: {
      enable: true,
      // 这些域名的访问也归入 siteMeta.site 对应的统计。
      aliasOrigins: ["https://www.starbling.blog", "https://restar-xt.github.io"],
    },
  },
  // 图片灯箱
  fancybox: {
    enable: true,
    js: "https://mirrors.sustech.edu.cn/cdnjs/ajax/libs/fancyapps-ui/5.0.36/fancybox/fancybox.umd.min.js",
    css: "https://mirrors.sustech.edu.cn/cdnjs/ajax/libs/fancyapps-ui/5.0.36/fancybox/fancybox.min.css",
  },
  // 外链中转
  jumpRedirect: {
    enable: true,
    // 排除类名
    exclude: [
      "author",
      "rss",
      "cc",
      "power",
      "social-link",
      "link-text",
      "post-link",
      "skills-item",
      "link-card",
      "paper-link",
      "academic-link",
    ],
  },
};
