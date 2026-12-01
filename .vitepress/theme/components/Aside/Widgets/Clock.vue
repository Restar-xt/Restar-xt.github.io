<template>
  <div class="clock" :role="now ? 'img' : undefined" :aria-label="timeLabel" :aria-hidden="!now">
    <div class="ticks" aria-hidden="true">
      <span v-for="tick in 12" :key="tick" :style="{ rotate: `${(tick - 1) * 30}deg` }" />
    </div>
    <div v-if="hands" class="hands" aria-hidden="true">
      <span class="hour" :style="{ rotate: `${hands.hour}deg` }" />
      <span class="minute" :style="{ rotate: `${hands.minute}deg` }" />
      <span class="second" :style="{ rotate: `${hands.second}deg` }" />
    </div>
  </div>
</template>

<script setup>
const { lang } = useData();
const now = ref(null);
let timer;

const timeFormatter = computed(
  () => new Intl.DateTimeFormat(lang.value, { hour: "numeric", minute: "2-digit" }),
);
const timeLabel = computed(() => (now.value ? timeFormatter.value.format(now.value) : undefined));
const hands = computed(() => {
  if (!now.value) return null;
  const seconds = now.value.getSeconds();
  const minutes = now.value.getMinutes() + seconds / 60;
  const hours = (now.value.getHours() % 12) + minutes / 60;
  return { hour: hours * 30, minute: minutes * 6, second: seconds * 6 };
});

onMounted(() => {
  const updateTime = () => {
    now.value = new Date();
  };
  updateTime();
  timer = setInterval(updateTime, 1000);
});

onBeforeUnmount(() => clearInterval(timer));
</script>

<style lang="scss" scoped>
.clock {
  position: relative;
  flex: 0 0 auto;
  width: 4.5rem;
  aspect-ratio: 1;
  border: 1px solid var(--main-card-border);
  border-radius: 50%;
  color: var(--main-font-color);
}
.ticks,
.hands {
  position: absolute;
  inset: 0;
  span {
    position: absolute;
    bottom: 50%;
    left: 50%;
    translate: -50%;
    transform-origin: center bottom;
  }
}
.ticks span {
  width: 1px;
  height: 50%;
  &::before {
    content: "";
    position: absolute;
    top: 0.3rem;
    left: 0;
    width: 100%;
    height: 0.15rem;
    border-radius: 1px;
    background: var(--main-font-second-color);
    opacity: 0.6;
  }
  &:nth-child(3n + 1) {
    width: 2px;
    &::before {
      height: 0.28rem;
      opacity: 1;
    }
  }
}
.hands {
  span {
    border-radius: 2px;
    background: currentColor;
  }
  .hour {
    width: 2.5px;
    height: 25%;
  }
  .minute {
    width: 2px;
    height: 34%;
  }
  .second {
    width: 1px;
    height: 37%;
    background: var(--accent-color);
  }
  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    width: 0.25rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--accent-color);
  }
}
</style>
