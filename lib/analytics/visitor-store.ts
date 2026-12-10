import {
  batchGetFirestoreDocsServer,
  incrementFirestoreFieldsServer,
  isFirebaseAdminConfigured,
} from '@/lib/firebase-admin';
import { analyticsCollection } from '@/lib/analytics/visitor-stats';

/**
 * تخزين عدّادات الزوار: فايرستور (مستند لكل يوم).
 * بالتطوير بس: إذا فايرستور مش شغّال (مفتاح محلي منتهي مثلاً) بنخزّن بالذاكرة
 * عشان نقدر نجرّب اللوحة بأرقام حقيقية. بالإنتاج ما في أي fallback.
 */

export type StorageKind = 'firestore' | 'memory-dev' | 'none';

const isDev = process.env.NODE_ENV === 'development';
type Tree = Record<string, unknown>;
const devStore: Record<string, Tree> = {};

/** بيقسم field path على النقاط برا الـ backticks وبيفك الاقتباس */
function splitFieldPath(path: string): string[] {
  const out: string[] = [];
  let buf = '';
  let quoted = false;
  for (let i = 0; i < path.length; i += 1) {
    const ch = path[i];
    if (quoted && ch === '\\') {
      buf += path[i + 1] ?? '';
      i += 1;
    } else if (ch === '`') {
      quoted = !quoted;
    } else if (ch === '.' && !quoted) {
      out.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  out.push(buf);
  return out;
}

function applyToMemory(docs: Record<string, Record<string, number>>) {
  for (const [docId, incs] of Object.entries(docs)) {
    const root = (devStore[docId] ||= {});
    for (const [fieldPath, by] of Object.entries(incs)) {
      const parts = splitFieldPath(fieldPath);
      let node: Tree = root;
      for (const key of parts.slice(0, -1)) {
        node = (node[key] ||= {}) as Tree;
      }
      const leaf = parts[parts.length - 1];
      node[leaf] = (typeof node[leaf] === 'number' ? (node[leaf] as number) : 0) + by;
    }
  }
}

export async function recordIncrements(
  docs: Record<string, Record<string, number>>
): Promise<StorageKind> {
  if (isFirebaseAdminConfigured()) {
    try {
      await incrementFirestoreFieldsServer(analyticsCollection(), docs);
      return 'firestore';
    } catch (err) {
      if (!isDev) throw err;
      console.warn('[visitors] Firestore unavailable in dev, using memory store');
    }
  }
  if (isDev) {
    applyToMemory(docs);
    return 'memory-dev';
  }
  return 'none';
}

export async function readDays(
  dayIds: string[]
): Promise<{ storage: StorageKind; docs: Record<string, Tree | null> }> {
  if (isFirebaseAdminConfigured()) {
    try {
      const docs = await batchGetFirestoreDocsServer(analyticsCollection(), dayIds);
      return { storage: 'firestore', docs };
    } catch (err) {
      if (!isDev) throw err;
    }
  }
  if (isDev) {
    const docs: Record<string, Tree | null> = {};
    for (const id of dayIds) docs[id] = devStore[id] ?? null;
    return { storage: 'memory-dev', docs };
  }
  return { storage: 'none', docs: {} };
}
