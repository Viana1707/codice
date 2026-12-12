import type { CodeEnvironment, CodeLanguage, CodeTest } from '../types/book';
import type { CodeRunResult, WorkerMessage } from './codeRunner';

const TIME_LIMIT_MS = 8000;

type Pending = {
  resolve: (r: CodeRunResult) => void;
  reject: (e: Error) => void;
  onLoading?: () => void;
  onStarted?: () => void;
  timer?: number;
};

/** One worker per kind of runtime, so the Python download happens once per page. */
const workers = new Map<'python' | 'js', Worker>();
const pending = new Map<number, Pending>();
let nextId = 1;

function kindOf(language: CodeLanguage): 'python' | 'js' {
  return language === 'python' ? 'python' : 'js';
}

function getWorker(kind: 'python' | 'js'): Worker {
  let w = workers.get(kind);
  if (!w) {
    w = new Worker(new URL('./codeWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const msg = e.data;
      const p = pending.get(msg.id);
      if (!p) return;
      if (msg.type === 'loading') p.onLoading?.();
      else if (msg.type === 'started') {
        p.onStarted?.();
        p.timer = window.setTimeout(() => {
          killWorker(kind);
          pending.delete(msg.id);
          p.reject(
            new Error(
              `Seu código passou de ${TIME_LIMIT_MS / 1000} segundos e foi interrompido. Verifique se há um laço infinito (while sem condição de parada, recursão sem caso base).`
            )
          );
        }, TIME_LIMIT_MS);
      } else {
        window.clearTimeout(p.timer);
        pending.delete(msg.id);
        if (msg.type === 'done') p.resolve(msg.result);
        else p.reject(new Error(msg.error));
      }
    };
    w.onerror = (e) => {
      e.preventDefault();
      for (const [id, p] of pending) {
        window.clearTimeout(p.timer);
        p.reject(new Error('O ambiente de execução falhou. Tente de novo.'));
        pending.delete(id);
      }
      killWorker(kind);
    };
    workers.set(kind, w);
  }
  return w;
}

function killWorker(kind: 'python' | 'js'): void {
  workers.get(kind)?.terminate();
  workers.delete(kind);
}

/** Starts the runtime early (used when the reader focuses the editor). */
export function warmUp(language: CodeLanguage): void {
  if (language === 'python') {
    void runCode('python', 'pass', []).catch(() => {});
  } else {
    getWorker('js');
  }
}

/** Runs the reader's code and the exercise tests in a worker, with a time limit. */
export function runCode(
  language: CodeLanguage,
  code: string,
  tests: CodeTest[],
  onLoading?: () => void,
  onStarted?: () => void,
  environment?: CodeEnvironment
): Promise<CodeRunResult> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onLoading, onStarted });
    getWorker(kindOf(language)).postMessage({ id, language, code, tests, environment });
  });
}
