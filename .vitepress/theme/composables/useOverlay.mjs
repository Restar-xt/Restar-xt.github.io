import { nextTick, onBeforeUnmount, watch } from "vue";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared overlay accessibility composable:
 * - Closes on Escape key
 * - Moves focus into the container when opened
 * - Restores focus to the previously focused trigger element on close
 * - Optionally traps Tab focus inside the container
 */
export function useOverlay(isOpen, containerRef, onClose, options = {}) {
  const { trapFocus = false, restoreFocus = true } = options;
  let previousFocus = null;

  const getFocusable = () => {
    const el = containerRef?.value;
    if (!el) return [];
    return Array.from(el.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (node) => node.offsetParent !== null,
    );
  };

  const onKeydown = (e) => {
    if (!isOpen.value) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose?.();
      return;
    }
    if (trapFocus && e.key === "Tab") {
      const nodes = getFocusable();
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  watch(
    isOpen,
    async (open) => {
      if (typeof document === "undefined") return;
      if (open) {
        previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        document.addEventListener("keydown", onKeydown);
        await nextTick();
        const nodes = getFocusable();
        if (nodes.length) {
          nodes[0].focus({ preventScroll: true });
        } else if (containerRef?.value instanceof HTMLElement) {
          containerRef.value.focus({ preventScroll: true });
        }
      } else {
        document.removeEventListener("keydown", onKeydown);
        if (restoreFocus && previousFocus && typeof previousFocus.focus === "function") {
          previousFocus.focus({ preventScroll: true });
        }
        previousFocus = null;
      }
    },
    { immediate: false },
  );

  onBeforeUnmount(() => {
    if (typeof document !== "undefined") {
      document.removeEventListener("keydown", onKeydown);
    }
  });
}
