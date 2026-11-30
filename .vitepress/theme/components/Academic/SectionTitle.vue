<!-- 带锚点的学术分节标题 -->
<template>
  <div :id="id" class="section-title-bar">
    <h2 class="section-heading">
      <span v-if="icon" class="heading-icon" aria-hidden="true">{{ icon }}</span>
      <span>{{ title }}</span>
    </h2>
    <div v-if="moreLink || $slots.action" class="section-action">
      <slot name="action">
        <a :href="moreLink" class="more-link">
          <span>{{ moreText }}</span>
          <span aria-hidden="true">→</span>
        </a>
      </slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  id: {
    type: String,
    default: "",
  },
  icon: {
    type: String,
    default: "",
  },
  title: {
    type: String,
    required: true,
  },
  moreText: {
    type: String,
    default: "",
  },
  moreLink: {
    type: String,
    default: "",
  },
});
</script>

<style lang="scss" scoped>
.section-title-bar {
  scroll-margin-top: 82px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.55rem;
  margin-bottom: 1.15rem;
  border-bottom: 1px solid var(--main-card-border);

  .section-heading {
    margin: 0;
    font-family: var(--font-serif);
    font-size: 1.42rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--main-font-color);
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    .heading-icon {
      font-size: 1.25rem;
      line-height: 1;
    }
  }

  .more-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--main-color);
    white-space: nowrap;
    padding: 0.25rem 0.6rem;
    border-radius: 8px;
    transition:
      background-color 0.2s,
      transform 0.2s;
    &:hover {
      background-color: var(--main-color-bg);
    }
  }
}
</style>
