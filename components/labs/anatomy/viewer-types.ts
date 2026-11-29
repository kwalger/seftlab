// Types and constants shared between the 3D viewer and the rest of the lab UI.
// Kept free of three.js on purpose: the viewer is loaded with next/dynamic, and any *value* imported
// from anatomy-viewer.tsx would pull three.js (~280 KB gzipped) into the page's first load.

import type { AnatomySystemId } from '@/lib/labs/anatomy/types';

export type ClipAxis = 'x' | 'y' | 'z';

export interface ViewerSystem {
  id: AnatomySystemId;
  /** Drawn right now (toggle on and not peeled away). Mounted systems stay built when hidden. */
  visible: boolean;
}

/** A numbered label pin on a structure (labeling quiz). */
export interface PinSpec {
  n: number;
  mesh: string;
  /** Name placed on the pin, if any. */
  text: string | null;
  tone: 'idle' | 'correct' | 'wrong';
  /** Accessible label for the pin button. */
  label: string;
}

/** Drag-and-drop payload type for label chips. */
export const LABEL_DRAG_TYPE = 'application/x-seft-anatomy-label';

export interface ClipState {
  axis: ClipAxis;
  /** 0..1 across the body along the axis. */
  position: number;
  flip: boolean;
}
