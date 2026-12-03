#!/usr/bin/env node
/**
 * Full-text PDF audit corrections for pal-literature.json (2026-12-03).
 * Applies verified specs, specsMeta, bibliographic metadata, affiliations,
 * architecture tags, and narrative numeric corrections across all 76 papers.
 * Idempotent and safe to rerun.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(__dirname, "../data-src/pal-literature.json");
const corpus = JSON.parse(fs.readFileSync(file, "utf8"));

const byId = new Map(corpus.papers.map((p) => [p.id, p]));
const changes = [];

function getPaper(id) {
  const p = byId.get(id);
  if (!p) throw new Error(`Paper not found: ${id}`);
  p.specs ||= {};
  p.specsMeta ||= {};
  return p;
}

function setSpec(id, key, val, meta) {
  const p = getPaper(id);
  const prev = JSON.stringify(p.specs[key]);
  const next = JSON.stringify(val);
  if (prev !== next) {
    changes.push(`${id}: specs.${key} ${prev ?? "undefined"} -> ${next}`);
  }
  p.specs[key] = val;
  if (meta) {
    p.specsMeta[key] = meta;
  }
}

function setMeta(id, key, meta) {
  const p = getPaper(id);
  if (!p.specsMeta[key]) {
    changes.push(`${id}: added specsMeta.${key}`);
  }
  p.specsMeta[key] = { ...(p.specsMeta[key] || {}), ...meta };
}

function setField(id, key, val) {
  const p = getPaper(id);
  const prev = JSON.stringify(p[key]);
  const next = JSON.stringify(val);
  if (prev !== next) {
    changes.push(`${id}: ${key} updated`);
  }
  p[key] = val;
}

function updateAuthors(id, newNames) {
  const p = getPaper(id);
  const oldMap = new Map((p.authors || []).map((a) => [a.name, a]));
  const knownIds = {
    "Jian Bai": "bai-jian",
    "白剑": "bai-jian",
    "Kaiwei Wang": "wang-kaiwei",
    "KaiWei Wang": "wang-kaiwei",
    "Pal Greguss": "greguss-pal",
    "P. Greguss": "greguss-pal",
    "Yongtian Wang": "wang-yongtian",
    "Dewen Cheng": "cheng-dewen",
    "Xi-yun Hou": "hou-xiyun",
    "侯西云": "hou-xiyun",
    "Guo-guang Yang": "yang-guoguang",
    "杨国光": "yang-guoguang",
  };
  const updated = newNames.map((name) => {
    const existing = oldMap.get(name);
    if (existing) return existing;
    const obj = { name };
    if (knownIds[name]) obj.authorId = knownIds[name];
    return obj;
  });
  setField(id, "authors", updated);
}

// Common affiliation objects
const AFF = {
  zju: { name: "Zhejiang University", normId: "zju", country: "CN" },
  cust: { name: "Changchun Univ. of Science & Tech.", normId: "cust", country: "CN" },
  bit: { name: "Beijing Institute of Technology", normId: "bit", country: "CN" },
  ciomp: { name: "CIOMP, CAS", normId: "ciomp", country: "CN" },
  suda: { name: "Soochow University", normId: "suda", country: "CN" },
  fudan: { name: "Fudan University", normId: "fudan", country: "CN" },
  fnu: { name: "Fujian Normal University", normId: "fnu", country: "CN" },
  caep: { name: "China Academy of Engineering Physics", normId: "caep", country: "CN" },
  hieo: { name: "Huazhong Institute of Electro-Optics", normId: "hieo", country: "CN" },
  huanjun: { name: "Hangzhou Huanjun Technology Co., Ltd.", normId: "huanjun", country: "CN" },
  itmo: { name: "ITMO University", normId: "itmo", country: "RU" },
  miigaik: { name: "Moscow State Univ. of Geodesy & Cartography (MIIGAiK)", normId: "miigaik", country: "RU" },
  lpi: { name: "Lebedev Physical Institute, RAS", normId: "lpi-ras", country: "RU" },
  inaf: { name: "INAF – Astronomical Observatory of Padova", normId: "inaf-padova", country: "IT" },
  polimi: { name: "Politecnico di Milano", normId: "polimi", country: "IT" },
  unipd: { name: "Università di Padova", normId: "unipd", country: "IT" },
  mitll: { name: "MIT Lincoln Laboratory", normId: "mit-ll", country: "US" },
  marquette: { name: "Marquette University", normId: "marquette", country: "US" },
  uah: { name: "Univ. of Alabama in Huntsville", normId: "uah", country: "US" },
  tub: { name: "TU Budapest", normId: "tu-budapest", country: "HU" },
  nrc: { name: "NRC Canada", normId: "nrc-canada", country: "CA" },
  kit: { name: "Karlsruhe Inst. of Tech.", normId: "kit", country: "DE" },
};

// =========================================================================
// 1. BATCH 1 (1985-2011)
// =========================================================================
updateAuthors("matthys1991-endoscopic-measurement-using", [
  "Donald R. Matthys",
  "John A. Gilbert",
  "Pal Greguss",
]);
setField("matthys1991-endoscopic-measurement-using", "affiliations", [
  AFF.marquette,
  AFF.uah,
  AFF.tub,
]);

setField("ian1994-panoramic-lens", "affiliations", [AFF.nrc]);
setSpec("ian1994-panoramic-lens", "wavebandNm", [3000, 5000], {
  src: "PDF p.2, System Requirements; Figs. 3, 5, 9, 11",
  method: "reported",
  confidence: "high",
  note: "MWIR 3–5 µm spectral band.",
});

updateAuthors("paper2006-5ypvw232", ["白剑", "牛爽", "杨国光", "侯西云"]);
setSpec("paper2006-5ypvw232", "wavebandNm", [486, 656], {
  src: "PDF p.3 (printed p.333), Sec. 3",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});
{
  const p = getPaper("paper2006-5ypvw232");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace(/PA\s+L/g, "PAL");
}

updateAuthors("niu2007-design-of-a", [
  "Shuang Niu",
  "Jian Bai",
  "Xi-yun Hou",
  "Guo-guang Yang",
]);
setField("niu2007-design-of-a", "doi", "10.1364/AO.46.007850");
setField(
  "niu2007-design-of-a",
  "url",
  "https://opg.optica.org/ao/abstract.cfm?uri=ao-46-32-7850"
);
setSpec("niu2007-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.1, Abstract; p.5, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "Visible light 0.486–0.656 µm.",
});

setField("niu2007-improvement-in-design", "affiliations", [AFF.zju]);
setField("niu2007-improvement-in-design", "venue", "Proc. of SPIE Vol. 6834");
setField("niu2007-improvement-in-design", "venueNorm", "Proc. of SPIE");
setSpec("niu2007-improvement-in-design", "wavebandNm", [486, 656], {
  src: "PDF p.5, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "Visible light 0.486–0.656 µm.",
});
setSpec("niu2007-improvement-in-design", "distortionModel", "f-theta", {
  src: "PDF p.2; p.5, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "f-θ imaging relationship.",
});

setSpec("paper2008-2qft6438", "wavebandNm", [486, 656], {
  src: "PDF p.94 (printed p.89), Sec. 4.2.3",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});
setSpec("paper2008-2qft6438", "distortionModel", "f-theta", {
  src: "PDF p.86 (printed p.81), Sec. 4.2.1; p.149",
  method: "reported",
  confidence: "high",
  note: "f-θ mapping r = f'θ.",
});
setSpec("paper2008-2qft6438", "meanSpotRadius", 4.4, {
  src: "PDF p.95–96 (printed p.90–91), Fig. 4-12",
  method: "derived",
  confidence: "high",
  note: "Mean of 5-field RMS spot radii (3.963, 4.496, 4.093, 4.001, 5.466 µm); text states near 5 µm.",
});

updateAuthors("paper2010-nric2523", ["牛爽", "白剑", "侯西云", "杨国光"]);
setField("paper2010-nric2523", "affiliations", [AFF.zju]);
setSpec("paper2010-nric2523", "wavebandNm", [486, 656], {
  src: "PDF p.1, Abstract; p.4, Sec. 2",
  method: "reported",
  confidence: "high",
  note: "Visible spectrum 0.486–0.656 µm.",
});
setSpec("paper2010-nric2523", "distortionModel", "f-theta", {
  src: "PDF p.4, Sec. 2",
  method: "reported",
  confidence: "high",
  note: "f-θ imaging relationship.",
});

// paper2010-qj3adfxk: verified directly from rendered PDF pages (p.61, p.67, p.118-119)
updateAuthors("paper2010-qj3adfxk", ["牛爽"]);
setField("paper2010-qj3adfxk", "affiliations", [AFF.zju]);
setSpec("paper2010-qj3adfxk", "azimuthFov", 360, {
  src: "PDF p.118 (printed p.106), Summary item 1",
  method: "reported",
  confidence: "high",
});
setSpec("paper2010-qj3adfxk", "thetaMin", 50, {
  src: "PDF p.67 (printed p.55), Sec. 4.1.1; p.118",
  method: "reported",
  confidence: "high",
  note: "All-spherical long-EFL prototype FOV 360°×(50°–100°).",
});
setSpec("paper2010-qj3adfxk", "thetaMax", 100, {
  src: "PDF p.67 (printed p.55), Sec. 4.1.1; p.118",
  method: "reported",
  confidence: "high",
  note: "All-spherical long-EFL prototype FOV 360°×(50°–100°).",
});
setSpec("paper2010-qj3adfxk", "efl", 10.6, {
  src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "All-spherical prototype EFL 10.6 mm (thesis also designs 10.28 mm single-DOE, 10.8 mm curved-MDOE, and 6.4 mm planar-MDOE variants).",
});
setSpec("paper2010-qj3adfxk", "fno", 3.77, {
  src: "PDF p.67, Sec. 4.1.1",
  method: "reported",
  confidence: "high",
  note: "All-spherical prototype F/3.77 (MDOE variants F/3.7 and F/1.7).",
});
setSpec("paper2010-qj3adfxk", "ttl", 165, {
  src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "All-spherical prototype total length 165 mm (MDOE variants 180 mm and 106.6 mm).",
});
setSpec("paper2010-qj3adfxk", "palDiameter", 90, {
  src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "All-spherical prototype outer diameter 90 mm (MDOE variants 70 mm and 57 mm).",
});
setSpec("paper2010-qj3adfxk", "elementCount", 12, {
  src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "All-spherical prototype 12 lenses (3-element cemented PAL + 9 relay); MDOE simplified to 7 (curved) / 9 (planar) lenses.",
});
setSpec("paper2010-qj3adfxk", "distortion", 2, {
  src: "PDF p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "f-θ distortion controlled within 2%.",
});
setSpec("paper2010-qj3adfxk", "distortionModel", "f-theta", {
  src: "PDF p.118, Summary item 1",
  method: "reported",
  confidence: "high",
});
setSpec("paper2010-qj3adfxk", "wavebandNm", [486, 656], {
  src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});
setSpec(
  "paper2010-qj3adfxk",
  "materials",
  [
    { name: "K9", class: "glass" },
    { name: "LAK2", class: "glass" },
    { name: "F2", class: "glass" },
    { name: "CaF2", class: "crystal" },
  ],
  {
    src: "PDF p.67, Sec. 4.1.1; p.118, Summary item 1",
    method: "reported",
    confidence: "high",
    note: "All-spherical prototype PAL uses K9/LAK2/F2 and relay includes 3 CaF2 fluorite elements; MDOE uses LAK4/ZF3/QK3/ZF7/K9/ZF5.",
  }
);

setField("ma2011-design-of-a", "affiliations", [AFF.suda]);
setSpec("ma2011-design-of-a", "wavebandNm", [650, 650], {
  src: "PDF p.3; p.8, Table 1",
  method: "reported",
  confidence: "high",
  note: "Single design wavelength 650 nm.",
});

// =========================================================================
// 2. BATCH 2 (2012-2015)
// =========================================================================
setSpec("huang2012-design-of-panoramic", "wavebandNm", [486, 656], {
  src: "PDF p.6, Sec. 6",
  method: "reported",
  confidence: "high",
  note: "Spectral range 0.486–0.656 µm.",
});
{
  const p = getPaper("huang2012-design-of-panoramic");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace("总长 100.0 mm", "总长 218.0 mm");
}

setSpec("paper2012-7lifj2n4", "fnoRange", [3.18, 3.22], {
  src: "PDF p.4, Sec. 5",
  method: "reported",
  confidence: "high",
  note: "Upper PAL F/3.18, lower PAL F/3.22.",
});
{
  const p = getPaper("paper2012-7lifj2n4");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace("总长 100.0 mm", "总长 218.0 mm");
  }
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/（60°<sup>1<\/sup>05°）/g, "（60°–105°）")
      .replace(/高于1\s*lin$/, "高于 1 line/cm。");
  }
}

updateAuthors("yao2012-design-of-a", [
  "Yuan Yao",
  "Zhi Huang",
  "Jian Bai",
  "Xi Yun Hou",
]);
setField("yao2012-design-of-a", "affiliations", [AFF.zju]);
setField("yao2012-design-of-a", "venue", "Proc. of SPIE Vol. 8417");
setField("yao2012-design-of-a", "venueNorm", "Proc. of SPIE");
setMeta("yao2012-design-of-a", "wavebandNm", {
  src: "PDF p.1, Abstract; p.5, Sec. 4",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});
setMeta("yao2012-design-of-a", "distortionModel", {
  src: "PDF p.4, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "Distortion compared to f-θ relationship (~34%).",
});

setSpec("huang2013-stray-light-analysis", "wavebandNm", [486, 656], {
  src: "PDF p.9, Sec. 4",
  method: "reported",
  confidence: "high",
  note: "Spectral range 0.486–0.656 µm.",
});

setSpec("paper2014-l676kv5u", "wavebandNm", [8000, 12000], {
  src: "PDF p.36, Sec. 3.2; p.43, Figs. 3.11–3.12",
  method: "reported",
  confidence: "high",
  note: "LWIR 8–12 µm spectral band.",
});

setSpec("paper2014-pal", "distortion", 2.98, {
  src: "PDF p.30, Sec. 4.1.1",
  method: "reported",
  confidence: "high",
  note: "Calibrated max deviation from f-θ: upper PAL 2.98%, lower PAL 1.95%.",
});
setSpec("paper2014-pal", "distortionModel", "f-theta", {
  src: "PDF p.30, Sec. 4.1.1",
  method: "reported",
  confidence: "high",
});

setSpec("paper2014-ui6wg88a", "wavebandNm", [486, 656], {
  src: "PDF p.83, Sec. 5.1",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});
setSpec("paper2014-ui6wg88a", "fnoRange", [3.18, 3.22], {
  src: "PDF p.83, Sec. 5.1",
  method: "reported",
  confidence: "high",
  note: "Upper PAL F/3.18, lower PAL F/3.22.",
});
setMeta("paper2014-ui6wg88a", "distortionModel", {
  src: "PDF p.87, Sec. 5.1.2; p.94, Sec. 5.1.4",
  method: "reported",
  confidence: "high",
  note: "f-θ distortion curves evaluated.",
});
{
  const p = getPaper("paper2014-ui6wg88a");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace("360。视场", "360°视场");
}

setField("wang2014-design-of-vari", "affiliations", [AFF.zju, AFF.hieo]);
setField("wang2014-design-of-vari", "venue", "Proc. of SPIE Vol. 9272");
setField("wang2014-design-of-vari", "venueNorm", "Proc. of SPIE");
setSpec("wang2014-design-of-vari", "wavebandNm", [486, 656], {
  src: "PDF p.1, Abstract; p.6, Sec. 4",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

setField("wang2014-distortion-control-for", "affiliations", [AFF.zju]);
setField("wang2014-distortion-control-for", "venue", "Proc. of SPIE Vol. 9272");
setField("wang2014-distortion-control-for", "venueNorm", "Proc. of SPIE");
setSpec("wang2014-distortion-control-for", "wavebandNm", [486, 656], {
  src: "PDF p.3, Table 1; p.5, Fig. 3",
  method: "reported",
  confidence: "high",
  note: "Visible spectrum 0.4861–0.6563 µm.",
});
setMeta("wang2014-distortion-control-for", "distortionModel", {
  src: "PDF p.1, Abstract; p.3, Table 1; p.5, Sec. 4",
  method: "reported",
  confidence: "high",
  note: "f-theta distortion <1% across entire field.",
});

setField(
  "ma2015-master-report-review",
  "title",
  "Review of general panoramic optical systems and designing novel panoramic lens systems with global view"
);
updateAuthors("ma2015-master-report-review", ["Donglin Ma"]);
setField("ma2015-master-report-review", "venue", "The University of Arizona (Master Report)");
setField("ma2015-master-report-review", "venueNorm", "The University of Arizona");
setField("ma2015-master-report-review", "venueType", "thesis");
setSpec("ma2015-master-report-review", "fnoRange", [5.8, 7.4], {
  src: "PDF p.19, Sec. 6",
  method: "reported",
  confidence: "high",
  note: "Side PAL F/5.8, front fisheye F/7.2, rear reflector F/7.4.",
});
{
  const p = getPaper("ma2015-master-report-review");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh.replace(
      "视场 360°×(0.0°–60.0°)",
      "全视场 360°×270°（前向 0°–60°、侧向 PAL 60°–85°、后向 75°–135°）"
    );
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace(
      "视场 360°×(0.0°–60.0°)",
      "全视场 360°×270°（前向 0°–60°、侧向 PAL 60°–85°、后向 75°–135°）"
    );
  }
}

// =========================================================================
// 3. BATCH 3 (2015-2016)
// =========================================================================
setField("wang2015-design-of-a", "venue", "Proc. of SPIE Vol. 9618");
setField("wang2015-design-of-a", "venueNorm", "Proc. of SPIE");
setSpec("wang2015-design-of-a", "meanSpotRadius", 15, {
  src: "PDF p.8, Sec. 4.2 & Fig. 12",
  method: "reported",
  confidence: "high",
  note: "RMS spot radius <15 µm across whole system (side channel 8.034–14.360 µm).",
});

setField("wang2015-design-of-panoramic", "affiliations", [AFF.fudan]);
setSpec("wang2015-design-of-panoramic", "meanSpotRadius", 5, {
  src: "PDF p.9, Sec. 5.2 & Fig. 11(b)",
  method: "reported",
  confidence: "high",
  note: "Near 5 µm RMS spot radius.",
});
setMeta("wang2015-design-of-panoramic", "distortionModel", {
  src: "PDF p.9, Sec. 5.2",
  method: "reported",
  confidence: "high",
  note: "Custom linear-offset mapping y' = 10.375*ω - 5.4917.",
});

updateAuthors("xiangdong2015-small-distortion-panoramic", ["周向东", "白剑"]);
setField("xiangdong2015-small-distortion-panoramic", "affiliations", [AFF.zju]);
setField("xiangdong2015-small-distortion-panoramic", "language", "zh");
setField(
  "xiangdong2015-small-distortion-panoramic",
  "titleZh",
  "Q-Type 非球面小畸变全景环带光学系统设计"
);
setMeta("xiangdong2015-small-distortion-panoramic", "distortionModel", {
  src: "PDF p.1, Abstract; p.4, Sec. 3.2 Eq.(4)–(5)",
  method: "reported",
  confidence: "high",
  note: "f-θ equidistant projection.",
});

setField("cheng2016-design-of-an", "affiliations", [AFF.bit]);
setSpec("cheng2016-design-of-an", "wavebandNm", [486, 656], {
  src: "PDF p.5, Table 2",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm for both center and catadioptric configurations.",
});
setMeta("cheng2016-design-of-an", "distortionModel", {
  src: "PDF p.11, Sec. 4.2; p.14, Sec. 6",
  method: "reported",
  confidence: "high",
  note: "f-θ mapping applied; distortion controlled within 9%.",
});
{
  const p = getPaper("cheng2016-design-of-an");
  if (!p.digest?.zh) {
    p.digest = {
      ...(p.digest || {}),
      zh: "提出一种集成中心折射通道（0°–50°）与折反射环带通道（50°–135°）的 360°×270° 超广角无盲区全景光学系统，F/2.5，焦距 1 mm，总长 <50 mm，单探测器同步成像且 ROI 视场 MTF 超过 0.5 @ 119 lp/mm。",
    };
    changes.push("cheng2016-design-of-an: filled empty digest.zh");
  }
}

setSpec("liu2016-design-of-high", "wavebandNm", [486.1, 656.3], {
  src: "PDF p.4; p.7, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible range 486.1–656.3 nm.",
});
setSpec("liu2016-design-of-high", "meanSpotRadius", 1, {
  src: "PDF p.7, Table 1",
  method: "reported",
  confidence: "high",
  note: "PAL subsystem RMS spot radius <1 µm (high-resolution subsystem <4 µm).",
});

setField("luo2016-non-blind-area", "affiliations", [AFF.zju, AFF.hieo]);
setSpec("luo2016-non-blind-area", "wavebandNm", [350, 360], {
  src: "PDF p.9, Table 2",
  method: "reported",
  confidence: "high",
  note: "PAL UV channel 350–360 nm; front visible channel 500–800 nm.",
});
setSpec("luo2016-non-blind-area", "meanSpotRadius", 6, {
  src: "PDF p.9, Table 2",
  method: "reported",
  confidence: "high",
  note: "PAL channel RMS spot radius <6 µm (front channel <4 µm).",
});
{
  const p = getPaper("luo2016-non-blind-area");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/无热化设计、?/g, "")
      .replace("红外与多光谱", "紫外-可见光双波段");
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh
      .replace(/无热化设计、?/g, "")
      .replace("红外与多光谱", "紫外-可见光双波段");
  }
}

setField("macewen2016-a-novel-design", "venue", "Proc. of SPIE Vol. 9904");
setField("macewen2016-a-novel-design", "venueNorm", "Proc. of SPIE");
setSpec("macewen2016-a-novel-design", "wavebandNm", [350, 360], {
  src: "PDF p.4; p.5, Fig. 5",
  method: "reported",
  confidence: "high",
  note: "PAL UV channel 350–360 nm; front visible channel 500–800 nm.",
});
setSpec("macewen2016-a-novel-design", "distortionModel", "f-theta", {
  src: "PDF p.5, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "f-theta distortion control (numeric % not reported).",
});

setField("paper2016-paejehz6", "affiliations", [AFF.hieo, AFF.zju]);
setSpec("paper2016-paejehz6", "wavebandNm", [486, 656], {
  src: "PDF p.1, Abstract; p.4, Conclusion",
  method: "reported",
  confidence: "high",
  note: "Visible spectrum 0.486–0.656 µm.",
});
setSpec("paper2016-paejehz6", "imageHeight", 3.6, {
  src: "PDF p.3, Sec. 3",
  method: "reported",
  confidence: "medium",
  note: "Sec. 3 main design annular image radius 1.2–3.6 mm (Conclusion/English abstract lists scaled 0.33–1.0 mm version).",
});
for (const k of ["efl", "ttl", "palDiameter", "elementCount"]) {
  setMeta("paper2016-paejehz6", k, {
    confidence: "medium",
    note: `${getPaper("paper2016-paejehz6").specsMeta[k]?.note || ""} [Source internal conflict: Chinese abstract/Sec. 3 gives EFL 2.85 mm, TTL 53 mm, D 62.4 mm, 8 elements; Conclusion/English abstract gives 0.3 mm, 20.4 mm, 16.6 mm, 9 elements.]`.trim(),
  });
}
{
  const p = getPaper("paper2016-paejehz6");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/（-30°<sup>\+<\/sup>30°）/g, "（-30°～+30°）")
      .replace(/(-30°<sup>\+<\/sup>30°)/g, "-30°～+30°")
      .replace(/系统后焦距（B$/, "系统后焦距（BFL）为 5.4 mm。");
  }
}

setField("wang2016-a-design-of", "affiliations", [AFF.suda]);
setField("wang2016-a-design-of", "venue", "Proc. of SPIE Vol. 10021");
setField("wang2016-a-design-of", "venueNorm", "Proc. of SPIE");

setField("wang2016-optical-design-of", "affiliations", [AFF.bit]);
setField("wang2016-optical-design-of", "venue", "Proc. of SPIE Vol. 10021");
setField("wang2016-optical-design-of", "venueNorm", "Proc. of SPIE");

// =========================================================================
// 4. BATCH 4 (2016-2019)
// =========================================================================
setField("yao2016-design-of-a", "affiliations", [AFF.hieo, AFF.zju]);
{
  const p = getPaper("yao2016-design-of-a");
  const m = (p.specs.materials || []).find((x) => x.name === "GASIR1_M");
  if (m && m.class !== "glass") {
    m.class = "glass";
    changes.push("yao2016-design-of-a: specs.materials GASIR1_M class crystal -> glass");
  }
}
setMeta("yao2016-design-of-a", "wavebandNm", {
  src: "PDF p.2, Abstract; p.4, Table 2",
  method: "reported",
  confidence: "high",
  note: "LWIR 8–12 µm.",
});

setSpec("zhou2016-comparison-of-two", "wavebandNm", [486, 656], {
  src: "PDF p.2, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible spectrum 486–656 nm.",
});

setSpec("huang2017-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.12, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});
setSpec("huang2017-design-of-a", "distortionModel", "f-theta", {
  src: "PDF p.15, Sec. 4",
  method: "reported",
  confidence: "high",
  note: "f-θ mapping applied to the entire system.",
});

setField("paper2017-y6gdz7ub", "year", 2016);
setField("paper2017-y6gdz7ub", "architecture", "pal-multi-block");
{
  const p = getPaper("paper2017-y6gdz7ub");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace(
      "非球面中继镜组优化设计（360°×(30°–100°)，F/8）",
      "全球面三胶合长焦 PAL 与球面像面光纤面板拼接系统（360°×(30°–100°)，F/8，第 3 章另含 30°–120° Qbfs 非球面设计）"
    );
  }
}

setField("pernechele2018-introduction-to-panoramic", "affiliations", [AFF.inaf]);

setField("paper2019-6qr9a7zn", "year", 2018);
setSpec("paper2019-6qr9a7zn", "elementCount", 5, {
  src: "PDF p.101, Sec. 4.5",
  method: "reported",
  confidence: "medium",
  note: "Ch. 4 compact PAL channel: 1 PAL block + 4 relay lenses (front channel has additional correction group).",
});

setField("paper2019-fd5qh2hd", "year", 2018);
setField("paper2019-fd5qh2hd", "architecture", "pal-multi-block");
setSpec("paper2019-fd5qh2hd", "distortionModel", "f-theta", {
  src: "PDF p.31, Sec. 4.1",
  method: "reported",
  confidence: "high",
  note: "f-θ imaging relationship.",
});
setSpec("paper2019-fd5qh2hd", "meanSpotRadius", 1.59, {
  src: "PDF p.41, Sec. 4.5",
  method: "derived",
  confidence: "high",
  note: "Mean of 4-field RMS spot radii (1.553, 1.524, 1.528, 1.748 µm).",
});
setMeta("paper2019-fd5qh2hd", "wavebandNm", {
  src: "PDF p.4, Abstract; p.31, Table 4-1; p.39, Sec. 4.5",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

// wang2019-design-of-high (SPIE abstract confirmed ZJU & 9 elements, <1% f-theta, MTF>0.5@130)
setField("wang2019-design-of-high", "affiliations", [AFF.zju]);
for (const k of ["azimuthFov", "elementCount", "distortion", "distortionModel", "mtf"]) {
  setMeta("wang2019-design-of-high", k, {
    src: "SPIE/ResearchGate Abstract, DOI 10.1117/12.2547629",
    method: "reported",
    confidence: "medium",
    note: "Verified against published abstract (no local PDF; full-text table pending).",
  });
}

setField("wang2019-extremely-wide-angle", "architecture", "pal-dual-channel");
setSpec("wang2019-extremely-wide-angle", "wavebandNm", [486.1, 656.3], {
  src: "PDF p.7, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible F, d, C bands (486.1–656.3 nm).",
});

// =========================================================================
// 5. BATCH 5 (2019-2022)
// =========================================================================
setField("wenwei2019-design-of-compact", "affiliations", [AFF.fnu]);
setSpec("wenwei2019-design-of-compact", "wavebandNm", [486, 656], {
  src: "PDF p.3, Sec. 3; p.4, Table 3-1",
  method: "reported",
  confidence: "high",
  note: "Visible light 486–656 nm.",
});
setSpec("wenwei2019-design-of-compact", "meanSpotRadius", 3.06, {
  src: "PDF p.6, Sec. 4.2",
  method: "derived",
  confidence: "high",
  note: "Mean of 5-field RMS spot radii (1.847, 2.470, 2.822, 4.144, 4.002 µm).",
});

setSpec("zhang2020-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.3, Table 1",
  method: "reported",
  confidence: "high",
  note: "Working spectrum 486–656 nm.",
});

setField("zhou2020-design-and-implementation", "affiliations", [AFF.fudan, AFF.caep]);
setSpec("zhou2020-design-and-implementation", "wavebandNm", [486, 656], {
  src: "PDF p.4, Table 1",
  method: "reported",
  confidence: "high",
  note: "Working spectrum 0.486–0.656 µm.",
});
setSpec("zhou2020-design-and-implementation", "imageHeight", 5.632, {
  src: "PDF p.3, Sec. 3.A; p.4, Table 1",
  method: "derived",
  confidence: "high",
  note: "Half of 11.264 mm × 11.264 mm image area (2048×2048, 5.5 µm pixel).",
});

setField("gao2021-design-of-a", "affiliations", [AFF.cust, AFF.itmo]);
setSpec("gao2021-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.6, Table 2",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm for both side and front channels.",
});

setField("paper2021-66zichht", "architecture", "pal-multi-block");
setSpec("paper2021-66zichht", "wavebandNm", [486, 656], {
  src: "PDF p.6, Abstract; p.48, Sec. 3.4",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});
setSpec("paper2021-66zichht", "meanSpotRadius", 1.11, {
  src: "PDF p.50, Sec. 3.4",
  method: "derived",
  confidence: "high",
  note: "Mean of 10-field RMS spot radii (0.872–1.554 µm).",
});
{
  const p = getPaper("paper2021-66zichht");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh =
      "采用双胶合 PAL 头部单元与含两片 PMMA 偶次非球面的中继镜组，面向扫地机器人实现 360°×(35°–120°)、F/2.4、总长 31 mm 的紧凑可见光全景成像系统。";
  }
}

setField("paper2021-amchdknx", "year", 2020);
setSpec("paper2021-amchdknx", "wavebandNm", [486, 656], {
  src: "PDF p.26, Table 3.1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

setField("wang2021-design-of-a", "affiliations", [AFF.zju]);
setSpec("wang2021-design-of-a", "fnoRange", [4.22, 6.51], {
  src: "Publisher Table 1, https://opg.optica.org/ao/abstract.cfm?uri=ao-60-22-6448",
  method: "reported",
  confidence: "high",
  note: "Wide-angle F/4.22 to telephoto F/6.51.",
});

setSpec("gao2022-compact-and-lightweight", "wavebandNm", [486, 656], {
  src: "PDF p.9, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

setField("gao2022-review-on-panoramic", "affiliations", [AFF.zju, AFF.kit]);
setField("gao2022-review-on-panoramic", "architecture", "fcp-classic");

setField("johnson2022-multi-spectral-panoramic", "affiliations", [AFF.mitll]);
setSpec("johnson2022-multi-spectral-panoramic", "wavebandNm", [450, 10000], {
  src: "PDF p.2, Table 1; p.6, Figs. 7–8",
  method: "reported",
  confidence: "high",
  note: "Table 1 spec 0.45–10 µm (VIS–LWIR); Figs. 7–8 evaluated at 450–900 nm and 8000–12000 nm.",
});
{
  const p = getPaper("johnson2022-multi-spectral-panoramic");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace(/无热化设计、?/g, "");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace(/无热化设计、?/g, "");
  }
}

// =========================================================================
// 6. BATCH 6 (2022-2023)
// =========================================================================
setSpec("wang2022-design-of-stereo", "wavebandNm", [486, 656], {
  src: "PDF p.11, Table 4",
  method: "reported",
  confidence: "high",
  note: "Visible band 0.486–0.656 µm.",
});

setSpec("yang2022-design-of-a", "wavebandNm", [1064, 1064], {
  src: "PDF p.3, Table 1",
  method: "reported",
  confidence: "high",
  note: "Single laser wavelength 1064 nm.",
});

setSpec("zhu2022-high-performance-compact", "wavebandNm", [486, 656], {
  src: "PDF p.6, Table 1; p.7, Fig. 7",
  method: "reported",
  confidence: "high",
  note: "Visible spectrum 486–656 nm.",
});

setSpec("ke2023-ultra-wide-angle", "wavebandNm", [486, 656], {
  src: "PDF p.4, Sec. 3.A; p.6, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

setField("liao2023-general-design-algorithm", "affiliations", [AFF.zju, AFF.huanjun]);

setSpec("pan2023-athermal-panoramic-annular", "wavebandNm", [486, 656], {
  src: "PDF p.4, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});
setSpec("pan2023-athermal-panoramic-annular", "meanSpotRadius", 1.4, {
  src: "PDF p.4, Table 1",
  method: "reported",
  confidence: "high",
  note: "Nominal RMS spot radius 1.4 µm (FEA -40°C to +60°C: 1.14–3.14 µm).",
});

setSpec("pan2023-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.8, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm for front/side/stereo channels.",
});

setSpec("pan2023-design-of-a-2", "wavebandNm", [486, 656], {
  src: "PDF p.8, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});
{
  const p = getPaper("pan2023-design-of-a-2");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace("总长 114.0 mm", "侧视通道总长 65.9 mm（整机 81.1 mm）");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace("总长 114.0 mm", "侧视通道总长 65.9 mm（整机 81.1 mm）");
  }
}

setField(
  "yang2023-design-of-a",
  "title",
  "Design of a panoramic annular lens with annular Gaussian radial basis function freeform surfaces"
);
setSpec("yang2023-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.5, Table 1",
  method: "reported",
  confidence: "high",
  note: "Working spectrum 486–656 nm.",
});

// =========================================================================
// 7. BATCH 7 (2024)
// =========================================================================
setField("author2024-4k-high-resolution", "affiliations", [AFF.zju]);
setSpec("author2024-4k-high-resolution", "wavebandNm", [486, 656], {
  src: "PDF p.10–11, Col. 5–6",
  method: "reported",
  confidence: "high",
  note: "Visible light F(486 nm), d(588 nm), C(656 nm).",
});
{
  const p = getPaper("author2024-4k-high-resolution");
  if (p.digest?.zh) p.digest.zh = p.digest.zh.replace("总长 6.0 mm", "总长 106.0 mm");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace("总长 6.0 mm", "总长 106.0 mm");
  }
}

setSpec("gao2024-design-analysis-and", "wavebandNm", [486, 656], {
  src: "PDF p.6, Table 2",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm.",
});

setField("greggio2024-opto-mechanical-design", "affiliations", [
  AFF.inaf,
  AFF.polimi,
  AFF.unipd,
]);
setSpec("greggio2024-opto-mechanical-design", "wavebandNm", [485, 655], {
  src: "PDF p.2, Sec. 2",
  method: "reported",
  confidence: "high",
  note: "Visible light 485–655 nm.",
});

setMeta("jiang2024-minimalist-and-high", "meanSpotRadius", {
  src: "PDF p.4, Sec. III-A",
  method: "reported",
  confidence: "high",
  note: "Average geometric spot radius of MPIP-P1 is 13.78 µm (MPIP-P2 is 46.26 µm).",
});

setSpec("liao2024-real-time-ghost", "wavebandNm", [938.5, 941.5], {
  src: "PDF p.8, Sec. 3",
  method: "reported",
  confidence: "high",
  note: "Narrowband NIR 940±1.5 nm.",
});
setSpec("liao2024-real-time-ghost", "distortionModel", "f-theta", {
  src: "PDF p.9, Fig. 8(c)",
  method: "reported",
  confidence: "high",
  note: "f-θ distortion plotted in Fig. 8(c).",
});

setSpec("liu2024-design-methodology-for", "wavebandNm", [486.1, 656.3], {
  src: "PDF p.7, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486.1–656.3 nm.",
});

updateAuthors("paper2024-68dlc5qn", ["李显杰", "冯大伟", "向阳"]);
setField("paper2024-68dlc5qn", "year", 2019);
setField("paper2024-68dlc5qn", "doi", "10.3788/LOP56.182201");
setField("paper2024-68dlc5qn", "affiliations", [AFF.cust]);
setSpec("paper2024-68dlc5qn", "wavebandNm", [486.1, 656.3], {
  src: "PDF p.3, Sec. 3; p.4, Sec. 3.2",
  method: "reported",
  confidence: "high",
  note: "Visible F–C band (paper p.4 prints 489.1 nm as a likely typo for F-line 486.1 nm, to 656.3 nm).",
});

setField("paper2024-vladlcix", "year", 2023);
setSpec("paper2024-vladlcix", "wavebandNm", [486, 860], {
  src: "PDF p.42, Sec. 3.1(2)",
  method: "reported",
  confidence: "high",
  note: "Dual-band day/night: VIS 486–656 nm and NIR 840–860 nm (center 850 nm).",
});
{
  const p = getPaper("paper2024-vladlcix");
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh.replace(/无热化设计、?/g, "");
  }
}

setField("solomatin2024-development-of-methods", "affiliations", [
  AFF.miigaik,
  AFF.lpi,
]);
setSpec("solomatin2024-development-of-methods", "wavebandNm", [8000, 14000], {
  src: "PDF p.7, Sec. 5; p.8, Table 3",
  method: "reported",
  confidence: "high",
  note: "LWIR 8–14 µm operational band.",
});

// =========================================================================
// 8. BATCH 8 (2024-2026)
// =========================================================================
updateAuthors("tsyganok2024-investigation-and-design", [
  "Helen A. Tsyganok",
  "Darya D. Trishina",
  "Shan Gao",
]);
setField("tsyganok2024-investigation-and-design", "affiliations", [AFF.itmo]);
setSpec("tsyganok2024-investigation-and-design", "wavebandNm", [486, 5000], {
  src: "PDF p.2, Table 1",
  method: "reported",
  confidence: "high",
  note: "Dual-band: VIS (F, d, C: 486–656 nm) and MWIR (3000–5000 nm).",
});
{
  const p = getPaper("tsyganok2024-investigation-and-design");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/无热化设计、?/g, "")
      .replace("采用经典单块 PAL / FCP方案", "采用卡塞格林双反射镜前置+分光镜+双波段折射中继方案");
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh
      .replace(/无热化设计、?/g, "")
      .replace("基于经典单块 PAL / FCP", "基于卡塞格林双反+双波段折射中继");
  }
}

setSpec("chang2025-design-of-a", "wavebandNm", [3000, 9500], {
  src: "PDF p.1, Abstract; p.2, Table 1",
  method: "reported",
  confidence: "high",
  note: "Dual-band MWIR (3–5 µm) and LWIR (7–9.5 µm).",
});

setSpec("pan2025-design-of-a", "fno", 2.977, {
  src: "PDF p.11, Table 3; p.14, Sec. 4.2",
  method: "reported",
  confidence: "high",
  note: "Visible AR prism channel F/2.977 (ToF off-axis prism channel F/2.800; Abstract transposed the two values, Table 3 & Sec. 4.1–4.2 are authoritative).",
});
setSpec("pan2025-design-of-a", "fnoRange", [2.8, 2.977], {
  src: "PDF p.11, Table 3",
  method: "reported",
  confidence: "high",
  note: "ToF off-axis prism channel F/2.800, visible AR prism channel F/2.977.",
});
setSpec("pan2025-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.2, Table 1; p.11, Table 3",
  method: "reported",
  confidence: "high",
  note: "Visible AR prism imaging channel 486–656 nm; ToF channel 940 nm.",
});
{
  const p = getPaper("pan2025-design-of-a");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace("可见光成像（F/2.8）与 ToF 点阵测距（F 数 2.97）", "可见光成像（F/2.977）与 ToF 点阵测距（F/2.800）")
      .replace("F/2.8", "F/2.977");
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh
      .replace("可见光成像（F/2.8）与 ToF 点阵测距（F 数 2.97）", "可见光成像（F/2.977）与 ToF 点阵测距（F/2.800）")
      .replace("F/2.8", "F/2.977");
  }
}

setSpec("wei2025-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.2, Sec. 2.A; p.7, Table 2",
  method: "reported",
  confidence: "high",
  note: "Main & Side channels 486–656 nm; Front channel 800–900 nm.",
});
{
  const p = getPaper("wei2025-design-of-a");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/聚焦无热化设计、?/g, "聚焦多通道大视场成像与热稳定性分析，")
      .replace("总长 100.0 mm", "总长 99.95 mm");
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh
      .replace(/无热化设计、?/g, "")
      .replace("总长 100.0 mm", "总长 99.95 mm");
  }
}

setField("zhou2025-design-of-a", "affiliations", [AFF.zju, AFF.huanjun]);
setSpec("zhou2025-design-of-a", "wavebandNm", [486, 656], {
  src: "PDF p.4, Table 1",
  method: "reported",
  confidence: "high",
  note: "Visible band 486–656 nm for both front and back channels.",
});

setSpec("zhang2024-broadband-panoramic-annular", "wavebandNm", [486, 950], {
  src: "PDF p.1, Abstract; p.8, Sec. 3.3",
  method: "reported",
  confidence: "high",
  note: "Dual-band VIS (486–656 nm) and NIR (750–950 nm).",
});
setSpec("zhang2024-broadband-panoramic-annular", "meanSpotRadius", 0.777, {
  src: "PDF p.8, Sec. 3.3",
  method: "reported",
  confidence: "high",
  note: "VIS 20°C mean RMS spot radius 0.777 µm (range 0.578–0.996 µm); NIR mean 1.035 µm.",
});
setSpec("zhang2024-broadband-panoramic-annular", "elementCount", 8, {
  src: "PDF p.5, Sec. 2.4; p.8, Sec. 3.3",
  method: "derived",
  confidence: "high",
  note: "Cemented 2-element PAHU + 6-element relay (singlet-doublet-doublet-singlet).",
});
setMeta("zhang2024-broadband-panoramic-annular", "mtf", {
  src: "PDF p.1, Abstract; p.9, Sec. 3.4",
  method: "reported",
  confidence: "high",
  note: "VIS lowest ≈0.59 @ 150 lp/mm; across all evaluated VIS+NIR spectral configurations >0.47 @ 150 lp/mm (NIR ≈0.54 @ 130 lp/mm).",
});
{
  const p = getPaper("zhang2024-broadband-panoramic-annular");
  if (p.digest?.zh) {
    p.digest.zh = p.digest.zh
      .replace(/结合铝制镜筒无热化/g, "实现 -40~80 °C 宽温无热化")
      .replace(/配合铝镜筒被动无热化/g, "实现 -40~80 °C 宽温无热化");
  }
  if (p.summary?.innovation?.zh) {
    p.summary.innovation.zh = p.summary.innovation.zh
      .replace(/结合铝制镜筒无热化/g, "实现 -40~80 °C 宽温无热化")
      .replace(/配合铝镜筒被动无热化/g, "实现 -40~80 °C 宽温无热化");
  }
}

// Update corpus metadata timestamp
corpus.meta.updatedAt = "2026-12-03";

fs.writeFileSync(file, JSON.stringify(corpus, null, 2) + "\n", "utf8");
console.log(`Applied ${changes.length} verified updates to pal-literature.json.`);
for (const line of changes) {
  console.log("  -", line);
}
