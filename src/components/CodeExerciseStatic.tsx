import React from 'react';
import type { CodeExercise } from '../types/book';

const LABEL = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript' } as const;

/** Versão impressa de um exercício de programação: enunciado, testes e solução. */
export const CodeExerciseStatic: React.FC<{ exercise: CodeExercise }> = ({ exercise }) => (
  <div className="sql-widget sql-print">
    <strong>
      Exercício {exercise.environment === 'pyspark' ? 'PySpark' : LABEL[exercise.language]} — {exercise.title}
    </strong>
    <p style={{ margin: '0.35rem 0' }}>{exercise.prompt}</p>
    <div style={{ fontSize: '0.85rem' }}>Seu código precisa passar em:</div>
    <ul style={{ margin: '0.2rem 0 0.4rem', paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
      {exercise.tests.map((t, i) => (
        <li key={i}>{t.description}</li>
      ))}
    </ul>
    {exercise.hint && <p style={{ margin: '0 0 0.35rem', fontSize: '0.85rem' }}>Dica: {exercise.hint}</p>}
    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Solução:</div>
    <pre className="code-block" style={{ margin: '0.25rem 0 0' }}>
      <code>{exercise.solution}</code>
    </pre>
  </div>
);
