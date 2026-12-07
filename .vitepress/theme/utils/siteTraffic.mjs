const endpoint = "https://busuanzi.9420.ltd/api";
const identityKey = "bsz-id";
const cacheKey = "bsz-site-traffic";
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 1500;

const isValidCount = (value) => Number.isSafeInteger(value) && value >= 0;

export function getCachedSiteTraffic() {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (isValidCount(parsed?.views) && isValidCount(parsed?.visitors)) {
      return { views: parsed.views, visitors: parsed.visitors };
    }
  } catch {
    // 忽略本地存储读取异常
  }
  return null;
}

const saveCachedSiteTraffic = (traffic) => {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(traffic));
  } catch {
    // 浏览器禁用本地存储时忽略
  }
};

async function fetchOnce(url) {
  const headers = { "x-bsz-referer": url };
  try {
    const identity = localStorage.getItem(identityKey);
    if (identity) headers.Authorization = `Bearer ${identity}`;
  } catch {
    // 浏览器禁用本地存储时，仍可记录访问量。
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: controller?.signal,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (!response.ok) throw new Error("Could not load site traffic");

  const { success, data } = await response.json();
  if (success !== true || !isValidCount(data?.site_pv) || !isValidCount(data?.site_uv)) {
    throw new Error("Invalid site traffic response");
  }

  const identity = response.headers.get("Set-Bsz-Identity");
  if (identity) {
    try {
      localStorage.setItem(identityKey, identity);
    } catch {
      // 浏览器禁用本地存储时，仍可显示统计结果。
    }
  }
  const traffic = { views: data.site_pv, visitors: data.site_uv };
  saveCachedSiteTraffic(traffic);
  return traffic;
}

export async function recordPageView(url) {
  try {
    return await fetchOnce(url);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return await fetchOnce(url);
  }
}
