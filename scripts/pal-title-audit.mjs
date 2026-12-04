#!/usr/bin/env node
import fs from "node:fs";
const { papers } = JSON.parse(
  fs.readFileSync(new URL("../public/data/pal-index.json", import.meta.url), "utf8"),
);
const missing = papers.filter((p) => !p.titleZh && !/[\u3400-\u9fff]/u.test(p.title));
console.log(
  JSON.stringify(
    { total: papers.length, missing: missing.map(({ id, title }) => ({ id, title })) },
    null,
    2,
  ),
);
if (missing.length) process.exitCode = 1;
