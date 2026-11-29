// Small geometry toolkit for the procedural body. Every shape is generated from numbers on the
// user's device: there are no mesh files. Units are metres, Y up, feet at y = 0, the body faces +Z,
// and the patient's right side is at negative X (as seen from the front).
//
// All builders return indexed BufferGeometry with `position` and `normal` only, so they merge cleanly.

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = readonly [number, number, number];

const vec = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

/** Collects triangles and flips any whose normal points against the given outward hint. */
class Builder {
  pos: number[] = [];
  idx: number[] = [];
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private c = new THREE.Vector3();

  add(p: THREE.Vector3): number {
    this.pos.push(p.x, p.y, p.z);
    return this.pos.length / 3 - 1;
  }

  private at(i: number, out: THREE.Vector3) {
    return out.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
  }

  tri(i0: number, i1: number, i2: number, outward: THREE.Vector3) {
    this.at(i0, this.a);
    this.at(i1, this.b).sub(this.a);
    this.at(i2, this.c).sub(this.a);
    const n = this.b.cross(this.c);
    if (n.dot(outward) < 0) this.idx.push(i0, i2, i1);
    else this.idx.push(i0, i1, i2);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/** Keep only position + normal and make sure the geometry is indexed. */
function clean(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  if (!g.index) {
    const n = g.getAttribute('position').count;
    g.setIndex([...Array(n).keys()]);
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  return g;
}

export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const list = parts.map(clean);
  if (list.length === 1) return list[0];
  const out = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  if (!out) throw new Error('merge failed');
  return out;
}

export interface EllipsoidOptions {
  /** Rotation in radians (XYZ order). */
  rot?: V3;
  /** 1 = ellipsoid; < 1 squarer (superellipsoid), useful for vertebral bodies and carpal bones. */
  square?: number;
  /** Change the unit-sphere point before scaling; p is mutable. */
  deform?: (p: THREE.Vector3) => void;
  seg?: [number, number];
}

export function ellipsoid(center: V3, radii: V3, o: EllipsoidOptions = {}): THREE.BufferGeometry {
  const [w, h] = o.seg ?? [20, 14];
  const g = new THREE.SphereGeometry(1, w, h);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const merged = mergeVertices(g); // close the seam so normals are smooth
  g.dispose();
  const pos = merged.getAttribute('position') as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const e = o.square ?? 1;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0])));
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (e !== 1) p.set(Math.sign(p.x) * Math.abs(p.x) ** e, Math.sign(p.y) * Math.abs(p.y) ** e, Math.sign(p.z) * Math.abs(p.z) ** e);
    o.deform?.(p);
    p.set(p.x * radii[0], p.y * radii[1], p.z * radii[2]).applyQuaternion(q);
    pos.setXYZ(i, p.x + center[0], p.y + center[1], p.z + center[2]);
  }
  merged.computeVertexNormals();
  return merged;
}

export interface TubeOptions {
  /** Radius along the tube, t in 0..1. */
  radius: number | ((t: number) => number);
  closed?: boolean;
  segments?: number;
  radial?: number;
  /** Squash the cross-section along this world direction (scale < 1 = flatter). */
  flat?: { dir: V3 | ((p: THREE.Vector3) => THREE.Vector3); scale: number };
}

/** A tube along a smooth curve through the points, with capped ends. */
export function tube(points: V3[], o: TubeOptions): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(vec), !!o.closed, 'centripetal');
  const segs = o.segments ?? Math.max(8, Math.round(curve.getLength() / 0.01));
  const radial = o.radial ?? 10;
  const frames = curve.computeFrenetFrames(segs, !!o.closed);
  const rOf = typeof o.radius === 'number' ? () => o.radius as number : o.radius;
  const b = new Builder();
  const rings: number[][] = [];
  const centers: THREE.Vector3[] = [];
  const off = new THREE.Vector3();
  const rings_n = o.closed ? segs : segs + 1;
  for (let i = 0; i < rings_n; i++) {
    const t = i / segs;
    const c = curve.getPointAt(t);
    centers.push(c);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = rOf(t);
    const fdir = o.flat ? (typeof o.flat.dir === 'function' ? o.flat.dir(c) : vec(o.flat.dir)).normalize() : null;
    const ring: number[] = [];
    for (let j = 0; j < radial; j++) {
      const ang = (j / radial) * Math.PI * 2;
      off.copy(N).multiplyScalar(Math.cos(ang) * r).addScaledVector(B, Math.sin(ang) * r);
      if (fdir && o.flat) off.addScaledVector(fdir, off.dot(fdir) * (o.flat.scale - 1));
      ring.push(b.add(c.clone().add(off)));
    }
    rings.push(ring);
  }
  const out = new THREE.Vector3();
  const quad = (ra: number[], rb: number[], ca: THREE.Vector3) => {
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial;
      const pa = new THREE.Vector3(b.pos[ra[j] * 3], b.pos[ra[j] * 3 + 1], b.pos[ra[j] * 3 + 2]);
      out.copy(pa).sub(ca);
      b.tri(ra[j], rb[j], rb[j2], out);
      b.tri(ra[j], rb[j2], ra[j2], out);
    }
  };
  for (let i = 0; i < rings.length - 1; i++) quad(rings[i], rings[i + 1], centers[i]);
  if (o.closed) quad(rings[rings.length - 1], rings[0], centers[centers.length - 1]);
  else {
    for (const [ring, c, sign] of [
      [rings[0], centers[0], -1],
      [rings[rings.length - 1], centers[centers.length - 1], 1],
    ] as const) {
      const tan = curve.getTangentAt(sign < 0 ? 0 : 1).multiplyScalar(sign);
      const ci = b.add(c);
      for (let j = 0; j < radial; j++) b.tri(ci, ring[j], ring[(j + 1) % radial], tan);
    }
  }
  return b.geometry();
}

/** Muscle belly profile: thin tendon ends, full in the middle. */
export const belly = (r: number, tendon = 0.25) => (t: number) => r * (tendon + (1 - tendon) * Math.sin(Math.PI * t) ** 0.8);
/** Linear taper from r0 to r1. */
export const taper = (r0: number, r1: number) => (t: number) => r0 + (r1 - r0) * t;

/**
 * A thin closed slab over a parametric surface. `surface(u, v, depth)` returns the point for
 * u, v in 0..1 at depth 0 (outer face) or 1 (inner face). Used for skull bones, flat muscles,
 * the scapula, the diaphragm and the ilium.
 */
export function shell(surface: (u: number, v: number, depth: 0 | 1) => THREE.Vector3, nu = 16, nv = 12): THREE.BufferGeometry {
  const b = new Builder();
  const grid = (depth: 0 | 1) => {
    const ids: number[][] = [];
    for (let i = 0; i <= nu; i++) {
      const row: number[] = [];
      for (let j = 0; j <= nv; j++) row.push(b.add(surface(i / nu, j / nv, depth)));
      ids.push(row);
    }
    return ids;
  };
  const outer = grid(0);
  const inner = grid(1);
  const P = (i: number) => new THREE.Vector3(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
  const hint = new THREE.Vector3();
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      for (const [g, other] of [
        [outer, inner],
        [inner, outer],
      ] as const) {
        hint.copy(P(g[i][j])).sub(P(other[i][j]));
        if (hint.lengthSq() === 0) continue;
        b.tri(g[i][j], g[i + 1][j], g[i + 1][j + 1], hint);
        b.tri(g[i][j], g[i + 1][j + 1], g[i][j + 1], hint);
      }
    }
  }
  // Side walls, pointing away from the middle of the patch.
  const mid = P(outer[nu >> 1][nv >> 1]).add(P(inner[nu >> 1][nv >> 1])).multiplyScalar(0.5);
  const edge: [number, number][] = [];
  for (let i = 0; i < nu; i++) edge.push([i, 0]);
  for (let j = 0; j < nv; j++) edge.push([nu, j]);
  for (let i = nu; i > 0; i--) edge.push([i, nv]);
  for (let j = nv; j > 0; j--) edge.push([0, j]);
  for (let k = 0; k < edge.length; k++) {
    const [i0, j0] = edge[k];
    const [i1, j1] = edge[(k + 1) % edge.length];
    const a = outer[i0][j0];
    const c = outer[i1][j1];
    const d = inner[i1][j1];
    const e = inner[i0][j0];
    hint.copy(P(a)).sub(mid);
    b.tri(a, c, d, hint);
    b.tri(a, d, e, hint);
  }
  return b.geometry();
}

/** Bilinear blend of four corners: c00 at (0,0), c10 at (1,0), c11 at (1,1), c01 at (0,1). */
export function bilerp(c00: readonly [number, number], c10: readonly [number, number], c11: readonly [number, number], c01: readonly [number, number], u: number, v: number): [number, number] {
  const x = (1 - u) * (1 - v) * c00[0] + u * (1 - v) * c10[0] + u * v * c11[0] + (1 - u) * v * c01[0];
  const y = (1 - u) * (1 - v) * c00[1] + u * (1 - v) * c10[1] + u * v * c11[1] + (1 - u) * v * c01[1];
  return [x, y];
}

/**
 * Point on an ellipsoid by azimuth `a` (0 = front, +π/2 = patient's right, π = back) and polar
 * angle `p` (0 = top, π = bottom). `k` scales the radii (1 = surface).
 */
export function onEllipsoid(center: V3, radii: V3, a: number, p: number, k = 1): THREE.Vector3 {
  return new THREE.Vector3(
    center[0] - Math.sin(a) * Math.sin(p) * radii[0] * k,
    center[1] + Math.cos(p) * radii[1] * k,
    center[2] + Math.cos(a) * Math.sin(p) * radii[2] * k
  );
}

/** A slab cut from an ellipsoid between azimuth and polar ranges. */
export function ellipsoidPatch(center: V3, radii: V3, aRange: readonly [number, number], pRange: readonly [number, number], thickness: number, k = 1): THREE.BufferGeometry {
  const avg = (radii[0] + radii[1] + radii[2]) / 3;
  const kin = k - thickness / avg;
  const nu = Math.max(6, Math.round(Math.abs(aRange[1] - aRange[0]) * 8));
  const nv = Math.max(4, Math.round(Math.abs(pRange[1] - pRange[0]) * 8));
  return shell(
    (u, v, d) => onEllipsoid(center, radii, aRange[0] + (aRange[1] - aRange[0]) * u, pRange[0] + (pRange[1] - pRange[0]) * v, d ? kin : k),
    nu,
    nv
  );
}

/** Linear interpolation in a table of [y, value] rows sorted by y. */
export function interp(table: readonly (readonly [number, number])[], y: number): number {
  if (y <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (y <= table[i][0]) {
      const [y0, v0] = table[i - 1];
      const [y1, v1] = table[i];
      return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
    }
  }
  return table[table.length - 1][1];
}

/** A closed surface through horizontal ellipses (y, rx, rz, cz), capped at both ends. Used for the trunk skin. */
export function ellipticLoft(rings: readonly { y: number; rx: number; rz: number; cz: number }[], radial = 28): THREE.BufferGeometry {
  const b = new Builder();
  const ids: number[][] = [];
  for (const r of rings) {
    const row: number[] = [];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      row.push(b.add(new THREE.Vector3(Math.sin(a) * r.rx, r.y, r.cz + Math.cos(a) * r.rz)));
    }
    ids.push(row);
  }
  const P = (i: number) => new THREE.Vector3(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
  for (let i = 0; i < rings.length - 1; i++) {
    const axis = new THREE.Vector3(0, (rings[i].y + rings[i + 1].y) / 2, (rings[i].cz + rings[i + 1].cz) / 2);
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial;
      const out = P(ids[i][j]).sub(axis).setY(0);
      b.tri(ids[i][j], ids[i + 1][j], ids[i + 1][j2], out);
      b.tri(ids[i][j], ids[i + 1][j2], ids[i][j2], out);
    }
  }
  for (const [k, dir] of [
    [0, -1],
    [rings.length - 1, 1],
  ] as const) {
    const c = b.add(new THREE.Vector3(0, rings[k].y, rings[k].cz));
    for (let j = 0; j < radial; j++) b.tri(c, ids[k][j], ids[k][(j + 1) % radial], new THREE.Vector3(0, dir, 0));
  }
  return b.geometry();
}
