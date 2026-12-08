'use client';

/**
 * Lazily starts the Pyodide Web Worker (`/workers/pyodide-worker.js`) the
 * first time a student runs or starts typing code. Each run has a time limit;
 * if student code never finishes (e.g. an infinite loop) the worker is
 * terminated and a fresh one is started on the next run.
 */

export type RunnerStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

export interface RunResult {
  ok: boolean;
  stdout: string;
  /** Python traceback text when `ok` is false */
  error?: string;
  timedOut?: boolean;
}

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

const LOAD_TIMEOUT_MS = 60_000;

class PythonRunner {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  private warmPromise: Promise<boolean> | null = null;
  private listeners = new Set<(s: RunnerStatus) => void>();
  status: RunnerStatus = 'idle';

  onStatus(fn: (s: RunnerStatus) => void) {
    this.listeners.add(fn);
    fn(this.status);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private setStatus(s: RunnerStatus) {
    this.status = s;
    this.listeners.forEach((fn) => fn(s));
  }

  private ensureWorker(): Worker | null {
    if (this.worker) return this.worker;
    if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
    const w = new Worker('/workers/pyodide-worker.js');
    w.onmessage = (e: MessageEvent) => {
      const { id, type, ...rest } = e.data || {};
      const p = this.pending.get(id);
      if (!p) return;
      this.pending.delete(id);
      if (type === 'load_error') p.reject(new Error(rest.error || 'load failed'));
      else p.resolve({ type, ...rest });
    };
    w.onerror = () => {
      this.pending.forEach((p) => p.reject(new Error('worker error')));
      this.pending.clear();
      this.kill();
      this.setStatus('unavailable');
    };
    this.worker = w;
    return w;
  }

  private send<T>(msg: Record<string, unknown>, timeoutMs: number): Promise<T> {
    const w = this.ensureWorker();
    if (!w) return Promise.reject(new Error('no worker support'));
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(Object.assign(new Error('timeout'), { timeout: true }));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v as T);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      w.postMessage({ id, ...msg });
    });
  }

  private kill() {
    this.worker?.terminate();
    this.worker = null;
    this.warmPromise = null;
  }

  /** Start downloading/initialising Python in the background. Resolves to false if it cannot load. */
  warm(): Promise<boolean> {
    if (this.status === 'ready') return Promise.resolve(true);
    if (!this.warmPromise) {
      this.setStatus('loading');
      this.warmPromise = this.send<{ type: string }>({ type: 'warm' }, LOAD_TIMEOUT_MS)
        .then(() => {
          this.setStatus('ready');
          return true;
        })
        .catch(() => {
          this.kill();
          this.setStatus('unavailable');
          return false;
        });
    }
    return this.warmPromise;
  }

  /** Run code; returns null if the Python engine could not be loaded at all. */
  async run(code: string, timeoutMs = 8_000): Promise<RunResult | null> {
    const ok = await this.warm();
    if (!ok) return null;
    try {
      const res = await this.send<{ ok: boolean; stdout: string; error?: string }>({ type: 'run', code }, timeoutMs);
      return { ok: res.ok, stdout: res.stdout ?? '', error: res.error };
    } catch (err) {
      if ((err as { timeout?: boolean }).timeout) {
        // the student's code is still running (likely an endless loop): stop it
        this.pending.forEach((p) => p.reject(new Error('terminated')));
        this.pending.clear();
        this.kill();
        this.setStatus('idle');
        return { ok: false, stdout: '', timedOut: true };
      }
      return null;
    }
  }
}

let runner: PythonRunner | null = null;
export function getPythonRunner(): PythonRunner {
  if (!runner) runner = new PythonRunner();
  return runner;
}

/** Last line of a Python traceback, e.g. "NameError: name 'x' is not defined". */
export function lastTracebackLine(error: string | undefined): string {
  if (!error) return '';
  const lines = error.trim().split('\n').filter(Boolean);
  return lines[lines.length - 1] ?? '';
}
