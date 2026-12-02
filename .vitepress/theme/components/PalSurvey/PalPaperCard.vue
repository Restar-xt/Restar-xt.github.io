<!-- D2 论文阅读式文章卡片（延续 ReadingNoteCard 视觉风格） -->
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
        <span class="arch-pill" :style="{ borderColor: archMeta?.color, color: archMeta?.color }">
          {{ archMeta ? tr(archMeta.short || archMeta.label) : paper.architecture }}
        </span>
        <span v-if="paper.isOwnWork" class="own-badge">★ {{ isEn ? "Own Work" : "本人工作" }}</span>
        <span v-if="paper.scope === 'benchmark'" class="bench-badge">{{
          isEn ? "Benchmark" : "对标"
        }}</span>
      </div>
    </div>

    <h3 class="paper-title">
      <button @click="store.openDrawer(paper.id)">
        {{ paper.title }}
      </button>
    </h3>

    <div class="paper-meta-line">
      <span class="authors">{{ authorDisplay }}</span>
      <span v-if="affDisplay" class="aff"> · {{ affDisplay }}</span>
    </div>

    <!-- Highlighted 1-line Innovation -->
    <blockquote v-if="tr(paper.innovation)" class="innovation-quote">
      {{ tr(paper.innovation) }}
    </blockquote>

    <!-- Digest (3-line collapsible) -->
    <div v-if="tr(paper.digest)" class="digest-wrap">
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

    <!-- Threads & Clickable Keywords -->
    <div class="tags-row">
      <button
        v-for="tid in paper.threads || []"
        :key="tid"
        type="button"
        class="thread-tag"
        @click="store.setSingleThread(tid)"
      >
        {{ threadLabel(tid) }}
      </button>
      <button
        v-for="kw in (paper.keywordsNorm || []).slice(0, 4)"
        :key="kw"
        type="button"
        class="kw-tag"
        @click="store.toggleKeyword(kw)"
      >
        #{{ kw }}
      </button>
    </div>

    <!-- Actions Row -->
    <div class="card-actions">
      <button
        type="button"
        class="pill-btn"
        :aria-pressed="isSelected"
        :disabled="!isSelected && selectedIds.length >= 12"
        @click="store.toggleSelected(paper.id)"
      >
        {{
          isSelected
            ? (isEn ? "★ Selected" : "★ 已选")
            : selectedIds.length >= 12
              ? isEn
                ? "Limit of 12"
                : "已满 12 篇"
              : (isEn ? "☆ Select" : "☆ 加入已选")
        }}
      </button>
      <a
        v-if="doiHref"
        :href="doiHref"
        target="_blank"
        rel="noopener noreferrer"
        class="pill-btn paper-link"
      >
        {{ paper.doi ? `DOI: ${paper.doi}` : isEn ? "Source Link" : "原文链接" }} ↗
      </a>
      <details>
        <summary :aria-label="isEn ? 'More actions' : '更多操作'">⋯</summary>
        <a v-if="readingNotePost" :href="readingNotePost" class="pill-btn">
          📖 {{ t("pal.readNote") }}
        </a>
        <a
          v-if="isDev && paper.zoteroKey"
          :href="`zotero://select/library/items/${paper.zoteroKey}`"
          class="pill-btn"
        >
          Zotero ↗
        </a>
        <button type="button" class="pill-btn" @click="copyBib">BibTeX</button>
      </details>
    </div>
  </article>
</template>

<script setup>
import { storeToRefs } from "pinia";
import { useI18n } from "@/i18n";
import { usePalSurveyStore } from "@/store/palSurvey.mjs";
import { getPaperEra } from "@/tools-core/literature/schema.mjs";
import { paperToBibtex } from "@/tools-core/literature/export.mjs";
import readingNotes from "@/data/readingNotes.mjs";

const props = defineProps({
  paper: { type: Object, required: true },
});

const { t, tr, isEn } = useI18n();
const store = usePalSurveyStore();
const { vocab, eras, selectedIds } = storeToRefs(store);

const expanded = ref(false);
const isDev = import.meta.env.DEV;

const isSelected = computed(() => selectedIds.value.includes(props.paper.id));
const era = computed(() => getPaperEra(props.paper, eras.value));
const archMeta = computed(() =>
  vocab.value?.architectures?.find((a) => a.id === props.paper.architecture),
);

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

const doiHref = computed(() => {
  if (props.paper.doi) return `https://doi.org/${props.paper.doi}`;
  return props.paper.url || "";
});

const readingNotePost = computed(() => {
  if (!props.paper.readingNoteId) return "";
  return readingNotes.find((n) => n.id === props.paper.readingNoteId)?.post || "";
});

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
  if (sp.efl != null) {
    out.push({
      key: "efl",
      label: "EFL",
      value: `${sp.efl} mm`,
      tooltip: `Confidence: ${conf.efl || "high"}`,
    });
  }
  if (sp.ttl != null) {
    out.push({
      key: "ttl",
      label: "TTL",
      value: `${sp.ttl} mm`,
      tooltip: `Confidence: ${conf.ttl || "high"}`,
    });
  }
  if (sp.elementCount != null) {
    out.push({
      key: "el",
      label: isEn.value ? "Elem" : "镜片",
      value: `${sp.elementCount}`,
      tooltip: `Confidence: ${conf.elementCount || "high"}`,
    });
  }
  if (sp.distortion != null) {
    out.push({
      key: "dist",
      label: isEn.value ? "Dist" : "畸变",
      value: `${sp.distortion}%`,
      tooltip: `${sp.distortionModel || "f-theta"}`,
    });
  }
  if (sp.tempRange != null) {
    out.push({
      key: "dt",
      label: "ΔT",
      value: `${sp.tempMin}~${sp.tempMax}°C`,
      tooltip: `Range ${sp.tempRange} °C`,
    });
  }
  return out;
});

function threadLabel(tid) {
  const item = vocab.value?.threads?.find((x) => x.id === tid);
  return item ? tr(item.label) : tid;
}

async function copyBib() {
  try {
    await navigator.clipboard.writeText(paperToBibtex(props.paper));
    store.notice = t("msg.bibCopied");
  } catch {
    store.notice = isEn.value ? "Copy failed" : "复制失败";
  }
}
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
