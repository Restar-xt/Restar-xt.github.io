<template>
  <div v-if="type === 'text'" :class="['banner', bannerType]" id="main-banner">
    <h1 class="title">{{ t("blog.welcome") }}{{ ownerName }}{{ t("blog.welcomeSuffix") }}</h1>
    <div class="subtitle">
      <Transition name="fade" mode="out-in">
        <button
          :key="conceptKey"
          type="button"
          class="text concept-btn"
          :title="isEn ? 'Click for another optics concept' : '点击切换一条光学概念'"
          @click="pickNextConcept"
        >
          {{ currentConcept }}
        </button>
      </Transition>
    </div>
    <Transition name="fade" mode="out-in">
      <i v-if="height === 'full'" class="iconfont icon-up" @click="scrollToHome" />
    </Transition>
  </div>
  <div
    v-else-if="type === 'page'"
    :class="['banner-page', 's-card', { image }]"
    :style="{
      backgroundImage: image ? `url(${image})` : null,
    }"
  >
    <div class="top">
      <div class="title">
        <span class="title-small">{{ title }}</span>
        <span class="title-big">{{ desc }}</span>
      </div>
      <div class="top-right">
        <slot name="header-slot" />
      </div>
    </div>
    <slot />
    <div class="footer">
      <div class="footer-left">
        {{ footer }}
      </div>
      <div class="footer-right">
        <slot name="footer-slot" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { mainStore } from "@/store";
import { useI18n } from "@/i18n";
import { profile } from "@/data/profile.mjs";

const store = mainStore();
const { site } = useData();
const { t, tr, isEn } = useI18n();

const props = defineProps({
  type: {
    type: String,
    default: "text",
  },
  height: {
    type: String,
    default: "half",
  },
  title: {
    type: String,
    default: "这里是标题",
  },
  desc: {
    type: String,
    default: "这里是简介",
  },
  footer: {
    type: String,
    default: "",
  },
  image: {
    type: String,
    default: "",
  },
});

const OPTICS_CONCEPTS = [
  {
    zh: "费马原理：光线在两点之间传播的实际路径，总是使光程取平稳值。",
    en: "Fermat's Principle: Light travels between two points along a path of stationary optical path length.",
  },
  {
    zh: "瑞利判据：当一个艾里斑中心恰好落在另一个艾里斑的第一暗环上时，两物点刚好可分辨（1.22λF/#）。",
    en: "Rayleigh Criterion: Two point sources are just resolved when the central maximum of one coincides with the first minimum of the other (1.22λF/#).",
  },
  {
    zh: "光学扩展量（Étendue）：无损耗光学系统中，光束截面积与立体角的乘积沿传播方向守恒。",
    en: "Étendue Conservation: In a lossless optical system, the product of beam area and solid angle is conserved.",
  },
  {
    zh: "匹兹凡和（Petzval Sum）：Σ(φ/n) 决定了光学系统的自然场曲，正负光焦度与高低折射率搭配可有效校正。",
    en: "Petzval Sum: Σ(φ/n) governs field curvature and can be flattened by balancing positive/negative powers and refractive indices.",
  },
  {
    zh: "阿贝数 Vd = (nd − 1)/(nF − nC)：数值越大色散越小，冕牌与火石玻璃组合是消色差双胶合的基础。",
    en: "Abbe Number Vd = (nd − 1)/(nF − nC): Higher Vd means lower dispersion—the basis of achromatic doublets.",
  },
  {
    zh: "全景环带成像（PAL）：利用单块折反射环带块实现 360° 水平周视与紧凑化大视场成像。",
    en: "Panoramic Annular Lens (PAL): A compact catadioptric block capturing a full 360° panoramic field of view.",
  },
  {
    zh: "光学传递函数（MTF）：衡量不同空间频率下像面对比度衰减，是评价成像清晰度的核心指标。",
    en: "Modulation Transfer Function (MTF): Quantifies contrast transfer across spatial frequencies—the gold standard of imaging quality.",
  },
  {
    zh: "惠更斯–菲涅耳原理：波前上的每一点都可视为发射球面子波的次级波源，相干叠加形成新波前。",
    en: "Huygens–Fresnel Principle: Every point on a wavefront acts as a source of secondary spherical wavelets whose interference forms the next wavefront.",
  },
  {
    zh: "赛德尔初级像差：球差、彗差、像散、场曲与畸变构成轴上与轴外单色像差的五种基本形态。",
    en: "Seidel Aberrations: Spherical aberration, coma, astigmatism, field curvature, and distortion are the five primary monochromatic aberrations.",
  },
  {
    zh: "斯涅耳定律：n₁ sin θ₁ = n₂ sin θ₂，界面折射由两侧介质折射率之比严格决定。",
    en: "Snell's Law: n₁ sin θ₁ = n₂ sin θ₂ governs refraction across any interface between optical media.",
  },
  {
    zh: "拉格朗日不变量：近轴光学系统中，折射率、物高与孔径角之积 H = n u y 在各共轭面间保持不变。",
    en: "Lagrange Invariant: In paraxial optics, H = n u y remains invariant across every conjugate plane.",
  },
  {
    zh: "非球面与自由曲面：打破球面曲率限制，在更少镜片数下同时校正球差与大视场像散。",
    en: "Aspheric & Freeform Surfaces: Break spherical symmetry to correct spherical aberration and wide-FoV astigmatism with fewer elements.",
  },
];

const ownerName = computed(() => tr(profile.name));
const conceptIndex = ref(-1);
const bannerType = ref(null);

const currentConcept = computed(() => {
  if (conceptIndex.value < 0 || conceptIndex.value >= OPTICS_CONCEPTS.length) {
    return site.value.description;
  }
  const item = OPTICS_CONCEPTS[conceptIndex.value];
  return isEn.value ? item.en : item.zh;
});

const conceptKey = computed(() => `${isEn.value ? "en" : "zh"}-${conceptIndex.value}`);

const pickNextConcept = () => {
  if (OPTICS_CONCEPTS.length <= 1) return;
  let next = Math.floor(Math.random() * OPTICS_CONCEPTS.length);
  if (next === conceptIndex.value) {
    next = (next + 1) % OPTICS_CONCEPTS.length;
  }
  conceptIndex.value = next;
};

// 滚动至首页
const scrollToHome = () => {
  const bannerDom = document.getElementById("main-banner");
  if (!bannerDom) return false;
  scrollTo({
    top: bannerDom.offsetHeight,
    behavior: "smooth",
  });
};

watch(
  () => store.bannerType,
  (val) => {
    bannerType.value = val;
  },
);

onMounted(() => {
  if (props.type === "text") {
    conceptIndex.value = Math.floor(Math.random() * OPTICS_CONCEPTS.length);
  }
  bannerType.value = store.bannerType;
});
</script>

<style lang="scss" scoped>
.banner {
  height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  animation: fade-up 0.6s 0.1s backwards;
  transition: height 0.3s;
  &.full {
    opacity: 0;
    height: calc(100vh - 70px);
    padding-bottom: 100px;
    animation: fade-up 0.6s 0.5s forwards;
    .subtitle {
      opacity: 0;
      animation: fade-up-opacity 0.8s 0.5s forwards;
    }
  }
  .title {
    font-family: var(--font-serif);
    font-weight: 700;
    font-size: 2.5rem;
  }
  .subtitle {
    width: 80%;
    font-size: 1.15rem;
    opacity: 0.82;
    animation: fade-up-opacity 0.6s 0.1s backwards;
    display: flex;
    justify-content: center;
    .concept-btn {
      border: none;
      background: transparent;
      color: inherit;
      font: inherit;
      padding: 4px 10px;
      border-radius: 8px;
      cursor: pointer;
      transition:
        color 0.2s,
        background-color 0.2s;
      &:hover {
        color: var(--main-color);
        background-color: var(--main-color-bg);
      }
    }
    .text {
      text-align: center;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
  }
  .icon-up {
    font-size: 20px;
    position: absolute;
    bottom: 60px;
    left: calc(50% - 10px);
    transform: rotate(180deg);
    animation: moveDown 2s ease-in-out infinite;
    cursor: pointer;
  }
  @media (max-width: 768px) {
    align-items: flex-start;
    height: 240px;
    .title {
      font-size: 2.25rem;
    }
    .subtitle {
      width: 100%;
      min-height: 50px;
      font-size: 1rem;
      justify-content: flex-start;
      .text {
        text-align: left;
      }
    }
  }
}
.banner-page {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 2rem;
  min-height: 380px;
  background-size: cover;
  .top {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2rem;
    .title {
      display: flex;
      flex-direction: column;
      .title-small {
        color: var(--main-font-second-color);
        font-size: 0.875rem;
      }
      .title-big {
        font-size: 2.25rem;
        font-weight: bold;
        line-height: 1.2;
        margin-top: 12px;
      }
    }
  }
  .footer {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    .footer-left {
      margin-top: auto;
      color: var(--main-font-second-color);
      opacity: 0.8;
    }
  }
  &.image {
    color: #fff !important;
    .top {
      .title-small {
        color: #fff;
        opacity: 0.6;
      }
    }
    .footer {
      .footer-left {
        color: #fff;
      }
      :deep(.iconfont) {
        color: #fff !important;
      }
    }
  }
  @media (max-width: 1200px) {
    min-height: 300px;
  }
  @media (max-width: 768px) {
    min-height: 260px;
    .top-right,
    .footer-right {
      display: none;
    }
  }
}
</style>
