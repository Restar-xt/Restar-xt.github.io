import { h } from "vue";
import { createPinia } from "pinia";
import { enhanceAppWithTabs } from "vitepress-plugin-tabs/client";
import LazyLoader from "@/components/LazyLoader.vue";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

// 根组件
import App from "@/App.vue";
// 全局样式
import "@/style/main.scss";

// pinia
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

// Theme
const Theme = {
  // extends: Theme,
  Layout: () => {
    return h(App);
  },
  enhanceApp({ app }) {
    // 挂载
    app.use(pinia);
    app.component("LazyLoader", LazyLoader);
    // 插件
    enhanceAppWithTabs(app);
  },
};

export default Theme;
