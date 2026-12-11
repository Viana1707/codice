import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { compareResults, describeSchema, gradeExercise, runOnFreshDb } from '../sqlRunner';
import { validateBook } from '../bookValidator';
import type { Book } from '../../types/book';

const books = Object.values(
  import.meta.glob('../../books/generated/*.json', { eager: true, import: 'default' })
) as Book[];

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await initSqlJs();
});

const setup = `
CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT, cidade TEXT);
INSERT INTO clientes VALUES (1, 'Ana', 'Recife'), (2, 'Bruno', 'Natal'), (3, 'Carla', 'Recife');
`;

describe('sqlRunner', () => {
  it('runs a query on a fresh database and lists the schema', () => {
    const out = runOnFreshDb(SQL, setup, "SELECT nome FROM clientes WHERE cidade = 'Recife'");
    expect(out.error).toBeUndefined();
    expect(out.result?.rows).toEqual([['Ana'], ['Carla']]);
    const schema = describeSchema(SQL, setup);
    expect(schema[0].name).toBe('clientes');
    expect(schema[0].columns.map((c) => c.name)).toEqual(['id', 'nome', 'cidade']);
    expect(schema[0].data.rows).toHaveLength(3);
  });

  it('translates common SQLite errors', () => {
    expect(runOnFreshDb(SQL, setup, 'SELECT * FROM cliente').error).toBe('Tabela não encontrada: cliente');
    expect(runOnFreshDb(SQL, setup, 'SELECT idade FROM clientes').error).toBe('Coluna não encontrada: idade');
  });

  it('grades by values: aliases and row order do not matter unless asked', () => {
    const ex = { setupSql: setup, solutionSql: "SELECT nome AS n FROM clientes WHERE cidade = 'Recife'" };
    expect(gradeExercise(SQL, ex, "SELECT nome FROM clientes WHERE cidade='Recife' ORDER BY nome DESC").verdict?.ok).toBe(true);
    expect(gradeExercise(SQL, ex, 'SELECT nome FROM clientes').verdict?.message).toMatch(/3 linhas; o esperado tem 2/);
    expect(gradeExercise(SQL, ex, 'SELECT nome, cidade FROM clientes').verdict?.message).toMatch(/2 colunas/);
    const ordered = { ...ex, solutionSql: 'SELECT nome FROM clientes ORDER BY nome', orderMatters: true };
    expect(gradeExercise(SQL, ordered, 'SELECT nome FROM clientes ORDER BY nome DESC').verdict?.message).toMatch(/ordem/);
  });

  it('grades data-changing exercises through checkSql', () => {
    const ex = {
      setupSql: setup,
      solutionSql: "UPDATE clientes SET cidade = 'Olinda' WHERE id = 2",
      checkSql: 'SELECT id, cidade FROM clientes ORDER BY id',
    };
    expect(gradeExercise(SQL, ex, "UPDATE clientes SET cidade='Olinda' WHERE nome='Bruno'").verdict?.ok).toBe(true);
    expect(gradeExercise(SQL, ex, "UPDATE clientes SET cidade='Olinda'").verdict?.ok).toBe(false);
  });

  it('names the wrong column when the result is a single row', () => {
    const ex = {
      setupSql: setup,
      solutionSql: "SELECT COUNT(*) AS total, SUM(cidade = 'Recife') AS em_recife FROM clientes",
    };
    expect(gradeExercise(SQL, ex, 'SELECT COUNT(*), COUNT(*) FROM clientes').verdict?.message).toBe(
      'Quase lá. em_recife: seu resultado deu 3, o esperado é 2.'
    );
  });

  it('compares numbers with tolerance and NULLs', () => {
    expect(compareResults({ columns: ['a'], rows: [[0.1 + 0.2]] }, { columns: ['b'], rows: [[0.3]] }).ok).toBe(true);
    expect(compareResults({ columns: ['a'], rows: [[null]] }, { columns: ['a'], rows: [['']] }).ok).toBe(false);
  });
});

describe('exercícios SQL dos livros', () => {
  const exercises = books.flatMap((b) =>
    b.chapters.flatMap((c) => c.sections.flatMap((s) => (s.sqlExercises ?? []).map((x) => ({ book: b.id, x }))))
  );

  it('todo livro com exercícios é válido', () => {
    for (const b of books) expect(validateBook(b).ok).toBe(true);
  });

  it.each(exercises.map(({ book, x }) => [`${book} / ${x.id}`, x] as const))(
    '%s: gabarito roda e devolve resultado',
    (_label, x) => {
      const ref = runOnFreshDb(SQL, x.setupSql, x.solutionSql, x.checkSql);
      expect(ref.error).toBeUndefined();
      expect(ref.result?.columns.length ?? 0).toBeGreaterThan(0);
      expect(gradeExercise(SQL, x, x.solutionSql).verdict?.ok).toBe(true);
      if (x.starterSql?.trim()) {
        expect(gradeExercise(SQL, x, x.starterSql).verdict?.ok ?? false).toBe(false);
      }
    }
  );
});
