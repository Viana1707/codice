/// <reference lib="webworker" />
// Runs exercise code away from the page: an infinite loop here can be killed by the page
// (worker.terminate) without freezing the reader.
import {
  PYODIDE_CDN,
  runJsTests,
  runPythonTests,
  type PyodideLike,
  type RunRequest,
  type WorkerMessage,
} from './codeRunner';
import pysparkSim from './pyspark_sim.py?raw';

let pyodide: Promise<PyodideLike> | null = null;
let pythonReady = false;

function loadPython(): Promise<PyodideLike> {
  if (!pyodide) {
    pyodide = import(/* @vite-ignore */ `${PYODIDE_CDN}pyodide.mjs`)
      .then((mod: { loadPyodide: (opts: { indexURL: string }) => Promise<PyodideLike> }) =>
        mod.loadPyodide({ indexURL: PYODIDE_CDN })
      )
      .catch((err: unknown) => {
        pyodide = null;
        throw err;
      });
  }
  return pyodide;
}

const PRELUDES = { pyspark: pysparkSim };

const post = (msg: WorkerMessage) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg);

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  const { id, language, code, tests, environment } = event.data;
  try {
    if (language === 'python') {
      if (!pythonReady) post({ id, type: 'loading' });
      let py: PyodideLike;
      try {
        py = await loadPython();
        pythonReady = true;
      } catch {
        post({ id, type: 'failed', error: 'Não foi possível baixar o Python. Verifique a conexão com a internet e tente de novo.' });
        return;
      }
      post({ id, type: 'started' });
      post({ id, type: 'done', result: runPythonTests(py, code, tests, environment, PRELUDES) });
      return;
    }
    post({ id, type: 'started' });
    post({ id, type: 'done', result: runJsTests(code, tests, language) });
  } catch (err) {
    post({ id, type: 'failed', error: err instanceof Error ? err.message : String(err) });
  }
};
