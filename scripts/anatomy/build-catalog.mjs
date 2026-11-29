// Resolve body-catalog.mjs into lib/labs/anatomy/data/body.source.json.
//
// Each catalog name is looked up, by exact English name, in the BodyParts3D 4.0 parts lists
// (concept id + English name, CC BY 4.0). Only names and ids are used: no meshes.
// Concepts missing from those lists are looked up on Wikidata (CC0) by English label and must
// carry an FMA id (P1402). A name that resolves nowhere stops the build: nothing is guessed.
//
// Left/right structures use the dataset's own sided concept when it exists ("right femur" →
// FMA24474). When it does not, the id is the generic concept plus "-R"/"-L" and the English
// name is composed ("right deltoid"); those are flagged nameSource: "derived".
//
// Usage: node build-catalog.mjs --lists <dir with isa_parts_list_e.txt and partof_parts_list_e.txt>

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import entries from './body-catalog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.resolve(here, '..', '..', 'lib', 'labs', 'anatomy', 'data', 'body.source.json');
const flag = process.argv.indexOf('--lists');
const listsDir = flag > -1 ? process.argv[flag + 1] : undefined;
if (!listsDir || !fs.existsSync(listsDir)) throw new Error('Pass --lists <dir>');

const byName = new Map();
for (const f of ['isa_parts_list_e.txt', 'partof_parts_list_e.txt']) {
  for (const line of fs.readFileSync(path.join(listsDir, f), 'utf8').split(/\r?\n/).slice(1)) {
    const [id, , name] = line.split('\t');
    if (id && name && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { id, name });
  }
}

async function wikidataByLabel(labels) {
  const sparql = `SELECT ?label ?fma ?item ?en WHERE {
    VALUES ?label { ${labels.map((l) => `"${l}"@en`).join(' ')} }
    ?item rdfs:label ?label ; wdt:P1402 ?fma .
    OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
  }`;
  const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`, {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'seft-anatomy-pipeline/1.0 (educational, open source)' },
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  const out = new Map();
  for (const b of (await res.json()).results.bindings) {
    const list = out.get(b.label.value) ?? [];
    list.push({ id: `FMA${b.fma.value}`, name: b.en?.value ?? b.label.value, wikidata: b.item.value.split('/').pop() });
    out.set(b.label.value, list);
  }
  return out;
}

// Concepts the parts lists don't have.
const needWd = entries.filter((e) => !byName.has(e.en));
const missingNoWd = needWd.filter((e) => !e.wd);
if (missingNoWd.length) throw new Error(`Not in parts lists and no wd label: ${missingNoWd.map((e) => e.en).join(', ')}`);
const wd = needWd.length ? await wikidataByLabel(needWd.map((e) => e.wd)) : new Map();

const generic = new Map(); // key -> { id, name, idSource }
const problems = [];
for (const e of entries) {
  const hit = byName.get(e.en);
  if (hit) {
    generic.set(e.key, { id: hit.id, name: hit.name, idSource: 'BodyParts3D 4.0 parts list' });
    continue;
  }
  const hits = wd.get(e.wd) ?? [];
  const ids = [...new Set(hits.map((h) => h.id))];
  if (ids.length !== 1) {
    problems.push(`${e.key}: Wikidata "${e.wd}" gave ${ids.length ? ids.join(', ') : 'no FMA id'}`);
    continue;
  }
  generic.set(e.key, { id: ids[0], name: e.en, idSource: `Wikidata ${hits[0].wikidata}` });
}
if (problems.length) throw new Error(`Unresolved:\n${problems.join('\n')}`);

const structures = [];
for (const e of entries) {
  const g = generic.get(e.key);
  const parentId = e.parent ? generic.get(e.parent).id : null;
  if (!e.sided) {
    structures.push({ key: e.key, id: g.id, nameEn: g.name, system: e.system, parentId, side: null, mesh: !e.group, idSource: g.idSource, nameSource: 'source' });
    continue;
  }
  structures.push({ key: e.key, id: g.id, nameEn: g.name, system: e.system, parentId, side: null, mesh: false, idSource: g.idSource, nameSource: 'source' });
  for (const [suffix, side] of [['R', 'right'], ['L', 'left']]) {
    const own = byName.get(`${side} ${e.en}`);
    structures.push(
      own
        ? { key: `${e.key}.${suffix}`, id: own.id, nameEn: own.name, system: e.system, parentId: g.id, side, mesh: true, idSource: 'BodyParts3D 4.0 parts list', nameSource: 'source' }
        : { key: `${e.key}.${suffix}`, id: `${g.id}-${suffix}`, nameEn: `${side} ${g.name}`, system: e.system, parentId: g.id, side, mesh: true, idSource: `${g.idSource} + side`, nameSource: 'derived' }
    );
  }
}

const ids = new Set();
for (const s of structures) {
  if (ids.has(s.id)) throw new Error(`Duplicate id ${s.id} (${s.key})`);
  ids.add(s.id);
}

fs.writeFileSync(
  outFile,
  JSON.stringify(
    {
      source: {
        names: 'BodyParts3D 4.0 parts lists (DBCLS, CC BY 4.0) and Wikidata (CC0)',
        geometry: 'Generated in code by SEFT Lab (lib/labs/anatomy/procedural). No external meshes.',
        license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      },
      structures,
    },
    null,
    1
  ) + '\n'
);
const meshes = structures.filter((s) => s.mesh).length;
const derived = structures.filter((s) => s.nameSource === 'derived').length;
console.log(`${structures.length} concepts, ${meshes} meshes, ${derived} derived left/right names, ${needWd.length} ids from Wikidata`);
