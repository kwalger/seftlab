import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANATOMY_STRUCTURES,
  ANATOMY_SYSTEMS,
  STRUCTURE_BY_ID,
  cleanArabicLabel,
  counterpartOf,
  deriveSidedArabic,
  meshDescendants,
} from './structures';
import { normalizeArabic, searchStructures } from './search';

const systemIds = new Set(ANATOMY_SYSTEMS.map((s) => s.id));

test('structure ids are unique', () => {
  const ids = ANATOMY_STRUCTURES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every parent exists and there are no cycles', () => {
  for (const s of ANATOMY_STRUCTURES) {
    if (s.parentId) assert.ok(STRUCTURE_BY_ID.has(s.parentId), `${s.id} has missing parent ${s.parentId}`);
    const seen = new Set<string>();
    let cur: string | null = s.id;
    while (cur) {
      assert.ok(!seen.has(cur), `cycle at ${s.id}`);
      seen.add(cur);
      cur = STRUCTURE_BY_ID.get(cur)?.parentId ?? null;
    }
  }
});

test('every structure belongs to a known system', () => {
  for (const s of ANATOMY_STRUCTURES) assert.ok(systemIds.has(s.system), `${s.id}: ${s.system}`);
});

test('mesh names are unique and come from the source data', () => {
  const meshes = ANATOMY_STRUCTURES.filter((s) => s.meshName);
  assert.equal(new Set(meshes.map((s) => s.meshName)).size, meshes.length);
  for (const s of meshes) assert.ok(s.sourceFiles.length > 0, `${s.id} has a mesh but no source files`);
});

test('every Arabic term is review-tracked and sourced', () => {
  for (const s of ANATOMY_STRUCTURES) {
    if (s.nameAr) assert.ok(s.arSource, `${s.id} Arabic name without source`);
    if (s.arSource === 'derived') assert.equal(s.reviewStatus, 'needs_expert_review');
  }
});

test('every structure carries license info', () => {
  for (const s of ANATOMY_STRUCTURES) {
    assert.equal(s.source.license, 'CC BY 4.0');
    assert.match(s.source.licenseUrl, /^https:\/\/creativecommons\.org\//);
  }
});

test('available systems point at GLB files that exist', () => {
  for (const sys of ANATOMY_SYSTEMS.filter((s) => s.glb)) {
    for (const url of [sys.glb, sys.glbLite]) {
      assert.ok(url, `${sys.id} missing lite file`);
      assert.ok(fs.existsSync(path.join(process.cwd(), 'public', url!)), `${url} not found`);
    }
  }
});

test('every GLB node maps to a structure, and every mesh structure is in its GLB', () => {
  for (const sys of ANATOMY_SYSTEMS.filter((s) => s.glb)) {
    for (const url of [sys.glb!, sys.glbLite!]) {
      const buf = fs.readFileSync(path.join(process.cwd(), 'public', url));
      const jsonLength = buf.readUInt32LE(12); // GLB header (12 bytes) then the JSON chunk
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8')) as { nodes: { name: string }[] };
      const names = new Set(gltf.nodes.map((n) => n.name));
      const expected = ANATOMY_STRUCTURES.filter((s) => s.system === sys.id && s.meshName).map((s) => s.meshName!);
      for (const n of names) assert.ok(STRUCTURE_BY_ID.get(n)?.system === sys.id, `${url}: node ${n} has no structure`);
      assert.equal(names.size, expected.length, `${url}: node count`);
    }
  }
});

test('Arabic helpers', () => {
  assert.equal(cleanArabicLabel('فك سفلي (إنسان)'), 'فك سفلي');
  assert.equal(deriveSidedArabic('عظم الفخذ', 'left'), 'عظم الفخذ الأيسر');
  assert.equal(deriveSidedArabic('ترقوة', 'right'), 'ترقوة يمنى');
  assert.equal(normalizeArabic('التَّرْقُوَة'), 'الترقوه');
});

test('search finds structures in Arabic and English', () => {
  const en = searchStructures(ANATOMY_STRUCTURES, 'femur');
  assert.ok(en.length > 0);
  assert.match(en[0].structure.nameEn.toLowerCase(), /femur/);

  const withAr = ANATOMY_STRUCTURES.find((s) => s.nameAr && s.meshName)!;
  const ar = searchStructures(ANATOMY_STRUCTURES, withAr.nameAr!);
  assert.equal(ar[0].structure.id, withAr.id);
  assert.deepEqual(searchStructures(ANATOMY_STRUCTURES, '   '), []);
});

test('hierarchy helpers', () => {
  const sided = ANATOMY_STRUCTURES.find((s) => s.side === 'left' && s.meshName && counterpartOf(s));
  assert.ok(sided, 'expected at least one left/right pair');
  assert.equal(counterpartOf(sided!)!.side, 'right');
  // Every mesh is reachable from exactly one root of its own system.
  for (const sys of ANATOMY_SYSTEMS.filter((s) => s.glb)) {
    const inSys = ANATOMY_STRUCTURES.filter((s) => s.system === sys.id);
    const roots = inSys.filter((s) => s.parentId === null);
    assert.ok(roots.length >= 1, `${sys.id} has no root`);
    const reached = roots.flatMap((r) => meshDescendants(r.id).map((m) => m.id));
    assert.equal(new Set(reached).size, reached.length, `${sys.id}: a mesh sits under two roots`);
    assert.equal(reached.length, inSys.filter((s) => s.meshName).length, `${sys.id}: orphan meshes`);
    for (const s of inSys) if (s.parentId) assert.equal(STRUCTURE_BY_ID.get(s.parentId)!.system, sys.id);
  }
});
