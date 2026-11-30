// 主题配置
export const themeConfig = {
  // 站点信息
  siteMeta: {
    // 站点标题
    title: "StarBling's blog",
    // 站点描述
    description: "Chasing the light and control it",
    // 站点logo
    logo: "/images/logo/logo.webp",
    // 站点地址
    site: "https://starbling.blog",
    // 语言
    lang: "zh-CN",
    // 作者
    author: {
      name: "StarBling",
      cover: "/images/logo/logo.webp",
      email: "xiaotongzhang.zxt@gmail.com",
      link: "https://www.starbling.blog",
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
      // HarmonyOS font
      [
        "link",
        {
          crossorigin: "anonymous",
          rel: "stylesheet",
          href: "https://s1.hdslb.com/bfs/static/jinkela/long/font/regular.css",
        },
      ],
      [
        "link",
        {
          crossorigin: "anonymous",
          rel: "stylesheet",
          href: "https://mirrors.sustech.edu.cn/cdnjs/ajax/libs/lxgw-wenkai-screen-webfont/1.7.0/style.css",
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
      // Embed code
      ["link", { rel: "preconnect", href: "https://use.sevencdn.com" }],
      ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
      [
        "link",
        {
          crossorigin: "anonymous",
          href: "https://use.sevencdn.com/css2?family=Fira+Code:wght@300..700&display=swap",
          rel: "stylesheet",
        },
      ],
    ],
  },
  // 导航栏菜单
  nav: [
    {
      text: "文库",
      items: [
        { text: "文章列表", link: "/pages/archives", icon: "article" },
        { text: "全部分类", link: "/pages/categories", icon: "folder" },
        { text: "全部标签", link: "/pages/tags", icon: "hashtag" },
      ],
    },
    {
      text: "我的",
      items: [{ text: "关于本站", link: "/pages/about", icon: "contacts" }],
    },
  ],
  // 封面配置
  cover: {
    // 是否开启双栏布局
    twoColumns: false,
    // 是否开启封面显示
    showCover: {
      // 是否开启封面显示 文章不设置cover封面会显示异常，可以设置下方默认封面
      enable: true,
      // 封面布局方式: left | right | both
      coverLayout: 'right',
      // 默认封面(随机展示)
      defaultCover: [
        'https://img.imgos.cn/cdn/20260127/750f204c0757ab7ad424e2cc83fd0b64.jpg',
        'https://img.imgos.cn/cdn/20260127/9dc89b37624b782deddb6830ca5da738.jpg',
        'https://img.imgos.cn/cdn/20260127/a0a41b1a2066991f5471c19bf9501c3b.jpg'
      ]
    }
  },
  // 页脚信息
  footer: {
    // 社交链接（请确保为偶数个）
    social: [
      {
        icon: "email",
        link: "mailto:xiaotongzhang.zxt@gmail.com",
      },
      {
        icon: "github",
        link: "https://github.com/Restar-xt/",
      }
    ],
    // sitemap
    sitemap: [
      {
        text: "博客",
        items: [
          { text: "近期文章", link: "/" },
          { text: "全部分类", link: "/pages/categories" },
          { text: "全部标签", link: "/pages/tags" },
          { text: "文章归档", link: "/pages/archives" },
        ],
      },
      {
        text: "本站",
        items: [
          { text: "关于本站", link: "/pages/about" },
          { text: "版权协议", link: "/pages/cc" },
        ],
      },
    ],
  },
  // 侧边栏
  aside: {
    // 站点简介
    hello: {
      enable: true,
      text: "这里有关于<strong>光学设计</strong>相关的问题和看法，也会有一些<strong>论文研究方法</strong>的分享，其中大部分内容会侧重于<strong>全景环带成像</strong>。希望你可以在这里找到对你有用的知识和教程。"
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
    ],
  },
};
