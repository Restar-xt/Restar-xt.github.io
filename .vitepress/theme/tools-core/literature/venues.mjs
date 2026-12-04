/** Shared, deterministic venue presentation and safe outbound article links. */
export function paperHref(paper) {
  if (!paper) return "";
  if (paper.doi) return `https://doi.org/${paper.doi.replace(/^https?:\/\/doi\.org\//i, "")}`;
  if (paper.patentNo)
    return `https://patents.google.com/patent/${encodeURIComponent(paper.patentNo)}/en`;
  return /^https?:\/\//i.test(paper.url || "") ? paper.url : "";
}

export function coverTextColor(bg = "#475569") {
  if (!/^#[\da-f]{6}$/i.test(bg)) return "#ffffff";
  const channels = bg
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = channels.reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}
