/* Python runtime for the Python lab: Pyodide inside a Web Worker.
 * Loaded on demand only, so pages stay light. Running in a worker keeps the
 * page responsive, and the page can terminate it if student code never ends.
 */
/* global importScripts, loadPyodide */
const PYODIDE_VERSION = '0.26.4';
const BASE_URL = 'https://cdn.jsdelivr.net/pyodide/v' + PYODIDE_VERSION + '/full/';

let ready = null;

function load() {
  if (!ready) {
    ready = (async () => {
      importScripts(BASE_URL + 'pyodide.js');
      return loadPyodide({ indexURL: BASE_URL });
    })();
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}

self.onmessage = async (event) => {
  const { id, type, code } = event.data || {};
  let py;
  try {
    py = await load();
  } catch (err) {
    self.postMessage({ id, type: 'load_error', error: String(err && err.message ? err.message : err) });
    return;
  }
  if (type === 'warm') {
    self.postMessage({ id, type: 'ready' });
    return;
  }

  const out = [];
  py.setStdout({ batched: (line) => out.push(line) });
  py.setStderr({ batched: (line) => out.push(line) });
  // a fresh namespace per run, so one exercise never leaks variables into the next
  const globals = py.globals.get('dict')();
  try {
    await py.runPythonAsync(String(code || ''), { globals });
    self.postMessage({ id, type: 'result', ok: true, stdout: out.join('\n') });
  } catch (err) {
    const message = String(err && err.message ? err.message : err);
    self.postMessage({ id, type: 'result', ok: false, stdout: out.join('\n'), error: message });
  } finally {
    globals.destroy();
  }
};
