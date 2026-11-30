import { getAllPosts } from "../../../.vitepress/theme/utils/getPostData.mjs";
import { getThemeConfig } from "../../../.vitepress/init.mjs";

const allPosts = await getAllPosts();
const enPosts = allPosts.filter((p) => (p.lang || "zh-CN").toLowerCase().startsWith("en"));
const list = enPosts.length ? enPosts : allPosts;
const themeConfig = await getThemeConfig();
const postsPerPage = themeConfig.postSize;
const totalPages = Math.ceil(list.length / postsPerPage);

export default {
  paths() {
    const pages = [];
    for (let pageNum = 2; pageNum <= totalPages; pageNum += 1) {
      pages.push({ params: { num: pageNum.toString() } });
    }
    return pages;
  },
};
