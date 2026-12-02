<!-- 工具卡片 -->
<template>
  <article
    :class="['tool-card', 's-card', { hover: !isPlanned, planned: isPlanned }]"
    @click="handleOpen"
  >
    <div class="tool-top">
      <span class="tool-icon" aria-hidden="true">{{ tool.icon }}</span>
      <span :class="['status-pill', `status-${tool.status}`]">
        {{ statusLabel }}
      </span>
    </div>

    <h3 class="tool-title">{{ tr(tool.title) }}</h3>
    <p class="tool-desc">{{ tr(tool.desc) }}</p>

    <div class="tool-bottom">
      <div class="tool-tags">
        <span v-for="tag in tool.tags" :key="tag" class="tool-tag">{{ tag }}</span>
      </div>
      <span class="tool-cta">
        {{ isPlanned ? t("tools.comingSoon") : t("tools.openTool") }}
      </span>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "@/i18n";

const props = defineProps({
  tool: {
    type: Object,
    required: true,
  },
});

const router = useRouter();
const { t, tr, isEn } = useI18n();

const isPlanned = computed(() => props.tool.status === "planned");

const statusLabel = computed(() => {
  if (props.tool.status === "beta") return t("tools.statusBeta");
  if (props.tool.status === "live") return t("tools.statusLive");
  return t("tools.statusPlanned");
});

const targetLink = computed(() => (isEn.value ? props.tool.enLink : props.tool.zhLink));

const handleOpen = () => {
  if (isPlanned.value || !targetLink.value) return;
  if (props.tool.externalReload) {
    window.location.href = targetLink.value;
  } else {
    router.go(targetLink.value);
  }
};
</script>

<style lang="scss" scoped>
.tool-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.35rem;
  height: 100%;
  transition:
    transform 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease;

  &:not(.planned):hover {
    transform: translateY(-2px);
  }

  &.planned {
    opacity: 0.76;
    cursor: default;
  }
}

.tool-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.tool-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background-color: var(--main-color-bg);
  font-size: 1.35rem;
}

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  text-transform: uppercase;

  &.status-beta {
    background-color: var(--main-color-bg);
    color: var(--main-color);
  }
  &.status-live {
    background-color: var(--main-success-color-gray);
    color: var(--main-success-color);
  }
  &.status-planned {
    background-color: var(--main-card-second-background);
    color: var(--main-font-second-color);
  }
}

.tool-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.18rem;
  font-weight: 700;
  color: var(--main-font-color);
}

.tool-desc {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.65;
  color: var(--main-font-second-color);
  flex: 1;
}

.tool-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--main-card-border);
}

.tool-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.tool-tag {
  font-size: 0.72rem;
  padding: 0.15rem 0.45rem;
  border-radius: 6px;
  background-color: var(--main-card-second-background);
  color: var(--main-font-second-color);
}

.tool-cta {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--main-color);
  white-space: nowrap;
}

.planned .tool-cta {
  color: var(--main-font-second-color);
}
</style>
