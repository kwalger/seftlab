// Builds the scene meshes for one body system from the catalog and the geometry recipes.
// Runs entirely on the user's device; nothing is downloaded.

import type * as THREE from 'three';
import { ANATOMY_STRUCTURES } from '../structures';
import type { AnatomySystemId } from '../types';
import { recipeFor } from './recipes';

export interface BuiltMesh {
  /** Mesh name = structure id. */
  name: string;
  color: string;
  geometry: THREE.BufferGeometry;
}

function* meshSteps(system: AnatomySystemId): Generator<BuiltMesh> {
  for (const s of ANATOMY_STRUCTURES) {
    if (s.system !== system || !s.meshName) continue;
    const r = recipeFor(s.key);
    if (!r) continue; // the test suite checks that every mesh has a recipe
    const geometry = r.recipe.build(r.side);
    geometry.computeBoundingSphere();
    yield { name: s.meshName, color: r.recipe.color, geometry };
  }
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Timing via the User Timing API ("anatomy:build:<system>"): visible in the browser's Performance
 * panel and readable with performance.getEntriesByName(). `workMs` is the time spent computing,
 * the measure's duration the wall time (longer when the work is sliced).
 */
function report(system: AnatomySystemId, start: number, workMs: number, meshes: number, slices: number) {
  try {
    performance.measure(`anatomy:build:${system}`, {
      start,
      detail: { meshes, slices, workMs: Math.round(workMs * 10) / 10 },
    });
  } catch {
    // User Timing missing or too old: timing is optional.
  }
}

/** Build every mesh of one system in one go (tests and scripts). */
export function buildSystemGeometry(system: AnatomySystemId): BuiltMesh[] {
  const start = now();
  const out = [...meshSteps(system)];
  report(system, start, now() - start, out.length, 1);
  return out;
}

/** Hand control back to the browser so it can paint and handle input. */
function yieldToBrowser(): Promise<void> {
  if (typeof MessageChannel === 'undefined') return new Promise((r) => setTimeout(r, 0));
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      ch.port1.close();
      resolve();
    };
    ch.port2.postMessage(null);
  });
}

/**
 * Same result as buildSystemGeometry, computed in slices of about `budgetMs` with a yield to the
 * browser in between, so building the skeleton (~200 ms on a desktop, several times that on a
 * phone) never freezes the page. Resolves to null if aborted; meshes built so far are disposed.
 */
export async function buildSystemGeometryAsync(
  system: AnatomySystemId,
  { budgetMs = 8, signal }: { budgetMs?: number; signal?: AbortSignal } = {}
): Promise<BuiltMesh[] | null> {
  const start = now();
  const out: BuiltMesh[] = [];
  const steps = meshSteps(system);
  let work = 0;
  let slices = 0;
  for (;;) {
    await yieldToBrowser();
    if (signal?.aborted) {
      for (const m of out) m.geometry.dispose();
      return null;
    }
    slices++;
    const sliceStart = now();
    let done = false;
    while (now() - sliceStart < budgetMs) {
      const next = steps.next();
      if (next.done) {
        done = true;
        break;
      }
      out.push(next.value);
    }
    work += now() - sliceStart;
    if (done) break;
  }
  report(system, start, work, out.length, slices);
  return out;
}
