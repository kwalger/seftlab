// Geometry recipe for every mesh in data/body.source.json, keyed by the catalog key.
// The shapes are simplified teaching models, not measurements of a real body: proportions follow
// a generic adult of about 1.76 m. Left/right recipes take s = -1 (right, -X) or +1 (left, +X).

import * as THREE from 'three';
import {
  belly,
  bilerp,
  ellipsoid,
  ellipsoidPatch,
  ellipticLoft,
  interp,
  merge,
  onEllipsoid,
  shell,
  taper,
  tube,
  type V3,
} from './geometry';

export type Side = -1 | 1;

export interface Recipe {
  color: string;
  build: (s: Side) => THREE.BufferGeometry;
}

const C = {
  bone: '#E8DFCC',
  muscle: '#B8483F',
  artery: '#C62F2F',
  vein: '#3A5DAE',
  heart: '#A83246',
  lung: '#E9A3AE',
  cartilage: '#D9CBBE',
  liver: '#8E3B2E',
  stomach: '#D98C7A',
  smallBowel: '#E2A48E',
  colon: '#C98C6C',
  gall: '#5E8C3A',
  pancreas: '#E3C27A',
  kidney: '#8C3A30',
  ureter: '#D1AD72',
  bladder: '#D6A55C',
  brain: '#E3B5AE',
  cerebellum: '#D39A92',
  nerve: '#E6C34A',
  tongue: '#D9777A',
  skin: '#D9B49A',
};

// ── Vertebral column ────────────────────────────────────────────────────────

/** Body-centre heights of C1–C7, T1–T12, L1–L5. */
const VERTEBRA_Y = [
  1.615, 1.596, 1.577, 1.558, 1.539, 1.52, 1.5, 1.478, 1.45, 1.422, 1.393, 1.364, 1.335, 1.306, 1.277, 1.247, 1.217, 1.187, 1.157, 1.122,
  1.087, 1.052, 1.017, 0.983,
];
/** Depth of the vertebral bodies (the spinal curves). */
const SPINE_Z: [number, number][] = [
  [0.96, -0.055],
  [0.985, -0.05],
  [1.055, -0.04],
  [1.16, -0.065],
  [1.245, -0.085],
  [1.33, -0.088],
  [1.42, -0.07],
  [1.5, -0.045],
  [1.557, -0.03],
  [1.62, -0.02],
];
const spineZ = (y: number) => interp(SPINE_Z, y);

function vertebraFrame(y: number) {
  const up = new THREE.Vector3(0, 0.01, spineZ(y + 0.005) - spineZ(y - 0.005)).normalize();
  const fwd = new THREE.Vector3(0, 0, 1).addScaledVector(up, -up.z).normalize();
  const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
  const c = new THREE.Vector3(0, y, spineZ(y));
  const at = (x: number, yl: number, z: number): V3 => {
    const p = c.clone().addScaledVector(right, x).addScaledVector(up, yl).addScaledVector(fwd, z);
    return [p.x, p.y, p.z];
  };
  const tilt = Math.atan2(-up.z, up.y);
  return { at, tilt };
}

/** A typical vertebra: body, arch around the canal, spinous and transverse processes. */
function vertebra(index: number): THREE.BufferGeometry {
  const y = VERTEBRA_Y[index];
  const region = index < 7 ? 0 : index < 19 ? 1 : 2;
  const k = region === 0 ? 0.75 + index * 0.03 : region === 1 ? 1 + (index - 7) * 0.035 : 1.45 + (index - 19) * 0.05;
  const { at, tilt } = vertebraFrame(y);
  const bodyR: V3 = [0.012 * k, region === 0 ? 0.006 : 0.0075 * k, 0.0095 * k];
  const canal = 0.0075 + (region === 0 ? 0.001 : 0);
  const back = -bodyR[2] - canal;
  const parts = [
    ellipsoid(at(0, 0, 0), bodyR, { square: 0.55, rot: [tilt, 0, 0], seg: [14, 8] }),
    tube([at(-0.006 * k, 0, -bodyR[2] * 0.8), at(-canal - 0.002, 0, back), at(0, 0, back - canal * 0.9), at(canal + 0.002, 0, back), at(0.006 * k, 0, -bodyR[2] * 0.8)], {
      radius: 0.0028 * k,
      radial: 6,
      segments: 12,
    }),
    // Spinous process: long and sloping in the thoracic region, short and level in the lumbar.
    tube([at(0, 0, back - canal * 0.9), at(0, region === 1 ? -0.018 : -0.004, back - canal - (region === 0 ? 0.012 : 0.02) * k)], {
      radius: taper(0.003 * k, 0.0022 * k),
      radial: 6,
      segments: 4,
    }),
  ];
  for (const sx of [-1, 1]) {
    parts.push(
      tube([at(sx * canal, 0, back + canal * 0.4), at(sx * (canal + (region === 2 ? 0.02 : 0.014) * k), region === 1 ? 0.002 : 0, back + (region === 1 ? -0.002 : 0.004))], {
        radius: taper(0.0026 * k, 0.002 * k),
        radial: 6,
        segments: 4,
      })
    );
  }
  return merge(parts);
}

function atlas(): THREE.BufferGeometry {
  const { at } = vertebraFrame(VERTEBRA_Y[0]);
  const ring: V3[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ring.push(at(Math.sin(a) * 0.022, 0, Math.cos(a) * 0.017 - 0.012));
  }
  return merge([
    tube(ring, { radius: 0.0035, closed: true, radial: 8 }),
    ellipsoid(at(-0.018, 0, -0.004), [0.007, 0.006, 0.009]),
    ellipsoid(at(0.018, 0, -0.004), [0.007, 0.006, 0.009]),
    tube([at(-0.022, 0, -0.008), at(-0.036, 0, -0.01)], { radius: 0.003, radial: 6, segments: 3 }),
    tube([at(0.022, 0, -0.008), at(0.036, 0, -0.01)], { radius: 0.003, radial: 6, segments: 3 }),
  ]);
}

function axisBone(): THREE.BufferGeometry {
  const { at } = vertebraFrame(VERTEBRA_Y[1]);
  return merge([vertebra(1), tube([at(0, 0.004, 0.001), at(0, 0.02, 0.001)], { radius: taper(0.0045, 0.003), radial: 8, segments: 4 })]);
}

function sacrum(): THREE.BufferGeometry {
  return ellipsoid([0, 0.905, -0.075], [0.048, 0.06, 0.016], {
    rot: [0.45, 0, 0],
    seg: [18, 12],
    deform: (p) => {
      const w = 0.35 + 0.65 * ((p.y + 1) / 2); // wide base, narrow apex
      p.x *= w;
      p.z += 0.35 * (1 - p.y * p.y); // concave front
    },
  });
}

function coccyx(): THREE.BufferGeometry {
  return tube(
    [
      [0, 0.85, -0.085],
      [0, 0.832, -0.08],
      [0, 0.818, -0.07],
    ],
    { radius: taper(0.008, 0.003), radial: 8 }
  );
}

// ── Skull ───────────────────────────────────────────────────────────────────

const CRANIUM_C: V3 = [0, 1.67, -0.012];
const CRANIUM_R: V3 = [0.074, 0.09, 0.097];
const SKULL_T = 0.006;
/** Mirror an azimuth range for the patient's left side. */
const sideRange = (a0: number, a1: number, s: Side): [number, number] => (s < 0 ? [a0, a1] : [-a1, -a0]);
const cranial = (a: [number, number], p: [number, number]) => ellipsoidPatch(CRANIUM_C, CRANIUM_R, a, p, SKULL_T);

function mandible(): THREE.BufferGeometry {
  const pts: V3[] = [
    [-0.058, 1.618, -0.004],
    [-0.054, 1.585, -0.006],
    [-0.05, 1.552, 0.0],
    [-0.038, 1.536, 0.042],
    [-0.016, 1.527, 0.07],
    [0, 1.524, 0.077],
    [0.016, 1.527, 0.07],
    [0.038, 1.536, 0.042],
    [0.05, 1.552, 0.0],
    [0.054, 1.585, -0.006],
    [0.058, 1.618, -0.004],
  ];
  return merge([
    tube(pts, { radius: 0.0075, radial: 10, flat: { dir: [0, 0, 1], scale: 0.7 } }),
    ellipsoid([0, 1.532, 0.074], [0.016, 0.011, 0.007]),
  ]);
}

// ── Rib cage ────────────────────────────────────────────────────────────────

const RIB_W = [0.065, 0.092, 0.108, 0.118, 0.126, 0.131, 0.135, 0.136, 0.134, 0.129, 0.122, 0.104];
const sternumZ = (y: number) => 0.065 + ((1.44 - y) / 0.185) * 0.03;

function rib(n: number, s: Side): THREE.BufferGeometry {
  const yv = VERTEBRA_Y[6 + n];
  const zv = spineZ(yv);
  const w = RIB_W[n - 1];
  const pts: V3[] = [
    [s * 0.016, yv, zv - 0.012],
    [s * 0.045, yv - 0.004, zv - 0.03],
    [s * (w * 0.8), yv - 0.012, zv - 0.012],
    [s * w, yv - 0.03, -0.01],
  ];
  if (n <= 7) {
    const front = [1.425, 1.39, 1.36, 1.33, 1.302, 1.276, 1.256][n - 1];
    pts.push([s * w * 0.75, (yv - 0.03 + front) / 2 - 0.005, sternumZ(front) * 0.6], [s * (0.026 + n * 0.0015), front, sternumZ(front) - 0.006]);
  } else if (n <= 10) {
    const end = [
      [0.075, 1.2],
      [0.095, 1.168],
      [0.11, 1.135],
    ][n - 8];
    pts.push([s * (w * 0.85), (yv + end[1]) / 2 - 0.02, 0.045], [s * end[0], end[1], 0.075]);
  } else {
    pts[3] = [s * w, yv - (n === 11 ? 0.055 : 0.04), n === 11 ? -0.025 : -0.045];
  }
  return tube(pts, {
    radius: (t) => 0.0048 * (1 - 0.25 * t),
    radial: 8,
    flat: { dir: (p) => new THREE.Vector3(p.x, 0, p.z + 0.01), scale: 0.5 },
  });
}

// ── Torso surface (for flat muscles) ────────────────────────────────────────

const TORSO_RX: [number, number][] = [
  [0.82, 0.165],
  [0.9, 0.17],
  [0.98, 0.16],
  [1.04, 0.147],
  [1.1, 0.142],
  [1.18, 0.147],
  [1.26, 0.155],
  [1.34, 0.16],
  [1.42, 0.165],
  [1.47, 0.125],
  [1.52, 0.058],
  [1.6, 0.052],
];
const TORSO_RZ: [number, number][] = [
  [0.82, 0.105],
  [0.9, 0.107],
  [0.98, 0.1],
  [1.04, 0.097],
  [1.1, 0.102],
  [1.18, 0.11],
  [1.26, 0.118],
  [1.34, 0.12],
  [1.42, 0.112],
  [1.47, 0.085],
  [1.52, 0.055],
  [1.6, 0.05],
];
const TORSO_CZ: [number, number][] = [
  [0.82, -0.01],
  [0.98, 0],
  [1.18, 0],
  [1.34, -0.01],
  [1.42, -0.015],
  [1.47, -0.03],
  [1.6, -0.025],
];

function torsoPoint(a: number, y: number, k: number): THREE.Vector3 {
  return new THREE.Vector3(-Math.sin(a) * interp(TORSO_RX, y) * k, y, interp(TORSO_CZ, y) + Math.cos(a) * interp(TORSO_RZ, y) * k);
}

type AY = readonly [number, number];
/** A flat muscle on the torso surface. Corners are (azimuth, height) for the right side. */
function torsoMuscle(c00: AY, c10: AY, c11: AY, c01: AY, s: Side, k = 1, thickness = 0.011): THREE.BufferGeometry {
  const m = (c: AY): AY => [s < 0 ? c[0] : -c[0], c[1]];
  const [a00, a10, a11, a01] = [m(c00), m(c10), m(c11), m(c01)];
  return shell(
    (u, v, d) => {
      const [a, y] = bilerp(a00, a10, a11, a01, u, v);
      const thin = 0.35 + 0.65 * Math.sin(Math.PI * u) ** 0.5 * Math.sin(Math.PI * v) ** 0.3;
      const kk = d ? k - (thickness * thin) / 0.13 : k;
      return torsoPoint(a, y, kk);
    },
    18,
    14
  );
}

// ── Helpers for paired structures ───────────────────────────────────────────

/** Mirror a right-side point list (written with x < 0) to the requested side. */
const side = (s: Side, pts: V3[]): V3[] => pts.map(([x, y, z]) => [x * -s, y, z] as V3);
const sp = (s: Side, p: V3): V3 => [p[0] * -s, p[1], p[2]];

function longBone(s: Side, shaft: V3[], r: number, ends: { at: V3; radii: V3; rot?: V3 }[]): THREE.BufferGeometry {
  return merge([
    tube(side(s, shaft), { radius: (t) => r * (1 + 0.45 * (Math.abs(t - 0.5) * 2) ** 3), radial: 10 }),
    ...ends.map((e) => ellipsoid(sp(s, e.at), e.radii, { rot: e.rot ? [e.rot[0], e.rot[1] * -s, e.rot[2] * -s] : undefined, seg: [14, 10] })),
  ]);
}

function digit(s: Side, start: V3, dir: V3, lengths: number[], r: number, curl: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const p = new THREE.Vector3(...start);
  const d = new THREE.Vector3(...dir).normalize();
  const bend = new THREE.Vector3(0, 0, 1);
  lengths.forEach((len, i) => {
    const q = p.clone().addScaledVector(d, len);
    const rr = r * (1 - i * 0.18);
    parts.push(
      tube(side(s, [[p.x, p.y, p.z], [q.x, q.y, q.z]]), { radius: (t) => rr * (0.8 + 0.35 * Math.abs(t - 0.5) * 2), radial: 8, segments: 4 })
    );
    p.copy(q).addScaledVector(d, 0.0025);
    d.addScaledVector(bend, curl).normalize();
  });
  return merge(parts);
}

function smallBones(s: Side, list: { at: V3; r: V3 }[]): THREE.BufferGeometry {
  return merge(list.map((b) => ellipsoid(sp(s, b.at), b.r, { square: 0.6, seg: [10, 8] })));
}

const vessel = (pts: V3[], r: number) => tube(pts, { radius: r, radial: 10 });

/** Serpentine path for the small intestine coils. */
function coils(from: V3, to: V3, turns: number, amp: [number, number]): V3[] {
  const pts: V3[] = [];
  const n = Math.round(turns * 6);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ang = t * turns * Math.PI * 2;
    pts.push([
      from[0] + (to[0] - from[0]) * t + Math.sin(ang) * amp[0],
      from[1] + (to[1] - from[1]) * t + Math.sin(ang * 0.5) * 0.008,
      from[2] + (to[2] - from[2]) * t + Math.cos(ang) * amp[1],
    ]);
  }
  return pts;
}

// ── Recipes ─────────────────────────────────────────────────────────────────

const bone = (build: Recipe['build']): Recipe => ({ color: C.bone, build });
const muscle = (build: Recipe['build']): Recipe => ({ color: C.muscle, build });
const artery = (build: Recipe['build']): Recipe => ({ color: C.artery, build });
const vein = (build: Recipe['build']): Recipe => ({ color: C.vein, build });

const ORDINAL_KEYS = ['c3', 'c4', 'c5', 'c6', 'c7', ...Array.from({ length: 12 }, (_, i) => `t${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `l${i + 1}`)];

const MC_BASE: V3[] = [
  [-0.25, 0.822, 0.012],
  [-0.243, 0.815, 0.004],
  [-0.23, 0.815, 0.002],
  [-0.217, 0.815, 0.0],
  [-0.205, 0.817, -0.002],
];
const MC_HEAD: V3[] = [
  [-0.272, 0.785, 0.03],
  [-0.251, 0.752, 0.008],
  [-0.233, 0.748, 0.006],
  [-0.216, 0.751, 0.004],
  [-0.2, 0.758, 0.0],
];
const FINGER_LEN = [
  [0.031, 0.025],
  [0.04, 0.024, 0.018],
  [0.045, 0.028, 0.019],
  [0.042, 0.026, 0.018],
  [0.032, 0.019, 0.016],
];
const MT_BASE: V3[] = [
  [-0.07, 0.03, 0.055],
  [-0.082, 0.032, 0.056],
  [-0.093, 0.03, 0.054],
  [-0.104, 0.027, 0.05],
  [-0.115, 0.022, 0.044],
];
const MT_HEAD: V3[] = [
  [-0.064, 0.014, 0.12],
  [-0.078, 0.012, 0.122],
  [-0.092, 0.011, 0.117],
  [-0.106, 0.01, 0.11],
  [-0.12, 0.01, 0.1],
];
const TOE_LEN = [[0.03, 0.024], [0.022, 0.012, 0.01], [0.02, 0.011, 0.009], [0.018, 0.01, 0.008], [0.016, 0.009, 0.008]];

export const RECIPES: Record<string, Recipe> = {
  // Skull: one ellipsoid cranium cut into plates.
  frontal_bone: bone(() => cranial([-1.2, 1.2], [0.5, 1.62])),
  occipital_bone: bone(() => cranial([2.3, 2 * Math.PI - 2.3], [0.5, 2.15])),
  parietal_bone: bone((s) => merge([cranial(sideRange(0, Math.PI, s), [0.02, 0.5]), cranial(sideRange(1.2, 2.3, s), [0.5, 1.28])])),
  temporal_bone: bone((s) =>
    merge([
      cranial(sideRange(1.2, 2.3, s), [1.28, 1.9]),
      ellipsoid(sp(s, [-0.062, 1.612, -0.035]), [0.009, 0.014, 0.01]), // mastoid process
    ])
  ),
  zygomatic_bone: bone((s) =>
    merge([
      ellipsoid(sp(s, [-0.052, 1.605, 0.058]), [0.015, 0.013, 0.014], { seg: [12, 10] }),
      tube(side(s, [[-0.06, 1.603, 0.048], [-0.069, 1.603, 0.02], [-0.07, 1.607, 0.0]]), { radius: 0.004, radial: 8 }),
    ])
  ),
  nasal_bone: bone((s) => ellipsoid(sp(s, [-0.0055, 1.628, 0.09]), [0.0055, 0.013, 0.003], { rot: [-0.45, 0, 0] })),
  maxilla: bone((s) => ellipsoid(sp(s, [-0.021, 1.585, 0.068]), [0.021, 0.023, 0.019], { square: 0.75 })),
  mandible: bone(mandible),
  hyoid: bone(() => tube([[-0.02, 1.5, 0.018], [-0.012, 1.497, 0.034], [0, 1.496, 0.04], [0.012, 1.497, 0.034], [0.02, 1.5, 0.018]], { radius: 0.0028, radial: 8 })),

  atlas: bone(atlas),
  axis: bone(axisBone),
  ...Object.fromEntries(ORDINAL_KEYS.map((k, i) => [k, bone(() => vertebra(i + 2))])),
  sacrum: bone(sacrum),
  coccyx: bone(coccyx),

  manubrium: bone(() => ellipsoid([0, 1.415, sternumZ(1.415)], [0.026, 0.024, 0.006], { square: 0.7, rot: [-0.17, 0, 0], deform: (p) => (p.x *= 0.75 + 0.25 * (p.y + 1) / 2) })),
  sternum_body: bone(() => ellipsoid([0, 1.322, sternumZ(1.322)], [0.017, 0.067, 0.006], { square: 0.7, rot: [-0.17, 0, 0] })),
  xiphoid: bone(() => ellipsoid([0, 1.237, sternumZ(1.237) + 0.002], [0.008, 0.02, 0.0035], { rot: [-0.17, 0, 0], deform: (p) => (p.x *= 0.5 + 0.5 * (p.y + 1) / 2) })),
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`rib${i + 1}`, bone((s) => rib(i + 1, s))])),

  clavicle: bone((s) => tube(side(s, [[-0.022, 1.44, 0.058], [-0.07, 1.446, 0.058], [-0.125, 1.457, 0.025], [-0.17, 1.462, -0.008]]), { radius: (t) => 0.0055 + 0.002 * Math.abs(t - 0.5) * 2, radial: 10 })),
  scapula: bone((s) =>
    merge([
      shell((u, v, d) => {
        // Triangle: superior angle → inferior angle along the medial border, lateral angle at u = 1.
        const sup = new THREE.Vector3(-0.072, 1.457, -0.098);
        const inf = new THREE.Vector3(-0.088, 1.29, -0.108);
        const lat = new THREE.Vector3(-0.148, 1.418, -0.05);
        const medial = sup.clone().lerp(inf, v);
        const p = medial.lerp(lat, u * (1 - 0.35 * Math.abs(v - 0.3)));
        p.z -= d * 0.004;
        p.x *= -s;
        return p;
      }, 10, 10),
      tube(side(s, [[-0.078, 1.43, -0.108], [-0.13, 1.448, -0.09], [-0.17, 1.462, -0.035]]), { radius: taper(0.0035, 0.007), radial: 8 }), // spine and acromion
      ellipsoid(sp(s, [-0.155, 1.42, -0.032]), [0.006, 0.016, 0.012]), // glenoid
      tube(side(s, [[-0.145, 1.44, -0.04], [-0.148, 1.446, -0.01], [-0.142, 1.437, 0.008]]), { radius: 0.004, radial: 8 }), // coracoid
    ])
  ),
  humerus: bone((s) =>
    longBone(s, [[-0.178, 1.41, -0.016], [-0.19, 1.27, -0.022], [-0.2, 1.13, -0.022]], 0.0105, [
      { at: [-0.175, 1.425, -0.012], radii: [0.024, 0.024, 0.024] },
      { at: [-0.2, 1.114, -0.02], radii: [0.03, 0.012, 0.015] },
    ])
  ),
  radius: bone((s) =>
    longBone(s, [[-0.215, 1.1, -0.01], [-0.226, 0.98, 0.0], [-0.236, 0.865, 0.006]], 0.0065, [
      { at: [-0.215, 1.104, -0.01], radii: [0.01, 0.007, 0.01] },
      { at: [-0.238, 0.855, 0.006], radii: [0.015, 0.009, 0.011] },
    ])
  ),
  ulna: bone((s) =>
    merge([
      longBone(s, [[-0.194, 1.112, -0.026], [-0.203, 0.98, -0.014], [-0.212, 0.865, -0.008]], 0.0062, [{ at: [-0.212, 0.858, -0.008], radii: [0.008, 0.007, 0.008] }]),
      tube(side(s, [[-0.19, 1.135, -0.04], [-0.193, 1.115, -0.028], [-0.196, 1.105, -0.012]]), { radius: 0.009, radial: 10 }), // olecranon
    ])
  ),
  carpal: bone((s) =>
    smallBones(s, [
      { at: [-0.247, 0.844, 0.006], r: [0.0065, 0.006, 0.006] },
      { at: [-0.233, 0.845, 0.004], r: [0.0065, 0.006, 0.006] },
      { at: [-0.22, 0.845, 0.002], r: [0.006, 0.006, 0.006] },
      { at: [-0.209, 0.844, 0.004], r: [0.004, 0.005, 0.004] },
      { at: [-0.252, 0.828, 0.01], r: [0.006, 0.006, 0.006] },
      { at: [-0.24, 0.827, 0.006], r: [0.0055, 0.006, 0.006] },
      { at: [-0.228, 0.826, 0.004], r: [0.006, 0.007, 0.006] },
      { at: [-0.213, 0.827, 0.002], r: [0.0065, 0.0065, 0.006] },
    ])
  ),
  ...Object.fromEntries(
    MC_BASE.map((b, i) => [
      `mc${i + 1}`,
      bone((s) => longBone(s, [b, MC_HEAD[i]], i === 0 ? 0.0045 : 0.0038, [{ at: MC_HEAD[i], radii: [0.0055, 0.0055, 0.0055] }])),
    ])
  ),
  ...Object.fromEntries(
    MC_HEAD.map((h, i) => {
      const dir: V3 = i === 0 ? [-0.45, -0.75, 0.45] : [(h[0] - MC_BASE[i][0]) * 0.4, -1, 0.05];
      return [`fp${i + 1}`, bone((s) => digit(s, [h[0] * 1, h[1] - 0.006, h[2]], dir, FINGER_LEN[i], i === 0 ? 0.0048 : 0.0042, 0.12))];
    })
  ),

  hip_bone: bone((s) =>
    merge([
      ellipsoidPatch([-0.04 * -s, 0.965, -0.02], [0.12, 0.08, 0.09], sideRange(0.3, 2.85, s), [0.5, 1.72], 0.008),
      ellipsoid(sp(s, [-0.094, 0.917, 0.0]), [0.028, 0.03, 0.03]), // acetabulum
      tube(
        side(s, [
          [-0.008, 0.895, 0.058],
          [-0.05, 0.91, 0.044],
          [-0.085, 0.897, 0.012],
          [-0.086, 0.852, -0.01],
          [-0.07, 0.826, -0.03],
          [-0.036, 0.84, 0.022],
          [-0.01, 0.868, 0.054],
        ]),
        { radius: 0.0105, closed: true, radial: 10 }
      ), // pubis and ischium around the obturator foramen
    ])
  ),
  femur: bone((s) =>
    merge([
      longBone(s, [[-0.13, 0.892, -0.006], [-0.112, 0.7, 0.01], [-0.09, 0.525, 0.0]], 0.0125, [
        { at: [-0.088, 0.915, 0.005], radii: [0.023, 0.023, 0.023] },
        { at: [-0.136, 0.905, -0.01], radii: [0.017, 0.025, 0.02] },
        { at: [-0.071, 0.497, -0.008], radii: [0.02, 0.022, 0.027] },
        { at: [-0.109, 0.497, -0.008], radii: [0.02, 0.022, 0.027] },
      ]),
      tube(side(s, [[-0.09, 0.913, 0.004], [-0.126, 0.895, -0.004]]), { radius: 0.013, radial: 10, segments: 4 }), // neck
    ])
  ),
  patella: bone((s) => ellipsoid(sp(s, [-0.09, 0.505, 0.035]), [0.021, 0.025, 0.009], { deform: (p) => (p.x *= 0.75 + 0.25 * (p.y + 1) / 2) })),
  tibia: bone((s) =>
    merge([
      longBone(s, [[-0.09, 0.458, 0.0], [-0.088, 0.28, 0.004], [-0.083, 0.1, -0.004]], 0.0125, [
        { at: [-0.09, 0.465, -0.005], radii: [0.039, 0.013, 0.029] },
        { at: [-0.082, 0.085, -0.002], radii: [0.018, 0.012, 0.017] },
        { at: [-0.07, 0.074, 0.0], radii: [0.008, 0.016, 0.011] }, // medial malleolus
      ]),
      ellipsoid(sp(s, [-0.09, 0.43, 0.022]), [0.009, 0.012, 0.007]), // tuberosity
    ])
  ),
  fibula: bone((s) =>
    longBone(s, [[-0.125, 0.445, -0.02], [-0.123, 0.26, -0.018], [-0.116, 0.085, -0.02]], 0.0055, [
      { at: [-0.126, 0.447, -0.02], radii: [0.009, 0.01, 0.009] },
      { at: [-0.116, 0.07, -0.02], radii: [0.008, 0.017, 0.01] },
    ])
  ),
  talus: bone((s) => ellipsoid(sp(s, [-0.093, 0.058, -0.004]), [0.017, 0.012, 0.024], { square: 0.85 })),
  calcaneus: bone((s) => ellipsoid(sp(s, [-0.094, 0.028, -0.034]), [0.016, 0.02, 0.038], { rot: [0.25, 0, 0], square: 0.85 })),
  tarsal: bone((s) =>
    smallBones(s, [
      { at: [-0.085, 0.045, 0.024], r: [0.013, 0.01, 0.007] }, // navicular
      { at: [-0.113, 0.03, 0.026], r: [0.01, 0.01, 0.012] }, // cuboid
      { at: [-0.07, 0.038, 0.042], r: [0.008, 0.012, 0.009] }, // cuneiforms
      { at: [-0.083, 0.041, 0.042], r: [0.006, 0.011, 0.009] },
      { at: [-0.095, 0.037, 0.04], r: [0.006, 0.01, 0.008] },
    ])
  ),
  ...Object.fromEntries(
    MT_BASE.map((b, i) => [
      `mt${i + 1}`,
      bone((s) => longBone(s, [b, MT_HEAD[i]], i === 0 ? 0.0075 : 0.0045, [{ at: MT_HEAD[i], radii: i === 0 ? [0.009, 0.009, 0.009] : [0.0055, 0.0055, 0.0055] }])),
    ])
  ),
  ...Object.fromEntries(
    MT_HEAD.map((h, i) => [
      `tp${i + 1}`,
      bone((s) => digit(s, [h[0], h[1], h[2] + 0.006], [0, -0.12, 1], TOE_LEN[i], i === 0 ? 0.0075 : 0.004, -0.1)),
    ])
  ),

  // ── Muscles ──
  temporalis: muscle((s) => ellipsoidPatch(CRANIUM_C, CRANIUM_R, sideRange(1.1, 2.35, s), [1.0, 1.7], 0.005, 1.03)),
  masseter: muscle((s) => tube(side(s, [[-0.059, 1.601, 0.036], [-0.058, 1.575, 0.026], [-0.054, 1.548, 0.012]]), { radius: belly(0.011, 0.6), radial: 10, flat: { dir: [1, 0, 0], scale: 0.45 } })),
  scm: muscle((s) => tube(side(s, [[-0.06, 1.615, -0.035], [-0.046, 1.54, 0.01], [-0.022, 1.45, 0.062]]), { radius: belly(0.009, 0.45), radial: 10 })),
  trapezius: muscle((s) => torsoMuscle([3.1, 1.15], [2.55, 1.3], [1.75, 1.445], [3.1, 1.6], s, 1.02)),
  deltoid: muscle((s) =>
    tube(side(s, [[-0.155, 1.468, 0.004], [-0.198, 1.452, -0.008], [-0.214, 1.39, -0.012], [-0.212, 1.31, -0.012]]), {
      radius: belly(0.03, 0.3),
      radial: 14,
    })
  ),
  pec_major: muscle((s) => torsoMuscle([0.1, 1.25], [1.15, 1.34], [1.2, 1.405], [0.12, 1.43], s, 1.0, 0.014)),
  serratus: muscle((s) => torsoMuscle([1.15, 1.19], [1.62, 1.23], [1.62, 1.38], [1.2, 1.33], s, 0.985, 0.008)),
  lat_dorsi: muscle((s) => torsoMuscle([3.08, 1.02], [1.72, 1.12], [1.52, 1.36], [3.08, 1.3], s, 1.0)),
  biceps: muscle((s) => tube(side(s, [[-0.183, 1.39, 0.018], [-0.194, 1.25, 0.03], [-0.207, 1.12, 0.018]]), { radius: belly(0.019), radial: 12 })),
  triceps: muscle((s) => tube(side(s, [[-0.183, 1.405, -0.042], [-0.199, 1.25, -0.047], [-0.198, 1.14, -0.04]]), { radius: belly(0.022, 0.35), radial: 12 })),
  brachioradialis: muscle((s) => tube(side(s, [[-0.214, 1.19, -0.002], [-0.236, 1.07, 0.012], [-0.242, 0.88, 0.012]]), { radius: belly(0.013), radial: 10 })),
  rectus_abd: muscle((s) => torsoMuscle([0.03, 0.905], [0.32, 0.905], [0.55, 1.265], [0.03, 1.275], s, 1.0, 0.01)),
  ext_oblique: muscle((s) => torsoMuscle([0.45, 0.97], [1.62, 1.0], [1.58, 1.27], [0.62, 1.22], s, 0.998, 0.008)),
  glut_max: muscle((s) => torsoMuscle([3.06, 0.86], [2.0, 0.82], [1.85, 0.95], [3.06, 1.02], s, 1.0, 0.025)),
  sartorius: muscle((s) => tube(side(s, [[-0.13, 0.97, 0.06], [-0.1, 0.82, 0.077], [-0.062, 0.66, 0.052], [-0.06, 0.52, 0.002], [-0.076, 0.462, 0.02]]), { radius: belly(0.008, 0.6), radial: 8, flat: { dir: (p) => new THREE.Vector3(p.x * 0.6, 0, 1), scale: 0.5 } })),
  rectus_fem: muscle((s) => tube(side(s, [[-0.112, 0.86, 0.058], [-0.1, 0.7, 0.07], [-0.09, 0.545, 0.05]]), { radius: belly(0.025), radial: 12 })),
  vastus_lat: muscle((s) => tube(side(s, [[-0.145, 0.84, 0.0], [-0.142, 0.7, 0.018], [-0.115, 0.55, 0.03]]), { radius: belly(0.03, 0.35), radial: 12 })),
  vastus_med: muscle((s) => tube(side(s, [[-0.072, 0.72, 0.03], [-0.062, 0.6, 0.04], [-0.074, 0.53, 0.04]]), { radius: belly(0.025, 0.4), radial: 12 })),
  adductor_longus: muscle((s) => tube(side(s, [[-0.022, 0.885, 0.05], [-0.05, 0.78, 0.032], [-0.08, 0.68, 0.0]]), { radius: belly(0.02, 0.35), radial: 10 })),
  biceps_fem: muscle((s) => tube(side(s, [[-0.085, 0.83, -0.062], [-0.115, 0.68, -0.056], [-0.125, 0.5, -0.03]]), { radius: belly(0.025), radial: 12 })),
  tibialis_ant: muscle((s) => tube(side(s, [[-0.11, 0.44, 0.02], [-0.1, 0.3, 0.03], [-0.084, 0.12, 0.04]]), { radius: belly(0.014), radial: 10 })),
  gastrocnemius: muscle((s) => tube(side(s, [[-0.09, 0.48, -0.045], [-0.088, 0.36, -0.07], [-0.085, 0.19, -0.045]]), { radius: belly(0.03, 0.25), radial: 14, flat: { dir: [1, 0, 0], scale: 0.85 } })),
  soleus: muscle((s) => tube(side(s, [[-0.095, 0.42, -0.03], [-0.09, 0.3, -0.046], [-0.082, 0.12, -0.04]]), { radius: belly(0.025, 0.3), radial: 12 })),
  diaphragm: muscle(() => ellipsoidPatch([0, 1.15, -0.005], [0.135, 0.075, 0.105], [-Math.PI, Math.PI], [0.02, 1.35], 0.004)),

  // ── Heart ──
  right_atrium: { color: C.heart, build: () => ellipsoid([-0.026, 1.285, 0.035], [0.022, 0.03, 0.025]) },
  right_ventricle: { color: C.heart, build: () => ellipsoid([0.002, 1.252, 0.06], [0.034, 0.03, 0.021], { rot: [-0.3, 0, 0.5] }) },
  left_atrium: { color: C.heart, build: () => ellipsoid([0.015, 1.296, 0.0], [0.03, 0.02, 0.02]) },
  left_ventricle: { color: C.heart, build: () => ellipsoid([0.036, 1.245, 0.033], [0.03, 0.042, 0.028], { rot: [-0.4, 0, 0.8], deform: (p) => (p.x *= 0.7 + 0.3 * (p.y + 1) / 2) }) },

  // ── Arteries ──
  asc_aorta: artery(() => vessel([[0.01, 1.278, 0.03], [0.0, 1.32, 0.03], [0.0, 1.35, 0.02]], 0.013)),
  aortic_arch: artery(() => vessel([[0.0, 1.35, 0.02], [0.012, 1.372, 0.0], [0.022, 1.357, -0.035], [0.025, 1.33, -0.055]], 0.012)),
  desc_thoracic_aorta: artery(() => vessel([[0.025, 1.33, -0.055], [0.022, 1.25, -0.06], [0.012, 1.17, -0.045]], 0.011)),
  abd_aorta: artery(() => vessel([[0.012, 1.17, -0.045], [0.008, 1.08, -0.025], [0.005, 1.0, -0.015]], 0.009)),
  brachiocephalic_artery: artery(() => vessel([[0.004, 1.365, 0.01], [-0.01, 1.4, 0.015], [-0.016, 1.425, 0.012]], 0.006)),
  common_carotid: artery((s) =>
    s < 0
      ? vessel([[-0.016, 1.425, 0.012], [-0.022, 1.5, 0.015], [-0.028, 1.565, 0.008]], 0.004)
      : vessel([[0.012, 1.372, 0.0], [0.02, 1.43, 0.01], [0.025, 1.5, 0.015], [0.028, 1.565, 0.008]], 0.004)
  ),
  subclavian_artery: artery((s) =>
    s < 0
      ? vessel([[-0.016, 1.425, 0.012], [-0.05, 1.45, 0.01], [-0.09, 1.445, 0.0], [-0.13, 1.43, -0.005]], 0.0045)
      : vessel([[0.02, 1.366, -0.012], [0.03, 1.42, 0.0], [0.06, 1.45, 0.005], [0.09, 1.445, 0.0], [0.13, 1.43, -0.005]], 0.0045)
  ),
  axillary_artery: artery((s) => vessel(side(s, [[-0.13, 1.43, -0.005], [-0.16, 1.395, -0.01], [-0.18, 1.37, -0.005]]), 0.004)),
  brachial_artery: artery((s) => vessel(side(s, [[-0.18, 1.37, -0.005], [-0.19, 1.25, 0.0], [-0.205, 1.11, 0.01]]), 0.0035)),
  radial_artery: artery((s) => vessel(side(s, [[-0.205, 1.11, 0.01], [-0.225, 1.0, 0.016], [-0.238, 0.86, 0.013]]), 0.0025)),
  ulnar_artery: artery((s) => vessel(side(s, [[-0.205, 1.11, 0.01], [-0.205, 1.0, 0.01], [-0.212, 0.86, 0.009]]), 0.0025)),
  renal_artery: artery((s) =>
    vessel(s < 0 ? [[0.008, 1.11, -0.03], [-0.02, 1.103, -0.036], [-0.04, 1.093, -0.042]] : [[0.008, 1.11, -0.03], [0.025, 1.106, -0.036], [0.04, 1.103, -0.042]], 0.003)
  ),
  common_iliac_artery: artery((s) => vessel(side(s, [[0, 1.0, -0.015], [-0.035, 0.965, -0.02], [-0.05, 0.945, -0.025]]), 0.0055)),
  external_iliac_artery: artery((s) => vessel(side(s, [[-0.05, 0.945, -0.025], [-0.07, 0.92, 0.0], [-0.08, 0.895, 0.03]]), 0.005)),
  femoral_artery: artery((s) => vessel(side(s, [[-0.08, 0.895, 0.03], [-0.085, 0.8, 0.03], [-0.075, 0.62, 0.0], [-0.075, 0.56, -0.03]]), 0.0045)),
  popliteal_artery: artery((s) => vessel(side(s, [[-0.075, 0.56, -0.03], [-0.085, 0.48, -0.036], [-0.09, 0.43, -0.03]]), 0.004)),
  anterior_tibial_artery: artery((s) => vessel(side(s, [[-0.09, 0.43, -0.03], [-0.105, 0.42, 0.0], [-0.1, 0.25, 0.015], [-0.09, 0.08, 0.03]]), 0.003)),
  posterior_tibial_artery: artery((s) => vessel(side(s, [[-0.09, 0.43, -0.03], [-0.085, 0.25, -0.026], [-0.075, 0.08, -0.016]]), 0.003)),
  pulmonary_trunk: artery(() => vessel([[0.0, 1.268, 0.066], [0.01, 1.3, 0.05], [0.015, 1.32, 0.03]], 0.012)),
  pulmonary_artery: artery((s) => vessel(s < 0 ? [[0.015, 1.32, 0.03], [-0.02, 1.33, 0.0], [-0.05, 1.32, -0.01]] : [[0.015, 1.32, 0.03], [0.04, 1.325, 0.0], [0.055, 1.315, -0.01]], 0.007)),

  // ── Veins ──
  svc: vein(() => vessel([[-0.022, 1.4, 0.02], [-0.025, 1.35, 0.025], [-0.026, 1.305, 0.03]], 0.009)),
  ivc: vein(() => vessel([[-0.026, 1.26, 0.022], [-0.022, 1.2, -0.01], [-0.02, 1.1, -0.025], [-0.012, 1.0, -0.02]], 0.01)),
  brachiocephalic_vein: vein((s) => vessel(s < 0 ? [[-0.04, 1.43, 0.01], [-0.022, 1.4, 0.02]] : [[0.04, 1.43, 0.01], [0.01, 1.415, 0.03], [-0.022, 1.4, 0.02]], 0.0065)),
  internal_jugular: vein((s) => vessel(side(s, [[-0.04, 1.43, 0.01], [-0.038, 1.5, 0.008], [-0.036, 1.6, -0.012]]), 0.005)),
  subclavian_vein: vein((s) => vessel(side(s, [[-0.04, 1.43, 0.01], [-0.09, 1.44, 0.012], [-0.13, 1.425, 0.0]]), 0.005)),
  renal_vein: vein((s) => vessel(s < 0 ? [[-0.02, 1.1, -0.025], [-0.04, 1.095, -0.04]] : [[-0.02, 1.106, -0.02], [0.01, 1.11, -0.012], [0.04, 1.105, -0.04]], 0.0035)),
  common_iliac_vein: vein((s) => vessel(s < 0 ? [[-0.012, 1.0, -0.02], [-0.04, 0.96, -0.03], [-0.055, 0.94, -0.03]] : [[-0.012, 1.0, -0.02], [0.02, 0.97, -0.03], [0.055, 0.94, -0.03]], 0.006)),
  femoral_vein: vein((s) => vessel(side(s, [[-0.065, 0.9, 0.025], [-0.075, 0.8, 0.025], [-0.07, 0.62, -0.005], [-0.07, 0.56, -0.035]]), 0.005)),
  great_saphenous: vein((s) => vessel(side(s, [[-0.065, 0.88, 0.035], [-0.06, 0.7, 0.03], [-0.055, 0.5, -0.01], [-0.07, 0.3, 0.0], [-0.066, 0.08, 0.032]]), 0.0028)),

  // ── Respiratory ──
  larynx: { color: C.cartilage, build: () => ellipsoid([0, 1.505, 0.03], [0.017, 0.022, 0.014], { square: 0.8, deform: (p) => (p.x *= 0.7 + 0.3 * (p.z + 1) / 2) }) },
  trachea: { color: C.cartilage, build: () => vessel([[0, 1.485, 0.025], [0, 1.4, 0.003], [0, 1.34, -0.01]], 0.009) },
  main_bronchus: { color: C.cartilage, build: (s) => vessel(s < 0 ? [[0, 1.342, -0.01], [-0.025, 1.322, -0.015], [-0.045, 1.305, -0.015]] : [[0, 1.342, -0.01], [0.03, 1.327, -0.015], [0.05, 1.312, -0.02]], s < 0 ? 0.0068 : 0.006) },
  lung: {
    color: C.lung,
    build: (s) =>
      ellipsoid(sp(s, [-0.07, 1.31, -0.008]), s < 0 ? [0.058, 0.115, 0.08] : [0.055, 0.11, 0.076], {
        seg: [28, 20],
        deform: (p) => {
          const top = Math.max(0, p.y);
          p.x *= 1 - 0.45 * top * top;
          p.z *= 1 - 0.4 * top * top;
          if (p.x * -s > 0) p.x *= 0.45; // flat medial surface (x toward the midline)
          if (p.y < -0.4) p.y += 0.35 * (1 - Math.min(1, Math.hypot(p.x, p.z) * 1.2)) * (-p.y - 0.4); // diaphragm dome
          if (s > 0 && p.x < 0 && p.z > 0.2 && p.y < 0.2) p.x *= 0.6; // cardiac notch
        },
      }),
  },

  // ── Digestive ──
  tongue: { color: C.tongue, build: () => ellipsoid([0, 1.56, 0.042], [0.02, 0.01, 0.034]) },
  esophagus: { color: C.stomach, build: () => vessel([[0, 1.52, -0.02], [0, 1.45, -0.036], [0.005, 1.35, -0.046], [0.012, 1.26, -0.036], [0.025, 1.2, -0.012]], 0.0075) },
  stomach: {
    color: C.stomach,
    build: () =>
      tube(
        [
          [0.025, 1.2, -0.012],
          [0.058, 1.195, -0.004],
          [0.076, 1.15, 0.028],
          [0.06, 1.11, 0.05],
          [0.02, 1.096, 0.052],
          [-0.015, 1.11, 0.042],
        ],
        { radius: (t) => (t < 0.15 ? 0.012 + t * 0.15 : 0.034 - (t - 0.15) * 0.026), radial: 16 }
      ),
  },
  liver: {
    color: C.liver,
    build: () =>
      ellipsoid([-0.035, 1.165, 0.025], [0.105, 0.055, 0.078], {
        seg: [28, 18],
        deform: (p) => {
          const toLeft = Math.max(0, p.x);
          p.y *= 1 - 0.6 * toLeft;
          p.z *= 1 - 0.35 * toLeft;
          if (p.y < 0) p.y *= 0.55; // flat underside
        },
      }),
  },
  gallbladder: { color: C.gall, build: () => ellipsoid([-0.058, 1.118, 0.07], [0.011, 0.011, 0.028], { rot: [0.5, 0, 0], deform: (p) => (p.x *= 0.7 + 0.3 * (p.z + 1) / 2) }) },
  pancreas: { color: C.pancreas, build: () => tube([[-0.028, 1.07, 0.006], [0.0, 1.082, -0.006], [0.035, 1.09, -0.018], [0.075, 1.105, -0.026]], { radius: taper(0.014, 0.006), radial: 12, flat: { dir: [0, 0, 1], scale: 0.55 } }) },
  duodenum: { color: C.smallBowel, build: () => vessel([[-0.015, 1.11, 0.042], [-0.04, 1.105, 0.022], [-0.046, 1.07, 0.004], [-0.03, 1.046, 0.002], [0.0, 1.044, 0.004], [0.026, 1.06, 0.006]], 0.011) },
  jejunum: { color: C.smallBowel, build: () => vessel([[0.026, 1.06, 0.006], ...coils([0.035, 1.055, 0.05], [0.03, 1.0, 0.06], 3, [0.03, 0.018])], 0.011) },
  ileum: { color: C.smallBowel, build: () => vessel([...coils([0.02, 0.995, 0.06], [-0.035, 0.955, 0.055], 3, [0.028, 0.016]), [-0.062, 0.958, 0.045]], 0.01) },
  cecum: { color: C.colon, build: () => ellipsoid([-0.075, 0.955, 0.04], [0.024, 0.028, 0.024]) },
  appendix: { color: C.colon, build: () => tube([[-0.075, 0.932, 0.04], [-0.066, 0.91, 0.046], [-0.054, 0.9, 0.04]], { radius: 0.0035, radial: 8 }) },
  asc_colon: { color: C.colon, build: () => vessel([[-0.08, 0.972, 0.036], [-0.086, 1.04, 0.03], [-0.08, 1.085, 0.036]], 0.021) },
  trans_colon: { color: C.colon, build: () => vessel([[-0.08, 1.085, 0.036], [-0.03, 1.062, 0.074], [0.03, 1.062, 0.074], [0.086, 1.112, 0.034]], 0.019) },
  desc_colon: { color: C.colon, build: () => vessel([[0.086, 1.112, 0.034], [0.095, 1.04, 0.016], [0.086, 0.97, 0.026]], 0.017) },
  sigmoid_colon: { color: C.colon, build: () => vessel([[0.086, 0.97, 0.026], [0.06, 0.94, 0.05], [0.022, 0.935, 0.03], [0.004, 0.932, -0.018]], 0.015) },
  rectum: { color: C.colon, build: () => vessel([[0.004, 0.932, -0.018], [0.0, 0.9, -0.052], [0.0, 0.875, -0.05], [0.0, 0.852, -0.032]], 0.016) },

  // ── Urinary ──
  kidney: {
    color: C.kidney,
    build: (s) =>
      ellipsoid(sp(s, [-0.058, s < 0 ? 1.09 : 1.105, -0.045]), [0.02, 0.05, 0.016], {
        rot: [0, 0, 0.25 * s],
        deform: (p) => {
          if (p.x * -s > 0.3) p.x -= (p.x * -s - 0.3) * 0.9 * -s * (1 - p.y * p.y); // hilum notch on the medial side
        },
      }),
  },
  ureter: { color: C.ureter, build: (s) => vessel(side(s, [[-0.042, s < 0 ? 1.075 : 1.09, -0.042], [-0.04, 1.0, -0.035], [-0.05, 0.94, -0.04], [-0.032, 0.9, 0.02], [-0.014, 0.9, 0.038]]), 0.003) },
  bladder: { color: C.bladder, build: () => ellipsoid([0, 0.9, 0.046], [0.03, 0.025, 0.025], { deform: (p) => (p.y < 0 ? (p.y *= 0.7) : undefined) }) },

  // ── Nervous ──
  cerebral_hemisphere: {
    color: C.brain,
    build: (s) =>
      ellipsoid(sp(s, [-0.034, 1.685, -0.008]), [0.033, 0.058, 0.084], {
        seg: [26, 18],
        deform: (p) => {
          if (p.x * -s > 0) p.x *= 0.25; // flat medial face
          if (p.y < -0.3 && p.z < 0) p.y = -0.3 + (p.y + 0.3) * 0.4; // room for the cerebellum
          p.addScaledVector(p.clone().normalize(), 0.02 * Math.sin(p.z * 22) * Math.sin(p.y * 18)); // gyri
        },
      }),
  },
  cerebellum: { color: C.cerebellum, build: () => ellipsoid([0, 1.628, -0.058], [0.048, 0.022, 0.032], { deform: (p) => (p.z *= p.z < 0 ? 1 : 0.6) }) },
  brainstem: { color: C.cerebellum, build: () => tube([[0, 1.665, -0.016], [0, 1.63, -0.024], [0, 1.6, -0.03]], { radius: taper(0.012, 0.008), radial: 12 }) },
  spinal_cord: {
    color: C.nerve,
    build: () => {
      const pts: V3[] = [];
      for (let y = 1.6; y >= 1.12; y -= 0.03) pts.push([0, y, spineZ(y) - 0.022 - (y > 1.5 ? 0.0 : 0.004)]);
      return tube(pts, { radius: (t) => (t < 0.9 ? 0.0048 : 0.0048 * (1 - (t - 0.9) * 8)), radial: 8 });
    },
  },
  sciatic_nerve: { color: C.nerve, build: (s) => tube(side(s, [[-0.04, 0.92, -0.075], [-0.085, 0.865, -0.07], [-0.105, 0.72, -0.05], [-0.098, 0.52, -0.038]]), { radius: 0.0045, radial: 8 }) },
};

// ── Skin ────────────────────────────────────────────────────────────────────

/** One envelope around the whole body: trunk loft, head, neck, limbs, hands and feet. */
function skin(): THREE.BufferGeometry {
  const rings = [];
  for (let y = 0.78; y <= 1.476; y += 0.02) {
    const k = y < 0.86 ? 0.55 + ((y - 0.78) / 0.08) * 0.52 : 1.07; // rounded at the bottom
    rings.push({ y, rx: interp(TORSO_RX, y) * k, rz: interp(TORSO_RZ, y) * k + 0.004, cz: interp(TORSO_CZ, y) });
  }
  const parts: THREE.BufferGeometry[] = [
    ellipticLoft(rings, 32),
    ellipsoid([0, 1.635, 0.008], [0.085, 0.133, 0.112], {
      seg: [28, 20],
      deform: (p) => {
        if (p.y < 0 && p.z > 0) p.z *= 1 + 0.5 * -p.y; // fuller lower face over the jaw
      },
    }),
    ellipsoid([0, 1.618, 0.104], [0.012, 0.022, 0.014]), // nose
    tube([[0, 1.46, -0.022], [0, 1.52, -0.016], [0, 1.57, -0.01]], { radius: 0.058, radial: 20 }),
  ];
  for (const s of [-1, 1] as Side[]) {
    parts.push(
      ellipsoid(sp(s, [-0.178, 1.43, -0.012]), [0.06, 0.06, 0.06], { seg: [18, 12] }), // shoulder
      tube(side(s, [[-0.19, 1.42, -0.012], [-0.2, 1.25, -0.016], [-0.21, 1.11, -0.016], [-0.226, 0.98, 0.0], [-0.236, 0.855, 0.006]]), {
        radius: (t) => (t < 0.5 ? 0.058 - t * 0.03 : 0.043 - (t - 0.5) * 0.04),
        radial: 18,
      }),
      ellipsoid(sp(s, [-0.232, 0.752, 0.012]), [0.04, 0.102, 0.021], { seg: [16, 14] }), // hand
      tube(side(s, [[-0.25, 0.82, 0.012], [-0.274, 0.783, 0.03], [-0.3, 0.733, 0.058]]), { radius: taper(0.014, 0.01), radial: 10 }), // thumb
      tube(side(s, [[-0.105, 0.93, 0.004], [-0.108, 0.72, 0.006], [-0.09, 0.5, -0.004], [-0.088, 0.3, -0.022], [-0.086, 0.09, -0.012]]), {
        radius: (t) => (t < 0.45 ? 0.092 - t * 0.075 : t < 0.7 ? 0.058 + (t - 0.45) * 0.06 : 0.073 - (t - 0.7) * 0.13),
        radial: 22,
      }),
      ellipsoid(sp(s, [-0.094, 0.036, 0.05]), [0.048, 0.042, 0.138], { seg: [18, 12], deform: (p) => (p.y < 0 ? (p.y *= 0.8) : undefined) }) // foot
    );
  }
  return merge(parts);
}

RECIPES.skin = { color: C.skin, build: skin };

/** Recipe for a catalog key such as "femur.R" or "stomach". */
export function recipeFor(key: string): { recipe: Recipe; side: Side } | null {
  const m = /^(.*)\.(R|L)$/.exec(key);
  const base = m ? m[1] : key;
  const recipe = RECIPES[base];
  if (!recipe) return null;
  return { recipe, side: m?.[2] === 'L' ? 1 : -1 };
}
