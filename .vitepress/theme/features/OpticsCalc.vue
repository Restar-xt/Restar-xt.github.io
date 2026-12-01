<!-- 迷你光学计算器浮窗（f ↔ FOV、F/# ↔ NA、艾里斑、λ → RGB、阿贝数） -->
<template>
  <Modal
    :show="store.opticsCalcShow"
    :title="t('toolbox.actionOpticsCalc')"
    :maxWidth="520"
    @mask-click="store.opticsCalcShow = false"
    @modal-close="store.opticsCalcShow = false"
  >
    <div class="calc-wrap">
      <div class="calc-tabs" role="tablist">
        <button
          v-for="tab in calcTabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :class="['calc-tab', { active: activeTab === tab.id }]"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- 1. f <-> FOV -->
      <div v-if="activeTab === 'fov'" class="calc-panel">
        <div class="field-grid">
          <label class="field">
            <span>EFL f (mm)</span>
            <input v-model.number="focalLength" type="number" step="0.1" min="0.1" />
          </label>
          <label class="field">
            <span>Sensor W (mm)</span>
            <input v-model.number="sensorW" type="number" step="0.1" min="0.1" />
          </label>
          <label class="field">
            <span>Sensor H (mm)</span>
            <input v-model.number="sensorH" type="number" step="0.1" min="0.1" />
          </label>
        </div>
        <div class="preset-chips">
          <button type="button" class="chip" @click="setSensor(36, 24)">Full Frame</button>
          <button type="button" class="chip" @click="setSensor(23.5, 15.6)">APS-C</button>
          <button type="button" class="chip" @click="setSensor(13.2, 8.8)">1"</button>
          <button type="button" class="chip" @click="setSensor(6.4, 4.8)">1/2"</button>
          <button type="button" class="chip" @click="setSensor(4.8, 3.6)">1/3"</button>
        </div>
        <div class="result-box">
          <div><strong>HFOV:</strong> {{ hfov.toFixed(2) }}°</div>
          <div><strong>VFOV:</strong> {{ vfov.toFixed(2) }}°</div>
          <div><strong>DFOV:</strong> {{ dfov.toFixed(2) }}° (diag {{ sensorDiag.toFixed(2) }} mm)</div>
        </div>
      </div>

      <!-- 2. F/# <-> NA -->
      <div v-else-if="activeTab === 'fna'" class="calc-panel">
        <div class="field-grid">
          <label class="field">
            <span>F/#</span>
            <input :value="fNumber" type="number" step="0.1" min="0.5" @input="onFNumberInput" />
          </label>
          <label class="field">
            <span>NA</span>
            <input :value="naVal" type="number" step="0.01" min="0.01" max="1.6" @input="onNaInput" />
          </label>
          <label class="field">
            <span>Index n</span>
            <input v-model.number="mediumN" type="number" step="0.01" min="1" max="2.5" />
          </label>
        </div>
        <div class="result-box">
          <div><strong>Half-angle θ:</strong> {{ halfAngleDeg.toFixed(2) }}°</div>
          <div><strong>Paraxial F/# ≈ n / (2·NA):</strong> {{ (mediumN / (2 * Math.max(naVal, 0.0001))).toFixed(3) }}</div>
        </div>
      </div>

      <!-- 3. Airy Disk -->
      <div v-else-if="activeTab === 'airy'" class="calc-panel">
        <div class="field-grid">
          <label class="field">
            <span>λ (nm)</span>
            <input v-model.number="airyLambda" type="number" step="1" min="200" max="15000" />
          </label>
          <label class="field">
            <span>F/#</span>
            <input v-model.number="airyFnum" type="number" step="0.1" min="0.5" />
          </label>
        </div>
        <div class="result-box">
          <div><strong>Airy radius (1.22λF/#):</strong> {{ airyRadiusUm.toFixed(3) }} µm</div>
          <div><strong>Airy diameter (2.44λF/#):</strong> {{ (airyRadiusUm * 2).toFixed(3) }} µm</div>
          <div><strong>Cutoff freq (1 / λF/#):</strong> {{ cutoffLpMm.toFixed(1) }} lp/mm</div>
        </div>
      </div>

      <!-- 4. Lambda -> RGB -->
      <div v-else-if="activeTab === 'rgb'" class="calc-panel">
        <div class="field-grid">
          <label class="field">
            <span>λ (380 – 780 nm): {{ specLambda }} nm</span>
            <input v-model.number="specLambda" type="range" min="380" max="780" step="1" />
          </label>
        </div>
        <div class="swatch-row">
          <div class="color-swatch" :style="{ backgroundColor: rgbHex }" />
          <div class="result-box" style="flex: 1">
            <div><strong>HEX:</strong> {{ rgbHex }}</div>
            <div><strong>RGB:</strong> {{ rgbTuple.join(", ") }}</div>
            <div><strong>Photon E:</strong> {{ (1239.84 / specLambda).toFixed(3) }} eV</div>
          </div>
        </div>
      </div>

      <!-- 5. Abbe Number -->
      <div v-else-if="activeTab === 'abbe'" class="calc-panel">
        <div class="field-grid">
          <label class="field">
            <span>n<sub>d</sub> (587.6 nm)</span>
            <input v-model.number="nd" type="number" step="0.0001" min="1.0" />
          </label>
          <label class="field">
            <span>n<sub>F</sub> (486.1 nm)</span>
            <input v-model.number="nF" type="number" step="0.0001" min="1.0" />
          </label>
          <label class="field">
            <span>n<sub>C</sub> (656.3 nm)</span>
            <input v-model.number="nC" type="number" step="0.0001" min="1.0" />
          </label>
        </div>
        <div class="preset-chips">
          <button type="button" class="chip" @click="setGlass(1.5168, 1.52238, 1.51432)">N-BK7</button>
          <button type="button" class="chip" @click="setGlass(1.4585, 1.46313, 1.45637)">Fused Silica</button>
          <button type="button" class="chip" @click="setGlass(1.80518, 1.82785, 1.79609)">N-SF6</button>
        </div>
        <div class="result-box">
          <div><strong>Abbe V<sub>d</sub> = (n<sub>d</sub>−1)/(n<sub>F</sub>−n<sub>C</sub>):</strong> {{ abbeVd.toFixed(2) }}</div>
          <div><strong>Dispersion (n<sub>F</sub>−n<sub>C</sub>):</strong> {{ (nF - nC).toFixed(5) }}</div>
        </div>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { computed, ref } from "vue";
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";

const store = mainStore();
const { t } = useI18n();

const activeTab = ref("fov");
const calcTabs = [
  { id: "fov", label: "f ↔ FOV" },
  { id: "fna", label: "F/# ↔ NA" },
  { id: "airy", label: "Airy" },
  { id: "rgb", label: "λ → RGB" },
  { id: "abbe", label: "Abbe Vd" },
];

// 1. f <-> FOV
const focalLength = ref(3.5);
const sensorW = ref(6.4);
const sensorH = ref(4.8);
const setSensor = (w, h) => {
  sensorW.value = w;
  sensorH.value = h;
};
const sensorDiag = computed(() => Math.hypot(sensorW.value || 0, sensorH.value || 0));
const rad2deg = (r) => (r * 180) / Math.PI;
const hfov = computed(() => 2 * rad2deg(Math.atan((sensorW.value || 0) / (2 * Math.max(focalLength.value || 0.01, 0.01)))));
const vfov = computed(() => 2 * rad2deg(Math.atan((sensorH.value || 0) / (2 * Math.max(focalLength.value || 0.01, 0.01)))));
const dfov = computed(() => 2 * rad2deg(Math.atan(sensorDiag.value / (2 * Math.max(focalLength.value || 0.01, 0.01)))));

// 2. F/# <-> NA
const fNumber = ref(2.5);
const naVal = ref(0.2);
const mediumN = ref(1.0);
const onFNumberInput = (e) => {
  const val = parseFloat(e.target.value);
  if (!Number.isFinite(val) || val <= 0) return;
  fNumber.value = val;
  naVal.value = Number((mediumN.value / (2 * val)).toFixed(4));
};
const onNaInput = (e) => {
  const val = parseFloat(e.target.value);
  if (!Number.isFinite(val) || val <= 0) return;
  naVal.value = val;
  fNumber.value = Number((mediumN.value / (2 * val)).toFixed(3));
};
const halfAngleDeg = computed(() => {
  const sinT = Math.min(1, Math.max(0, (naVal.value || 0) / Math.max(mediumN.value || 1, 1)));
  return rad2deg(Math.asin(sinT));
});

// 3. Airy Disk
const airyLambda = ref(587.6);
const airyFnum = ref(2.5);
const airyRadiusUm = computed(() => 1.22 * ((airyLambda.value || 0) / 1000) * (airyFnum.value || 0));
const cutoffLpMm = computed(() => 1000 / Math.max(((airyLambda.value || 1) / 1000) * (airyFnum.value || 1), 0.0001));

// 4. Lambda -> RGB (Dan Bruton approximation)
const specLambda = ref(550);
const rgbTuple = computed(() => {
  const w = specLambda.value;
  let r = 0;
  let g = 0;
  let b = 0;
  if (w >= 380 && w < 440) {
    r = -(w - 440) / (440 - 380);
    b = 1;
  } else if (w >= 440 && w < 490) {
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w >= 490 && w < 510) {
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w >= 510 && w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
  } else if (w >= 580 && w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
  } else if (w >= 645 && w <= 780) {
    r = 1;
  }
  let factor = 1;
  if (w >= 380 && w < 420) factor = 0.3 + (0.7 * (w - 380)) / (420 - 380);
  else if (w > 700 && w <= 780) factor = 0.3 + (0.7 * (780 - w)) / (780 - 700);
  const gamma = 0.8;
  const toByte = (c) => (c <= 0 ? 0 : Math.round(255 * Math.pow(c * factor, gamma)));
  return [toByte(r), toByte(g), toByte(b)];
});
const rgbHex = computed(
  () =>
    "#" +
    rgbTuple.value
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase(),
);

// 5. Abbe Number
const nd = ref(1.5168);
const nF = ref(1.52238);
const nC = ref(1.51432);
const setGlass = (d, f, c) => {
  nd.value = d;
  nF.value = f;
  nC.value = c;
};
const abbeVd = computed(() => {
  const denom = (nF.value || 0) - (nC.value || 0);
  return Math.abs(denom) < 1e-9 ? 0 : ((nd.value || 1) - 1) / denom;
});
</script>

<style lang="scss" scoped>
.calc-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.calc-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background-color: var(--main-card-second-background);
  padding: 4px;
  border-radius: 10px;
}

.calc-tab {
  flex: 1;
  min-width: 72px;
  border: none;
  background: transparent;
  color: var(--main-font-second-color);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;

  &.active {
    background-color: var(--main-color);
    color: var(--badge-text);
  }
}

.calc-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.8rem;
  color: var(--main-font-second-color);

  input[type="number"] {
    height: 36px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-color);
    font-size: 0.9rem;
    font-family: var(--font-mono);
    outline: none;
    &:focus {
      border-color: var(--main-color);
    }
  }
}

.preset-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  .chip {
    border: 1px solid var(--main-card-border);
    background-color: var(--main-card-second-background);
    color: var(--main-font-second-color);
    font-size: 0.74rem;
    padding: 3px 8px;
    border-radius: 999px;
    cursor: pointer;

    &:hover {
      border-color: var(--main-color);
      color: var(--main-color);
    }
  }
}

.result-box {
  padding: 12px 14px;
  border-radius: 10px;
  background-color: var(--main-card-second-background);
  border: 1px solid var(--main-card-border);
  font-size: 0.86rem;
  line-height: 1.75;
  font-family: var(--font-mono);
  user-select: text;
}

.swatch-row {
  display: flex;
  align-items: stretch;
  gap: 12px;

  .color-swatch {
    width: 72px;
    border-radius: 10px;
    border: 1px solid var(--main-card-border);
    flex-shrink: 0;
  }
}
</style>
