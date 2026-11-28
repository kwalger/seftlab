// Offline asset pipeline for the SEFT Lab anatomy lab.
//
// Reads the BodyParts3D 4.0 release (DBCLS, CC BY 4.0):
//   - the IS-A tree tables (isa_inclusion_relation_list.txt, isa_element_parts.txt, isa_parts_list_e.txt)
//   - the PART-OF OBJ archive (partof_BP3D_4.0_obj_99.zip, extracted)
// and writes, for one body system:
//   - public/anatomy/<system>.glb        desktop mesh (simplified, quantized, meshopt-compressed)
//   - public/anatomy/<system>-lite.glb   mobile mesh (stronger simplification)
//   - lib/labs/anatomy/data/<system>.source.json   names + hierarchy exactly as in the dataset
//
// Usage (from scripts/anatomy, after `npm install`):
//   node build-bp3d.mjs --system skeleton --lists <dir with txt tables> --obj <dir with FJ*.obj>
//
// Nothing here is invented: every name, id and parent link is copied from the source tables
// or from the OBJ file headers. See README in lib/labs/anatomy for the full workflow.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, quantize, simplify, weld, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

// Which dataset subtrees feed each system: [tree, root concept id]. Add an entry to bring in a new system.
// Files already used by a system built earlier (its <system>.source.json) are skipped, so a mesh
// never belongs to two systems. Build order: skeleton, cardiovascular, muscles.
const SYSTEMS = {
  skeleton: {
    roots: [['isa', 'FMA5018' /* bone organ */]],
    color: [0.93, 0.89, 0.8],
    desktopRatio: 0.5, desktopError: 0.002, liteRatio: 0.15, liteError: 0.01,
  },
  cardiovascular: {
    roots: [
      ['partof', 'FMA7088' /* heart */],
      ['isa', 'FMA50720' /* artery */],
      ['isa', 'FMA50723' /* vein */],
    ],
    color: [0.7, 0.15, 0.2],
    desktopRatio: 0.3, desktopError: 0.006, liteRatio: 0.1, liteError: 0.03,
  },
  muscles: {
    roots: [['isa', 'FMA5022' /* muscle organ */]],
    color: [0.76, 0.34, 0.29],
    desktopRatio: 0.25, desktopError: 0.01, liteRatio: 0.06, liteError: 0.06,
  },
};

// Fixed whole-body placement (metres, Y up) so every system lines up with the others.
// BodyParts3D is in millimetres, Z up, anterior = -Y.
const MM_TO_M = 0.001;
const BODY_OFFSET = { x: 0, y: 0, z: 0 }; // filled from the skeleton bounds on first run, then frozen
const OFFSET_FILE = path.join(here, 'body-offset.json');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}

const systemKey = arg('system', 'skeleton');
const listsDir = arg('lists');
// One or more extracted OBJ folders, comma-separated (e.g. the PART-OF and IS-A archives).
const objDirs = (arg('obj') || '').split(',').filter(Boolean);
const outGlbDir = arg('out', path.join(repoRoot, 'public', 'anatomy'));
const outDataDir = path.join(repoRoot, 'lib', 'labs', 'anatomy', 'data');
const system = SYSTEMS[systemKey];
if (!system || !listsDir || objDirs.length === 0) {
  console.error('Usage: node build-bp3d.mjs --system skeleton --lists <dir> --obj <dir>[,<dir>]');
  process.exit(1);
}

const table = (file) =>
  fs
    .readFileSync(path.join(listsDir, file), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split('\t'));

// ---- Trees -----------------------------------------------------------------
function loadTree(prefix) {
  const names = new Map(table(`${prefix}_parts_list_e.txt`).map((r) => [r[0], r[2]]));
  const parents = new Map();
  const children = new Map();
  for (const [p, , c] of table(`${prefix}_inclusion_relation_list.txt`)) {
    if (!children.has(p)) children.set(p, []);
    children.get(p).push(c);
    if (!parents.has(c)) parents.set(c, []);
    parents.get(c).push(p);
  }
  const elements = new Map();
  for (const [c, , f] of table(`${prefix}_element_parts.txt`)) {
    if (!elements.has(c)) elements.set(c, new Set());
    elements.get(c).add(f);
  }
  return { names, parents, children, elements };
}
const TREES = { isa: loadTree('isa'), partof: loadTree('partof') };
const TREE_LABEL = { isa: 'BodyParts3D 4.0 IS-A', partof: 'BodyParts3D 4.0 PART-OF' };

const rootIds = new Set(system.roots.map(([, id]) => id));
const inSystem = new Map(); // concept -> tree key (first root that reaches it wins)
for (const [tree, root] of system.roots) {
  for (const stack = [root]; stack.length; ) {
    const n = stack.pop();
    if (inSystem.has(n)) continue;
    inSystem.set(n, tree);
    for (const c of TREES[tree].children.get(n) || []) stack.push(c);
  }
}
const elementsOf = new Map(); // concept -> Set(file), only for concepts in this system
for (const [c, tree] of inSystem) {
  const set = TREES[tree].elements.get(c);
  if (set) elementsOf.set(c, set);
}

// Files and concepts claimed by systems built before this one.
const claimedFiles = new Set();
const claimedConcepts = new Set();
for (const f of fs.existsSync(outDataDir) ? fs.readdirSync(outDataDir) : []) {
  if (!f.endsWith('.source.json') || f === `${systemKey}.source.json`) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(outDataDir, f), 'utf8')).structures) {
    claimedConcepts.add(s.id);
    for (const file of s.sourceFiles) claimedFiles.add(file);
  }
}
const systemFiles = new Set([...elementsOf.values()].flatMap((s) => [...s]).filter((f) => !claimedFiles.has(f)));

// ---- OBJ parsing -----------------------------------------------------------
function readObj(file) {
  const text = fs.readFileSync(file, 'utf8');
  const header = {
    conceptId: text.match(/Concept ID : (\S+)/)?.[1],
    nameEn: text.match(/English name : (.+)/)?.[1]?.trim(),
  };
  const pos = [];
  const nrm = [];
  const idx = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) {
      const [, x, y, z] = line.trim().split(/\s+/).map(Number);
      pos.push(x * MM_TO_M, z * MM_TO_M, -y * MM_TO_M);
    } else if (line.startsWith('vn ')) {
      const [, x, y, z] = line.trim().split(/\s+/).map(Number);
      nrm.push(x, z, -y);
    } else if (line.startsWith('f ')) {
      const parts = line.trim().split(/\s+/).slice(1);
      const vs = parts.map((p) => {
        const [v, , n] = p.split('/');
        if (n && n !== v) throw new Error(`${file}: vertex/normal index mismatch`);
        return Number(v) - 1;
      });
      for (let i = 1; i + 1 < vs.length; i++) idx.push(vs[0], vs[i], vs[i + 1]);
    }
  }
  if (nrm.length !== pos.length) throw new Error(`${file}: normal count differs from vertex count`);
  return { header, pos, nrm, idx };
}

// Group files by the concept named in their own header (the most specific structure).
const meshConcepts = new Map(); // conceptId -> { nameEn, files[], pos[], nrm[], idx[] }
const missing = [];
const noConcept = [];
for (const fj of [...systemFiles].sort()) {
  const p = objDirs.map((d) => path.join(d, `${fj}.obj`)).find((f) => fs.existsSync(f));
  if (!p) {
    missing.push(fj);
    continue;
  }
  const { header, pos, nrm, idx } = readObj(p);
  const id = header.conceptId;
  if (!id) {
    noConcept.push(fj); // no concept id in the header: cannot be named, so it is left out
    continue;
  }
  if (claimedConcepts.has(id)) continue; // already drawn by an earlier system
  if (!meshConcepts.has(id)) meshConcepts.set(id, { nameEn: header.nameEn, files: [], pos: [], nrm: [], idx: [] });
  const m = meshConcepts.get(id);
  const base = m.pos.length / 3;
  m.files.push(fj);
  // Plain loops: spreading a large mesh into push() overflows the call stack.
  for (const v of pos) m.pos.push(v);
  for (const v of nrm) m.nrm.push(v);
  for (const i of idx) m.idx.push(i + base);
}

// ---- Placement -------------------------------------------------------------
let offset = BODY_OFFSET;
if (fs.existsSync(OFFSET_FILE)) {
  offset = JSON.parse(fs.readFileSync(OFFSET_FILE, 'utf8'));
} else {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const m of meshConcepts.values())
    for (let i = 0; i < m.pos.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], m.pos[i + k]);
        max[k] = Math.max(max[k], m.pos[i + k]);
      }
  offset = { x: -(min[0] + max[0]) / 2, y: -min[1], z: -(min[2] + max[2]) / 2 };
  fs.writeFileSync(OFFSET_FILE, JSON.stringify(offset, null, 2) + '\n');
  console.log('Froze body offset from this system:', offset);
}

// ---- Hierarchy -------------------------------------------------------------
// Parent of a concept: its own parent in the tree that brought it into the system, if that
// parent is in the system too; otherwise the most specific system concept whose element list
// contains all of its files.
function parentOf(id) {
  if (rootIds.has(id)) return null;
  const tree = inSystem.get(id);
  if (tree) {
    const direct = (TREES[tree].parents.get(id) || []).filter((p) => inSystem.get(p) === tree);
    if (direct.length) return direct.sort()[0];
  }
  const files = meshConcepts.get(id)?.files || [];
  if (files.length === 0) return null;
  let best = null;
  let bestSize = Infinity;
  for (const [c, set] of elementsOf) {
    if (c === id) continue;
    if (files.every((f) => set.has(f)) && set.size < bestSize) (best = c), (bestSize = set.size);
  }
  return best;
}

const records = new Map();
function addRecord(id) {
  if (records.has(id) || !id) return;
  const mesh = meshConcepts.get(id);
  const parentId = parentOf(id);
  const tree = inSystem.get(id) || 'isa';
  records.set(id, {
    id,
    meshName: mesh ? id : null,
    sourceFiles: mesh ? mesh.files : [],
    nameEn: mesh?.nameEn || TREES[tree].names.get(id) || TREES.isa.names.get(id) || TREES.partof.names.get(id) || id,
    parentId,
    sourceTree: TREE_LABEL[tree],
  });
  if (parentId) addRecord(parentId);
}
for (const id of meshConcepts.keys()) addRecord(id);

// ---- glTF ------------------------------------------------------------------
/** Area-weighted smooth vertex normals on indexed primitives (keeps the index buffer intact). */
function smoothNormals() {
  return (doc) => {
    for (const mesh of doc.getRoot().listMeshes())
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION').getArray();
        const idx = prim.getIndices().getArray();
        const n = new Float32Array(pos.length);
        for (let i = 0; i < idx.length; i += 3) {
          const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
          const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
          const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          for (const k of [a, b, c]) (n[k] += nx), (n[k + 1] += ny), (n[k + 2] += nz);
        }
        for (let i = 0; i < n.length; i += 3) {
          const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
          (n[i] /= len), (n[i + 1] /= len), (n[i + 2] /= len);
        }
        const buffer = doc.getRoot().listBuffers()[0];
        prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(n).setBuffer(buffer));
      }
  };
}

async function writeGlb(ratio, error, file) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const material = doc.createMaterial(systemKey).setBaseColorFactor([...system.color, 1]).setRoughnessFactor(0.7);
  const scene = doc.createScene(systemKey);
  for (const [id, m] of meshConcepts) {
    const pos = Float32Array.from(m.pos, (v, i) => v + [offset.x, offset.y, offset.z][i % 3]);
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(m.idx)).setBuffer(buffer))
      .setMaterial(material);
    const mesh = doc.createMesh(id).addPrimitive(prim);
    scene.addChild(doc.createNode(id).setMesh(mesh));
  }
  doc.getRoot().getAsset().copyright =
    'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Modified (simplified, re-oriented, compressed) by SEFT Lab.';
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(
    dedup(),
    // Source normals split vertices that share a position, which blocks the simplifier.
    // Weld on position only, simplify, then rebuild smooth normals.
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio, error }),
    smoothNormals(),
    prune(),
    quantize({ quantizePosition: 14, quantizeNormal: 8 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' })
  );
  const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await io.write(file, doc);
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) tris += (p.getIndices()?.getCount() || 0) / 3;
  console.log(`${path.relative(repoRoot, file)}: ${(fs.statSync(file).size / 1e6).toFixed(2)} MB, ${Math.round(tris)} triangles`);
}

await writeGlb(system.desktopRatio, system.desktopError, path.join(outGlbDir, `${systemKey}.glb`));
await writeGlb(system.liteRatio, system.liteError, path.join(outGlbDir, `${systemKey}-lite.glb`));

const out = {
  system: systemKey,
  source: {
    dataset: 'BodyParts3D 4.0',
    licensor: 'The Database Center for Life Science (DBCLS)',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    datasetUrl: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
    roots: system.roots.map(([tree, id]) => `${tree}:${id}`),
    missingFiles: missing,
    filesWithoutConceptId: noConcept,
  },
  structures: [...records.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
};
fs.mkdirSync(outDataDir, { recursive: true });
fs.writeFileSync(path.join(outDataDir, `${systemKey}.source.json`), JSON.stringify(out, null, 1) + '\n');
console.log(`${records.size} structures (${meshConcepts.size} with meshes), ${missing.length} files missing from the archive, ${noConcept.length} without a concept id`);
