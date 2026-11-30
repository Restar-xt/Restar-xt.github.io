<template>
  <div class="about">
    <h1 class="title">{{ t("about.title") }}</h1>

    <div class="about-content" style="grid-template-columns: 3fr 2fr">
      <!-- 介绍 -->
      <div class="about-item hello">
        <span class="text1">{{ t("about.helloLine1") }}</span>
        <span class="text2 title2">{{ t("about.helloLine2Prefix") }}{{ tr(profile.name) }}</span>
        <span class="text3">{{ tr(profile.role) }} · {{ tr(profile.affiliation) }}</span>
      </div>
      <!-- 研究方向 -->
      <div class="about-item pursuit">
        <span class="tip">{{ t("about.pursuitTip") }}</span>
        <span class="title2">{{ t("about.pursuitTitle") }}</span>
        <div class="interest-list">
          <span
            v-for="(item, idx) in profile.researchInterests"
            :key="idx"
            class="interest-line"
          >
            {{ tr(item) }}
          </span>
        </div>
      </div>
    </div>

    <div class="about-content" style="grid-template-columns: 2fr 3fr">
      <!-- 技能（数据驱动） -->
      <div class="about-item skills">
        <span class="tip">{{ t("about.skillsTip") }}</span>
        <span class="title2">{{ t("about.skillsTitle") }}</span>
        <div class="skills-list">
          <component
            v-for="(item, index) in profile.skills"
            :is="item.link ? 'a' : 'span'"
            :key="index"
            :style="{ '--color': item.color }"
            :href="item.link"
            class="skills-item"
            :target="item.link ? '_blank' : undefined"
            :rel="item.link ? 'noopener noreferrer' : undefined"
          >
            <div class="skills-logo">
              <i :class="`iconfont icon-${item.icon}`"></i>
            </div>
            <span class="skills-name">{{ item.name }}</span>
          </component>
        </div>
      </div>

      <!-- 生涯（从 timeline.mjs 读取） -->
      <div class="about-item career">
        <span class="tip">{{ t("about.careerTip") }}</span>
        <span class="title2">{{ t("about.careerTitle") }}</span>
        <div class="career-timeline">
          <Timeline :items="allTimeline" />
        </div>
      </div>
    </div>

    <!-- 性格与目标卡片（仅中文版保留，符合改进方案第 7 节） -->
    <div v-if="!isEn" class="about-content" style="grid-template-columns: 3fr 2fr">
      <div class="about-item character" style="--color: #1f5f9e">
        <span class="tip">{{ t("about.characterTip") }}</span>
        <span class="title2">{{ t("about.characterTitle") }}</span>
        <span class="title2" style="color: var(--color)">ISFJ-T</span>
        <span class="more">
          {{ t("about.characterMorePrefix") }}
          <a href="https://www.16personalities.com/ch/" target="_blank" rel="noopener noreferrer">
            16personalities
          </a>
          {{ t("about.characterMoreSuffix") }}
        </span>
        <img
          src="https://free.picui.cn/free/2025/07/31/688af6cd4f663.png"
          alt="ISFJ"
          class="male"
        />
      </div>
      <div class="about-item">
        <span class="tip">{{ t("about.goalTip") }}</span>
        <span class="title1" style="margin-top: 20px">Chasing the Light,</span>
        <span class="title2">and Control it.</span>
      </div>
    </div>

    <!-- 所在地与基本信息 -->
    <div class="about-content" style="grid-template-columns: 1fr">
      <div class="about-item child">
        <div
          class="about-item map image"
          style="background-image: url(https://pic.efefee.cn/uploads/2024/04/15/661cbccc56af5.webp)"
        >
          <span class="position">
            {{ t("about.locationPrefix") }} <strong>{{ tr(profile.location) }}</strong>
          </span>
        </div>
        <div class="about-item info">
          <div class="info-item">
            <span class="info-name">{{ t("about.born") }}</span>
            <span class="info-num" style="--color: var(--main-color)">{{ profile.born }}</span>
          </div>
          <div class="info-item">
            <span class="info-name">{{ t("about.now") }}</span>
            <span class="info-num" style="--color: var(--accent-color)">
              {{ tr(profile.role) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 心路历程 -->
    <div class="about-content" style="display: flex">
      <div class="about-item">
        <span class="tip">{{ t("about.storyTip") }}</span>
        <span class="title2">{{ t("about.storyTitle") }}</span>
        <p class="text" v-html="t('about.storyP1')" />
        <p class="text" v-html="t('about.storyP2')" />
        <p class="text" v-html="t('about.storyP3')" />
      </div>
    </div>
  </div>
</template>

<script setup>
import profile from "@/data/profile.mjs";
import { education, experience } from "@/data/timeline.mjs";
import { useI18n } from "@/i18n";

const { t, tr, isEn } = useI18n();

const allTimeline = computed(() => [...education, ...experience]);
</script>

<style lang="scss" scoped>
.about {
  user-select: text;
  .title {
    font-family: var(--font-serif);
    font-size: 2.2rem;
    text-align: center;
    border: none;
    margin-bottom: 1.5rem;
  }
  .about-content {
    display: grid;
    grid-template-columns: auto auto;
    gap: 20px;
    margin-bottom: 20px;
    .about-item {
      position: relative;
      display: flex;
      flex-direction: column;
      width: 100%;
      padding: 1.4rem 1.8rem;
      border-radius: 16px;
      background-color: var(--main-card-background);
      border: 1px solid var(--main-card-border);
      box-shadow: 0 8px 14px -6px var(--main-border-shadow);
      overflow: hidden;
      .tip {
        font-size: 13.5px;
        font-weight: 600;
        color: var(--main-font-second-color);
        margin-bottom: 10px;
      }
      .title1 {
        font-family: var(--font-serif);
        font-size: 30px;
        font-weight: 700;
        opacity: 0.65;
      }
      .title2 {
        font-family: var(--font-serif);
        font-size: 28px;
        font-weight: 700;
        line-height: 1.3;
      }
      .text {
        font-size: 16px;
        line-height: var(--body-line-height);
        margin: 0.55rem 0;
      }
      &.child {
        background-color: transparent;
        border: none;
        box-shadow: none;
        padding: 0;
        gap: 20px;
        .about-item {
          height: 100%;
        }
      }
      &.hello {
        justify-content: center;
        padding: 2rem;
        color: #fff;
        background-image: linear-gradient(125deg, #164778 0%, #1f5f9e 55%, #0f7b6c 100%);
        background-size: 200% 200%;
        animation: gradientFlow 8s ease infinite;
        .text1 {
          font-size: 1rem;
          opacity: 0.9;
        }
        .title2 {
          font-size: 2.1rem;
          margin: 0.35rem 0;
        }
        .text3 {
          font-size: 0.96rem;
          opacity: 0.92;
        }
      }
      &.pursuit {
        .interest-list {
          margin-top: 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          .interest-line {
            font-size: 1.05rem;
            font-weight: 600;
            color: var(--main-color);
          }
        }
      }
      &.character {
        min-height: 220px;
        cursor: pointer;
        .more {
          margin-top: auto;
          font-size: 14px;
          color: var(--main-color-gray);
          a {
            color: var(--main-color);
          }
        }
        .male {
          position: absolute;
          top: 20px;
          right: -10px;
          height: 135%;
          width: auto;
          transition: transform 0.5s;
          transform-origin: top center;
          @media (max-width: 768px) {
            height: 75%;
          }
        }
        &:hover .male {
          transform: scale(1.12);
        }
      }
      &.skills {
        .skills-list {
          margin-top: 10px;
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          .skills-item {
            display: flex;
            align-items: center;
            margin-right: 10px;
            margin-top: 10px;
            padding: 7px 12px 7px 7px;
            border-radius: 40px;
            background-color: var(--main-site-background);
            border: 1px solid var(--main-card-border);
            transition:
              background-color 0.25s,
              border-color 0.25s;
            .skills-logo {
              display: flex;
              align-items: center;
              justify-content: center;
              width: 30px;
              height: 30px;
              margin-right: 8px;
              border-radius: 50%;
              background-color: var(--color);
              .iconfont {
                color: #fff;
              }
            }
            .skills-name {
              font-weight: 600;
              font-size: 0.9rem;
            }
            &:hover {
              border-color: var(--main-color);
              background-color: var(--main-card-background);
            }
          }
        }
      }
      &.career {
        .career-timeline {
          margin-top: 1rem;
        }
      }
      &.image {
        background-position: center;
        background-size: cover;
        background-repeat: no-repeat;
      }
      &.map {
        min-height: 160px;
        background-size: 100%;
        transition: background 1.5s ease-in-out;
        cursor: pointer;
        @media (max-width: 768px) {
          background-size: cover;
          pointer-events: none;
        }
        .position {
          display: block;
          position: absolute;
          left: 0;
          bottom: 0;
          width: 100%;
          padding: 16px 26px;
          color: #fff;
          background-color: rgba(20, 27, 36, 0.72);
          backdrop-filter: blur(6px);
          font-size: 18px;
          transition: bottom 0.6s;
        }
        &:hover {
          background-size: 115%;
          .position {
            bottom: -80px;
          }
        }
      }
      &.info {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-start;
        gap: 1.5rem 2.5rem;
        .info-item {
          display: flex;
          flex-direction: column;
          .info-name {
            font-size: 13.5px;
            margin-bottom: 6px;
            color: var(--main-font-second-color);
          }
          .info-num {
            font-size: 1.45rem;
            font-weight: 700;
            color: var(--color);
          }
        }
      }
    }
    &:last-child {
      margin-bottom: 0;
    }
    @media (max-width: 768px) {
      display: flex;
      flex-direction: column;
    }
  }
}
</style>
