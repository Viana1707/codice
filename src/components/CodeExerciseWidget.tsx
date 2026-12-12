import React, { useRef, useState } from 'react';
import { CheckCircle2, Circle, Code2, Eye, Lightbulb, Loader2, Play, RotateCcw, XCircle } from 'lucide-react';
import type { CodeExercise, CodeLanguage } from '../types/book';
import type { CodeRunResult } from '../engine/codeRunner';
import { runCode, warmUp } from '../engine/codeClient';
import { markExerciseSolved, readSolvedExercises } from '../engine/exerciseProgress';

const LANGUAGE_LABEL: Record<CodeLanguage, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
};

type Status = 'idle' | 'loading' | 'running';

export const CodeExerciseWidget: React.FC<{ exercise: CodeExercise }> = ({ exercise }) => {
  const [code, setCode] = useState(exercise.starterCode ?? '');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<CodeRunResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solved, setSolved] = useState(() => readSolvedExercises().has(exercise.id));
  const warmed = useRef(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const label = exercise.environment === 'pyspark' ? 'PySpark' : LANGUAGE_LABEL[exercise.language];

  const run = async () => {
    if (status !== 'idle' || !code.trim()) return;
    setStatus('running');
    setFailure(null);
    try {
      const r = await runCode(exercise.language, code, exercise.tests, () => setStatus('loading'), () => setStatus('running'), exercise.environment);
      setResult(r);
      if (!r.error && r.results.length > 0 && r.results.every((t) => t.ok)) {
        setSolved(true);
        markExerciseSolved(exercise.id);
      }
    } catch (e) {
      setResult(null);
      setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      setStatus('idle');
    }
  };

  const reset = () => {
    setCode(exercise.starterCode ?? '');
    setResult(null);
    setFailure(null);
    editorRef.current?.focus();
  };

  const onFocus = () => {
    if (!warmed.current) {
      warmed.current = true;
      warmUp(exercise.language);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void run();
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: a, selectionEnd: b } = el;
      const indent = exercise.language === 'python' ? '    ' : '  ';
      setCode(`${code.slice(0, a)}${indent}${code.slice(b)}`);
      requestAnimationFrame(() => el.setSelectionRange(a + indent.length, a + indent.length));
    }
  };

  const passed = result?.results.filter((t) => t.ok).length ?? 0;
  const total = exercise.tests.length;
  const allOk = !!result && !result.error && passed === total && total > 0;

  return (
    <section className="sql-widget code-widget" aria-label={`Exercício de ${label}: ${exercise.title}`}>
      <header className="sql-widget-header">
        <span className="pill pill-accent">
          <Code2 size={13} />
          Exercício {label}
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
      {exercise.environment === 'pyspark' && (
        <p className="sql-env-note">
          Roda num simulador de PySpark no navegador, com a mesma sintaxe do Databricks (<code>spark</code> já
          existe; importe <code>functions as F</code> e <code>Window</code> como no notebook). Não há{' '}
          <code>spark.sql</code> nem leitura de arquivos aqui.
        </p>
      )}

      <textarea
        ref={editorRef}
        className="sql-editor font-mono-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        rows={Math.min(18, Math.max(6, code.split('\n').length + 1))}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={exercise.language === 'python' ? 'def ...' : 'function ...'}
        aria-label={`Seu código em ${label}`}
      />

      <div className="sql-controls">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => void run()} disabled={status !== 'idle' || !code.trim()}>
          {status === 'idle' ? <Play size={14} /> : <Loader2 size={14} className="spin" />}
          {status === 'loading'
            ? `Carregando ${label}…`
            : status === 'running'
              ? 'Executando…'
              : 'Executar e conferir'}
        </button>
        <span className="sql-muted sql-shortcut">Ctrl+Enter</span>
        <button type="button" className="btn btn-sm" onClick={reset}>
          <RotateCcw size={14} />
          Recomeçar
        </button>
        {exercise.hint && (
          <button type="button" className="btn btn-sm" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint}>
            <Lightbulb size={14} />
            Dica
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={() => setShowSolution((v) => !v)} aria-expanded={showSolution}>
          <Eye size={14} />
          {showSolution ? 'Esconder solução' : 'Ver solução'}
        </button>
      </div>

      {status === 'loading' && (
        <div className="chess-feedback chess-feedback-info">
          Baixando o {label} para o navegador (só na primeira vez, cerca de 12 MB)…
        </div>
      )}

      {showHint && exercise.hint && <div className="chess-feedback chess-feedback-info">💡 {exercise.hint}</div>}

      {showSolution && (
        <div className="sql-solution">
          <pre className="code-block">
            <code>{exercise.solution}</code>
          </pre>
          <button type="button" className="btn btn-sm" onClick={() => setCode(exercise.solution)}>
            Copiar para o editor
          </button>
        </div>
      )}

      {failure && (
        <div className="chess-feedback chess-feedback-bad" role="status">
          {failure}
        </div>
      )}

      {result?.error && (
        <div className="chess-feedback chess-feedback-bad" role="status">
          <strong>Seu código deu erro antes dos testes:</strong>
          <pre className="code-output">{result.error}</pre>
        </div>
      )}

      {result && !result.error && (
        <div className={`chess-feedback ${allOk ? 'chess-feedback-ok' : 'chess-feedback-bad'}`} role="status">
          {allOk
            ? `Correto! Passou nos ${total} testes.`
            : `Passou em ${passed} de ${total} testes. Veja abaixo o que falhou.`}
        </div>
      )}

      {result && !result.error && (
        <ul className="code-tests">
          {result.results.map((t, i) => (
            <li key={i} className={t.ok ? 'is-ok' : 'is-bad'}>
              {t.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
              <div>
                <span>{t.description}</span>
                {t.message && <div className="code-test-msg">{t.message}</div>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!result && (
        <ul className="code-tests code-tests-pending">
          {exercise.tests.map((t, i) => (
            <li key={i}>
              <Circle size={15} />
              <span>{t.description}</span>
            </li>
          ))}
        </ul>
      )}

      {result?.output && (
        <div>
          <span className="sql-muted">Saída do seu código</span>
          <pre className="code-output">{result.output}</pre>
        </div>
      )}
    </section>
  );
};
