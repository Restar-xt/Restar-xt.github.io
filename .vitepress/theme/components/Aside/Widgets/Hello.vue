<!-- 侧边栏 - 欢迎 -->
<template>
  <div class="hello s-card" @mouseleave="resetHello">
    <div class="greeting">
      <Clock :now="now" />
      <div class="time-info">
        <div class="digital" aria-hidden="true">
          <span class="hm">{{ hm }}</span><span class="sec">{{ sec }}</span>
        </div>
        <div class="date">{{ dateText }}</div>
        <button type="button" class="tip" @click="changeHello">{{ helloText }}</button>
      </div>
    </div>
    <p class="site-desc" v-html="t('aside.helloText')" />
    <div class="info">
      <div class="name">
        <span class="author">{{ isEn ? theme.siteMeta.author.enName || theme.siteMeta.author.name : theme.siteMeta.author.name }}</span>
        <span class="desc">{{ site.description }}</span>
      </div>
      <div class="link">
        <a href="https://github.com/Restar-xt/" target="_blank" class="social-link" aria-label="GitHub">
          <i class="iconfont icon-github" aria-hidden="true"></i>
        </a>
        <a
          href="mailto:xiaotongzhang.zxt@gmail.com"
          target="_blank"
          class="social-link"
          :aria-label="isEn ? 'Email' : '邮箱'"
        >
          <i class="iconfont icon-email" aria-hidden="true"></i>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { getGreetings } from "@/utils/helper";
import { useI18n } from "@/i18n";

const { theme, site, lang } = useData();
const { t, isEn } = useI18n();

// 时钟与日期数据
const now = ref(null);
let syncTimeout = null;
let tickInterval = null;

const hm = computed(() =>
  now.value
    ? new Intl.DateTimeFormat(lang.value, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(now.value)
    : "--:--",
);
const sec = computed(() => (now.value ? String(now.value.getSeconds()).padStart(2, "0") : "--"));
const dateText = computed(() =>
  now.value
    ? new Intl.DateTimeFormat(lang.value, {
        month: "short",
        day: "numeric",
        weekday: isEn.value ? "short" : "long",
      }).format(now.value)
    : "\u00a0",
);

const stopClock = () => {
  clearTimeout(syncTimeout);
  clearInterval(tickInterval);
  syncTimeout = null;
  tickInterval = null;
};

const startClock = () => {
  stopClock();
  const tick = () => {
    now.value = new Date();
  };
  tick();
  // 对齐到整秒再开始计时，让数字跳动和秒针过 12 点同步
  syncTimeout = setTimeout(() => {
    tick();
    tickInterval = setInterval(tick, 1000);
  }, 1000 - (Date.now() % 1000));
};

const onVisibilityChange = () => {
  if (document.visibilityState === "visible") {
    startClock();
  } else {
    stopClock();
  }
};

// 问候数据
const helloClick = ref(0);
const helloTimeOut = ref(null);
const helloText = ref(getGreetings(isEn.value));

// 恢复问候语
const resetHello = () => {
  helloClick.value = 0;
  helloText.value = getGreetings(isEn.value);
};

watch(isEn, () => resetHello());

// 更改问候语
const changeHello = () => {
  clearTimeout(helloTimeOut.value);
  helloClick.value++;
  const eggs = t("aside.easterEgg");
  if (helloClick.value === 1) {
    helloText.value = eggs[0];
  } else if (helloClick.value === 2) {
    helloText.value = eggs[1];
  } else if (helloClick.value === 3) {
    helloText.value = eggs[2];
  } else if (helloClick.value === 100) {
    helloText.value = eggs[3];
  } else {
    helloText.value = `x ${helloClick.value - 3}`;
  }
  // 恢复默认
  helloTimeOut.value = setTimeout(() => {
    resetHello();
  }, 3000);
};

onMounted(() => {
  startClock();
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  clearTimeout(helloTimeOut.value);
  stopClock();
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<style lang="scss" scoped>
.hello {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  .greeting {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  .time-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 0.125rem;
    .digital {
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      color: var(--main-font-color);
      line-height: 1.1;
      .hm {
        font-size: 1.75rem;
        font-weight: 700;
      }
      .sec {
        margin-left: 0.25rem;
        font-size: 0.8125rem;
        font-weight: 600;
        color: var(--accent-color);
      }
    }
    .date {
      font-size: 0.8125rem;
      color: var(--main-font-second-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tip {
      margin-top: 0.25rem;
      min-width: 0;
      padding: 0.125rem 0;
      border: 0;
      background: transparent;
      color: var(--main-font-color);
      font-size: 0.875rem;
      font-weight: 650;
      line-height: 1.4;
      text-align: start;
      cursor: pointer;
      &:hover,
      &:focus-visible {
        color: var(--main-color);
      }
    }
  }
  .site-desc {
    margin: 0;
    color: var(--main-font-second-color);
    font-size: 0.875rem;
    line-height: 1.65;
    :deep(strong) {
      color: var(--main-font-color);
    }
  }
  .info {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--main-card-border);
    .name {
      display: flex;
      flex: 1 1 8rem;
      flex-direction: column;
      .author {
        font-size: 0.875rem;
        font-weight: 650;
      }
      .desc {
        color: var(--main-font-second-color);
        font-size: 0.75rem;
      }
    }
    .link {
      display: flex;
      gap: 0.25rem;
      .social-link {
        display: grid;
        place-items: center;
        width: 2rem;
        height: 2rem;
        border-radius: 0.375rem;
        color: var(--main-font-second-color);
        .iconfont {
          font-size: 1.1rem;
        }
        &:hover,
        &:focus-visible {
          background: var(--main-color-bg);
          color: var(--main-color);
        }
      }
    }
  }
}
</style>
