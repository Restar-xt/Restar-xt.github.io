/**
 * Curated wallpaper presets (local optics visuals, replacing third-party random image API).
 */
export const WALLPAPER_PRESETS = [
  {
    id: "pal-compact",
    labelKey: "toolbox.wallpaperCompactPal",
    url: "/images/pubs/oe2022-compact-pal.png",
  },
  {
    id: "pal-broadband",
    labelKey: "toolbox.wallpaperBroadbandPal",
    url: "/images/pubs/photonics-asia-2026-pal.png",
  },
  {
    id: "pal-review",
    labelKey: "toolbox.wallpaperReviewPal",
    url: "/images/pubs/tim2022-pal-review.png",
  },
];

export const DEFAULT_WALLPAPER_URL = WALLPAPER_PRESETS[0].url;

/**
 * Central feature registry.
 * UI switches, Pinia defaults, and FeatureHost lazy-mounting all read from this list.
 */
export const FEATURES = [
  // ===================== TOOLS =====================
  {
    id: "readingProgress",
    group: "tools",
    icon: "progress",
    i18n: "features.readingProgress",
    default: true,
    scope: "post",
    component: () => import("./ReadingProgress.vue"),
  },
  {
    id: "quickSearch",
    group: "tools",
    icon: "search",
    i18n: "features.quickSearch",
    shortcut: "Ctrl K",
    default: true,
    scope: "all",
    component: () => import("./QuickSearch.vue"),
  },
  {
    id: "readingMode",
    group: "tools",
    icon: "book",
    i18n: "features.readingMode",
    shortcut: "R",
    default: false,
    scope: "post",
    cssClass: "reading",
    component: () => import("./ReadingModeBar.vue"),
  },
  {
    id: "copyLatex",
    group: "tools",
    icon: "sigma",
    i18n: "features.copyLatex",
    default: true,
    scope: "post",
    component: () => import("./CopyLatex.vue"),
  },
  {
    id: "copyToast",
    group: "tools",
    icon: "toast",
    i18n: "features.copyToast",
    default: true,
    scope: "all",
  },
  {
    id: "imageZoom",
    group: "tools",
    icon: "zoom",
    i18n: "features.imageZoom",
    default: true,
    scope: "post",
  },
  {
    id: "codeWrap",
    group: "tools",
    icon: "wrap",
    i18n: "features.codeWrap",
    default: false,
    scope: "post",
    cssClass: "code-wrap",
  },
  {
    id: "shortcuts",
    group: "tools",
    icon: "keyboard",
    i18n: "features.shortcuts",
    shortcut: "?",
    default: true,
    scope: "all",
    component: () => import("./ShortcutsModal.vue"),
  },
  {
    id: "reduceMotion",
    group: "tools",
    icon: "motion",
    i18n: "features.reduceMotion",
    default: false,
    scope: "all",
    cssClass: "reduce-motion",
  },

  // ===================== DECORATIONS (all off by default) =====================
  {
    id: "wavefrontClick",
    group: "decor",
    icon: "ripple",
    i18n: "features.wavefrontClick",
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./WavefrontClick.vue"),
  },
  {
    id: "spectrumAccent",
    group: "decor",
    icon: "prism",
    i18n: "features.spectrumAccent",
    default: false,
    scope: "all",
    cssClass: "spectrum-accent",
  },
  {
    id: "cursorBeam",
    group: "decor",
    icon: "beam",
    i18n: "features.cursorBeam",
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./CursorBeam.vue"),
  },
  {
    id: "photonField",
    group: "decor",
    icon: "stars",
    i18n: "features.photonField",
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./PhotonField.vue"),
  },
  {
    id: "fringeBackground",
    group: "decor",
    icon: "rings",
    i18n: "features.fringeBackground",
    default: false,
    scope: "all",
    component: () => import("./FringeBackground.vue"),
  },
];

export const getDefaultFeatures = () =>
  Object.fromEntries(FEATURES.map((f) => [f.id, f.default]));
