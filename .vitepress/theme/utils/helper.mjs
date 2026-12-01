import { mainStore } from "@/store";
import { throttle } from "lodash-es";
import { zh, en } from "@/i18n";

const getActiveDict = (isEn) => {
  if (typeof isEn === "boolean") return isEn ? en : zh;
  if (typeof document !== "undefined") {
    return (document.documentElement.lang || "").toLowerCase().startsWith("en") ? en : zh;
  }
  return zh;
};

/**
 * 计算滚动高度和滚动百分比
 */
export const calculateScroll = throttle(
  () => {
    try {
      if (typeof window === "undefined" || typeof document === "undefined") return false;
      const store = mainStore();
      const scrollY = window.scrollY || window.pageYOffset;
      const totalHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollPercentage = Math.min(100, Math.max(0, Math.round((scrollY / totalHeight) * 100)));
      const scrollDirection = scrollY > store.scrollData.height ? "down" : "up";
      store.scrollData = {
        height: Number(scrollY.toFixed(0)),
        percentage: Number(scrollPercentage),
        direction: scrollDirection,
      };
    } catch (error) {
      console.error("计算滚动时出现错误：", error);
    }
  },
  300,
  true,
);

/**
 * 平滑滚动至目标高度或元素
 * @param {number|HTMLElement|string} target - 目标高度或元素
 */
export const smoothScrolling = (target = 0) => {
  try {
    if (typeof window === "undefined") return false;
    if (typeof target === "number") {
      window.scrollTo({ top: target, behavior: "smooth" });
    } else if (target instanceof HTMLElement) {
      const top = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: "smooth" });
    } else if (typeof target === "string" && target.startsWith("#")) {
      const element = document.querySelector(target);
      if (element) {
        const top = element.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: "smooth" });
      }
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  } catch (error) {
    console.error("平滑滚动出错：", error);
  }
};

/**
 * 格式化时间戳为相应的日期格式（支持中英双语）
 */
export const formatTimestamp = (timestamp, isEn) => {
  const dict = getActiveDict(isEn);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 1000 * 60 * 60 * 24);
  const targetDate = new Date(timestamp);

  if (targetDate >= yesterday && targetDate < today) {
    return dict.date.oneDayAgo;
  }
  const difference = Math.floor((today - targetDate) / (1000 * 60 * 60 * 24));
  if (difference <= 0) {
    return dict.date.today;
  }
  if (difference < 7) {
    return dict.date.daysAgo.replace("{n}", String(difference));
  }
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth() + 1;
  const day = targetDate.getDate();
  if (year === now.getFullYear()) {
    return `${month}/${day}`;
  }
  return `${year}/${month}/${day}`;
};

/**
 * 计算给定日期与当前日期相差的天数
 */
export const daysFromNow = (dateStr) => {
  const currentDate = new Date();
  const inputDate = new Date(dateStr);
  const timeDiff = currentDate - inputDate;
  return Math.max(0, Math.floor(timeDiff / (1000 * 60 * 60 * 24)));
};

/**
 * 随机前往一篇文章
 */
let lastIndex = -1;
export const shufflePost = (postData) => {
  if (!postData?.length) return "/blog";
  let randomIndex;
  do {
    randomIndex = Math.floor(Math.random() * postData.length);
  } while (randomIndex === lastIndex && postData.length > 1);
  lastIndex = randomIndex;
  return postData[randomIndex].regularPath;
};

/**
 * 复制文本到剪贴板
 */
export const copyText = async (data, isEn) => {
  const dict = getActiveDict(isEn);
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(data);
      if (typeof $message !== "undefined") $message.success(dict.msg.copied);
    } catch (error) {
      console.error("复制出错：", error);
      if (typeof $message !== "undefined") $message.error(dict.msg.copyFailed);
    }
  } else {
    const textArea = document.createElement("textarea");
    textArea.value = data;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      if (typeof $message !== "undefined") $message.success(dict.msg.copied);
    } catch (err) {
      console.error("复制出错：", err);
      if (typeof $message !== "undefined") $message.error(dict.msg.copyFailed);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

/**
 * 获取根据当前时间的问候语（支持中英双语）
 */
export const getGreetings = (isEn) => {
  const dict = getActiveDict(isEn);
  const hour = new Date().getHours();
  if (hour < 6) return dict.aside.greetings.earlyMorning;
  if (hour < 9) return dict.aside.greetings.morning;
  if (hour < 12) return dict.aside.greetings.forenoon;
  if (hour < 14) return dict.aside.greetings.noon;
  if (hour < 17) return dict.aside.greetings.afternoon;
  if (hour < 19) return dict.aside.greetings.evening;
  if (hour < 22) return dict.aside.greetings.night;
  return dict.aside.greetings.lateNight;
};

// 打乱数组 - Fisher-Yates 洗牌算法
export const shuffleArray = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

// 特殊纪念日置灰（支持中英双语，修复 D6）
export const specialDayGray = () => {
  const dict = getActiveDict();
  const specialDays = [
    { date: "4-4", key: "qingming" },
    { date: "5-12", key: "wenchuan" },
    { date: "7-7", key: "lugouqiao" },
    { date: "9-18", key: "sep18" },
    { date: "12-13", key: "nanjing" },
  ];
  const today = new Date();
  const currentDate = `${today.getMonth() + 1}-${today.getDate()}`;
  const specialDay = specialDays.find((day) => day.date === currentDate);
  if (specialDay) {
    document.documentElement.classList.add("gray");
    if (typeof $message !== "undefined") {
      const name = dict.memorial?.[specialDay.key] || "";
      const text = (dict.memorial?.notice || "{name}").replace("{name}", name);
      $message.info(text, {
        duration: 8000,
        close: true,
      });
    }
  }
};
