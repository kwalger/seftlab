'use client';

const DB_NAME = 'seftlab_smart_accounting_db';
const DB_VERSION = 1;
const STORE_WORKBOOKS = 'workbooks';
const STORE_MODULES = 'modules_progress';

export interface ModulesProgressRecord {
  id: 'student_progress';
  completedExercises: Record<string, boolean>;
  quizScores: Record<string, number>;
  updatedAt: string;
}

function openAccountingDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_WORKBOOKS)) {
          db.createObjectStore(STORE_WORKBOOKS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_MODULES)) {
          db.createObjectStore(STORE_MODULES, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveWorkbookToIdb<T>(
  key: string,
  payload: T
): Promise<boolean> {
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // تجاهل امتلاء localStorage
  }

  const db = await openAccountingDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_WORKBOOKS, 'readwrite');
      const store = tx.objectStore(STORE_WORKBOOKS);
      store.put({
        key,
        payload,
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadWorkbookFromIdb<T>(key: string): Promise<T | null> {
  const db = await openAccountingDb();
  if (db) {
    const idbResult = await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_WORKBOOKS, 'readonly');
        const store = tx.objectStore(STORE_WORKBOOKS);
        const req = store.get(key);
        req.onsuccess = () => {
          const rec = req.result as { key: string; payload?: T } | undefined;
          db.close();
          resolve(rec?.payload ?? null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (idbResult) return idbResult;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore corrupted fallback
  }
  return null;
}

export async function saveModuleProgressToIdb(
  progress: ModulesProgressRecord
): Promise<boolean> {
  try {
    window.localStorage.setItem(
      'seftlab_accounting_modules_progress_v1',
      JSON.stringify(progress)
    );
  } catch {
    // ignore
  }

  const db = await openAccountingDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MODULES, 'readwrite');
      tx.objectStore(STORE_MODULES).put(progress);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadModuleProgressFromIdb(): Promise<ModulesProgressRecord> {
  const fallback: ModulesProgressRecord = {
    id: 'student_progress',
    completedExercises: {},
    quizScores: {},
    updatedAt: '',
  };

  const db = await openAccountingDb();
  if (db) {
    const rec = await new Promise<ModulesProgressRecord | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_MODULES, 'readonly');
        const req = tx.objectStore(STORE_MODULES).get('student_progress');
        req.onsuccess = () => {
          db.close();
          resolve((req.result as ModulesProgressRecord | undefined) ?? null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (rec) return rec;
  }

  try {
    const raw = window.localStorage.getItem(
      'seftlab_accounting_modules_progress_v1'
    );
    if (raw) return JSON.parse(raw) as ModulesProgressRecord;
  } catch {
    // ignore
  }
  return fallback;
}
