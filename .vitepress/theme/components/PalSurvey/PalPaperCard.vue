<!-- D2 论文阅读式文章卡片（延续 ReadingNoteCard 视觉风格） -->
<template>
  <article
    class="pal-paper-card s-card"
    :class="{ 'is-own': paper.isOwnWork, 'is-compared': isSelected }"
    :style="{ '--era-color': era?.color || 'var(--main-color)' }"
  >
    <PalVenueCover :paper="paper" />
    <div class="paper-body">
      <div class="card-top">
        <div class="top-badges">
          <span class="year-badge">{{ paper.year }}</span>
          <span v-if="era" class="era-dot-badge" :style="{ color: era.color }">
            ● {{ tr(era.name) }}
          </span>
          <span class="venue-pill" :title="paper.venueNorm || paper.venue">{{
            store.venueOf(paper).abbr
          }}</span>
          <span v-if="paper.isOwnWork" class="own-badge"
            >★ {{ isEn ? "Own Work" : "本人工作" }}</span
          >
        </div>
      </div>

      <h3 class="paper-title" :title="paper.title">
        <button @click="store.openDrawer(paper.id)">
          {{ paperTitle(paper, isEn, store.vocab) }}
        </button>
      </h3>
      <small v-if="!isEn && !paper.titleZh && !/[\u3400-\u9fff]/u.test(paper.title)">{{
        "暂无中文译名"
      }}</small>
      <small
        >{{ tr(store.vocab?.paperTypes?.find((v) => v.id === paper.paperType)?.label) }} ·
        {{ tr(store.vocab?.venueTypes?.find((v) => v.id === paper.venueType)?.label) }}</small
      >

      <div class="paper-meta-line">
        <span class="authors">{{ authorDisplay }}</span>
        <span v-if="affDisplay" class="aff"> · {{ affDisplay }}</span>
      </div>

      <!-- Highlighted 1-line Innovation -->
      <blockquote v-if="tr(paper.innovation)" class="innovation-quote">
        {{ tr(paper.innovation) }}
      </blockquote>

      <!-- Digest (3-line collapsible) -->
      <div v-if="expanded && isReviewed(paper) && tr(paper.digest)" class="digest-wrap">
        <p class="digest-text collapsed">{{ tr(paper.digest) }}</p>
      </div>

      <!-- Optical Specs Capsule Badges -->
      <div v-if="expanded && specBadges.length" class="spec-badges">
        <span v-for="b in specBadges" :key="b.key" class="spec-pill" :title="b.tooltip">
          <strong>{{ b.label }}:</strong> {{ b.value }}
        </span>
      </div>

      <!-- Actions Row (clean 3-action bar) -->
      <div class="card-actions">
        <button type="button" class="pill-btn" @click="expanded = !expanded">
          {{ isEn ? "Expand abstract / parameters" : "展开摘要/参数" }}
        </button>
        <button
          type="button"
          class="pill-btn"
          :class="{ active: isSelected }"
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
    </div>
  </article>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { MAX_SELECTED, isReviewed, paperTitle, usePalSurveyStore } from "@/store/palSurvey.mjs";
import { paperHref } from "@/tools-core/literature/venues.mjs";
import { getPaperEra } from "@/tools-core/literature/schema.mjs";

const props = defineProps({
  paper: { type: Object, required: true },
});

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { eras, selectedIds } = storeToRefs(store);

const expanded = ref(false);

const isSelected = computed(() => selectedIds.value.includes(props.paper.id));
const era = computed(() => getPaperEra(props.paper, eras.value));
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
.paper-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
@media (max-width: 640px) {
  .pal-paper-card {
    grid-template-columns: 1fr !important;
  }
}
.pal-paper-card {
  padding: 1.05rem 1.2rem;
  border-left: 4px solid var(--era-color);
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  gap: 1rem;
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
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.45rem;
  }

  .top-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.74rem;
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

  .arch-pill {
    padding: 0.08rem 0.48rem;
    border-radius: 999px;
    border: 1px solid var(--main-card-border);
    font-weight: 600;
    font-size: 0.72rem;
  }

  .own-badge {
    padding: 0.08rem 0.45rem;
    border-radius: 6px;
    background: #fef3c7;
    color: #92400e;
    font-weight: 700;
  }

  .bench-badge {
    padding: 0.08rem 0.45rem;
    border-radius: 6px;
    background: var(--main-card-second-background);
    color: var(--main-font-second-color);
    font-weight: 600;
  }

  .cmp-check {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--main-font-second-color);
    cursor: pointer;
  }

  .paper-title {
    margin: 0.1rem 0 0;
    font-family: var(--font-serif);
    font-size: 1.04rem;
    font-weight: 700;
    line-height: 1.42;
    color: var(--main-font-color);
    cursor: pointer;
    &:hover {
      color: var(--main-color);
    }
  }

  .paper-meta-line {
    font-size: 0.82rem;
    color: var(--main-font-second-color);
  }

  .innovation-quote {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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

  .tags-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .thread-tag,
  .kw-tag {
    border: none;
    border-radius: 999px;
    padding: 0.12rem 0.52rem;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
  }

  .thread-tag {
    background: var(--main-color-bg);
    color: var(--main-color);
  }

  .kw-tag {
    background: var(--main-card-second-background);
    color: var(--main-font-second-color);
    &:hover {
      color: var(--main-color);
    }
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
      &:hover {
        border-color: var(--main-color);
        color: var(--main-color);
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
