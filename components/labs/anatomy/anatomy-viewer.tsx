'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';

// drei's OrbitControls ref type; kept loose to avoid importing three-stdlib types directly.
type Controls = { target: THREE.Vector3; update: () => void; enabled: boolean };

export type ClipAxis = 'x' | 'y' | 'z';

export interface ViewerSystem {
  id: string;
  url: string;
  color: string;
  /** Drawn right now (toggle on and not peeled away). Mounted systems stay loaded when hidden. */
  visible: boolean;
}

export interface ClipState {
  axis: ClipAxis;
  /** 0..1 across the body along the axis. */
  position: number;
  flip: boolean;
}

export interface ViewerProps {
  /** Systems to keep loaded. A system is downloaded the first time it appears here. */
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

/** DOM overlay outside the Canvas (drei <Html> inside a Suspense fallback breaks on React 19 unmount). */
function LoadingProgress() {
  const { progress, active } = useProgress();
  if (!active) return null;
  const pct = Math.round(progress);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div
        role="progressbar"
        aria-label="Loading 3D model"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-48 rounded-[14px] border border-[#E3E8F0] bg-white/95 p-3 text-center text-xs text-[#0A1630] shadow-sm dark:border-[#1E325C] dark:bg-[#0A1630]/95 dark:text-[#FAFBFC]"
      >
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-[#E3E8F0] dark:bg-[#1E325C]">
          <div className="h-full bg-[#2F6BFF] transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <bdi dir="ltr">{pct}%</bdi>
      </div>
    </div>
  );
}

interface SystemMaterials {
  base: THREE.MeshStandardMaterial;
  hover: THREE.MeshStandardMaterial;
  selected: THREE.MeshStandardMaterial;
}

function makeMaterials(color: string): SystemMaterials {
  return {
    base: new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0 }),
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
  materials.base.transparent = ghost;
  materials.base.opacity = s.opacity;
  materials.base.depthWrite = !ghost;
  const planes = s.plane ? [s.plane] : [];
  for (const m of Object.values(materials)) {
    m.clippingPlanes = planes;
    m.clipShadows = true;
    m.side = s.plane ? THREE.DoubleSide : THREE.FrontSide; // show the inside of cut meshes
    m.needsUpdate = true;
  }
  for (const m of meshes) {
    const name = m.name;
    m.visible = !s.hidden.has(name) && (!s.isolated || s.isolated.has(name));
    m.material = s.selected.has(name) ? materials.selected : name === s.hovered ? materials.hover : materials.base;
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

function SystemModel({
  system,
  plane,
  onLoaded,
  ...state
}: Pick<ViewerProps, 'hidden' | 'isolated' | 'selected' | 'hovered' | 'opacity'> & {
  system: ViewerSystem;
  plane: THREE.Plane | null;
  onLoaded?: (id: string) => void;
}) {
  const gltf = useGLTF(system.url, false, true);
  const invalidate = useThree((s) => s.invalidate);
  const materials = useMemo(() => makeMaterials(system.color), [system.color]);
  const meshes = useMemo(() => {
    const list: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh);
    });
    return list;
  }, [gltf.scene]);

  useEffect(() => {
    onLoaded?.(system.id);
    // Report once per loaded model.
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
      for (const m of Object.values(materials)) m.dispose();
      for (const mesh of meshes) mesh.geometry.dispose();
      useGLTF.clear(system.url);
    },
    [materials, meshes, system.url]
  );

  return <primitive object={gltf.scene} visible={system.visible} />;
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
    const distance = Math.min(Math.max((radius / Math.sin(fov / 2)) * 1.25, 0.3), 4.5);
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
  const { focus, resetNonce, reducedMotion, lowPower, registerKeyHandler, systems, clip, onSelect, onHover, onSystemLoaded, ...state } =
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
            // One Suspense per system so a slow download never blanks the others.
            <Suspense key={sys.id} fallback={null}>
              <SystemModel system={sys} plane={plane} onLoaded={onSystemLoaded} {...state} />
            </Suspense>
          ))}
        </group>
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
      <LoadingProgress />
    </>
  );
}
