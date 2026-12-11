import React from 'react';
import type { SqlExercise } from '../types/book';

/** Versão impressa de um exercício SQL: enunciado, dica e solução. */
export const SqlExerciseStatic: React.FC<{ exercise: SqlExercise }> = ({ exercise }) => {
  const tables = Array.from(exercise.setupSql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)/gi)).map(
    (m) => m[1]
  );
  return (
    <div className="sql-widget sql-print">
      <strong>Exercício SQL — {exercise.title}</strong>
      <p style={{ margin: '0.35rem 0' }}>{exercise.prompt}</p>
      {tables.length > 0 && (
        <p className="sql-muted" style={{ margin: '0 0 0.35rem' }}>
          Tabelas: {tables.join(', ')}
        </p>
      )}
      {exercise.hint && <p style={{ margin: '0 0 0.35rem', fontSize: '0.85rem' }}>Dica: {exercise.hint}</p>}
      <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Solução:</div>
      <pre className="code-block" style={{ margin: '0.25rem 0 0' }}>
        <code>{exercise.solutionSql}</code>
      </pre>
    </div>
  );
};
