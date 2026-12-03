// Apply the publisher-confirmed correction; preserve its evidence separately
// from the paper's full-text review status. Safe to rerun.
import fs from 'node:fs';
const file = new URL('../data-src/pal-literature.json', import.meta.url);
const corpus = JSON.parse(fs.readFileSync(file, 'utf8'));
const paper = corpus.papers.find(p => p.id === 'wang2021-design-of-a');
if (![2.2, 4.22].includes(paper.specs.fno)) throw new Error('Unexpected f-number: review before applying');
paper.specs.fno = 4.22;
paper.specsMeta.fno = {
  src: 'Publisher Table 1, https://opg.optica.org/ao/abstract.cfm?uri=ao-60-22-6448',
  method: 'reported', confidence: 'high',
  note: 'Verified 2026-12-03: wide-angle f-number 4.22; telephoto 6.51. Replaces unsupported F/2.2. Other paper parameters remain subject to full-text review.'
};
fs.writeFileSync(file, JSON.stringify(corpus, null, 2) + '\n');
console.log('Corrected wang2021-design-of-a wide-angle f-number to 4.22');
