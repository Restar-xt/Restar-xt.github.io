import { computed } from "vue";
import { useData, useRoute } from "vitepress";

/**
 * Shared composable for detecting which area of the site the current route belongs to.
 */
export function useSiteArea() {
  const route = useRoute();
  const { frontmatter } = useData();

  const normalizedPath = computed(() => {
    const p = decodeURIComponent(route.path || "/").replace(/\.html$/, "");
    return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
  });

  const isPostPage = computed(() => normalizedPath.value.includes("/posts/"));

  const isAcademicPage = computed(() => {
    const layout = frontmatter.value?.layout;
    return (
      layout === "academic" ||
      layout === "publications" ||
      layout === "reading-notes" ||
      layout === "pal-survey"
    );
  });

  const isToolsPage = computed(() => {
    const p = normalizedPath.value;
    return p === "/tools" || p.startsWith("/tools/") || p === "/zh/tools" || p.startsWith("/zh/tools/");
  });

  const isBlogArea = computed(() => {
    const p = normalizedPath.value;
    return (
      p === "/blog" ||
      p.startsWith("/blog/") ||
      p === "/zh/blog" ||
      p.startsWith("/zh/blog/") ||
      p.includes("/posts/") ||
      p.startsWith("/pages/archives") ||
      p.startsWith("/pages/categories") ||
      p.startsWith("/pages/tags")
    );
  });

  const inScope = (scope = "all") => {
    switch (scope) {
      case "post":
        return isPostPage.value;
      case "blog":
        return isBlogArea.value;
      case "academic":
        return isAcademicPage.value;
      case "all":
      default:
        return true;
    }
  };

  return {
    normalizedPath,
    isPostPage,
    isAcademicPage,
    isToolsPage,
    isBlogArea,
    inScope,
  };
}
