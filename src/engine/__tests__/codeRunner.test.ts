// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPyodide as loadPyodideRaw } from 'pyodide';
import { resolve } from 'node:path';
import { runJsTests, runPythonTests, type PyodideLike } from '../codeRunner';
import { validateBook } from '../bookValidator';
import { comoInternetFuncionaBook } from '../../books/como-a-internet-funciona';
import { metaAprenderLendoBook } from '../../books/meta-aprender-lendo';
import type { Book, CodeExercise } from '../../types/book';

const generated = Object.values(
  import.meta.glob('../../books/generated/*.json', { eager: true, import: 'default' })
) as Book[];
const books: Book[] = [...generated, comoInternetFuncionaBook, metaAprenderLendoBook];

const exercises = books.flatMap((b) =>
  b.chapters.flatMap((c) => c.sections.flatMap((s) => (s.codeExercises ?? []).map((x) => ({ book: b.id, x }))))
);

let py: PyodideLike;
const loadPyodide = () => loadPyodideRaw({ indexURL: `${resolve('node_modules/pyodide')}/` });

beforeAll(async () => {
  if (exercises.some(({ x }) => x.language === 'python')) {
    py = (await loadPyodide()) as unknown as PyodideLike;
  }
}, 120_000);

function run(x: CodeExercise, code: string) {
  return x.language === 'python' ? runPythonTests(py, code, x.tests) : runJsTests(code, x.tests, x.language);
}

describe('runJsTests', () => {
  const tests = [
    { description: 'soma', code: 'assertEqual(soma([1, 2, 3]), 6);' },
    { description: 'vazio', code: 'assertEqual(soma([]), 0);' },
  ];

  it('passes a correct solution and captures console output', () => {
    const r = runJsTests('function soma(xs) { console.log("ok", xs.length); return xs.reduce((a, b) => a + b, 0); }', tests);
    expect(r.error).toBeUndefined();
    expect(r.results.every((t) => t.ok)).toBe(true);
    expect(r.output).toBe('ok 3\nok 0');
  });

  it('reports which test failed and why', () => {
    const r = runJsTests('function soma(xs) { return xs.length ? xs[0] : 0; }', tests);
    expect(r.results[0]).toEqual({ description: 'soma', ok: false, message: 'esperado 6, recebido 1' });
    expect(r.results[1].ok).toBe(true);
  });

  it('reports syntax and runtime errors in the reader code', () => {
    expect(runJsTests('function soma(xs) { return ', tests).error).toMatch(/sintaxe/i);
    expect(runJsTests('null.x;', tests).error).toMatch(/TypeError/);
  });

  it('runs TypeScript by removing the types', () => {
    const r = runJsTests('function soma(xs: number[]): number { return xs.reduce((a, b) => a + b, 0); }', tests, 'typescript');
    expect(r.results.every((t) => t.ok)).toBe(true);
  });
});

describe('runPythonTests', () => {
  it('passes, fails with the assert message and reports errors', async () => {
    py ??= (await loadPyodide()) as unknown as PyodideLike;
    const tests = [
      { description: 'dobro', code: 'assert dobro(2) == 4, f"recebido {dobro(2)}"' },
      { description: 'zero', code: 'assert dobro(0) == 0' },
    ];
    const ok = runPythonTests(py, 'def dobro(x):\n    print("chamou", x)\n    return x * 2', tests);
    expect(ok.results.map((t) => t.ok)).toEqual([true, true]);
    expect(ok.output).toContain('chamou 2');

    const bad = runPythonTests(py, 'def dobro(x):\n    return x + 2', tests);
    expect(bad.results[0]).toEqual({ description: 'dobro', ok: true });
    expect(bad.results[1]).toEqual({ description: 'zero', ok: false, message: 'a condição testada deu falso' });

    const wrong = runPythonTests(py, 'def dobro(x):\n    return x * 3', tests);
    expect(wrong.results[0].message).toBe('recebido 6');

    const err = runPythonTests(py, 'def dobro(x):\n  return x *', tests);
    expect(err.error).toMatch(/SyntaxError/);
    expect(err.error).toMatch(/Seu código/);
  }, 120_000);
});

describe('exercícios de programação dos livros', () => {
  it('os livros são válidos', () => {
    for (const b of books) { const v = validateBook(b); expect(v.ok ? [] : v.errors).toEqual([]); }
  });

  it.each(exercises.map(({ book, x }) => [`${book} / ${x.id} (${x.language})`, x] as const))(
    '%s: a solução passa em todos os testes e o código inicial não',
    (_label, x) => {
      const ok = run(x, x.solution);
      expect(ok.error).toBeUndefined();
      expect(ok.results.filter((t) => !t.ok)).toEqual([]);
      if (x.starterCode?.trim()) {
        const start = run(x, x.starterCode);
        expect(Boolean(start.error) || start.results.some((t) => !t.ok)).toBe(true);
      }
    },
    60_000
  );
});
