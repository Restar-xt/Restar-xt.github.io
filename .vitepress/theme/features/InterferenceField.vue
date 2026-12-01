<!-- 双光源干涉场背景（杨氏双缝 / 多光束干涉，WebGL 片元着色器 + Canvas2D 降级 §4.1） -->
<template>
  <Teleport to="body">
    <canvas
      ref="canvasRef"
      :class="['decor-canvas', 'interference-canvas', { 'is-dark': isDark }]"
      aria-hidden="true"
    />
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePreferredReducedMotion } from "@vueuse/core";
import { mainStore } from "@/store";
import { wavelengthToRGB, createPerfMonitor, isLowEndDevice } from "@/utils/optics";

const store = mainStore();
const reduced = usePreferredReducedMotion();
const canvasRef = ref(null);

const isDark = computed(() => store.themeValue === "dark");
const isMotionBlocked = computed(
  () => reduced.value === "reduce" || Boolean(store.features?.reduceMotion),
);

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
uniform vec2 uRes;
uniform vec2 uSrc[4];
uniform int uN;
uniform float uK;
uniform float uLc;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uDark;
uniform float uWhite;

float evalIntensity(vec2 p, float k, float lc) {
  vec2 field = vec2(0.0);
  float ampSum = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uN) break;
    float r = distance(p, uSrc[i]);
    float a = 1.0 / sqrt(max(r, 24.0) / 24.0);
    field += a * vec2(cos(k * r), sin(k * r));
    ampSum += a;
  }
  float norm = max(ampSum * ampSum, 0.001);
  float I = dot(field, field) / norm;
  float d = abs(distance(p, uSrc[0]) - distance(p, uSrc[1]));
  float gamma = exp(-d / max(lc, 12.0));
  return mix(0.35, I, gamma);
}

void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 col;
  float alpha;

  if (uWhite > 0.5) {
    // White-light short-coherence interference (R, G, B channels)
    float iR = evalIntensity(p, uK * 0.84, uLc);
    float iG = evalIntensity(p, uK * 1.00, uLc);
    float iB = evalIntensity(p, uK * 1.18, uLc);
    vec3 rgb = vec3(iR, iG, iB);
    float lum = (iR + iG + iB) / 3.0;
    if (uDark > 0.5) {
      col = rgb;
      alpha = lum * uAlpha * 1.15;
    } else {
      col = rgb * 0.72;
      alpha = (1.0 - lum) * uAlpha * 1.15;
    }
  } else {
    float I = evalIntensity(p, uK, uLc);
    if (uDark > 0.5) {
      col = uColor * (0.45 + 0.55 * I);
      alpha = I * uAlpha;
    } else {
      // Light mode multiply: colored dark fringes prevent grey washout
      col = uColor * 0.68;
      alpha = (1.0 - I) * uAlpha;
    }
  }

  // Subtle marker rings around coherent point sources
  for (int i = 0; i < 4; i++) {
    if (i >= uN) break;
    float d = distance(p, uSrc[i]);
    float ring = smoothstep(5.5, 4.0, d) * smoothstep(2.0, 3.5, d);
    float core = smoothstep(2.6, 0.5, d);
    alpha = max(alpha, (ring * 0.5 + core * 0.75) * min(1.0, uAlpha * 2.2));
  }

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
}
`;

let gl = null;
let ctx2d = null;
let program = null;
let uniforms = {};
let scale = 0.5;
let viewW = 0;
let viewH = 0;
let rafId = null;
let lastFrame = 0;
let lastActivity = 0;
let shiftHeld = false;
let isTouch = false;

// Sources in CSS viewport coordinates:
// sources[0] = fixed S1 near banner/top-left
// sources[1] = live pointer S2 (smoothly eased)
// sources[2..3] = user-pinned sources (FIFO)
const sources = [
  { x: 260, y: 180 },
  { x: 640, y: 360 },
];
let targetMouse = { x: 640, y: 360 };
let pinned = [];

const FRAME_INTERVAL = 1000 / 30;
const IDLE_MS = 2000;
const perfMonitor = createPerfMonitor(() => {
  store.degradeDecorPerf();
});

const compileShader = (glCtx, type, src) => {
  const s = glCtx.createShader(type);
  if (!s) return null;
  glCtx.shaderSource(s, src);
  glCtx.compileShader(s);
  if (!glCtx.getShaderParameter(s, glCtx.COMPILE_STATUS)) {
    glCtx.deleteShader(s);
    return null;
  }
  return s;
};

const initWebGL = (canvas) => {
  const glCtx = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
  });
  if (!glCtx) return false;

  const vs = compileShader(glCtx, glCtx.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(glCtx, glCtx.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return false;

  const prog = glCtx.createProgram();
  glCtx.attachShader(prog, vs);
  glCtx.attachShader(prog, fs);
  glCtx.linkProgram(prog);
  if (!glCtx.getProgramParameter(prog, glCtx.LINK_STATUS)) {
    glCtx.deleteProgram(prog);
    return false;
  }

  const buf = glCtx.createBuffer();
  glCtx.bindBuffer(glCtx.ARRAY_BUFFER, buf);
  glCtx.bufferData(
    glCtx.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    glCtx.STATIC_DRAW,
  );
  const loc = glCtx.getAttribLocation(prog, "aPos");
  glCtx.enableVertexAttribArray(loc);
  glCtx.vertexAttribPointer(loc, 2, glCtx.FLOAT, false, 0, 0);

  glCtx.useProgram(prog);
  gl = glCtx;
  program = prog;
  uniforms = {
    uRes: glCtx.getUniformLocation(prog, "uRes"),
    uSrc: glCtx.getUniformLocation(prog, "uSrc"),
    uN: glCtx.getUniformLocation(prog, "uN"),
    uK: glCtx.getUniformLocation(prog, "uK"),
    uLc: glCtx.getUniformLocation(prog, "uLc"),
    uColor: glCtx.getUniformLocation(prog, "uColor"),
    uAlpha: glCtx.getUniformLocation(prog, "uAlpha"),
    uDark: glCtx.getUniformLocation(prog, "uDark"),
    uWhite: glCtx.getUniformLocation(prog, "uWhite"),
  };
  return true;
};

const buildSourceList = () => {
  const list = [sources[0], sources[1], ...pinned].slice(0, 4);
  return list;
};

const renderFrame = () => {
  const canvas = canvasRef.value;
  if (!canvas || viewW === 0 || viewH === 0) return;

  const lam = Number(store.decorParams?.wavelength ?? 532);
  const intensity = Number(store.decorIntensity ?? 0.6);
  const [r, g, b] = wavelengthToRGB(lam);
  const dark = isDark.value;
  const baseAlpha = (dark ? 0.3 : 0.22) * intensity;

  // Visual spatial wavelength proportional to physical wavelength (18-32 px in CSS space)
  const visualLamCss = 14 + ((lam - 380) / 320) * 18;
  const k = (Math.PI * 2) / (visualLamCss * scale);
  const lcCss = shiftHeld ? 55 : Math.min(viewW, viewH) * 0.42;
  const lc = lcCss * scale;
  const list = buildSourceList();

  if (gl && program) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const flat = new Float32Array(8);
    for (let i = 0; i < list.length; i++) {
      flat[i * 2] = list[i].x * scale;
      flat[i * 2 + 1] = (viewH - list[i].y) * scale;
    }

    gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
    gl.uniform2fv(uniforms.uSrc, flat);
    gl.uniform1i(uniforms.uN, list.length);
    gl.uniform1f(uniforms.uK, k);
    gl.uniform1f(uniforms.uLc, lc);
    gl.uniform3f(uniforms.uColor, r / 255, g / 255, b / 255);
    gl.uniform1f(uniforms.uAlpha, baseAlpha);
    gl.uniform1f(uniforms.uDark, dark ? 1.0 : 0.0);
    gl.uniform1f(uniforms.uWhite, shiftHeld ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return;
  }

  // Fallback Canvas2D (0.25x resolution smoothed by CSS)
  if (!ctx2d) return;
  const cw = canvas.width;
  const ch = canvas.height;
  const img = ctx2d.createImageData(cw, ch);
  const data = img.data;
  const n = list.length;
  const sx = list.map((s) => s.x * scale);
  const sy = list.map((s) => s.y * scale);
  const cr = dark ? r : Math.round(r * 0.68);
  const cg = dark ? g : Math.round(g * 0.68);
  const cb = dark ? b : Math.round(b * 0.68);

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      let re = 0;
      let im = 0;
      let ampSum = 0;
      let r0 = 0;
      let r1 = 0;
      for (let i = 0; i < n; i++) {
        const dist = Math.hypot(x - sx[i], y - sy[i]);
        if (i === 0) r0 = dist;
        if (i === 1) r1 = dist;
        const a = 1 / Math.sqrt(Math.max(dist, 12) / 12);
        re += a * Math.cos(k * dist);
        im += a * Math.sin(k * dist);
        ampSum += a;
      }
      let I = (re * re + im * im) / Math.max(ampSum * ampSum, 0.001);
      const gamma = Math.exp(-Math.abs(r0 - r1) / Math.max(lc, 8));
      I = 0.35 + (I - 0.35) * gamma;
      const a = Math.round(Math.min(0.85, (dark ? I : 1 - I) * baseAlpha) * 255);
      const idx = (y * cw + x) * 4;
      data[idx] = cr;
      data[idx + 1] = cg;
      data[idx + 2] = cb;
      data[idx + 3] = a;
    }
  }
  ctx2d.putImageData(img, 0, 0);
};

const wake = () => {
  lastActivity = performance.now();
  if (isMotionBlocked.value) {
    renderFrame();
    return;
  }
  if (rafId === null && document.visibilityState !== "hidden") {
    rafId = requestAnimationFrame(loop);
  }
};

const loop = (now) => {
  rafId = null;
  if (document.visibilityState === "hidden") return;

  if (now - lastFrame < FRAME_INTERVAL) {
    rafId = requestAnimationFrame(loop);
    return;
  }
  const t0 = performance.now();
  lastFrame = now;

  // Smoothly ease S2 towards pointer
  const dx = targetMouse.x - sources[1].x;
  const dy = targetMouse.y - sources[1].y;
  sources[1].x += dx * 0.22;
  sources[1].y += dy * 0.22;

  renderFrame();
  perfMonitor.record(performance.now() - t0);

  const stillMoving = Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4;
  if (stillMoving || now - lastActivity < IDLE_MS) {
    rafId = requestAnimationFrame(loop);
  }
};

const resize = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (gl) {
    scale = (isLowEndDevice() ? 0.35 : 0.5) * dpr;
  } else {
    scale = 0.25;
  }

  canvas.width = Math.max(1, Math.floor(viewW * scale));
  canvas.height = Math.max(1, Math.floor(viewH * scale));
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;

  // Keep fixed source S1 anchored near upper-left banner / avatar area
  sources[0] = { x: viewW * 0.22, y: Math.min(220, viewH * 0.26) };
  if (isTouch || targetMouse.x === 640) {
    targetMouse = { x: viewW * 0.74, y: viewH * 0.52 };
    sources[1] = { ...targetMouse };
  }
  renderFrame();
};

const onPointerMove = (e) => {
  if (e.pointerType === "touch") return;
  shiftHeld = Boolean(e.shiftKey);
  targetMouse.x = e.clientX;
  targetMouse.y = e.clientY;
  wake();
};

const onPointerDown = (e) => {
  if (e.button !== 0) return;
  // Ignore clicks inside toolbox or interactive controls
  const el = e.target;
  if (
    el instanceof Element &&
    el.closest(".toolbox-card, button, a, input, select, textarea, .modal-card")
  ) {
    return;
  }
  pinned.push({ x: e.clientX, y: e.clientY });
  if (pinned.length > 2) pinned.shift(); // max 4 total sources (S1, S2 + 2 pinned), FIFO
  wake();
};

const onKeyChange = (e) => {
  if (e.key === "Shift") {
    const next = e.type === "keydown";
    if (next !== shiftHeld) {
      shiftHeld = next;
      wake();
    }
  }
};

const onVisibilityChange = () => {
  if (document.visibilityState === "hidden") {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  } else {
    renderFrame();
  }
};

watch(
  () => [
    store.themeValue,
    store.decorIntensity,
    store.decorParams?.wavelength,
    isMotionBlocked.value,
  ],
  () => wake(),
);

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  isTouch = window.matchMedia("(pointer: coarse)").matches;
  const ok = initWebGL(canvas);
  if (!ok) {
    ctx2d = canvas.getContext("2d");
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("keydown", onKeyChange, { passive: true });
  window.addEventListener("keyup", onKeyChange, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", resize);
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("keydown", onKeyChange);
  window.removeEventListener("keyup", onKeyChange);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  if (rafId !== null) cancelAnimationFrame(rafId);
  pinned = [];
});
</script>

<style lang="scss" scoped>
.interference-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  image-rendering: auto;
  mix-blend-mode: multiply;

  &.is-dark {
    mix-blend-mode: screen;
  }
}
</style>
