import React, { useEffect, useRef, useState } from 'react';
import type { SqlJsStatic } from 'sql.js';
import { CheckCircle2, Database, Lightbulb, Play, RotateCcw, Eye, Table2 } from 'lucide-react';
import type { SqlExercise } from '../types/book';
import {
  describeSchema,
  gradeExercise,
  loadSqlJs,
  type QueryResult,
  type TableInfo,
  type Verdict,
} from '../engine/sqlRunner';

const SOLVED_KEY = 'codice_sql_solved_v1';
const MAX_ROWS_SHOWN = 100;

function readSolved(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SOLVED_KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function markSolved(id: string): void {
  try {
    const set = readSolved();
    set.add(id);
    localStorage.setItem(SOLVED_KEY, JSON.stringify([...set]));
  } catch {
    // storage cheio ou bloqueado: só não lembra o acerto
  }
}

const ResultTable: React.FC<{ result: QueryResult; caption?: string }> = ({ result, caption }) => {
  const shown = result.rows.slice(0, MAX_ROWS_SHOWN);
  return (
    <div className="sql-table-wrap">
      <table className="sql-table">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {result.columns.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, r) => (
            <tr key={r}>
              {row.map((v, c) => (
                <td key={c} className={v === null ? 'sql-null' : typeof v === 'number' ? 'sql-num' : undefined}>
                  {v === null ? 'NULL' : v instanceof Uint8Array ? '(blob)' : String(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {result.rows.length > MAX_ROWS_SHOWN && (
        <p className="sql-muted">Mostrando {MAX_ROWS_SHOWN} de {result.rows.length} linhas.</p>
      )}
      {result.rows.length === 0 && <p className="sql-muted">Nenhuma linha.</p>}
    </div>
  );
};

export const SqlExerciseWidget: React.FC<{ exercise: SqlExercise }> = ({ exercise }) => {
  const [SQL, setSQL] = useState<SqlJsStatic | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [schema, setSchema] = useState<TableInfo[]>([]);
  const [openTable, setOpenTable] = useState<string | null>(null);
  const [code, setCode] = useState(exercise.starterSql ?? '');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solved, setSolved] = useState(() => readSolved().has(exercise.id));
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let alive = true;
    loadSqlJs()
      .then((lib) => {
        if (!alive) return;
        setSQL(lib);
        try {
          setSchema(describeSchema(lib, exercise.setupSql));
        } catch (err) {
          setLoadError(`Não foi possível montar as tabelas: ${err instanceof Error ? err.message : String(err)}`);
        }
      })
      .catch(() => alive && setLoadError('Não foi possível carregar o SQLite no navegador. Recarregue a página.'));
    return () => {
      alive = false;
    };
  }, [exercise.setupSql]);

  const run = () => {
    if (!SQL || !code.trim()) return;
    const { outcome, verdict: v } = gradeExercise(SQL, exercise, code);
    setResult(outcome.result);
    setError(outcome.error ?? null);
    setVerdict(v);
    if (v?.ok) {
      setSolved(true);
      markSolved(exercise.id);
    }
  };

  const reset = () => {
    setCode(exercise.starterSql ?? '');
    setResult(null);
    setError(null);
    setVerdict(null);
    editorRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      run();
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: a, selectionEnd: b } = el;
      const next = `${code.slice(0, a)}  ${code.slice(b)}`;
      setCode(next);
      requestAnimationFrame(() => el.setSelectionRange(a + 2, a + 2));
    }
  };

  const selected = schema.find((t) => t.name === openTable);

  return (
    <section className="sql-widget" aria-label={`Exercício SQL: ${exercise.title}`}>
      <header className="sql-widget-header">
        <span className="pill pill-accent">
          <Database size={13} />
          Exercício SQL
        </span>
        <strong>{exercise.title}</strong>
        {solved && (
          <span className="pill pill-success">
            <CheckCircle2 size={13} />
            Resolvido
          </span>
        )}
      </header>

      <p className="sql-prompt">{exercise.prompt}</p>

      {loadError && <div className="chess-feedback chess-feedback-bad">{loadError}</div>}

      {schema.length > 0 && (
        <div className="sql-schema">
          <span className="sql-muted">
            <Table2 size={13} /> Tabelas (clique para ver os dados):
          </span>
          <div className="sql-schema-list">
            {schema.map((t) => (
              <button
                key={t.name}
                type="button"
                className={`sql-schema-item ${openTable === t.name ? 'is-open' : ''}`}
                onClick={() => setOpenTable(openTable === t.name ? null : t.name)}
                aria-expanded={openTable === t.name}
              >
                <strong>{t.name}</strong>
                <span>({t.columns.map((c) => c.name).join(', ')})</span>
                <span className="sql-muted">{t.data.rows.length} linhas</span>
              </button>
            ))}
          </div>
          {selected && <ResultTable result={selected.data} caption={selected.name} />}
        </div>
      )}

      <textarea
        ref={editorRef}
        className="sql-editor font-mono-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={onKeyDown}
        rows={Math.min(14, Math.max(5, code.split('\n').length + 1))}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="SELECT ... FROM ...;"
        aria-label="Sua consulta SQL"
      />

      <div className="sql-controls">
        <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={!SQL || !code.trim()}>
          <Play size={14} />
          {SQL ? 'Executar e conferir' : 'Carregando SQLite…'}
        </button>
        <span className="sql-muted sql-shortcut">Ctrl+Enter</span>
        <button type="button" className="btn btn-sm" onClick={reset}>
          <RotateCcw size={14} />
          Limpar
        </button>
        {exercise.hint && (
          <button type="button" className="btn btn-sm" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint}>
            <Lightbulb size={14} />
            Dica
          </button>
        )}
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setShowSolution((v) => !v)}
          aria-expanded={showSolution}
        >
          <Eye size={14} />
          {showSolution ? 'Esconder solução' : 'Ver solução'}
        </button>
      </div>

      {showHint && exercise.hint && <div className="chess-feedback chess-feedback-info">💡 {exercise.hint}</div>}

      {showSolution && (
        <div className="sql-solution">
          <pre className="code-block">
            <code>{exercise.solutionSql}</code>
          </pre>
          <button type="button" className="btn btn-sm" onClick={() => setCode(exercise.solutionSql)}>
            Copiar para o editor
          </button>
        </div>
      )}

      {error && (
        <div className="chess-feedback chess-feedback-bad" role="status">
          Erro no SQL: {error}
        </div>
      )}
      {verdict && (
        <div className={`chess-feedback ${verdict.ok ? 'chess-feedback-ok' : 'chess-feedback-bad'}`} role="status">
          {verdict.message}
        </div>
      )}
      {result && <ResultTable result={result} caption={exercise.checkSql ? 'Conferência após o seu comando' : 'Seu resultado'} />}
    </section>
  );
};
