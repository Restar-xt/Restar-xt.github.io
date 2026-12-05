import { defineConfig } from "vitepress";
import { createRssFile } from "./theme/utils/generateRSS.mjs";
import { withPwa } from "@vite-pwa/vitepress";
import {
  getAllPosts,
  getAllType,
  getAllCategories,
  getAllArchives,
} from "./theme/utils/getPostData.mjs";
import { jumpRedirect } from "./theme/utils/commonTools.mjs";
import { getThemeConfig } from "./init.mjs";
import { navZh, navEn, sitemapZh, sitemapEn } from "./theme/assets/themeConfig.mjs";
import profile from "./theme/data/profile.mjs";
import markdownConfig from "./theme/utils/markdownConfig.mjs";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import path from "path";

// 获取全局数据（postData 仅含博客文章，allPosts 含论文阅读笔记供 Post.vue 渲染）
const allPosts = await getAllPosts({ includeReadingNotes: true });
const postData = allPosts.filter((p) => !p.readingNote);
const readingNotePosts = allPosts.filter((p) => p.readingNote);

// 获取主题配置
const themeConfig = await getThemeConfig();

// 中英文页面对应关系（默认英文 /，中文 /zh/，用于 hreflang 注入）
import { pairedRoutes } from "./theme/assets/pairedRoutes.mjs";

// JSON-LD Person 结构化数据（注入学术首页）
const buildPersonJsonLd = (siteUrl) => {
  const sameAs = [profile.links?.github, profile.links?.scholar, profile.links?.orcid].filter(
    Boolean,
  );
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name.en,
    alternateName: profile.name.zh,
    url: siteUrl,
    email: profile.links?.email,
    jobTitle: profile.role.en,
    affiliation: {
      "@type": "Organization",
      name: profile.affiliation.en,
    },
    knowsAbout: profile.researchInterests.map((i) => i.en),
    ...(sameAs.length ? { sameAs } : {}),
  });
};

// https://vitepress.dev/reference/site-config
export default withPwa(
  defineConfig({
    // 双语 locales 配置（默认英文 /，中文 /zh/）
    locales: {
      root: {
        label: "English",
        lang: "en-US",
        title: "Starbling's Blog",
        description: "Optical Design · Panoramic Annular Imaging",
        themeConfig: {
          nav: navEn,
          footer: {
            ...themeConfig.footer,
            sitemap: sitemapEn,
          },
        },
      },
      zh: {
        label: "简体中文",
        lang: "zh-CN",
        link: "/zh/",
        title: "Starbling's Blog",
        description: "光学设计 · 全景环带成像 · 学习记录",
        themeConfig: {
          nav: navZh,
          footer: {
            ...themeConfig.footer,
            sitemap: sitemapZh,
          },
        },
      },
    },
    // 简洁的 URL
    cleanUrls: true,
    // 最后更新时间戳
    lastUpdated: true,
    // 主题（由自定义 Pinia siteData + 同步内联脚本接管，关闭 VitePress 默认 dark 注入以避免首屏闪烁）
    appearance: false,
    // Head
    head: [
      [
        "script",
        { id: "init-site-theme" },
        `(()=>{try{var raw=localStorage.getItem("siteData");var d=raw?JSON.parse(raw):null;var t=(d&&d.themeType)||"auto";var mode=t==="dark"||t==="light"?t:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var el=document.documentElement;el.classList.remove("dark","light");el.classList.add(mode);}catch(e){document.documentElement.classList.add("light");}})();`,
      ],
      ...themeConfig.inject.header,
    ],
    // sitemap
    sitemap: {
      hostname: themeConfig.siteMeta.site,
      transformItems: (items) => {
        const excluded = new Set([
          "",
          "index",
          "zh/",
          "zh/index",
          "publications",
          "zh/publications",
          "pal-survey",
          "zh/pal-survey",
        ]);
        return items.filter((item) => {
          const clean = item.url.replace(/^\/+/, "").replace(/\.html$/, "");
          return !excluded.has(clean);
        });
      },
    },
    // 主题配置
    themeConfig: {
      ...themeConfig,
      // 必要数据
      postData: postData,
      readingNotePosts: readingNotePosts,
      tagsData: getAllType(postData),
      categoriesData: getAllCategories(postData),
      archivesData: getAllArchives(postData),
    },
    // markdown
    markdown: {
      math: true,
      lineNumbers: true,
      toc: { level: [1, 2, 3] },
      image: {
        lazyLoading: true,
      },
      config: (md) => markdownConfig(md, themeConfig),
    },
    // 构建排除
    srcExclude: ["**/README.md", "**/TODO.md"],
    // transformPageData: canonical + hreflang + Person JSON-LD
    transformPageData: async (pageData) => {
      const siteBase = themeConfig.siteMeta.site.replace(/\/$/, "");
      const rel = pageData.relativePath.replace(/\\/g, "/");
      const canonicalUrl = `${siteBase}/${rel}`
        .replace(/index\.md$/, "")
        .replace(/\.md$/, "");

      pageData.frontmatter.head ??= [];
      pageData.frontmatter.head.push(["link", { rel: "canonical", href: canonicalUrl }]);

      // 注入 hreflang
      const pair = pairedRoutes.find((p) => p.zhFile === rel || p.enFile === rel);
      if (pair) {
        pageData.frontmatter.head.push(
          ["link", { rel: "alternate", hreflang: "en", href: `${siteBase}${pair.enPath}` }],
          ["link", { rel: "alternate", hreflang: "zh-CN", href: `${siteBase}${pair.zhPath}` }],
          ["link", { rel: "alternate", hreflang: "x-default", href: `${siteBase}${pair.enPath}` }],
        );
      }

      // 学术首页注入 JSON-LD Person
      if (rel === "index.md" || rel === "zh/index.md") {
        pageData.frontmatter.head.push([
          "script",
          { type: "application/ld+json" },
          buildPersonJsonLd(siteBase),
        ]);
      }
    },
    // transformHtml
    transformHtml: (html) => {
      return jumpRedirect(html, themeConfig);
    },
    // buildEnd
    buildEnd: async (config) => {
      await createRssFile(config, themeConfig);
    },
    // vite
    vite: {
      plugins: [
        AutoImport({
          imports: ["vue", "vitepress"],
          dts: ".vitepress/auto-imports.d.ts",
        }),
        Components({
          dirs: [".vitepress/theme/components", ".vitepress/theme/views"],
          extensions: ["vue", "md"],
          include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
          dts: ".vitepress/components.d.ts",
        }),
      ],
      resolve: {
        // 配置路径别名
        alias: {
          // eslint-disable-next-line no-undef
          "@": path.resolve(__dirname, "./theme"),
        },
      },
      css: {
        preprocessorOptions: {
          scss: {
            silenceDeprecations: ["legacy-js-api"],
          },
        },
      },
      // 服务器
      server: {
        port: 9877,
      },
      // 构建
      build: {
        minify: "terser",
        terserOptions: {
          compress: {
            pure_funcs: ["console.log"],
          },
        },
      },
    },
    // PWA
    pwa: {
      registerType: "autoUpdate",
      selfDestroying: true,
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        // 资源缓存
        runtimeCaching: [
          {
            urlPattern: /(.*?)\.(woff2|woff|ttf|css)/,
            handler: "CacheFirst",
            options: {
              cacheName: "file-cache",
            },
          },
          {
            urlPattern: /(.*?)\.(ico|webp|png|jpe?g|svg|gif|bmp|psd|tiff|tga|eps)/,
            handler: "CacheFirst",
            options: {
              cacheName: "image-cache",
            },
          },
          {
            urlPattern: /^https:\/\/cdn2\.codesign\.qq\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "iconfont-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 2,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
        // 缓存文件
        globPatterns: ["**/*.{js,css,html,ico,png,jpg,jpeg,gif,svg,woff2}"],
        // 排除路径
        navigateFallbackDenylist: [/^\/sitemap.xml$/, /^\/rss.xml$/, /^\/robots.txt$/],
      },
      manifest: {
        name: themeConfig.siteMeta.title,
        short_name: themeConfig.siteMeta.title,
        description: themeConfig.siteMeta.description,
        display: "standalone",
        start_url: "/",
        theme_color: "#1f5f9e",
        background_color: "#f6f7f9",
        icons: [
          {
            src: "/images/logo/favicon-32x32.webp",
            sizes: "32x32",
            type: "image/webp",
          },
          {
            src: "/images/logo/favicon-96x96.webp",
            sizes: "96x96",
            type: "image/webp",
          },
          {
            src: "/images/logo/favicon-256x256.webp",
            sizes: "256x256",
            type: "image/webp",
          },
          {
            src: "/images/logo/favicon-512x512.webp",
            sizes: "512x512",
            type: "image/webp",
          },
        ],
      },
    },
  }),
);
