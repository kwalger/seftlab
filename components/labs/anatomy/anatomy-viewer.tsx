'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { buildSystemGeometryAsync, type BuiltMesh } from '@/lib/labs/anatomy/procedural';
import type { AnatomySystemId } from '@/lib/labs/anatomy/types';
import { cn } from '@/lib/utils';

// drei's OrbitControls ref type; kept loose to avoid importing three-stdlib types directly.
type Controls = { target: THREE.Vector3; update: () => void; enabled: boolean };

// Shared types live in viewer-types.ts so the page can use them without loading three.js.
import { LABEL_DRAG_TYPE, type ClipAxis, type ClipState, type PinSpec, type ViewerSystem } from './viewer-types';

export interface ViewerProps {
  /** Systems to keep in the scene. A system's geometry is generated the first time it appears here. */
  systems: ViewerSystem[];
  /** Mesh names to hide. */
  hidden: ReadonlySet<string>;
  /** When set, only these mesh names are visible. */
  isolated: ReadonlySet<string> | null;
  /** Mesh names drawn as selected (a group selection highlights all its meshes). */
  selected: ReadonlySet<string>;
  hovered: string | null;
  /** 0.15–1, applied to structures that are not selected. */
  opacity: number;
  clip: ClipState | null;
  /** Changing `nonce` animates the camera to frame these mesh names. */
  focus: { meshes: string[]; nonce: number } | null;
  resetNonce: number;
  reducedMotion: boolean;
  onSelect: (meshName: string | null) => void;
  onHover: (meshName: string | null) => void;
  onSystemLoaded?: (systemId: string) => void;
  pins?: PinSpec[] | null;
  /** A pin was clicked (droppedId null) or a label chip was dropped on it. */
  onPinActivate?: (n: number, droppedId: string | null) => void;
}

const HOME_TARGET = new THREE.Vector3(0, 0.9, 0);
const HOME_POSITION = new THREE.Vector3(0, 1.0, 3.1);
/** Approximate body extent in metres (feet at y = 0), used to map the clipping slider. */
const BODY_RANGE: Record<ClipAxis, [number, number]> = { x: [-0.36, 0.36], y: [0, 1.76], z: [-0.2, 0.22] };
const AXIS_NORMAL: Record<ClipAxis, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

/** Builds the clipping plane: geometry on the kept side of the slider stays visible. */
export function clipPlaneFor(clip: ClipState): THREE.Plane {
  const [min, max] = BODY_RANGE[clip.axis];
  const at = min + (max - min) * clip.position;
  const n = AXIS_NORMAL[clip.axis].clone().multiplyScalar(clip.flip ? 1 : -1);
  // Plane keeps points where n·p + c >= 0.
  return new THREE.Plane(n, clip.flip ? -at : at);
}

interface SystemMaterials {
  /** One base material per colour used in the system (bone, artery, vein, organ…). */
  bases: Map<string, THREE.MeshStandardMaterial>;
  hover: THREE.MeshStandardMaterial;
  selected: THREE.MeshStandardMaterial;
}

function makeMaterials(colors: Iterable<string>): SystemMaterials {
  const bases = new Map<string, THREE.MeshStandardMaterial>();
  for (const c of colors) if (!bases.has(c)) bases.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0 }));
  return {
    bases,
    hover: new THREE.MeshStandardMaterial({ color: '#9DB8FF', roughness: 0.6, emissive: '#2F6BFF', emissiveIntensity: 0.25 }),
    selected: new THREE.MeshStandardMaterial({ color: '#2F6BFF', roughness: 0.5, emissive: '#2F6BFF', emissiveIntensity: 0.35 }),
  };
}

/** three.js objects are mutable scene state, so updates happen here rather than in React state. */
function applyMeshState(
  meshes: THREE.Mesh[],
  materials: SystemMaterials,
  s: Pick<ViewerProps, 'hidden' | 'isolated' | 'selected' | 'hovered' | 'opacity'> & { plane: THREE.Plane | null }
) {
  const ghost = s.opacity < 1;
  for (const base of materials.bases.values()) {
    base.transparent = ghost;
    base.opacity = s.opacity;
    base.depthWrite = !ghost;
  }
  const planes = s.plane ? [s.plane] : [];
  for (const m of [...materials.bases.values(), materials.hover, materials.selected]) {
    m.clippingPlanes = planes;
    m.clipShadows = true;
    m.side = s.plane ? THREE.DoubleSide : THREE.FrontSide; // show the inside of cut meshes
    m.needsUpdate = true;
  }
  for (const m of meshes) {
    const name = m.name;
    m.visible = !s.hidden.has(name) && (!s.isolated || s.isolated.has(name));
    m.material = s.selected.has(name)
      ? materials.selected
      : name === s.hovered
        ? materials.hover
        : (materials.bases.get(m.userData.color as string) ?? materials.hover);
    m.renderOrder = s.selected.has(name) ? 1 : 0;
  }
}

function isShown(o: THREE.Object3D | null): boolean {
  for (let cur = o; cur; cur = cur.parent) if (!cur.visible) return false;
  return true;
}

/** First hit that is visible and not cut away by the clipping plane. */
function firstVisibleHit(e: ThreeEvent<PointerEvent | MouseEvent>, plane: THREE.Plane | null): string | null {
  for (const hit of e.intersections) {
    if (!(hit.object as THREE.Mesh).isMesh || !isShown(hit.object)) continue;
    if (plane && plane.distanceToPoint(hit.point) < 0) continue;
    return hit.object.name || null;
  }
  return null;
}

type SystemModelProps = Pick<ViewerProps, 'hidden' | 'isolated' | 'selected' | 'hovered' | 'opacity'> & {
  system: ViewerSystem;
  plane: THREE.Plane | null;
  onLoaded?: (id: string) => void;
};

/**
 * Generates a system on the device from the recipes in lib/labs/anatomy/procedural (no downloads),
 * in small time slices so the page stays responsive, then shows it.
 */
function SystemModel(props: SystemModelProps) {
  const id = props.system.id;
  const [built, setBuilt] = useState<{ id: AnatomySystemId; meshes: BuiltMesh[] } | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    buildSystemGeometryAsync(id, { signal: ctrl.signal }).then((meshes) => {
      if (meshes) setBuilt({ id, meshes });
    });
    return () => ctrl.abort();
  }, [id]);
  if (!built || built.id !== id) return null;
  return <BuiltSystem {...props} built={built.meshes} />;
}

function BuiltSystem({ system, plane, onLoaded, built, ...state }: SystemModelProps & { built: BuiltMesh[] }) {
  const invalidate = useThree((s) => s.invalidate);
  const materials = useMemo(() => makeMaterials(built.map((b) => b.color)), [built]);
  const group = useMemo(() => {
    const g = new THREE.Group();
    for (const b of built) {
      const mesh = new THREE.Mesh(b.geometry, materials.bases.get(b.color));
      mesh.name = b.name;
      mesh.userData.color = b.color;
      g.add(mesh);
    }
    return g;
  }, [built, materials]);
  const meshes = useMemo(() => group.children as THREE.Mesh[], [group]);

  useEffect(() => {
    onLoaded?.(system.id);
    // Report once per built system.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meshes]);

  const { hidden, isolated, selected, hovered, opacity } = state;
  useLayoutEffect(() => {
    applyMeshState(meshes, materials, { hidden, isolated, selected, hovered, opacity, plane });
    invalidate();
  }, [meshes, materials, hidden, isolated, selected, hovered, opacity, plane, invalidate]);

  // Free GPU memory when the lab is closed.
  useEffect(
    () => () => {
      for (const m of [...materials.bases.values(), materials.hover, materials.selected]) m.dispose();
      for (const b of built) b.geometry.dispose();
    },
    [materials, built]
  );

  return <primitive object={group} visible={system.visible} />;
}

/** Surface point of a mesh closest to its bounding-box centre, so a pin sits on the structure itself. */
function anchorOf(mesh: THREE.Mesh): THREE.Vector3 {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new THREE.Vector3());
  const pos = g.getAttribute('position');
  const p = new THREE.Vector3();
  const best = new THREE.Vector3();
  let bestD = Infinity;
  for (let i = 0; i < pos.count; i += 3) {
    p.fromBufferAttribute(pos, i);
    const d = p.distanceToSquared(c);
    if (d < bestD) {
      bestD = d;
      best.copy(p);
    }
  }
  return best.applyMatrix4(mesh.matrixWorld);
}

const PIN_TONE: Record<PinSpec['tone'], string> = {
  idle: 'border-[#2F6BFF] bg-white text-[#0A1630] dark:bg-[#0A1630] dark:text-white',
  correct: 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  wrong: 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200',
};

function Pins({ pins, onActivate }: { pins: PinSpec[]; onActivate?: ViewerProps['onPinActivate'] }) {
  const [anchors, setAnchors] = useState<ReadonlyMap<string, THREE.Vector3>>(() => new Map());
  // A board can open in the same render that switches its system on, so the meshes may appear a
  // frame later. Look them up on each frame until every pin has its anchor.
  useFrame(({ scene }) => {
    const missing = pins.filter((p) => !anchors.has(p.mesh));
    if (missing.length === 0) return;
    const next = new Map(anchors);
    for (const p of missing) {
      const mesh = scene.getObjectByName(p.mesh) as THREE.Mesh | undefined;
      if (mesh?.isMesh) {
        mesh.updateWorldMatrix(true, false);
        next.set(p.mesh, anchorOf(mesh));
      }
    }
    if (next.size !== anchors.size) setAnchors(next);
  });

  return (
    <>
      {pins.map((p) => {
        const at = anchors.get(p.mesh);
        if (!at) return null;
        return (
          <Html key={p.n} position={at} center zIndexRange={[30, 10]}>
            <button
              type="button"
              aria-label={p.label}
              onClick={(e) => {
                e.stopPropagation();
                onActivate?.(p.n, null);
              }}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes(LABEL_DRAG_TYPE)) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                onActivate?.(p.n, e.dataTransfer.getData(LABEL_DRAG_TYPE) || null);
              }}
              className={cn(
                'flex max-w-[11rem] items-center gap-1 whitespace-nowrap rounded-full border-2 py-0.5 ps-0.5 pe-2 text-[11px] font-semibold shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/50',
                !p.text && 'pe-0.5',
                PIN_TONE[p.tone]
              )}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F6BFF] font-tabular text-[11px] text-white">
                {p.n}
              </span>
              {p.text && <span dir="auto" className="truncate">{p.text}</span>}
            </button>
          </Html>
        );
      })}
    </>
  );
}

/** Animates camera + orbit target; also handles reset. */
function CameraRig({
  focus,
  resetNonce,
  reducedMotion,
  controlsRef,
}: {
  focus: ViewerProps['focus'];
  resetNonce: number;
  reducedMotion: boolean;
  controlsRef: React.RefObject<Controls | null>;
}) {
  const { camera, scene, invalidate } = useThree();
  const goal = useRef<{ target: THREE.Vector3; position: THREE.Vector3 } | null>(null);

  const flyTo = (target: THREE.Vector3, position: THREE.Vector3) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (reducedMotion) {
      controls.target.copy(target);
      camera.position.copy(position);
      controls.update();
      invalidate();
      return;
    }
    goal.current = { target, position };
    invalidate();
  };

  useEffect(() => {
    if (!focus || focus.meshes.length === 0) return;
    const box = new THREE.Box3();
    const names = new Set(focus.meshes);
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && names.has(o.name)) box.expandByObject(o);
    });
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.04);
    const controls = controlsRef.current;
    const dir = camera.position.clone().sub(controls?.target ?? HOME_TARGET).normalize();
    const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    // Keep some context around small structures so the student can see where they sit.
    const distance = Math.min(Math.max((radius / Math.sin(fov / 2)) * 1.6, 0.5), 4.5);
    flyTo(center, center.clone().add(dir.multiplyScalar(distance)));
    // flyTo is recreated each render; the nonce is what triggers a new flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce]);

  useEffect(() => {
    if (resetNonce === 0) return;
    flyTo(HOME_TARGET.clone(), HOME_POSITION.clone());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetNonce]);

  useFrame((_, delta) => {
    const g = goal.current;
    const controls = controlsRef.current;
    if (!g || !controls) return;
    const t = 1 - Math.pow(0.0015, delta);
    controls.target.lerp(g.target, t);
    camera.position.lerp(g.position, t);
    controls.update();
    if (controls.target.distanceTo(g.target) < 0.001 && camera.position.distanceTo(g.position) < 0.001) {
      goal.current = null;
    }
    invalidate();
  });

  return null;
}

/** Orbit the camera around the target from the keyboard (arrows rotate, +/- zoom). */
export function orbitByKey(key: string, camera: THREE.Camera, controls: Controls): boolean {
  const offset = camera.position.clone().sub(controls.target);
  const sph = new THREE.Spherical().setFromVector3(offset);
  const step = Math.PI / 24;
  switch (key) {
    case 'ArrowLeft':
      sph.theta -= step;
      break;
    case 'ArrowRight':
      sph.theta += step;
      break;
    case 'ArrowUp':
      sph.phi = Math.max(0.15, sph.phi - step);
      break;
    case 'ArrowDown':
      sph.phi = Math.min(Math.PI - 0.15, sph.phi + step);
      break;
    case '+':
    case '=':
      sph.radius = Math.max(0.3, sph.radius * 0.85);
      break;
    case '-':
    case '_':
      sph.radius = Math.min(5, sph.radius / 0.85);
      break;
    default:
      return false;
  }
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  controls.update();
  return true;
}

function KeyboardBridge({
  controlsRef,
  register,
}: {
  controlsRef: React.RefObject<Controls | null>;
  register: (fn: ((key: string) => boolean) | null) => void;
}) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    register((key) => {
      const c = controlsRef.current;
      if (!c) return false;
      const handled = orbitByKey(key, camera, c);
      if (handled) invalidate();
      return handled;
    });
    return () => register(null);
  }, [camera, controlsRef, invalidate, register]);
  return null;
}

export default function AnatomyViewer(
  props: ViewerProps & {
    lowPower: boolean;
    registerKeyHandler: (fn: ((key: string) => boolean) | null) => void;
  }
) {
  const controlsRef = useRef<Controls | null>(null);
  const { focus, resetNonce, reducedMotion, lowPower, registerKeyHandler, systems, clip, onSelect, onHover, onSystemLoaded, pins, onPinActivate, ...state } =
    props;
  const plane = useMemo(() => (clip ? clipPlaneFor(clip) : null), [clip]);

  return (
    <>
      <Canvas
        frameloop="demand"
        dpr={lowPower ? [1, 1.25] : [1, 2]}
        gl={{ antialias: !lowPower, powerPreference: 'high-performance', alpha: true, localClippingEnabled: true } as never}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        camera={{ position: HOME_POSITION.toArray(), fov: 35, near: 0.01, far: 50 }}
        onPointerMissed={(e) => {
          if (e.type === 'click') onSelect(null);
        }}
      >
        <hemisphereLight args={['#ffffff', '#5b6b88', 0.9]} />
        <directionalLight position={[2, 3, 3]} intensity={1.6} />
        <directionalLight position={[-2, 1.5, -3]} intensity={0.6} />
        <group
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            const name = firstVisibleHit(e, plane);
            if (name !== state.hovered) onHover(name);
          }}
          onPointerOut={() => onHover(null)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            // Ignore the click that ends an orbit drag.
            if (e.delta > 5) return;
            e.stopPropagation();
            onSelect(firstVisibleHit(e, plane));
          }}
        >
          {systems.map((sys) => (
            <SystemModel key={sys.id} system={sys} plane={plane} onLoaded={onSystemLoaded} {...state} />
          ))}
        </group>
        {pins && pins.length > 0 && <Pins pins={pins} onActivate={onPinActivate} />}
        <OrbitControls
          ref={controlsRef as never}
          makeDefault
          target={HOME_TARGET.toArray()}
          minDistance={0.3}
          maxDistance={5}
          enableDamping={!reducedMotion}
          dampingFactor={0.12}
          screenSpacePanning
        />
        <CameraRig focus={focus} resetNonce={resetNonce} reducedMotion={reducedMotion} controlsRef={controlsRef} />
        <KeyboardBridge controlsRef={controlsRef} register={registerKeyHandler} />
      </Canvas>
    </>
  );
}
