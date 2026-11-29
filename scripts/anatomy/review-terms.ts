// Expert review of the anatomy lab's Arabic terms.
//
//   npx -y tsx scripts/anatomy/review-terms.ts export [--out sheet.csv] [--system skeleton,muscles] [--all]
//   npx -y tsx scripts/anatomy/review-terms.ts import sheet.csv            (dry run: checks every row)
//   npx -y tsx scripts/anatomy/review-terms.ts import sheet.csv --write    (updates data/body.terms.json)
//
// export writes one row per structure still awaiting review (--all adds reviewed ones). The reviewer fills
// decision (approve / correct, or موافق / تصحيح), corrected_ar when correcting, and reviewer (their name).
// import refuses to write anything if any row has a problem. See lib/labs/anatomy/README.md.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from '../../lib/labs/anatomy/structures';
import { applyReview, buildReviewRows, readReviewSheet, toCsv, type TermsFile } from '../../lib/labs/anatomy/term-review';

const here = path.dirname(fileURLToPath(import.meta.url));
const termsFile = path.resolve(here, '../../lib/labs/anatomy/data/body.terms.json');

const [command, ...rest] = process.argv.slice(2);
const flag = (name: string) => {
  const i = rest.indexOf(name);
  return i > -1 ? rest[i + 1] : undefined;
};

if (command === 'export') {
  const out = flag('--out') ?? 'anatomy-terms-review.csv';
  const systems = flag('--system')?.split(',').map((s) => s.trim()).filter(Boolean);
  const rows = buildReviewRows(ANATOMY_STRUCTURES, { systems, includeReviewed: rest.includes('--all') });
  fs.writeFileSync(out, toCsv(rows));
  const noAr = rows.filter((r) => !r.current_ar).length;
  console.log(`Wrote ${rows.length} rows to ${out} (${noAr} without an Arabic name yet).`);
} else if (command === 'import') {
  const sheet = rest.find((a) => !a.startsWith('--'));
  if (!sheet) throw new Error('usage: review-terms.ts import <sheet.csv> [--write]');
  const rows = readReviewSheet(fs.readFileSync(sheet, 'utf8'));
  const terms = JSON.parse(fs.readFileSync(termsFile, 'utf8')) as TermsFile;
  const today = new Date().toISOString().slice(0, 10);
  const result = applyReview(rows, terms, STRUCTURE_BY_ID, today);

  for (const e of result.errors) console.error(`line ${e.line} (${e.id || '?'}): ${e.message}`);
  console.log(
    `${rows.length} rows: ${result.approved.length} approved, ${result.corrected.length} corrected, ` +
      `${result.skipped} left blank, ${result.errors.length} with problems.`
  );
  if (result.errors.length) {
    console.error('Nothing was written. Fix the rows above and run again.');
    process.exitCode = 1;
  } else if (!rest.includes('--write')) {
    console.log('Dry run. Add --write to update data/body.terms.json.');
  } else {
    fs.writeFileSync(termsFile, JSON.stringify(result.terms, null, 1) + '\n');
    console.log(`Updated ${path.relative(process.cwd(), termsFile)}. Name the reviewer(s) in the commit message.`);
  }
} else {
  console.log('usage: review-terms.ts export [--out file.csv] [--system a,b] [--all] | import <file.csv> [--write]');
  process.exitCode = command ? 1 : 0;
}
