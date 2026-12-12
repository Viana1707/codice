import { transform } from 'sucrase';
import type { CodeEnvironment, CodeLanguage, CodeTest } from '../types/book';

/** Outcome of one test. */
export interface TestResult {
  description: string;
  ok: boolean;
  message?: string;
}

/** Outcome of running the reader's code followed by the exercise tests. */
export interface CodeRunResult {
  /** Everything printed (print / console.log). */
  output: string;
  /** Error raised by the reader's own code (syntax or runtime), before the tests. */
  error?: string;
  results: TestResult[];
}

export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const MAX_OUTPUT_CHARS = 20000;

function clip(text: string): string {
  return text.length > MAX_OUTPUT_CHARS ? `${text.slice(0, MAX_OUTPUT_CHARS)}\n… (saída cortada)` : text;
}

// ---------------- JavaScript / TypeScript ----------------

function formatValue(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === undefined) return 'undefined';
  if (typeof v === 'function') return `[função ${v.name || 'anônima'}]`;
  if (typeof v === 'bigint') return `${v}n`;
  try {
    const json = JSON.stringify(v, (_k, val) => (val instanceof Map ? Object.fromEntries(val) : val instanceof Set ? [...val] : val));
    return json === undefined ? String(v) : json;
  } catch {
    return String(v);
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Map && b instanceof Map) {
    return a.size === b.size && [...a].every(([k, v]) => b.has(k) && deepEqual(v, b.get(k)));
  }
  if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((v) => b.has(v));
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  return (
    ka.length === kb.length &&
    ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}

class AssertionFailure extends Error {}

const assert = (cond: unknown, message?: string) => {
  if (!cond) throw new AssertionFailure(message || 'a condição testada deu falso');
};
const assertEqual = (actual: unknown, expected: unknown, message?: string) => {
  if (!deepEqual(actual, expected)) {
    throw new AssertionFailure(`${message ? `${message}: ` : ''}esperado ${formatValue(expected)}, recebido ${formatValue(actual)}`);
  }
};
const assertClose = (actual: unknown, expected: number, tol = 1e-6, message?: string) => {
  if (typeof actual !== 'number' || !(Math.abs(actual - expected) <= tol)) {
    throw new AssertionFailure(
      `${message ? `${message}: ` : ''}esperado ${expected} (±${tol}), recebido ${formatValue(actual)}`
    );
  }
};

function errorText(e: unknown): string {
  if (e instanceof AssertionFailure) return e.message;
  if (e instanceof Error) return `${e.name}: ${e.message}`;
  return String(e);
}

/** Converts TypeScript to plain JavaScript (types are removed, not checked). */
export function transpileTs(code: string): string {
  return transform(code, { transforms: ['typescript'], disableESTransforms: true }).code;
}

/**
 * Runs the reader's JavaScript, then each test in the same function scope.
 * Must run inside a Worker in the browser (it executes arbitrary code).
 */
export function runJsTests(code: string, tests: CodeTest[], language: 'javascript' | 'typescript' = 'javascript'): CodeRunResult {
  const logs: string[] = [];
  const out = (...args: unknown[]) => logs.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' '));
  const fakeConsole = { log: out, info: out, warn: out, error: out, debug: out, table: out };

  let userJs: string;
  let testJs: string[];
  try {
    userJs = language === 'typescript' ? transpileTs(code) : code;
    testJs = tests.map((t) => (language === 'typescript' ? transpileTs(t.code) : t.code));
  } catch (e) {
    return { output: '', error: `Erro de sintaxe: ${e instanceof Error ? e.message : String(e)}`, results: [] };
  }

  const body = [
    userJs,
    ';\nreturn [',
    testJs.map((t) => `() => {\n${t}\n}`).join(',\n'),
    '];',
  ].join('\n');

  let fn: (...args: unknown[]) => Array<() => void>;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    fn = new Function('console', 'assert', 'assertEqual', 'assertClose', body) as typeof fn;
  } catch (e) {
    return { output: '', error: `Erro de sintaxe: ${e instanceof Error ? e.message : String(e)}`, results: [] };
  }

  let checks: Array<() => void>;
  try {
    checks = fn(fakeConsole, assert, assertEqual, assertClose);
  } catch (e) {
    return { output: clip(logs.join('\n')), error: errorText(e), results: [] };
  }

  const results = tests.map((t, i) => {
    try {
      checks[i]();
      return { description: t.description, ok: true };
    } catch (e) {
      return { description: t.description, ok: false, message: errorText(e) };
    }
  });
  return { output: clip(logs.join('\n')), results };
}

// ---------------- Python (Pyodide) ----------------

/** Minimal slice of the Pyodide API used here (keeps this file free of the package types). */
interface PyDict {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  destroy?: () => void;
}

export interface PyodideLike {
  globals: { get(name: string): (...args: unknown[]) => unknown };
  runPython(code: string, options?: { globals?: unknown }): unknown;
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
  setStdin(options: { stdin: () => string | null }): void;
}

/** Keeps the part of a Python traceback that points at the reader's code. */
export function cleanPythonError(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  const lines = raw.trim().split('\n');
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  const kept = start >= 0 ? lines.slice(start) : lines.slice(-1);
  return kept.join('\n').replace(/File "<exec>"/g, 'Seu código');
}

function pythonAssertMessage(e: unknown): string {
  const raw = (e instanceof Error ? e.message : String(e)).trim();
  const last = raw.split('\n').pop() ?? raw;
  if (/^AssertionError:?\s*$/.test(last)) return 'a condição testada deu falso';
  return last.replace(/^AssertionError:\s*/, '');
}

/** Runs the reader's Python, then each test, in a fresh namespace. */
/** Source of each optional Python environment, installed before the reader's code. */
export type PythonPreludes = Partial<Record<CodeEnvironment, string>>;

export function runPythonTests(
  py: PyodideLike,
  code: string,
  tests: CodeTest[],
  environment?: CodeEnvironment,
  preludes: PythonPreludes = {}
): CodeRunResult {
  const out: string[] = [];
  py.setStdout({ batched: (t) => out.push(t) });
  py.setStderr({ batched: (t) => out.push(t) });
  py.setStdin({
    stdin: () => {
      throw new Error('input() não funciona nos exercícios: escreva funções que recebem os valores como parâmetros.');
    },
  });
  const ns = py.globals.get('dict')() as PyDict;
  if (environment) {
    const source = preludes[environment];
    if (!source) return { output: '', error: `Ambiente "${environment}" indisponível.`, results: [] };
    // The simulator runs as its own module, so names like sum/max/round stay Python's own
    // in the reader's code; only `spark` (as in a Databricks notebook) and the test helper leak.
    const env = py.globals.get('dict')() as PyDict;
    py.runPython(source, { globals: env });
    ns.set('spark', env.get('spark'));
    ns.set('_linhas', env.get('linhas'));
    env.destroy?.();
  }
  try {
    py.runPython(code, { globals: ns });
  } catch (e) {
    return { output: clip(out.join('\n')), error: cleanPythonError(e), results: [] };
  }
  const results = tests.map((t) => {
    try {
      py.runPython(t.code, { globals: ns });
      return { description: t.description, ok: true };
    } catch (e) {
      return { description: t.description, ok: false, message: pythonAssertMessage(e) };
    }
  });
  ns.destroy?.();
  return { output: clip(out.join('\n')), results };
}

// ---------------- Worker protocol ----------------

export interface RunRequest {
  id: number;
  language: CodeLanguage;
  code: string;
  tests: CodeTest[];
  environment?: CodeEnvironment;
}

export type WorkerMessage =
  | { id: number; type: 'loading' }
  | { id: number; type: 'started' }
  | { id: number; type: 'done'; result: CodeRunResult }
  | { id: number; type: 'failed'; error: string };
