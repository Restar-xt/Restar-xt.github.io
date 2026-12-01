<!-- 404 页激光反射与全内反射小游戏 (§4.9) -->
<template>
  <div class="laser-game s-card">
    <div class="game-header">
      <div class="game-title-wrap">
        <span class="game-title">{{ t("notFound.gameTitle") }}</span>
        <span class="game-hint">{{ solved ? t("notFound.gameSolved") : t("notFound.gameHint") }}</span>
      </div>
      <button type="button" class="reset-btn" @click="resetMirrors">
        {{ t("notFound.gameReset") }}
      </button>
    </div>

    <svg
      class="optical-bench"
      viewBox="0 0 560 250"
      role="img"
      :aria-label="t('notFound.gameTitle')"
    >
      <defs>
        <filter id="laser-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="bench-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="0.9" class="grid-dot" />
        </pattern>
      </defs>

      <!-- Optical breadboard grid -->
      <rect x="0" y="0" width="560" height="250" rx="10" fill="url(#bench-grid)" />

      <!-- Total Internal Reflection Glass Prism at (380, 190) -->
      <g class="prism-group">
        <polygon
          points="356,166 404,166 356,214"
          class="glass-prism"
        />
        <text x="380" y="232" text-anchor="middle" class="elem-label">
          TIR (45° &gt; 41.1°)
        </text>
      </g>

      <!-- Laser beam polyline -->
      <polyline
        :points="beamPointsStr"
        fill="none"
        :stroke="laserColor"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
        filter="url(#laser-glow)"
        class="laser-beam"
      />
      <polyline
        :points="beamPointsStr"
        fill="none"
        stroke="#ffffff"
        stroke-width="0.9"
        stroke-opacity="0.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Laser emitter -->
      <g transform="translate(24, 60)">
        <rect x="0" y="-12" width="32" height="24" rx="4" class="emitter-body" />
        <circle cx="32" cy="0" r="3.2" :fill="laserColor" />
        <text x="16" y="26" text-anchor="middle" class="elem-label">532 nm</text>
      </g>

      <!-- Detector -->
      <g transform="translate(508, 60)" :class="['detector-group', { solved }]">
        <rect x="-14" y="-16" width="28" height="32" rx="6" class="detector-body" />
        <circle
          cx="-14"
          cy="0"
          r="5"
          :fill="solved ? laserColor : 'var(--main-card-border)'"
        />
        <text x="0" y="30" text-anchor="middle" class="elem-label">
          {{ solved ? "✓" : "PD" }}
        </text>
      </g>

      <!-- Clickable rotatable mirrors -->
      <g
        v-for="(m, idx) in mirrors"
        :key="m.id"
        :transform="`translate(${m.x}, ${m.y})`"
        class="mirror-group"
        role="button"
        tabindex="0"
        :aria-label="`Mirror ${idx + 1} (${m.angle}°)`"
        @click="rotateMirror(idx)"
        @keydown.enter.prevent="rotateMirror(idx)"
        @keydown.space.prevent="rotateMirror(idx)"
      >
        <circle cx="0" cy="0" r="22" class="mirror-hit" />
        <g :transform="`rotate(${m.angle})`">
          <line x1="-18" y1="0" x2="18" y2="0" class="mirror-back" />
          <line x1="-18" y1="-2" x2="18" y2="-2" class="mirror-face" />
        </g>
        <circle cx="0" cy="0" r="2.5" class="mirror-pivot" />
      </g>
    </svg>

    <div class="game-footer">
      <span class="prism-note">{{ t("notFound.gamePrismNote") }}</span>
      <span v-if="solved" class="solved-badge">✨ {{ t("notFound.gameSolved") }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "@/i18n";
import { wavelengthToCSS } from "@/utils/optics";

const { t } = useI18n();
const laserColor = wavelengthToCSS(532, 1);

// Initial angles: user needs to click each mirror 1-2 times to align the path:
// Emitter (56, 60) -> right -> M1 (200, 60) @ 45° -> down -> M2 (200, 190) @ 45° -> right
// -> Prism TIR hypotenuse at (380, 190) -> up -> M3 (380, 60) @ 135° -> right -> Detector (494, 60)
const INITIAL_MIRRORS = [
  { id: "m1", x: 200, y: 60, angle: 0 },
  { id: "m2", x: 200, y: 190, angle: 135 },
  { id: "m3", x: 380, y: 60, angle: 90 },
];

const mirrors = ref(INITIAL_MIRRORS.map((m) => ({ ...m })));

const rotateMirror = (idx) => {
  mirrors.value[idx].angle = (mirrors.value[idx].angle + 45) % 180;
};

const resetMirrors = () => {
  mirrors.value = INITIAL_MIRRORS.map((m) => ({ ...m }));
};

// Ray-segment intersection helper
const intersectSegment = (ox, oy, dx, dy, x1, y1, x2, y2) => {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const tVal = ((x1 - ox) * sy - (y1 - oy) * sx) / denom;
  const uVal = ((x1 - ox) * dy - (y1 - oy) * dx) / denom;
  if (tVal > 1.5 && uVal >= 0 && uVal <= 1) {
    return { t: tVal, x: ox + dx * tVal, y: oy + dy * tVal };
  }
  return null;
};

const traceResult = computed(() => {
  const pts = [{ x: 56, y: 60 }];
  let ox = 56;
  let oy = 60;
  let dx = 1;
  let dy = 0;
  let hitDetector = false;

  // Build reflective segments: 3 rotatable mirrors + prism TIR hypotenuse
  const segments = mirrors.value.map((m) => {
    const rad = (m.angle * Math.PI) / 180;
    const len = 20;
    const tx = Math.cos(rad);
    const ty = Math.sin(rad);
    return {
      x1: m.x - tx * len,
      y1: m.y - ty * len,
      x2: m.x + tx * len,
      y2: m.y + ty * len,
      nx: -ty,
      ny: tx,
    };
  });

  // Prism TIR hypotenuse from (404, 166) to (356, 214) -> reflects rightward beam straight up
  const invSqrt2 = Math.SQRT1_2;
  segments.push({
    x1: 404,
    y1: 166,
    x2: 356,
    y2: 214,
    nx: -invSqrt2,
    ny: -invSqrt2,
  });

  // Detector aperture segment at x = 494, y in [46, 74]
  const detSeg = { x1: 494, y1: 46, x2: 494, y2: 74 };

  // Bounding box walls
  const walls = [
    { x1: 0, y1: 0, x2: 560, y2: 0 },
    { x1: 560, y1: 0, x2: 560, y2: 250 },
    { x1: 560, y1: 250, x2: 0, y2: 250 },
    { x1: 0, y1: 250, x2: 0, y2: 0 },
  ];

  for (let bounce = 0; bounce < 8; bounce++) {
    let best = null;
    let bestType = null;
    let bestSeg = null;

    // Check detector
    const detHit = intersectSegment(ox, oy, dx, dy, detSeg.x1, detSeg.y1, detSeg.x2, detSeg.y2);
    if (detHit) {
      best = detHit;
      bestType = "detector";
    }

    // Check mirrors & prism
    for (const seg of segments) {
      const hit = intersectSegment(ox, oy, dx, dy, seg.x1, seg.y1, seg.x2, seg.y2);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        bestType = "mirror";
        bestSeg = seg;
      }
    }

    // Check walls
    for (const w of walls) {
      const hit = intersectSegment(ox, oy, dx, dy, w.x1, w.y1, w.x2, w.y2);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        bestType = "wall";
      }
    }

    if (!best) break;
    pts.push({ x: best.x, y: best.y });

    if (bestType === "detector") {
      hitDetector = true;
      break;
    }
    if (bestType === "wall") break;

    // Reflect: r = d - 2 (d · n) n
    const dot = dx * bestSeg.nx + dy * bestSeg.ny;
    dx = dx - 2 * dot * bestSeg.nx;
    dy = dy - 2 * dot * bestSeg.ny;
    const mag = Math.hypot(dx, dy) || 1;
    dx /= mag;
    dy /= mag;
    ox = best.x;
    oy = best.y;
  }

  return { pts, hitDetector };
});

const solved = computed(() => traceResult.value.hitDetector);
const beamPointsStr = computed(() =>
  traceResult.value.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
);
</script>

<style lang="scss" scoped>
.laser-game {
  width: min(580px, 100%);
  margin-top: 2rem;
  padding: 1rem 1.15rem;
  cursor: default;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.game-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.game-title {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--main-font-color);
}

.game-hint {
  font-size: 0.78rem;
  color: var(--main-font-second-color);
}

.reset-btn {
  border: 1px solid var(--main-card-border);
  background: var(--main-card-second-background);
  color: var(--main-font-color);
  font-size: 0.76rem;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    border-color 0.2s,
    color 0.2s;

  &:hover {
    border-color: var(--main-color);
    color: var(--main-color);
  }
}

.optical-bench {
  width: 100%;
  height: auto;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  display: block;
}

.grid-dot {
  fill: var(--main-card-border);
}

.glass-prism {
  fill: color-mix(in srgb, var(--main-color) 18%, transparent);
  stroke: var(--main-color);
  stroke-width: 1.5;
}

.emitter-body,
.detector-body {
  fill: var(--main-card-background);
  stroke: var(--main-card-border);
  stroke-width: 1.5;
}

.detector-group.solved .detector-body {
  stroke: #22c55e;
  fill: rgba(34, 197, 94, 0.14);
}

.elem-label {
  font-family: var(--font-mono);
  font-size: 10px;
  fill: var(--main-font-second-color);
  user-select: none;
}

.mirror-group {
  cursor: pointer;
  outline: none;

  .mirror-hit {
    fill: transparent;
    stroke: transparent;
    transition:
      fill 0.2s,
      stroke 0.2s;
  }

  &:hover .mirror-hit,
  &:focus-visible .mirror-hit {
    fill: var(--main-color-bg);
    stroke: var(--main-color);
    stroke-dasharray: 3 3;
  }

  .mirror-back {
    stroke: var(--main-font-second-color);
    stroke-width: 4;
    stroke-linecap: round;
  }

  .mirror-face {
    stroke: #7dd3fc;
    stroke-width: 2;
    stroke-linecap: round;
  }

  .mirror-pivot {
    fill: var(--main-card-background);
    stroke: var(--main-color);
    stroke-width: 1.2;
  }
}

.game-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.74rem;
  color: var(--main-font-second-color);
}

.solved-badge {
  color: var(--main-success-color);
  font-weight: 600;
}
</style>
