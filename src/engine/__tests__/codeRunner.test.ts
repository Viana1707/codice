// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPyodide as loadPyodideRaw } from 'pyodide';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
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
const PRELUDES = { pyspark: readFileSync(resolve('src/engine/pyspark_sim.py'), 'utf8') };
const loadPyodide = () => loadPyodideRaw({ indexURL: `${resolve('node_modules/pyodide')}/` });

beforeAll(async () => {
  if (exercises.some(({ x }) => x.language === 'python')) {
    py = (await loadPyodide()) as unknown as PyodideLike;
  }
}, 120_000);

function run(x: CodeExercise, code: string) {
  return x.language === 'python' ? runPythonTests(py, code, x.tests, x.environment, PRELUDES) : runJsTests(code, x.tests, x.language);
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

describe('simulador de PySpark', () => {
  const sim = (code: string, tests: { description: string; code: string }[]) =>
    runPythonTests(py, code, tests, 'pyspark', PRELUDES);

  it('behaves like PySpark for the operations the books use', async () => {
    py ??= (await loadPyodide()) as unknown as PyodideLike;
    const setup = `
from pyspark.sql import functions as F
from pyspark.sql.window import Window
df = spark.createDataFrame([
    {"id": 1, "cliente": "a", "valor": 10.0, "status": " PAGO ", "ts": "2024-06-01 09:00:00"},
    {"id": 1, "cliente": "a", "valor": 10.0, "status": "criado", "ts": "2024-06-01 08:00:00"},
    {"id": 2, "cliente": "b", "valor": None, "status": "pago", "ts": "2024-06-02 10:00:00"},
    {"id": 3, "cliente": None, "valor": 2.345, "status": "pago", "ts": "2024-06-02 11:00:00"},
])
cli = spark.createDataFrame([("a", "Recife"), ("b", "Natal"), ("c", "Sobral")], ["cliente", "cidade"])
`;
    const checks = [
      ['nulls are false in filter and skipped by sum/count', `
assert df.filter(F.col("valor") > 5).count() == 2
r = df.agg(F.sum("valor").alias("s"), F.count("valor").alias("c"), F.count("*").alias("n")).collect()[0]
assert (r.s, r.c, r.n) == (22.345, 3, 4), r`],
      ['three-valued AND/OR and isNull', `
assert df.filter((F.col("valor") > 100) | F.col("valor").isNull()).count() == 1
assert df.filter(~(F.col("valor") > 5)).count() == 1`],
      ['round is HALF_UP like Spark', `
assert df.select(F.round(F.lit(2.345), 2).alias("r")).first().r == 2.35
assert df.select(F.round(F.lit(0.125), 2).alias("r")).first().r == 0.13`],
      ['groupBy with expressions and aliases', `
r = df.groupBy(F.to_date("ts").alias("dia")).agg(F.countDistinct("id").alias("pedidos")).orderBy("dia")
import datetime
assert _linhas(r) == [{"dia": datetime.date(2024, 6, 1), "pedidos": 1}, {"dia": datetime.date(2024, 6, 2), "pedidos": 2}], _linhas(r)`],
      ['row_number dedup keeps the latest version', `
w = Window.partitionBy("id").orderBy(F.col("ts").desc())
r = df.withColumn("rn", F.row_number().over(w)).filter(F.col("rn") == 1).select("id", F.lower(F.trim("status")).alias("status"))
assert _linhas(r, "id") == [{"id": 1, "status": "pago"}, {"id": 2, "status": "pago"}, {"id": 3, "status": "pago"}], _linhas(r, "id")`],
      ['joins: inner, left, anti and null keys', `
assert df.join(cli, "cliente").count() == 3
assert df.join(cli, "cliente", "left").filter(F.col("cidade").isNull()).count() == 1
assert [r.cliente for r in cli.join(df, "cliente", "left_anti").collect()] == ["c"]
assert df.join(cli, "cliente").columns == ["cliente", "id", "valor", "status", "ts", "cidade"]`],
      ['orderBy desc puts nulls last, asc puts them first', `
assert [r.valor for r in df.orderBy(F.col("valor").desc()).collect()] == [10.0, 10.0, 2.345, None]
assert [r.valor for r in df.orderBy("valor").collect()][0] is None`],
      ['when/otherwise and date comparison with text', `
r = df.select(F.when(F.col("valor").isNull(), "sem valor").when(F.col("valor") > 5, "alto").otherwise("baixo").alias("f"))
assert [x.f for x in r.collect()] == ["alto", "alto", "sem valor", "baixo"]
assert df.filter(F.to_date("ts") >= "2024-06-02").count() == 2`],
      ['python builtins are not shadowed in the reader code', `
assert sum([1, 2]) == 3 and max(1, 5) == 5 and round(2.5) == 2`],
      ['mistakes give clear errors', `
try:
    df.select("nao_existe").collect()
    assert False
except Exception as e:
    assert "não existe" in str(e), str(e)
try:
    df.filter(F.col("valor") > 1 and F.col("id") == 1)
    assert False
except ValueError as e:
    assert "&" in str(e)`],
    ] as const;
    const r = sim(setup, checks.map(([description, code]) => ({ description, code })));
    expect(r.error).toBeUndefined();
    expect(r.results.filter((t) => !t.ok)).toEqual([]);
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
