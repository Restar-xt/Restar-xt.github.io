import { ref, onMounted, watch } from "vue";

export function useGuideState(id) {
  const collapsed = ref(false);
  const more = ref(false);
  let ready = false;
  const key = `pal-guide:${id}`;
  onMounted(() => {
    try {
      collapsed.value = localStorage.getItem(key) === "collapsed";
    } catch {
      /* Storage may be disabled. */
    }
    ready = true;
  });
  watch(collapsed, (value) => {
    if (!ready) return;
    try {
      localStorage.setItem(key, value ? "collapsed" : "expanded");
    } catch {
      /* Keep the guide usable. */
    }
  });
  return { collapsed, more };
}
