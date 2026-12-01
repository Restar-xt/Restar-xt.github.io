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
 * Default optical parameters shared across decoration components.
 */
export const DEFAULT_DECOR_PARAMS = {
  wavelength: 532, // nm (400-700)
  lensType: "convex", // "convex" | "concave"
  focal: 160, // px (80-400)
  achromatic: false, // doublet chromatic aberration correction
};

/**
 * Curated scene presets (mutually exclusive background + matching interactive effects).
 */
export const DECOR_SCENES = [
  {
    id: "lab",
    icon: "🔬",
    labelKey: "toolbox.sceneLab",
    descKey: "toolbox.sceneLabDesc",
    features: ["interferenceField", "wavefrontClick"],
  },
  {
    id: "night",
    icon: "🔭",
    labelKey: "toolbox.sceneNight",
    descKey: "toolbox.sceneNightDesc",
    features: ["lensRays", "airyCursor"],
  },
  {
    id: "prism",
    icon: "🌈",
    labelKey: "toolbox.scenePrism",
    descKey: "toolbox.scenePrismDesc",
    features: ["fringeBackground", "spectrumAccent", "gratingCards"],
  },
  {
    id: "off",
    icon: "⛔",
    labelKey: "toolbox.sceneOff",
    descKey: "toolbox.sceneOffDesc",
    features: [],
  },
];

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
    id: "interferenceField",
    group: "decor",
    layer: "background",
    scenes: ["lab"],
    icon: "waves",
    i18n: "features.interferenceField",
    formula: "I = I₁ + I₂ + 2√(I₁I₂) γ(Δ) cos(2πΔ / λ)",
    theory: "features.interferenceField.theory",
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./InterferenceField.vue"),
  },
  {
    id: "lensRays",
    group: "decor",
    layer: "background",
    scenes: ["night"],
    icon: "lens",
    i18n: "features.lensRays",
    formula: "Δθ = −h / f(λ),   n(λ) = A + B / λ²",
    theory: "features.lensRays.theory",
    theoryLink: { type: "route", to: "/pages/tags/Zemax", labelKey: "toolbox.readZemaxNotes" },
    params: {
      lensType: ["convex", "concave"],
      focal: [80, 400],
      achromatic: true,
    },
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./LensRays.vue"),
  },
  {
    id: "fringeBackground",
    group: "decor",
    layer: "background",
    scenes: ["prism"],
    icon: "rings",
    i18n: "features.fringeBackground",
    formula: "I(r, λ) = sin²(π r² / λR),   rₘ = √(mλR)",
    theory: "features.fringeBackground.theory",
    default: false,
    scope: "all",
    component: () => import("./FringeBackground.vue"),
  },
  {
    id: "airyCursor",
    group: "decor",
    layer: "cursor",
    scenes: ["night"],
    icon: "beam",
    i18n: "features.airyCursor",
    formula: "I(θ) = I₀ [2J₁(x) / x]²,   r = 1.22 λ F/#",
    theory: "features.airyCursor.theory",
    theoryLink: { type: "action", action: "opticsCalc", labelKey: "toolbox.openOpticsCalc" },
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./AiryCursor.vue"),
  },
  {
    id: "wavefrontClick",
    group: "decor",
    layer: "overlay",
    scenes: ["lab"],
    icon: "ripple",
    i18n: "features.wavefrontClick",
    formula: "λ' = λ (1 − v cos φ / c),   A(r) ∝ 1 / √r",
    theory: "features.wavefrontClick.theory",
    default: false,
    scope: "all",
    motion: true,
    component: () => import("./WavefrontClick.vue"),
  },
  {
    id: "spectrumAccent",
    group: "decor",
    layer: "style",
    scenes: ["prism"],
    icon: "prism",
    i18n: "features.spectrumAccent",
    formula: "λ ∈ [380, 700] nm,   n(λ) = A + B / λ²",
    theory: "features.spectrumAccent.theory",
    default: false,
    scope: "all",
    cssClass: "spectrum-accent",
    component: () => import("./SpectrumAccent.vue"),
  },
  {
    id: "gratingCards",
    group: "decor",
    layer: "style",
    scenes: ["prism"],
    icon: "grating",
    i18n: "features.gratingCards",
    formula: "d sin θₘ = mλ   (d ≈ 1.6 μm)",
    theory: "features.gratingCards.theory",
    default: false,
    scope: "all",
    cssClass: "grating-cards",
    component: () => import("./GratingCards.vue"),
  },
];

export const getDefaultFeatures = () =>
  Object.fromEntries(FEATURES.map((f) => [f.id, f.default]));

export const getDecorFeatures = () => FEATURES.filter((f) => f.group === "decor");

export const getBackgroundDecorIds = () =>
  FEATURES.filter((f) => f.group === "decor" && f.layer === "background").map((f) => f.id);
