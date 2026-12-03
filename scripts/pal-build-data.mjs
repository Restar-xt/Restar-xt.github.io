#!/usr/bin/env node
/**
 * PAL Literature Data Builder (§8.1 & §8.3 step 8)
 * Validates data-src/pal-literature.json, computes derived optical metrics,
 * splits into public/data/pal-index.json, pal-details.json, pal-citations.json,
 * and generates data-src/review-todo.md for human review.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateCorpus } from "./pal-validate.mjs";
import { computeDerivedSpecs } from "../.vitepress/theme/tools-core/literature/schema.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const vocabPath = path.join(rootDir, "public", "data", "pal-vocab.json");
const srcPath = path.join(rootDir, "data-src", "pal-literature.json");
const outDir = path.join(rootDir, "public", "data");

const vocab = JSON.parse(fs.readFileSync(vocabPath, "utf-8"));
const corpus = JSON.parse(fs.readFileSync(srcPath, "utf-8"));

const { errors, warnings } = validateCorpus(corpus, vocab);
if (errors.length) {
  console.error("[pal-build-data] Validation failed with", errors.length, "errors:");
  errors.forEach((e) => console.error("  -", e));
  process.exit(1);
}

const strictChecked = process.argv.includes("--strict-checked");
const activePapers = strictChecked
  ? corpus.papers.filter(
      (p) => p.review?.status === "human-checked" || p.review?.status === "human-verified",
    )
  : corpus.papers;

const indexPapers = [];
const detailsMap = {};
const citationEdges = [];

for (const p of activePapers) {
  const derivedSpecs = computeDerivedSpecs(p.specs || {});
  const templateInnovation = /^(基于|围绕).*(策略|方案)/.test(p.summary?.innovation?.zh || "");
  const templateDigest = /^围绕.*开展.*研究/.test(p.digest?.zh || "");
  const innovation = templateInnovation ? null : p.summary?.innovation;
  const summary = Object.fromEntries(
    Object.entries(p.summary || {}).filter(([, value]) => {
      const text = value?.zh || "";
      return !/^(针对全景环带系统中的|工程化装调公差|围绕《)/u.test(text);
    }),
  );
  const reviewed = ["human-checked", "human-verified"].includes(p.review?.status);
  const digest = reviewed && !templateDigest ? p.digest : null;
  // Lightweight index record (no full abstract or long summary paragraphs)
  indexPapers.push({
    id: p.id,
    designId: p.designId || p.id,
    designGroupingStatus: p.designGroupingStatus || null,
    zoteroKey: p.zoteroKey,
    doi: p.doi || null,
    url: p.url || null,
    patentNo: p.patentNo || null,
    title: p.title,
    titleZh: p.titleZh || null,
    authors: p.authors,
    affiliations: p.affiliations,
    year: p.year,
    venue: p.venue,
    venueNorm: p.venueNorm,
    venueType: p.venueType,
    language: p.language,
    scope: p.scope || "core",
    keywords: p.keywords || [],
    keywordsNorm: p.keywordsNorm || [],
    architecture: p.architecture,
    blockType: p.blockType,
    channel: p.channel,
    surfaces: p.surfaces || [],
    classificationStatus: p.classificationStatus,
    threads: p.threads || [],
    spectrum: p.spectrum || [],
    applications: p.applications || [],
    paperType: p.paperType,
    paradigm: p.paradigm,
    painPoints: p.painPoints || [],
    manufacturing: p.manufacturing || [],
    designTools: p.designTools || [],
    specs: derivedSpecs,
    specsConfidence: Object.fromEntries(
      Object.entries(p.specsMeta || {}).map(([k, v]) => [k, v.confidence || "medium"]),
    ),
    innovation: innovation || null,
    digest: digest || null,
    relations: p.relations || [],
    isOwnWork: Boolean(p.isOwnWork),
    readingNoteId: p.readingNoteId || null,
    zmxLensId: p.zmxLensId || null,
    reviewStatus: p.review?.status || "ai-draft",
  });

  detailsMap[p.id] = {
    abstract: p.abstract || null,
    digest: digest || null,
    specsMeta: p.specsMeta || {},
    tagsMeta: p.tagsMeta || {},
    classificationDraft: p.classificationDraft || {},
    summary: { ...summary, innovation },
    relations: p.relations || [],
    citesInternal: p.citesInternal || [],
    zoteroCollections: p.zoteroCollections || [],
    review: p.review || { status: "ai-draft" },
  };

  for (const targetId of p.citesInternal || []) {
    citationEdges.push([p.id, targetId]);
  }
}

const coreCount = indexPapers.filter((p) => p.scope === "core").length;
const benchCount = indexPapers.filter((p) => p.scope === "benchmark").length;
const years = indexPapers.map((p) => p.year);

const indexPayload = {
  meta: {
    ...corpus.meta,
    lastCompleteYear: new Date().getFullYear() - 1,
    counts: {
      total: indexPapers.length,
      core: coreCount,
      benchmark: benchCount,
      citationEdges: citationEdges.length,
      minYear: years.length ? Math.min(...years) : null,
      maxYear: years.length ? Math.max(...years) : null,
    },
  },
  papers: indexPapers,
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "pal-index.json"), JSON.stringify(indexPayload));
fs.writeFileSync(path.join(outDir, "pal-details.json"), JSON.stringify(detailsMap));
fs.writeFileSync(
  path.join(outDir, "pal-citations.json"),
  JSON.stringify({ updatedAt: corpus.meta.updatedAt, edges: citationEdges }),
);

// Generate human review checklist (data-src/review-todo.md)
const drafts = corpus.papers.filter((p) => p.review?.status === "ai-draft");
const lowConf = drafts.filter((p) =>
  Object.values(p.specsMeta || {}).some((m) => m.confidence === "low" || m.method !== "reported"),
);
const reviewLines = [
  `# PAL Literature Human Review Queue`,
  ``,
  `- Generated: ${new Date().toISOString().slice(0, 10)}`,
  `- Total papers: ${corpus.papers.length} (Core: ${coreCount}, Benchmark: ${benchCount})`,
  `- Pending review (\`ai-draft\`): ${drafts.length}`,
  `- Containing derived/low-confidence specs: ${lowConf.length}`,
  ``,
  ...warnings.map((w) => `- [ ] ${w}`),
  ``,
  `## Classification source review`,
  ``,
  `Migrated structure labels are provisional. Abstract application matches are candidates, not a completed full-text audit. Preserve classificationDraft when revising labels.`,
  ``,
  ...corpus.papers
    .filter((p) => p.classificationStatus === "provisional")
    .map(
      (p) =>
        `- [ ] **${p.year}** \`${p.id}\` — ${p.architecture}; verify blockType/channel/surfaces and application evidence against original text`,
    ),
  ``,
  `## Priority Review (Derived / Medium-Low Confidence Specs)`,
  ``,
  ...lowConf.slice(0, 30).map((p) => `- [ ] **${p.year}** \`${p.id}\` — ${p.title}`),
  ``,
];
fs.writeFileSync(path.join(rootDir, "data-src", "review-todo.md"), reviewLines.join("\n"), "utf-8");

const sz = (fn) => (fs.statSync(path.join(outDir, fn)).size / 1024).toFixed(1) + " KB";
console.log(`[pal-build-data] Built successfully (warnings: ${warnings.length})`);
console.log(`  pal-vocab.json:     ${sz("pal-vocab.json")}`);
console.log(`  pal-index.json:     ${sz("pal-index.json")}`);
console.log(`  pal-details.json:   ${sz("pal-details.json")}`);
console.log(`  pal-citations.json: ${sz("pal-citations.json")}`);
