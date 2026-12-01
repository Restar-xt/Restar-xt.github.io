const endpoint = "https://busuanzi.9420.ltd/api";
const identityKey = "bsz-id";

export async function recordPageView(url) {
  const headers = { "x-bsz-referer": url };
  try {
    const identity = localStorage.getItem(identityKey);
    if (identity) headers.Authorization = `Bearer ${identity}`;
  } catch {
    // 浏览器禁用本地存储时，仍可记录访问量。
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Could not load site traffic");

  const { success, data } = await response.json();
  if (
    success !== true ||
    ![data?.site_pv, data?.site_uv].every((value) => Number.isSafeInteger(value) && value >= 0)
  ) {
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
  return { views: data.site_pv, visitors: data.site_uv };
}
