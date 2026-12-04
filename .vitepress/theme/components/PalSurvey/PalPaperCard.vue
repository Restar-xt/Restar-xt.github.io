<!-- 论文阅读式文章卡片（原单栏布局 + 右上角官方期刊刊名图） -->
<template>
  <article
    class="pal-paper-card s-card"
    :class="{ 'is-own': paper.isOwnWork, 'is-compared': isSelected }"
    :style="{ '--era-color': era?.color || 'var(--main-color)' }"
  >
    <div class="card-top">
      <div class="top-badges">
        <span class="year-badge">{{ paper.year }}</span>
        <span v-if="era" class="era-dot-badge" :style="{ color: era.color }">
          ● {{ tr(era.name) }}
        </span>
        <span class="venue-pill">{{ paper.venueNorm || paper.venue }}</span>
        <span v-if="typeBadge" class="type-badge">{{ typeBadge }}</span>
        <span v-if="paper.isOwnWork" class="own-badge">★ {{ isEn ? "Own Work" : "本人工作" }}</span>
      </div>
      <PalVenueCover :paper="paper" class="top-venue-logo" />
    </div>

    <h3 class="paper-title" :title="paper.title">
      <button type="button" @click="store.openDrawer(paper.id)">
        {{ paperTitle(paper, isEn) }}
      </button>
    </h3>
    <p v-if="!isEn && !hasChineseTitle(paper)" class="no-zh-note">暂无中文译名</p>

    <div class="paper-meta-line">
      <span class="authors">{{ authorDisplay }}</span>
      <span v-if="affDisplay" class="aff"> · {{ affDisplay }}</span>
    </div>

    <!-- Highlighted 1-line Innovation -->
    <blockquote v-if="tr(paper.innovation)" class="innovation-quote">
      {{ tr(paper.innovation) }}
    </blockquote>

    <!-- Digest (3-line collapsible) -->
    <div v-if="isReviewed(paper) && tr(paper.digest)" class="digest-wrap">
      <p class="digest-text" :class="{ collapsed: !expanded }">{{ tr(paper.digest) }}</p>
      <button type="button" class="text-toggle" @click="expanded = !expanded">
        {{ expanded ? t("pal.collapseAbstract") : t("pal.expandAbstract") }}
      </button>
    </div>

    <!-- Optical Specs Capsule Badges -->
    <div v-if="specBadges.length" class="spec-badges">
      <span v-for="b in specBadges" :key="b.key" class="spec-pill" :title="b.tooltip">
        <strong>{{ b.label }}:</strong> {{ b.value }}
      </span>
    </div>

    <!-- Actions Row (clean 3-action bar) -->
    <div class="card-actions">
      <button type="button" class="pill-btn" @click="store.openDrawer(paper.id)">
        {{ isEn ? "Details" : "查看详情" }}
      </button>
      <button
        type="button"
        class="pill-btn"
        :class="{ primary: isSelected }"
        :aria-pressed="isSelected"
        :disabled="!isSelected && selectedIds.length >= MAX_SELECTED"
        @click="store.toggleSelected(paper.id)"
      >
        {{
          isSelected
            ? isEn
              ? "✓ In compare"
              : "✓ 已在对比"
            : selectedIds.length >= MAX_SELECTED
              ? isEn
                ? `Compare full (${MAX_SELECTED})`
                : `对比篮已满 (${MAX_SELECTED})`
              : isEn
                ? "+ Compare"
                : "+ 加入对比"
        }}
      </button>
      <a
        v-if="doiHref"
        :href="doiHref"
        target="_blank"
        rel="noopener noreferrer"
        class="pill-btn paper-link"
      >
        {{ isEn ? "Source" : "原文" }} ↗
      </a>
    </div>
  </article>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import {
  hasChineseTitle,
  isReviewed,
  MAX_SELECTED,
  paperTitle,
  usePalSurveyStore,
} from "@/store/palSurvey.mjs";
import { getPaperEra } from "@/tools-core/literature/schema.mjs";
import { paperHref } from "@/tools-core/literature/venues.mjs";

const props = defineProps({
  paper: { type: Object, required: true },
});

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { eras, selectedIds } = storeToRefs(store);

const expanded = ref(false);

const isSelected = computed(() => selectedIds.value.includes(props.paper.id));
const era = computed(() => getPaperEra(props.paper, eras.value));

const typeBadge = computed(() => {
  const p = props.paper;
  if (p.paperType === "review") return isEn.value ? "Review" : "综述";
  if (p.venueType === "book") return isEn.value ? "Book" : "专著";
  if (p.venueType === "thesis") return isEn.value ? "Thesis" : "学位论文";
  if (p.venueType === "patent") return isEn.value ? "Patent" : "专利";
  return "";
});

const authorDisplay = computed(() => {
  const list = (props.paper.authors || []).map((a) => a.name);
  if (list.length <= 3) return list.join(", ");
  return `${list.slice(0, 3).join(", ")} et al.`;
});

const affDisplay = computed(() =>
  (props.paper.affiliations || [])
    .map((a) => a.name)
    .slice(0, 2)
    .join("; "),
);

const doiHref = computed(() => paperHref(props.paper));

const specBadges = computed(() => {
  const sp = props.paper.specs || {};
  const conf = props.paper.specsConfidence || {};
  const out = [];
  if (sp.thetaMin != null && sp.thetaMax != null) {
    out.push({
      key: "fov",
      label: "FOV",
      value: `360°×(${sp.thetaMin}°–${sp.thetaMax}°)`,
      tooltip: `Full FOV ${sp.fullFov}° · Confidence: ${conf.thetaMax || "high"}`,
    });
  }
  if (sp.blindZone != null) {
    out.push({
      key: "bz",
      label: isEn.value ? "Blind" : "盲区",
      value: sp.blindZone === 0 ? "0° (None)" : `${sp.blindZone}°`,
      tooltip: `Confidence: ${conf.thetaMin || "high"}`,
    });
  }
  if (sp.fno != null) {
    out.push({
      key: "fno",
      label: "F/#",
      value: `${sp.fno}`,
      tooltip: `Confidence: ${conf.fno || "high"}`,
    });
  }
  return out;
});
</script>

<style lang="scss" scoped>
.pal-paper-card {
  padding: 1.05rem 1.2rem;
  border-left: 4px solid var(--era-color);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  cursor: default;
  user-select: text;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;

  &:hover {
    border-color: var(--main-color);
  }
  &.is-own {
    border-left-color: #eab308;
  }
  &.is-compared {
    box-shadow: 0 0 0 2px var(--main-color);
  }

  .card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
  }

  .top-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.74rem;
    min-width: 0;
  }

  .top-venue-logo {
    margin-left: auto;
  }

  .year-badge {
    font-family: var(--font-mono);
    font-weight: 700;
    padding: 0.1rem 0.45rem;
    border-radius: 6px;
    background: var(--main-color-bg);
    color: var(--main-color);
  }

  .era-dot-badge {
    font-weight: 600;
  }

  .venue-pill {
    font-style: italic;
    color: var(--main-font-second-color);
  }

  .type-badge {
    padding: 0.06rem 0.42rem;
    border-radius: 6px;
    border: 1px solid var(--main-card-border);
    background: var(--main-card-second-background);
    color: var(--main-font-second-color);
    font-size: 0.7rem;
    font-weight: 600;
  }

  .own-badge {
    padding: 0.08rem 0.45rem;
    border-radius: 6px;
    background: #fef3c7;
    color: #92400e;
    font-weight: 700;
  }

  .paper-title {
    margin: 0.1rem 0 0;
    font-family: var(--font-serif);
    font-size: 1.04rem;
    font-weight: 700;
    line-height: 1.42;
    color: var(--main-font-color);

    button {
      border: none;
      background: transparent;
      padding: 0;
      text-align: left;
      font: inherit;
      color: inherit;
      cursor: pointer;
      &:hover {
        color: var(--main-color);
      }
    }
  }

  .no-zh-note {
    margin: -0.2rem 0 0;
    font-size: 0.7rem;
    color: var(--main-font-second-color);
    opacity: 0.75;
  }

  .paper-meta-line {
    font-size: 0.82rem;
    color: var(--main-font-second-color);
  }

  .innovation-quote {
    margin: 0.15rem 0 0;
    padding: 0.35rem 0.7rem;
    border-left: 3px solid var(--main-color);
    background: var(--main-card-second-background);
    border-radius: 0 6px 6px 0;
    font-size: 0.82rem;
    color: var(--main-font-color);
  }

  .digest-wrap {
    .digest-text {
      margin: 0;
      font-size: 0.84rem;
      line-height: 1.58;
      color: var(--main-font-second-color);
      &.collapsed {
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }
    .text-toggle {
      margin-top: 0.2rem;
      border: none;
      background: transparent;
      color: var(--main-color);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
    }
  }

  .spec-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.38rem;
  }

  .spec-pill {
    font-family: var(--font-mono);
    font-size: 0.73rem;
    padding: 0.14rem 0.52rem;
    border-radius: 6px;
    background: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    color: var(--main-font-color);
  }

  .card-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.2rem;

    .pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.22rem 0.65rem;
      border-radius: 999px;
      border: 1px solid var(--main-card-border);
      background: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.75rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      &:hover:not(:disabled) {
        border-color: var(--main-color);
        color: var(--main-color);
      }
      &:disabled {
        opacity: 0.48;
        cursor: not-allowed;
      }
      &.primary {
        border-color: var(--main-color);
        background: var(--main-color-bg);
        color: var(--main-color);
      }
    }
  }
}
</style>
