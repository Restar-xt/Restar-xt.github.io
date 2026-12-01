/**
 * Physical optics utilities for site decorations:
 * - Visible spectrum wavelength -> sRGB (Bruton approximation + CIE 1931 multi-Gaussian fit)
 * - Bessel J1 & Airy disk diffraction intensity
 * - BK7 Cauchy dispersion & achromatic doublet focal length
 * - Frame-budget performance monitor for graceful degradation
 * - Polygonal iris aperture View Transition for theme switching
 */

/**
 * Bruton piecewise approximation of wavelength (380-700 nm) to sRGB [0..255, 0..255, 0..255].
 */
export function wavelengthToRGB(lam, gamma = 0.8) {
  const l = Math.min(700, Math.max(380, Number(lam) || 532));
  let r = 0;
  let g = 0;
  let b = 0;

  if (l >= 380 && l < 440) {
    r = -(l - 440) / 60;
    b = 1;
  } else if (l < 490) {
    g = (l - 440) / 50;
    b = 1;
  } else if (l < 510) {
    g = 1;
    b = -(l - 510) / 20;
  } else if (l < 580) {
    r = (l - 510) / 70;
    g = 1;
  } else if (l < 645) {
    r = 1;
    g = -(l - 645) / 65;
  } else {
    r = 1;
  }

  // Human eye sensitivity drops near ends of visible spectrum
  const f =
    l < 420
      ? 0.3 + (0.7 * (l - 380)) / 40
      : l > 645
        ? 0.3 + (0.7 * (700 - l)) / 55
        : 1;

  const ch = (v) => Math.round(255 * Math.pow(Math.max(0, v * f), gamma));
  return [ch(r), ch(g), ch(b)];
}

/**
 * Wavelength to CSS rgb() / rgba() string.
 */
export function wavelengthToCSS(lam, alpha = 1, gamma = 0.8) {
  const [r, g, b] = wavelengthToRGB(lam, gamma);
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generate a physically accurate visible spectrum CSS linear-gradient (380-700 nm).
 */
export function spectrumGradient(angle = 90, stops = 16) {
  const parts = Array.from({ length: stops }, (_, i) => {
    const lam = 380 + (320 * i) / (stops - 1);
    const [r, g, b] = wavelengthToRGB(lam);
    const pct = ((100 * i) / (stops - 1)).toFixed(1);
    return `rgb(${r} ${g} ${b}) ${pct}%`;
  });
  return `linear-gradient(${angle}deg, ${parts.join(", ")})`;
}

/**
 * CIE 1931 2-degree color matching functions via multi-Gaussian analytic fit
 * (Wyman, Sloan & Shirley, Journal of Computer Graphics Techniques, 2013).
 */
export function cieXYZ(lam) {
  const t1 = (lam - 442.0) * (lam < 442.0 ? 0.0624 : 0.0374);
  const t2 = (lam - 599.8) * (lam < 599.8 ? 0.0264 : 0.0323);
  const t3 = (lam - 501.1) * (lam < 501.1 ? 0.049 : 0.0382);
  const x =
    0.362 * Math.exp(-0.5 * t1 * t1) +
    1.056 * Math.exp(-0.5 * t2 * t2) -
    0.065 * Math.exp(-0.5 * t3 * t3);

  const u1 = (lam - 568.8) * (lam < 568.8 ? 0.0213 : 0.0247);
  const u2 = (lam - 530.9) * (lam < 530.9 ? 0.0613 : 0.0322);
  const y = 0.821 * Math.exp(-0.5 * u1 * u1) + 0.286 * Math.exp(-0.5 * u2 * u2);

  const v1 = (lam - 437.0) * (lam < 437.0 ? 0.0845 : 0.0278);
  const v2 = (lam - 459.0) * (lam < 459.0 ? 0.0385 : 0.0725);
  const z = 1.217 * Math.exp(-0.5 * v1 * v1) + 0.681 * Math.exp(-0.5 * v2 * v2);

  return [x, y, z];
}

/**
 * Convert CIE XYZ to gamma-encoded sRGB [0..255, 0..255, 0..255].
 */
export function xyzToSRGB(X, Y, Z) {
  const rLin = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
  const gLin = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
  const bLin = 0.0557 * X - 0.204 * Y + 1.057 * Z;

  const encode = (c) => {
    const clamped = Math.max(0, Math.min(1, c));
    const srgb =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(srgb * 255);
  };

  return [encode(rLin), encode(gLin), encode(bLin)];
}

/**
 * Bessel function of the first kind J1(x)
 * Abramowitz & Stegun 9.4.4 / 9.4.6, accuracy < 1e-7.
 */
export function besselJ1(x) {
  const ax = Math.abs(x);
  if (ax < 8) {
    const y = x * x;
    const p =
      x *
      (72362614232 +
        y *
          (-7895059235 +
            y *
              (242396853.1 +
                y * (-2972611.439 + y * (15704.4826 + y * -30.16036606)))));
    const q =
      144725228442 +
      y *
        (2300535178 +
          y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))));
    return p / q;
  }
  const z = 8 / ax;
  const y = z * z;
  const xx = ax - 2.356194491;
  const p =
    1 +
    y *
      (0.183105e-2 +
        y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6)));
  const q =
    0.04687499995 +
    y *
      (-0.2002690873e-3 +
        y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  const ans =
    Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
  return x < 0 ? -ans : ans;
}

/**
 * Normalized Airy disk intensity I(x) = [2 J1(x) / x]^2.
 */
export function airy(x) {
  if (x === 0) return 1;
  const v = (2 * besselJ1(x)) / x;
  return v * v;
}

/**
 * Cauchy dispersion approximation for BK7 crown glass (lambda in nm).
 */
export function bk7Index(lam) {
  return 1.5046 + 4200 / (lam * lam);
}

/**
 * Effective focal length f(lambda) for either:
 * - Singlet BK7 lens (strong axial chromatic aberration, exaggerated slightly for visual clarity)
 * - Achromatic doublet (Crown V1=64 + Flint V2=36: C & F lines share the same focus, tiny secondary spectrum)
 */
export function lensFocalLength(lam, designFocal = 160, achromatic = false) {
  if (achromatic) {
    // Secondary spectrum of a C-F achromat: minimal quadratic residual centered around 555nm
    const dl = (lam - 555) / 100;
    return designFocal * (1 + 0.008 * dl * dl);
  }
  // Singlet: 1/f proportional to (n(lam) - 1), amplified 3.5x so chromatic focus split is clearly visible
  const n550 = bk7Index(550);
  const nLam = bk7Index(lam);
  const delta = (nLam - n550) / (n550 - 1);
  return designFocal / (1 + delta * 3.8);
}

/**
 * Check if device is likely low-end hardware.
 */
export function isLowEndDevice() {
  if (typeof navigator === "undefined") return false;
  return Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
}

/**
 * Frame-time performance monitor:
 * Tracks a rolling window of 60 frames; if >30% of frames take >40ms, calls onDegrade() once.
 */
export function createPerfMonitor(onDegrade) {
  let slowCount = 0;
  let totalCount = 0;
  let degraded = false;

  return {
    record(frameMs) {
      if (degraded) return;
      totalCount++;
      if (frameMs > 40) slowCount++;
      if (totalCount >= 60) {
        if (slowCount / totalCount > 0.3) {
          degraded = true;
          onDegrade?.();
        }
        slowCount = 0;
        totalCount = 0;
      }
    },
    reset() {
      slowCount = 0;
      totalCount = 0;
    },
  };
}

/**
 * Build an N-blade polygonal iris clip-path centered at (cx, cy) with radius r and rotation angle rot.
 */
function buildIrisPolygon(cx, cy, r, blades = 8, rot = 0) {
  const pts = [];
  for (let i = 0; i < blades; i++) {
    const angle = rot + (i * Math.PI * 2) / blades;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
  }
  return `polygon(${pts.join(", ")})`;
}

/**
 * Iris aperture View Transition for light/dark theme toggle (§4.8).
 * - Light -> Dark: iris closes down (smaller aperture / higher F#)
 * - Dark -> Light: iris opens up (exposing light theme)
 * Gracefully falls back when View Transitions API is unavailable or reduced-motion is active.
 */
export function runIrisThemeTransition(event, isGoingDark, applyThemeFn, reducedMotion = false) {
  if (
    typeof document === "undefined" ||
    reducedMotion ||
    typeof document.startViewTransition !== "function"
  ) {
    applyThemeFn();
    return;
  }

  let cx = window.innerWidth - 64;
  let cy = 30;
  if (event && typeof event.clientX === "number" && (event.clientX || event.clientY)) {
    cx = event.clientX;
    cy = event.clientY;
  } else if (event?.currentTarget?.getBoundingClientRect) {
    const rect = event.currentTarget.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
  }

  const maxDist = Math.hypot(
    Math.max(cx, window.innerWidth - cx),
    Math.max(cy, window.innerHeight - cy),
  );
  // Multiply by 1.15 so the octagon vertices cleanly cover all viewport corners
  const endR = maxDist * 1.18;
  const blades = 8;

  const root = document.documentElement;
  root.classList.add("iris-transitioning");
  if (isGoingDark) {
    root.classList.add("iris-closing");
  }

  const transition = document.startViewTransition(() => {
    applyThemeFn();
  });

  transition.ready
    .then(() => {
      const steps = 10;
      const keyframes = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Ease in-out cubic
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const r = isGoingDark ? endR * (1 - e) : endR * e;
        const rot = (isGoingDark ? -0.45 : 0.45) * e;
        keyframes.push({
          clipPath: buildIrisPolygon(cx, cy, Math.max(0.5, r), blades, rot),
        });
      }

      document.documentElement.animate(keyframes, {
        duration: 520,
        easing: "linear",
        pseudoElement: isGoingDark ? "::view-transition-old(root)" : "::view-transition-new(root)",
      });
    })
    .catch(() => {
      // ignore transition abort
    });

  transition.finished.finally(() => {
    root.classList.remove("iris-transitioning", "iris-closing");
  });
}
