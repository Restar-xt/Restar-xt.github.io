<!-- 论文卡片（支持图文模式与无图降级 paper-box-text-only 模式） -->
<template>
  <article :class="['paper-card', 's-card', { 'paper-box-text-only': !paper.image }]">
    <!-- 左侧框图区域（含可选期刊/会议官方横幅） -->
    <div v-if="paper.image" class="paper-aside">
      <div class="paper-media">
        <a
          :href="paper.image"
          data-fancybox="pubs"
          :data-caption="displayTitle"
          class="media-link paper-link"
        >
          <img :src="paper.image" :alt="displayTitle" loading="lazy" class="paper-img" />
        </a>
        <span v-if="paper.badge" :class="['paper-badge', badgeClass]">
          {{ paper.badge }}
        </span>
        <span v-if="statusLabel" :class="['status-badge', statusClass]">
          {{ statusLabel }}
        </span>
      </div>

      <div v-if="paper.journalLogo" class="paper-journal-banner">
        <img
          :src="paper.journalLogo"
          :alt="paper.badge || tr(paper.venue) || 'Venue'"
          loading="lazy"
          class="journal-banner-img"
        />
      </div>
    </div>

    <!-- 右侧内容区域 -->
    <div class="paper-content">
      <!-- 纯文字模式角标行 -->
      <div v-if="!paper.image && (paper.badge || statusLabel)" class="inline-badges">
        <span v-if="paper.badge" :class="['paper-badge', 'inline', badgeClass]">
          {{ paper.badge }}
        </span>
        <span v-if="statusLabel" :class="['status-badge', 'inline', statusClass]">
          {{ statusLabel }}
        </span>
      </div>

      <!-- 标题 -->
      <h3 class="paper-title">
        <a
          v-if="primaryLink"
          :href="isPrimaryExternal ? primaryLink : withBase(primaryLink)"
          target="_blank"
          rel="noopener noreferrer"
          :class="isPrimaryExternal ? 'paper-link' : ''"
        >
          {{ displayTitle }}
        </a>
        <span v-else>{{ displayTitle }}</span>
      </h3>

      <!-- 作者列表 -->
      <p v-if="paper.authors?.length" class="paper-authors">
        <template v-for="(author, idx) in paper.authors" :key="idx">
          <span :class="['author-name', { 'is-me': isMe(author.name) }]">
            {{ tr(author.name) }}<sup v-if="author.equal">*</sup><sup v-if="author.corresponding">†</sup>
          </span>
          <span v-if="idx < paper.authors.length - 1" class="sep">, </span>
        </template>
      </p>

      <!-- 期刊 / 会议信息 -->
      <p v-if="paper.venue" class="paper-venue">
        {{ tr(paper.venue) }}
      </p>

      <!-- 精简摘要 -->
      <p v-if="paper.summary" class="paper-summary">
        {{ tr(paper.summary) }}
      </p>

      <!-- 奖项 -->
      <p v-if="paper.award" class="paper-award">
        <span aria-hidden="true">🏆</span>
        <span>{{ tr(paper.award) }}</span>
      </p>

      <!-- 胶囊按钮行 -->
      <div class="paper-actions">
        <a
          v-if="paper.links?.pdf"
          :href="paper.links.pdf"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.pdf") }}
        </a>
        <a
          v-if="doiUrl"
          :href="doiUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.doi") }}
        </a>
        <a
          v-if="paper.links?.code"
          :href="paper.links.code"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.code") }}
        </a>
        <a
          v-if="paper.links?.project"
          :href="paper.links.project"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.project") }}
        </a>
        <a
          v-if="paper.links?.slides"
          :href="paper.links.slides"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.slides") }}
        </a>
        <a
          v-if="paper.links?.video"
          :href="paper.links.video"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn paper-link"
        >
          {{ t("pub.video") }}
        </a>
        <button
          v-if="paper.bibtex"
          type="button"
          class="pill-btn"
          @click="$emit('open-bibtex', paper)"
        >
          {{ t("pub.bibtex") }}
        </button>
        <button
          v-if="paper.abstract && (paper.abstract.en || paper.abstract.zh)"
          type="button"
          :class="['pill-btn', { active: showAbstract }]"
          @click="showAbstract = !showAbstract"
        >
          {{ showAbstract ? t("pub.hideAbstract") : t("pub.abstract") }}
        </button>
        <a
          v-if="paper.links?.post"
          :href="withBase(paper.links.post)"
          target="_blank"
          rel="noopener noreferrer"
          class="pill-btn note-btn"
        >
          <span aria-hidden="true">📖</span>
          <span>{{ t("pub.postNote") }}</span>
        </a>
      </div>

      <!-- 折叠摘要 -->
      <Transition name="fade">
        <div v-if="showAbstract && paper.abstract" class="paper-abstract">
          {{ tr(paper.abstract) }}
        </div>
      </Transition>
    </div>
  </article>
</template>

<script setup>
import { withBase } from "vitepress";
import { me } from "@/data/publications.mjs";
import { useI18n } from "@/i18n";

const { t, tr } = useI18n();

const props = defineProps({
  paper: {
    type: Object,
    required: true,
  },
});

defineEmits(["open-bibtex"]);

const showAbstract = ref(false);

const displayTitle = computed(() => tr(props.paper.title));

const isMe = (name) => {
  const candidates =
    name && typeof name === "object" ? [name.zh, name.en].filter(Boolean) : [name || ""];
  return candidates.some((c) => me.some((m) => m.toLowerCase() === String(c).trim().toLowerCase()));
};

const doiUrl = computed(() => {
  const raw = props.paper.links?.doi;
  if (!raw) return "";
  return raw.startsWith("http") ? raw : `https://doi.org/${raw}`;
});

const primaryLink = computed(() => {
  return (
    doiUrl.value ||
    props.paper.links?.pdf ||
    props.paper.links?.project ||
    props.paper.links?.post ||
    ""
  );
});

const isPrimaryExternal = computed(() => /^https?:\/\//i.test(primaryLink.value));

const badgeClass = computed(() => {
  if (props.paper.highlight || props.paper.award) return "badge-accent";
  const type = props.paper.type || "journal";
  if (type === "conference") return "badge-conference";
  if (type === "patent") return "badge-patent";
  if (type === "preprint" || type === "thesis") return "badge-preprint";
  return "badge-journal";
});

const statusLabel = computed(() => {
  if (props.paper.status === "under-review") return t("pub.statusUnderReview");
  if (props.paper.status === "accepted") return t("pub.statusAccepted");
  if (props.paper.status === "granted") return t("pub.statusGranted");
  if (props.paper.status === "substantive-examination") return t("pub.statusSubstantiveExam");
  return "";
});

const statusClass = computed(() => {
  if (props.paper.status === "granted") return "status-granted";
  if (props.paper.status === "accepted") return "status-accepted";
  return "";
});
</script>

<style lang="scss" scoped>
.paper-card {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 1.35rem;
  padding: 1.15rem 1.3rem;
  cursor: default;
  user-select: text;
  align-items: start;

  &:hover {
    border-color: var(--main-color);
    box-shadow: 0 8px 18px -6px var(--main-color-bg);
  }

  &.paper-box-text-only {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .paper-aside {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    width: 100%;
  }

  .paper-journal-banner {
    width: 100%;
    border-radius: 8px;
    overflow: hidden;
    background-color: #ffffff;
    border: 1px solid var(--main-card-border);
    box-shadow: 0 3px 8px -3px rgba(0, 0, 0, 0.14);

    .journal-banner-img {
      display: block;
      width: 100%;
      height: auto;
      max-height: 76px;
      object-fit: cover;
    }
  }

  .paper-media {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    border-radius: 10px;
    background-color: var(--main-card-second-background);
    border: 1px solid var(--main-card-border);
    overflow: visible;

    .media-link {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 6px;
      border-radius: 10px;
      background-color: #ffffff;
      overflow: hidden;
    }

    .paper-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      transition: transform 0.3s ease;
    }

    &:hover .paper-img {
      transform: scale(1.03);
    }

    .paper-badge {
      position: absolute;
      top: 0.5rem;
      left: -0.45rem;
      z-index: 2;
      max-width: calc(100% + 0.25rem);
      box-shadow: 0 4px 10px -2px rgba(0, 0, 0, 0.25);
    }

    .status-badge {
      position: absolute;
      bottom: 0.45rem;
      right: 0.45rem;
      z-index: 2;
    }
  }

  .inline-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    margin-bottom: 0.45rem;
  }

  .paper-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.18rem 0.6rem;
    border-radius: 6px;
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--badge-text);
    line-height: 1.35;

    &.badge-journal {
      background-color: var(--badge-journal);
    }
    &.badge-conference {
      background-color: var(--badge-conference);
    }
    &.badge-patent {
      background-color: var(--badge-patent);
    }
    &.badge-preprint {
      background-color: transparent;
      color: var(--badge-preprint);
      border: 1px solid var(--badge-preprint);
    }
    &.badge-accent {
      background-color: var(--accent-color);
    }
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.14rem 0.52rem;
    border-radius: 6px;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--badge-preprint);
    background-color: var(--main-card-background);
    border: 1px dashed var(--badge-preprint);

    &.status-granted,
    &.status-accepted {
      color: var(--badge-conference);
      border-style: solid;
      border-color: var(--badge-conference);
    }
  }

  .paper-content {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .paper-title {
    margin: 0;
    font-family: var(--font-serif);
    font-size: 1.08rem;
    font-weight: 600;
    line-height: 1.45;
    color: var(--main-font-color);
    a {
      color: inherit;
      &:hover {
        color: var(--main-color);
      }
    }
  }

  .paper-authors {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.55;
    color: var(--main-font-second-color);
    .author-name.is-me {
      font-weight: 700;
      color: var(--main-font-color);
    }
    sup {
      font-size: 0.72em;
      margin-left: 1px;
    }
  }

  .paper-venue {
    margin: 0;
    font-size: 0.86rem;
    font-style: italic;
    color: var(--main-font-second-color);
  }

  .paper-summary {
    margin: 0.15rem 0 0;
    font-size: 0.87rem;
    line-height: 1.62;
    color: var(--main-font-color);
    opacity: 0.92;
  }

  .paper-award {
    margin: 0.1rem 0 0;
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--accent-color);
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .paper-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.35rem;

    .pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.24rem 0.68rem;
      border-radius: 999px;
      border: 1px solid var(--main-card-border);
      background-color: var(--main-card-second-background);
      color: var(--main-font-color);
      font-size: 0.78rem;
      font-weight: 600;
      line-height: 1.4;
      cursor: pointer;
      transition:
        background-color 0.2s,
        color 0.2s,
        border-color 0.2s;

      &:hover,
      &.active {
        background-color: var(--main-color);
        border-color: var(--main-color);
        color: var(--badge-text);
      }

      &.note-btn {
        border-color: var(--main-color);
        color: var(--main-color);
        background-color: var(--main-color-bg);
        &:hover {
          background-color: var(--main-color);
          color: var(--badge-text);
        }
      }
    }
  }

  .paper-abstract {
    margin-top: 0.55rem;
    padding: 0.75rem 0.95rem;
    border-radius: 10px;
    background-color: var(--main-card-second-background);
    border-left: 3px solid var(--main-color);
    font-size: 0.86rem;
    line-height: 1.65;
    color: var(--main-font-second-color);
  }

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
    gap: 0.9rem;
    .paper-media .paper-badge {
      left: 0.5rem;
    }
  }
}
</style>
