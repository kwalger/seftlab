import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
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
import { buildSystemGeometry } from './procedural';
import { recipeFor } from './procedural/recipes';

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

test('ids are FMA concepts; side suffixes only on derived left/right names', () => {
  for (const s of ANATOMY_STRUCTURES) {
    assert.match(s.id, /^FMA[0-9]+(-[RL])?$/, s.id);
    const suffixed = /-[RL]$/.test(s.id);
    assert.equal(suffixed, s.source.nameDerived, `${s.id}: suffix and nameDerived disagree`);
    if (suffixed) {
      assert.equal(s.side, s.id.endsWith('-R') ? 'right' : 'left');
      assert.equal(s.parentId, s.id.slice(0, -2), `${s.id}: parent must be its generic concept`);
      assert.ok(!s.source.wikidata || s.arSource !== 'wikidata', `${s.id}: derived id cannot carry a Wikidata term`);
    }
  }
});

test('mesh names are unique and equal the structure id', () => {
  const meshes = ANATOMY_STRUCTURES.filter((s) => s.meshName);
  assert.equal(new Set(meshes.map((s) => s.meshName)).size, meshes.length);
  for (const s of meshes) assert.equal(s.meshName, s.id);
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

test('every mesh has a geometry recipe and no system is left empty', () => {
  for (const s of ANATOMY_STRUCTURES.filter((x) => x.meshName)) assert.ok(recipeFor(s.key), `${s.key} has no recipe`);
  for (const sys of ANATOMY_SYSTEMS) {
    const count = ANATOMY_STRUCTURES.filter((s) => s.system === sys.id && s.meshName).length;
    assert.equal(count > 0, sys.available, `${sys.id}: available=${sys.available} but ${count} meshes`);
  }
});

test('procedural geometry is finite, inside the body, light, and on the correct side', () => {
  let triangles = 0;
  const box = new THREE.Box3();
  for (const sys of ANATOMY_SYSTEMS.filter((s) => s.available)) {
    const built = buildSystemGeometry(sys.id);
    assert.equal(built.length, ANATOMY_STRUCTURES.filter((s) => s.system === sys.id && s.meshName).length);
    for (const m of built) {
      const pos = m.geometry.getAttribute('position').array as Float32Array;
      assert.ok(pos.length > 0, `${m.name} is empty`);
      assert.ok(pos.every(Number.isFinite), `${m.name} has NaN vertices`);
      box.setFromBufferAttribute(m.geometry.getAttribute('position') as never);
      assert.ok(box.min.y > -0.01 && box.max.y < 1.77, `${m.name} outside 0–1.77 m in height`);
      assert.ok(box.min.x > -0.36 && box.max.x < 0.36, `${m.name} outside the width range`);
      assert.ok(box.min.z > -0.2 && box.max.z < 0.22, `${m.name} outside the depth range`);
      const s = STRUCTURE_BY_ID.get(m.name)!;
      const cx = (box.min.x + box.max.x) / 2;
      // The patient's right is at negative X (as seen from the front).
      if (s.side === 'right') assert.ok(cx < 0.012, `${m.name} (right) is on the left side: x=${cx.toFixed(3)}`);
      if (s.side === 'left') assert.ok(cx > -0.012, `${m.name} (left) is on the right side: x=${cx.toFixed(3)}`);
      triangles += m.geometry.index!.count / 3;
      m.geometry.dispose();
    }
  }
  assert.ok(triangles < 250_000, `whole body has ${triangles} triangles`);
});

test('no downloaded mesh files are shipped', () => {
  assert.ok(!fs.existsSync(path.join(process.cwd(), 'public', 'anatomy')), 'public/anatomy should not exist');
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
  for (const sys of ANATOMY_SYSTEMS.filter((s) => s.available)) {
    const inSys = ANATOMY_STRUCTURES.filter((s) => s.system === sys.id);
    const roots = inSys.filter((s) => s.parentId === null);
    assert.ok(roots.length >= 1, `${sys.id} has no root`);
    const reached = roots.flatMap((r) => meshDescendants(r.id).map((m) => m.id));
    assert.equal(new Set(reached).size, reached.length, `${sys.id}: a mesh sits under two roots`);
    assert.equal(reached.length, inSys.filter((s) => s.meshName).length, `${sys.id}: orphan meshes`);
    for (const s of inSys) if (s.parentId) assert.equal(STRUCTURE_BY_ID.get(s.parentId)!.system, sys.id);
  }
});
