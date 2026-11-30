<!-- 左侧固定学术个人卡片（移动端自动切换为顶部横向卡片） -->
<template>
  <aside class="profile-card s-card">
    <div class="profile-header">
      <div class="avatar-wrap">
        <img :src="profile.avatar" :alt="tr(profile.name)" class="avatar" />
      </div>
      <div class="identity">
        <h1 class="name">{{ tr(profile.name) }}</h1>
        <p v-if="!isEn && profile.name.en && profile.name.en !== profile.name.zh" class="sub-name">
          {{ profile.name.en }}
        </p>
        <p v-else-if="isEn && profile.name.zh && profile.name.zh !== profile.name.en" class="sub-name">
          {{ profile.name.zh }}
        </p>
        <p class="role">{{ tr(profile.role) }}</p>
        <p class="affiliation">{{ tr(profile.affiliation) }}</p>
        <p class="location">
          <svg class="inline-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
            <circle cx="12" cy="11" r="2.2" />
          </svg>
          <span>{{ tr(profile.location) }}</span>
        </p>
      </div>
    </div>

    <div class="profile-links">
      <a
        v-if="profile.links.email"
        :href="profile.links.email"
        class="profile-link academic-link"
        :title="profile.email"
      >
        <svg class="link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        <span class="link-label">{{ t("home.email") }}</span>
      </a>

      <a
        v-if="profile.links.github"
        :href="profile.links.github"
        target="_blank"
        rel="noopener noreferrer"
        class="profile-link academic-link"
      >
        <svg class="link-icon" viewBox="0 0 24 24" fill="currentColor">
          <path
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.25 10.25 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"
          />
        </svg>
        <span class="link-label">{{ t("home.github") }}</span>
      </a>

      <a
        v-if="profile.links.scholar"
        :href="profile.links.scholar"
        target="_blank"
        rel="noopener noreferrer"
        class="profile-link academic-link"
      >
        <svg class="link-icon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
        </svg>
        <span class="link-label">{{ t("home.scholar") }}</span>
      </a>

      <a
        v-if="profile.links.orcid"
        :href="profile.links.orcid"
        target="_blank"
        rel="noopener noreferrer"
        class="profile-link academic-link"
      >
        <svg class="link-icon" viewBox="0 0 24 24" fill="currentColor">
          <path
            d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2ZM8.3 17.4H6.9V9.6h1.4Zm-.7-8.9a.9.9 0 1 1 .9-.9.9.9 0 0 1-.9.9Zm9.3 5a4 4 0 0 1-4.3 3.9h-2.8V9.6h2.8a4 4 0 0 1 4.3 3.9Zm-1.5 0a2.6 2.6 0 0 0-2.8-2.6h-1.4v5.2h1.4a2.6 2.6 0 0 0 2.8-2.6Z"
          />
        </svg>
        <span class="link-label">{{ t("home.orcid") }}</span>
      </a>

      <a
        v-if="cvUrl"
        :href="cvUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="profile-link academic-link"
      >
        <svg class="link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
        <span class="link-label">{{ t("home.cv") }}</span>
      </a>
    </div>

    <!-- 快捷锚点目录（桌面端） -->
    <nav class="section-anchors" aria-label="Section navigation">
      <a href="#about" class="anchor-item">{{ t("home.aboutMe") }}</a>
      <a href="#news" class="anchor-item">{{ t("home.news") }}</a>
      <a href="#publications" class="anchor-item">{{ t("home.selectedPubs") }}</a>
      <a href="#reading-notes" class="anchor-item">{{ t("home.readingNotes") }}</a>
      <a href="#posts" class="anchor-item">{{ t("home.latestPosts") }}</a>
      <a href="#education" class="anchor-item">{{ t("home.education") }}</a>
      <a href="#honors" class="anchor-item">{{ t("home.honors") }}</a>
    </nav>
  </aside>
</template>

<script setup>
import profile from "@/data/profile.mjs";
import { useI18n } from "@/i18n";

const { t, tr, isEn } = useI18n();

const cvUrl = computed(() => {
  if (!profile.links?.cv) return "";
  return isEn.value
    ? profile.links.cv.en || profile.links.cv.zh || ""
    : profile.links.cv.zh || profile.links.cv.en || "";
});
</script>

<style lang="scss" scoped>
.profile-card {
  position: sticky;
  top: 80px;
  padding: 1.5rem 1.35rem;
  cursor: default;
  user-select: text;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;

  .profile-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.75rem;
  }

  .avatar-wrap {
    width: 132px;
    height: 132px;
    border-radius: 50%;
    padding: 4px;
    background: linear-gradient(135deg, var(--main-color), var(--accent-color));
    flex-shrink: 0;
    .avatar {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      background-color: var(--main-card-background);
      display: block;
    }
  }

  .identity {
    .name {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 1.4rem;
      font-weight: 700;
      line-height: 1.25;
      color: var(--main-font-color);
    }
    .sub-name {
      margin: 0.2rem 0 0;
      font-size: 0.9rem;
      color: var(--main-font-second-color);
      font-weight: 500;
    }
    .role {
      margin: 0.55rem 0 0;
      font-size: 0.88rem;
      line-height: 1.45;
      color: var(--main-font-color);
    }
    .affiliation {
      margin: 0.25rem 0 0;
      font-size: 0.85rem;
      color: var(--main-color);
      font-weight: 600;
    }
    .location {
      margin: 0.45rem 0 0;
      font-size: 0.82rem;
      color: var(--main-font-second-color);
      display: inline-flex;
      align-items: center;
      gap: 4px;
      .inline-icon {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }
    }
  }

  .profile-links {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding-top: 0.9rem;
    border-top: 1px solid var(--main-card-border);

    .profile-link {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.45rem 0.65rem;
      border-radius: 10px;
      font-size: 0.88rem;
      color: var(--main-font-color);
      transition:
        background-color 0.2s,
        color 0.2s;
      .link-icon {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
        color: var(--main-font-second-color);
        transition: color 0.2s;
      }
      &:hover {
        color: var(--main-color);
        background-color: var(--main-color-bg);
        .link-icon {
          color: var(--main-color);
        }
      }
    }
  }

  .section-anchors {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding-top: 0.9rem;
    border-top: 1px solid var(--main-card-border);
    .anchor-item {
      font-size: 0.82rem;
      color: var(--main-font-second-color);
      padding: 0.3rem 0.65rem;
      border-radius: 8px;
      transition:
        color 0.2s,
        background-color 0.2s;
      &:hover {
        color: var(--main-color);
        background-color: var(--main-color-bg);
      }
    }
  }

  // 移动端与窄屏：切换为顶部横向卡片
  @media (max-width: 1023px) {
    position: static;
    padding: 1.15rem 1.25rem;
    gap: 0.85rem;

    .profile-header {
      flex-direction: row;
      text-align: left;
      align-items: center;
      gap: 1rem;
    }

    .avatar-wrap {
      width: 76px;
      height: 76px;
    }

    .identity {
      .name {
        font-size: 1.25rem;
      }
      .role,
      .affiliation {
        margin-top: 0.2rem;
      }
    }

    .profile-links {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 0.5rem;
      padding-top: 0.75rem;
      .profile-link {
        padding: 0.38rem 0.7rem;
        border: 1px solid var(--main-card-border);
        background-color: var(--main-card-second-background);
      }
    }

    .section-anchors {
      display: none;
    }
  }
}
</style>
