// Fetch Arabic and Latin terms for anatomy structures from Wikidata (CC0).
//
// Wikidata items carry the FMA ID (property P1402), which is the same id BodyParts3D uses,
// so each structure is matched by id, never by guessing from the English name.
//
// Output: lib/labs/anatomy/data/<system>.terms.json, one entry per structure id:
//   { nameAr, nameLatin, descriptionAr, descriptionEn, wikidata, arSource, reviewStatus }
// Entries already marked reviewStatus "expert_reviewed" are kept unchanged on re-runs,
// so expert corrections are never overwritten.
//
// Usage: node fetch-terms.mjs --system body

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '..', '..', 'lib', 'labs', 'anatomy', 'data');
const flag = process.argv.indexOf('--system');
const systemKey = (flag > -1 && process.argv[flag + 1]) || 'body';

const source = JSON.parse(fs.readFileSync(path.join(dataDir, `${systemKey}.source.json`), 'utf8'));
const termsFile = path.join(dataDir, `${systemKey}.terms.json`);
const existing = fs.existsSync(termsFile) ? JSON.parse(fs.readFileSync(termsFile, 'utf8')) : {};

// Ids with a side suffix ("FMA32521-R") are not FMA concepts; their Arabic name is derived in the app.
const isFma = (id) => /^FMA[0-9]+$/.test(id);
const ids = source.structures.filter((s) => isFma(s.id)).map((s) => s.id.replace(/^FMA/, ''));
const ENDPOINT = 'https://query.wikidata.org/sparql';

async function query(batch) {
  const sparql = `SELECT ?fma ?item ?ar ?la ?en ?dar ?den WHERE {
    VALUES ?fma { ${batch.map((id) => `"${id}"`).join(' ')} }
    ?item wdt:P1402 ?fma .
    OPTIONAL { ?item rdfs:label ?ar FILTER(LANG(?ar) = "ar") }
    OPTIONAL { ?item rdfs:label ?la FILTER(LANG(?la) = "la") }
    OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { ?item schema:description ?dar FILTER(LANG(?dar) = "ar") }
    OPTIONAL { ?item schema:description ?den FILTER(LANG(?den) = "en") }
  }`;
  const res = await fetch(`${ENDPOINT}?format=json&query=${encodeURIComponent(sparql)}`, {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'seft-anatomy-pipeline/1.0 (educational, open source)' },
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  return (await res.json()).results.bindings;
}

// The public endpoint sometimes answers 502/429; retry politely with a growing pause.
async function queryWithRetry(batch, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      return await query(batch);
    } catch (err) {
      if (i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
}

const found = new Map();
for (let i = 0; i < ids.length; i += 100) {
  for (const b of await queryWithRetry(ids.slice(i, i + 100))) {
    const id = `FMA${b.fma.value}`;
    if (found.has(id)) continue; // keep the first item if several share an FMA id
    found.set(id, {
      wikidata: b.item.value.replace('http://www.wikidata.org/entity/', ''),
      nameAr: b.ar?.value || null,
      nameLatin: b.la?.value || null,
      descriptionAr: b.dar?.value || null,
      descriptionEn: b.den?.value || null,
    });
  }
}

const out = {};
for (const s of source.structures.filter((x) => isFma(x.id))) {
  if (existing[s.id]?.reviewStatus === 'expert_reviewed') {
    out[s.id] = existing[s.id];
    continue;
  }
  const w = found.get(s.id);
  out[s.id] = {
    nameAr: w?.nameAr ?? null,
    nameLatin: w?.nameLatin ?? null,
    descriptionAr: w?.descriptionAr ?? null,
    descriptionEn: w?.descriptionEn ?? null,
    wikidata: w?.wikidata ?? null,
    arSource: w?.nameAr ? 'wikidata' : null,
    reviewStatus: 'needs_expert_review',
  };
}
// Expert entries for derived left/right ids (FMA…-R / -L) are not on Wikidata; keep them too.
const known = new Set(source.structures.map((x) => x.id));
for (const [id, t] of Object.entries(existing)) {
  if (!out[id] && known.has(id) && t?.reviewStatus === 'expert_reviewed') out[id] = t;
}
fs.writeFileSync(termsFile, JSON.stringify(out, null, 1) + '\n');
const withAr = Object.values(out).filter((t) => t.nameAr).length;
const withLa = Object.values(out).filter((t) => t.nameLatin).length;
console.log(`${source.structures.length} structures: ${found.size} matched on Wikidata, ${withAr} Arabic, ${withLa} Latin`);
