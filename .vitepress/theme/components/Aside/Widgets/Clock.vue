<template>
  <div
    class="clock"
    :role="now ? 'img' : undefined"
    :aria-label="timeLabel"
    :aria-hidden="!now"
  >
    <div class="dial" aria-hidden="true">
      <span
        v-for="i in 60"
        :key="i"
        class="tick"
        :class="{ major: (i - 1) % 5 === 0 }"
        :style="{ rotate: `${(i - 1) * 6}deg` }"
      />
      <span v-for="n in [12, 3, 6, 9]" :key="n" class="num" :class="`n${n}`">{{ n }}</span>
    </div>
    <div :key="syncKey" class="hands" :class="{ ready }" :style="delays" aria-hidden="true">
      <span class="hand hour" />
      <span class="hand minute" />
      <span class="hand second" />
      <span class="pin" />
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  now: {
    type: Date,
    default: null,
  },
});

const { lang } = useData();

const ready = ref(false);
const syncKey = ref(0);
const delays = ref({});

// 根据当前时间计算三根指针的负延迟，让动画"快进"到正确角度
const sync = () => {
  const d = new Date();
  const s = d.getSeconds() + d.getMilliseconds() / 1000;
  const m = d.getMinutes() * 60 + s;
  const h = (d.getHours() % 12) * 3600 + m;
  delays.value = { "--ds": `-${s}s`, "--dm": `-${m}s`, "--dh": `-${h}s` };
  syncKey.value += 1;
  ready.value = true;
};

// 页面从后台切回来时重新校准（后台标签页的动画可能被节流）
const onVisible = () => {
  if (document.visibilityState === "visible") {
    sync();
  }
};

onMounted(() => {
  sync();
  document.addEventListener("visibilitychange", onVisible);
});

onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisible);
});

const timeLabel = computed(() =>
  props.now
    ? new Intl.DateTimeFormat(lang.value, { hour: "numeric", minute: "2-digit" }).format(props.now)
    : undefined,
);
</script>

<style lang="scss" scoped>
.clock {
  --size: 5.75rem;
  position: relative;
  flex: 0 0 auto;
  width: var(--size);
  aspect-ratio: 1;
  border-radius: 50%;
  padding: 4px;
  box-shadow:
    0 6px 18px -8px var(--main-border-shadow),
    0 0 0 1px var(--main-card-border);

  // 外环：主色与琥珀色渐变，像镜筒外环，悬停时缓慢旋转
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(
      from 210deg,
      var(--main-color-bg),
      color-mix(in srgb, var(--main-color) 35%, transparent),
      var(--main-color-bg),
      color-mix(in srgb, var(--accent-color) 30%, transparent),
      var(--main-color-bg)
    );
    transition: rotate 1.2s ease;
  }

  &:hover::before {
    rotate: 120deg;
  }
}

.dial,
.hands {
  position: absolute;
  inset: 4px;
  border-radius: 50%;
}

.dial {
  background: radial-gradient(
    circle at 50% 35%,
    var(--main-card-background) 0%,
    var(--main-card-second-background) 100%
  );
  box-shadow:
    inset 0 1px 3px var(--main-border-shadow),
    inset 0 0 0 1px var(--main-card-border);

  .tick {
    position: absolute;
    left: 50%;
    top: 0;
    width: 1px;
    height: 50%;
    translate: -50%;
    transform-origin: center bottom;

    &::before {
      content: "";
      position: absolute;
      top: 3px;
      left: 0;
      width: 100%;
      height: 3px;
      background: var(--main-font-second-color);
      opacity: 0.4;
    }

    &.major {
      width: 2px;

      &::before {
        height: 6px;
        border-radius: 1px;
        background: var(--main-color);
        opacity: 0.9;
      }
    }
  }

  .num {
    position: absolute;
    font-size: 0.625rem;
    font-weight: 600;
    line-height: 1;
    color: var(--main-font-second-color);
    font-variant-numeric: tabular-nums;

    &.n12 {
      top: 13%;
      left: 50%;
      translate: -50% 0;
    }
    &.n6 {
      bottom: 13%;
      left: 50%;
      translate: -50% 0;
    }
    &.n3 {
      right: 14%;
      top: 50%;
      translate: 0 -50%;
    }
    &.n9 {
      left: 14%;
      top: 50%;
      translate: 0 -50%;
    }
  }
}

.hands {
  opacity: 0;
  transition: opacity 0.4s;

  &.ready {
    opacity: 1;
  }

  .hand {
    position: absolute;
    left: 50%;
    bottom: 50%;
    translate: -50%;
    transform-origin: center bottom;
    border-radius: 999px;
    animation: clock-spin linear infinite;
  }

  .hour {
    width: 3px;
    height: 26%;
    background: var(--main-font-color);
    animation-duration: 43200s;
    animation-delay: var(--dh);
  }

  .minute {
    width: 2px;
    height: 36%;
    background: var(--main-font-color);
    animation-duration: 3600s;
    animation-delay: var(--dm);
  }

  .second {
    width: 1px;
    height: 40%;
    background: var(--accent-color);
    animation-duration: 60s;
    animation-delay: var(--ds);

    // 配重尾巴：从中心向下伸出一小截，跟秒针一起转
    &::after {
      content: "";
      position: absolute;
      top: 100%;
      left: 50%;
      width: 2px;
      height: 0.6rem;
      translate: -50%;
      border-radius: 999px;
      background: inherit;
    }
  }

  .pin {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 7px;
    aspect-ratio: 1;
    translate: -50% -50%;
    border-radius: 50%;
    background: var(--accent-color);
    box-shadow: 0 0 0 2px var(--main-card-background);
  }
}

@keyframes clock-spin {
  to {
    rotate: 360deg;
  }
}

// 减少动态效果：秒针隐藏，外环停止悬停旋转
@media (prefers-reduced-motion: reduce) {
  .clock::before {
    transition: none;
  }
  .clock:hover::before {
    rotate: 0deg;
  }
  .hands .second {
    display: none;
  }
}
</style>
