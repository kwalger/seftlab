import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSystemGeometry, buildSystemGeometryAsync } from './procedural';

const componentsDir = path.resolve(__dirname, '../../../components/labs/anatomy');

test('three.js stays out of the first load: nothing imports values from anatomy-viewer', () => {
  for (const file of fs.readdirSync(componentsDir)) {
    if (!/\.tsx?$/.test(file) || file === 'anatomy-viewer.tsx') continue;
    const src = fs.readFileSync(path.join(componentsDir, file), 'utf8');
    for (const m of src.matchAll(/^import\s+(type\s+)?[^;]*?from\s+['"]\.\/anatomy-viewer['"]/gm)) {
      assert.ok(m[1], `${file} imports a value from anatomy-viewer; move it to viewer-types.ts`);
    }
    for (const m of src.matchAll(/^import\s+(type\s+)?[^;]*?from\s+['"](three|@react-three\/[^'"]+)['"]/gm)) {
      assert.ok(m[1], `${file} imports ${m[2]} as a value; only anatomy-viewer.tsx (loaded lazily) may`);
    }
  }
});

test('sliced build gives the same meshes as the one-go build, and can be aborted', async () => {
  const sync = buildSystemGeometry('digestive');
  const sliced = await buildSystemGeometryAsync('digestive', { budgetMs: 1 });
  assert.ok(sliced);
  assert.deepEqual(
    sliced.map((m) => [m.name, m.color, m.geometry.getAttribute('position').count]),
    sync.map((m) => [m.name, m.color, m.geometry.getAttribute('position').count])
  );
  const ctrl = new AbortController();
  const pending = buildSystemGeometryAsync('skeleton', { budgetMs: 1, signal: ctrl.signal });
  ctrl.abort();
  assert.equal(await pending, null);
});
