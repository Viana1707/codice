import type { Database, SqlJsStatic, SqlValue } from 'sql.js';

/** Result of one query: column names and rows (values as SQLite returns them). */
export interface QueryResult {
  columns: string[];
  rows: SqlValue[][];
}

export interface RunOutcome {
  result: QueryResult | null;
  error?: string;
}

export interface TableInfo {
  name: string;
  columns: { name: string; type: string }[];
  data: QueryResult;
}

export interface Verdict {
  ok: boolean;
  message: string;
}

let loader: Promise<SqlJsStatic> | null = null;

/** Loads SQLite (WebAssembly) once, on demand, in the browser. */
export function loadSqlJs(): Promise<SqlJsStatic> {
  if (!loader) {
    loader = Promise.all([
      import('sql.js'),
      import('sql.js/dist/sql-wasm-browser.wasm?url'),
    ]).then(([mod, wasm]) => mod.default({ locateFile: () => wasm.default }));
    loader.catch(() => {
      loader = null;
    });
  }
  return loader;
}

function friendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/^no such table: (.+)$/i, 'Tabela não encontrada: $1')
    .replace(/^no such column: (.+)$/i, 'Coluna não encontrada: $1')
    .replace(/^near "(.+)": syntax error$/i, 'Erro de sintaxe perto de "$1"')
    .replace(/^incomplete input$/i, 'Comando incompleto (faltou fechar algo?)');
}

function freshDb(SQL: SqlJsStatic, setupSql: string): Database {
  const db = new SQL.Database();
  db.exec(setupSql);
  return db;
}

/** Runs a script and returns the last result set it produced. */
function execLast(db: Database, sql: string): QueryResult | null {
  const sets = db.exec(sql);
  const last = sets[sets.length - 1];
  return last ? { columns: last.columns, rows: last.values } : null;
}

/** Runs the reader's SQL on a fresh database built from setupSql. */
export function runOnFreshDb(
  SQL: SqlJsStatic,
  setupSql: string,
  sql: string,
  checkSql?: string
): RunOutcome {
  let db: Database | null = null;
  try {
    db = freshDb(SQL, setupSql);
  } catch (err) {
    return { result: null, error: `Erro ao montar as tabelas do exercício: ${friendlyError(err)}` };
  }
  try {
    const result = execLast(db, sql);
    if (checkSql) return { result: execLast(db, checkSql) };
    return { result };
  } catch (err) {
    return { result: null, error: friendlyError(err) };
  } finally {
    db.close();
  }
}

/** Lists the tables created by setupSql, with columns and all rows. */
export function describeSchema(SQL: SqlJsStatic, setupSql: string): TableInfo[] {
  const db = freshDb(SQL, setupSql);
  try {
    const names = execLast(
      db,
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid"
    );
    return (names?.rows ?? []).map(([name]) => {
      const table = String(name);
      const quoted = `"${table.replace(/"/g, '""')}"`;
      const cols = execLast(db, `PRAGMA table_info(${quoted})`);
      return {
        name: table,
        columns: (cols?.rows ?? []).map((r) => ({ name: String(r[1]), type: String(r[2] || '') })),
        data: execLast(db, `SELECT * FROM ${quoted}`) ?? { columns: [], rows: [] },
      };
    });
  } finally {
    db.close();
  }
}

function normalizeValue(v: SqlValue): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  if (v instanceof Uint8Array) return `blob:${Array.from(v).join(',')}`;
  return `s:${v}`;
}

function rowKey(row: SqlValue[]): string {
  return JSON.stringify(row.map(normalizeValue));
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Compares the reader's result with the expected one. Columns are compared by position
 * (aliases may differ); rows as a multiset unless orderMatters.
 */
export function compareResults(
  expected: QueryResult | null,
  actual: QueryResult | null,
  orderMatters = false
): Verdict {
  if (!actual) {
    return { ok: false, message: 'Seu comando não devolveu nenhuma tabela de resultado. Faltou um SELECT?' };
  }
  const exp = expected ?? { columns: [], rows: [] };
  if (actual.columns.length !== exp.columns.length) {
    return {
      ok: false,
      message: `Seu resultado tem ${plural(actual.columns.length, 'coluna', 'colunas')}; o esperado tem ${plural(exp.columns.length, 'coluna', 'colunas')} (${exp.columns.join(', ')}).`,
    };
  }
  if (actual.rows.length !== exp.rows.length) {
    return {
      ok: false,
      message: `Seu resultado tem ${plural(actual.rows.length, 'linha', 'linhas')}; o esperado tem ${plural(exp.rows.length, 'linha', 'linhas')}. Confira o filtro (WHERE/HAVING) e os JOINs.`,
    };
  }
  const expKeys = exp.rows.map(rowKey);
  const actKeys = actual.rows.map(rowKey);
  const sortedExp = [...expKeys].sort();
  const sortedAct = [...actKeys].sort();
  const sameSet = sortedExp.every((k, i) => k === sortedAct[i]);
  if (!sameSet && exp.rows.length === 1) {
    const diffs = exp.columns
      .map((name, i) => ({ name, want: exp.rows[0][i], got: actual.rows[0][i] }))
      .filter((d) => normalizeValue(d.want) !== normalizeValue(d.got))
      .map((d) => `${d.name}: seu resultado deu ${d.got === null ? 'NULL' : String(d.got)}, o esperado é ${d.want === null ? 'NULL' : String(d.want)}`);
    return { ok: false, message: `Quase lá. ${diffs.join('; ')}.` };
  }
  if (!sameSet) {
    const missing = exp.rows.find((r) => !actKeys.includes(rowKey(r)));
    const sample = missing ? ` Por exemplo, faltou a linha (${missing.map((v) => (v === null ? 'NULL' : String(v))).join(', ')}).` : '';
    return {
      ok: false,
      message: `O número de linhas bate, mas os valores não.${sample} Confira as colunas escolhidas, os cálculos e os arredondamentos.`,
    };
  }
  if (orderMatters && !expKeys.every((k, i) => k === actKeys[i])) {
    return { ok: false, message: 'As linhas estão certas, mas a ordem não. Confira o ORDER BY pedido no enunciado.' };
  }
  return {
    ok: true,
    message: `Correto! ${plural(actual.rows.length, 'linha', 'linhas')} e ${plural(actual.columns.length, 'coluna', 'colunas')}, exatamente como o esperado.`,
  };
}

/** Runs the reader's SQL and the reference solution and returns both results plus the verdict. */
export function gradeExercise(
  SQL: SqlJsStatic,
  ex: { setupSql: string; solutionSql: string; checkSql?: string; orderMatters?: boolean },
  userSql: string
): { outcome: RunOutcome; verdict: Verdict | null } {
  const outcome = runOnFreshDb(SQL, ex.setupSql, userSql, ex.checkSql);
  if (outcome.error) return { outcome, verdict: null };
  const expected = runOnFreshDb(SQL, ex.setupSql, ex.solutionSql, ex.checkSql);
  if (expected.error) {
    return { outcome, verdict: { ok: false, message: `O gabarito do exercício falhou: ${expected.error}` } };
  }
  return { outcome, verdict: compareResults(expected.result, outcome.result, ex.orderMatters) };
}
