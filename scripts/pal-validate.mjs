#!/usr/bin/env node
/**
 * PAL Literature Corpus Validator (§8.3 step 6)
 * Checks controlled vocabulary, required fields, physical sanity,
 * referential integrity, chronological consistency, and duplicate keys/DOIs.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const vocabPath = path.join(rootDir, "public", "data", "pal-vocab.json");
const srcPath = path.join(rootDir, "data-src", "pal-literature.json");

export function validateCorpus(corpus, vocab) {
  const errors = [];
  const warnings = [];

  const sets = {
    architecture: new Set(vocab.architectures.map((x) => x.id)),
    threads: new Set(vocab.threads.map((x) => x.id)),
    spectrum: new Set(vocab.spectrum.map((x) => x.id)),
    applications: new Set(vocab.applications.map((x) => x.id)),
    paperType: new Set(vocab.paperTypes.map((x) => x.id)),
    paradigm: new Set(vocab.paradigms.map((x) => x.id)),
    manufacturing: new Set(vocab.manufacturing.map((x) => x.id)),
    designTools: new Set(vocab.designTools.map((x) => x.id)),
    venueType: new Set(vocab.venueTypes.map((x) => x.id)),
    painPoints: new Set(vocab.painPoints.map((x) => x.id)),
    athermalMethod: new Set(vocab.athermalMethods.map((x) => x.id)),
  };

  if (!corpus?.meta || !Array.isArray(corpus?.papers)) {
    errors.push("Root object must have `meta` and `papers[]`.");
    return { errors, warnings };
  }

  const byId = new Map();
  const seenKeys = new Set();
  const seenDois = new Set();
  const authorNames = new Map();
  const normalizedName = (name) =>
    name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");

  for (const p of corpus.papers) {
    const tag = `[${p.id || "NO_ID"}]`;
    if (!p.id) errors.push(`${tag} Missing id`);
    if (byId.has(p.id)) errors.push(`${tag} Duplicate id`);
    byId.set(p.id, p);

    if (!p.zoteroKey) errors.push(`${tag} Missing zoteroKey`);
    else if (seenKeys.has(p.zoteroKey)) errors.push(`${tag} Duplicate zoteroKey ${p.zoteroKey}`);
    else seenKeys.add(p.zoteroKey);

    if (p.doi) {
      const d = p.doi.toLowerCase();
      if (d.startsWith("http")) errors.push(`${tag} DOI must not include URL prefix: ${p.doi}`);
      if (seenDois.has(d)) warnings.push(`${tag} Duplicate DOI: ${d}`);
      seenDois.add(d);
    } else if (!p.url && !p.patentNo) {
      warnings.push(`${tag} Missing doi/url/patentNo`);
    }

    if (!p.title) errors.push(`${tag} Missing title`);
    if (!Array.isArray(p.authors) || !p.authors.length) errors.push(`${tag} Missing authors`);
    if (!Number.isInteger(p.year) || p.year < 1950 || p.year > 2035) {
      errors.push(`${tag} Invalid year: ${p.year}`);
    }

    // Controlled vocab checks
    if (!sets.architecture.has(p.architecture))
      errors.push(`${tag} Invalid architecture: ${p.architecture}`);
    if (!sets.paperType.has(p.paperType)) errors.push(`${tag} Invalid paperType: ${p.paperType}`);
    if (!sets.paradigm.has(p.paradigm)) errors.push(`${tag} Invalid paradigm: ${p.paradigm}`);
    if (!sets.venueType.has(p.venueType)) errors.push(`${tag} Invalid venueType: ${p.venueType}`);

    for (const field of [
      "threads",
      "spectrum",
      "applications",
      "painPoints",
      "manufacturing",
      "designTools",
    ]) {
      const arr = p[field] || [];
      for (const v of arr) {
        if (!sets[field].has(v)) errors.push(`${tag} Invalid ${field} value: ${v}`);
      }
    }

    if (
      ["journal", "conference"].includes(p.venueType) &&
      (/spie/i.test(p.venueNorm || "") ||
        vocab.venueNormMap?.[(p.venue || "").toLowerCase()] === "Proceedings of SPIE") &&
      p.venueNorm !== "Proceedings of SPIE"
    )
      errors.push(`${tag} SPIE proceedings must normalize to Proceedings of SPIE`);
    if ((p.paperType === "review" || p.venueType === "book") && p.architecture !== "n/a")
      errors.push(`${tag} Review/book architecture must be n/a`);
    if (p.architecture !== "n/a") {
      for (const [field, group] of [
        ["blockType", "blockTypes"],
        ["channel", "channels"],
      ])
        if (!vocab[group]?.some((item) => item.id === p[field]))
          errors.push(`${tag} Invalid ${field}: ${p[field]}`);
      for (const surface of p.surfaces || [])
        if (!vocab.surfaces?.some((item) => item.id === surface))
          errors.push(`${tag} Invalid surface: ${surface}`);
      const combo = `${p.channel}-${p.blockType}`;
      const expected = sets.architecture.has(combo) ? combo : "unverified";
      if (p.architecture !== expected)
        errors.push(`${tag} Architecture must match channel × blockType (${expected})`);
    }
    if (p.architecture === "fcp-classic" && p.year >= 2020)
      warnings.push(`${tag} Recent classic PAL classification requires source review`);
    for (const author of p.authors || []) {
      const key = normalizedName(author.name);
      const previous = authorNames.get(key);
      if (previous && previous !== (author.authorId || author.name))
        warnings.push(`${tag} Normalized author name has different authorIds: ${author.name}`);
      authorNames.set(key, author.authorId || author.name);
    }
    for (const value of [p.digest, ...Object.values(p.summary || {})]) {
      for (const text of typeof value === "string" ? [value] : Object.values(value || {})) {
        if (typeof text === "string" && /(.{8,}?)\1/u.test(text))
          warnings.push(`${tag} Repeated consecutive phrase in narrative`);
      }
    }
    for (const app of p.applications || []) {
      if (app !== "other" && !p.tagsMeta?.applications?.[app]?.src)
        warnings.push(`${tag} Application ${app} has no source provenance`);
    }

    // Physical sanity checks
    const sp = p.specs || {};
    const narrative = [p.digest?.zh, p.summary?.innovation?.zh].filter(Boolean).join(" ");
    const conflicts = new Set();
    for (const match of narrative.matchAll(
      /360\s*°\s*[×x]\s*[（(]\s*(\d+(?:\.\d+)?)°?\s*[-–~～]\s*(\d+(?:\.\d+)?)/g,
    )) {
      const range = [Number(match[1]), Number(match[2])];
      if (
        sp.thetaMin != null &&
        sp.thetaMax != null &&
        ![
          [sp.thetaMin, sp.thetaMax],
          ...(sp.frontChannel ? [[0, sp.frontChannel.thetaMax]] : []),
        ].some((pair) => pair.every((value, i) => Math.abs(value - range[i]) < 0.1))
      ) {
        conflicts.add(`text FOV ${range.join("–")}° differs from channel specifications`);
      }
    }
    for (const match of narrative.matchAll(/F\s*\/\s*(\d+(?:\.\d+)?)/gi)) {
      if (sp.fno != null && Math.abs(sp.fno - Number(match[1])) > 0.05)
        conflicts.add(`text F/${match[1]} differs from F/${sp.fno}`);
    }
    for (const conflict of conflicts) {
      const target = p.review?.status?.startsWith("human-") ? errors : warnings;
      target.push(`${tag} ${conflict}`);
    }
    if (sp.thetaMin != null && sp.thetaMax != null) {
      if (!(sp.thetaMin >= 0 && sp.thetaMin < sp.thetaMax && sp.thetaMax <= 180)) {
        errors.push(`${tag} Invalid FOV angles: thetaMin=${sp.thetaMin}, thetaMax=${sp.thetaMax}`);
      }
    }
    if (sp.fno != null && !(sp.fno > 0 && sp.fno <= 30)) {
      errors.push(`${tag} Invalid fno: ${sp.fno}`);
    }
    if (sp.tempMin != null && sp.tempMax != null && !(sp.tempMin < sp.tempMax)) {
      errors.push(`${tag} Invalid temp range: ${sp.tempMin}..${sp.tempMax}`);
    }
    if (sp.elementCount != null && !(sp.elementCount >= 1)) {
      errors.push(`${tag} Invalid elementCount: ${sp.elementCount}`);
    }
    if (sp.distortion != null && !sp.distortionModel) {
      errors.push(`${tag} distortion specified without distortionModel`);
    }
    if (sp.athermalMethod && !sets.athermalMethod.has(sp.athermalMethod)) {
      errors.push(`${tag} Invalid athermalMethod: ${sp.athermalMethod}`);
    }
  }

  const tripleApplications = corpus.papers.filter((p) => p.applications?.length >= 3).length;
  if (tripleApplications > corpus.papers.length / 2)
    warnings.push(
      `Application label inflation: ${tripleApplications}/${corpus.papers.length} papers carry at least three tags`,
    );

  // Referential & chronological integrity
  for (const p of corpus.papers) {
    const tag = `[${p.id}]`;
    for (const rel of p.relations || []) {
      const target = byId.get(rel.targetId);
      if (!target) {
        errors.push(`${tag} relation targetId not found: ${rel.targetId}`);
      } else if (p.year < target.year) {
        warnings.push(
          `${tag} relation (${p.year}) points to newer paper ${target.id} (${target.year})`,
        );
      }
    }
    for (const cid of p.citesInternal || []) {
      const target = byId.get(cid);
      if (!target) {
        errors.push(`${tag} citesInternal target not found: ${cid}`);
      } else if (p.year < target.year) {
        errors.push(
          `${tag} citesInternal (${p.year}) cites newer paper ${target.id} (${target.year})`,
        );
      }
    }
  }

  return { errors, warnings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const vocab = JSON.parse(fs.readFileSync(vocabPath, "utf-8"));
  const corpus = JSON.parse(fs.readFileSync(srcPath, "utf-8"));
  const { errors, warnings } = validateCorpus(corpus, vocab);
  console.log(
    `[pal-validate] Papers: ${corpus.papers.length}, Errors: ${errors.length}, Warnings: ${warnings.length}`,
  );
  if (warnings.length) {
    console.warn("Warnings (first 10):");
    warnings.slice(0, 10).forEach((w) => console.warn("  -", w));
  }
  if (errors.length) {
    console.error("Errors:");
    errors.forEach((e) => console.error("  -", e));
    process.exit(1);
  }
}
