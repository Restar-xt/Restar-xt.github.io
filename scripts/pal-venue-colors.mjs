#!/usr/bin/env node
/** Recompute venue backgrounds from local, original-color artwork. */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch {
  throw new Error(
    "Install the optional image tool first: npm install --no-save --package-lock=false sharp",
  );
}
const root = fileURLToPath(new URL("../", import.meta.url));
const vocabPath = path.join(root, "public/data/pal-vocab.json");
const vocab = JSON.parse(await fs.readFile(vocabPath, "utf8"));
for (const venue of vocab.venues || []) {
  if (!venue.image?.startsWith("/images/venues/")) continue;
  const filename = path.resolve(root, "public", `.${venue.image}`);
  const publicRoot = path.resolve(root, "public") + path.sep;
  if (!filename.startsWith(publicRoot)) throw new Error(`Unsafe venue image: ${venue.image}`);
  const stat = await fs.stat(filename);
  if (stat.size > 30 * 1024) throw new Error(`Venue image exceeds 30KB: ${venue.id}`);
  const { dominant } = await sharp(filename).stats();
  venue.bg =
    "#" + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("");
  console.log(`${venue.id}: ${venue.bg} (${stat.size} bytes)`);
}
await fs.writeFile(vocabPath, JSON.stringify(vocab, null, 2) + "\n");
