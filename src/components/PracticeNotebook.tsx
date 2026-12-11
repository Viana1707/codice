import React, { useState } from 'react';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Book, Chapter, RecallQuality } from '../types/book';
import { ExplainWidget } from './ExplainWidget';

interface PracticeNotebookProps {
  book: Book;
  chapter: Chapter;
  savedFeynmanNotes: Record<string, string>;
  onSaveFeynmanNote: (itemId: string, note: string) => void;
  onCompletePractice: (params: {
    quizCorrect: number;
    quizTotal: number;
    recallRatings: Record<string, RecallQuality>;
  }) => void;
  onBackToChapter: () => void;
  onBackToRoadmap: () => void;
}

const QUALITY_LABELS: Array<{ value: RecallQuality; label: string; hint: string }> = [
  { value: 'again', label: 'Errei', hint: 'Rever amanhã' },
  { value: 'hard', label: 'Difícil', hint: 'Curto prazo' },
  { value: 'good', label: 'Bom', hint: 'Intervalo padrão' },
  { value: 'easy', label: 'Fácil', hint: 'Intervalo longo' },
];

export const PracticeNotebook: React.FC<PracticeNotebookProps> = ({
  book,
  chapter,
  savedFeynmanNotes,
  onSaveFeynmanNote,
  onCompletePractice,
  onBackToChapter,
  onBackToRoadmap,
}) => {
  const { activeRecall, elaboration, interleavedQuiz } = chapter.practice;

  const [recallInputs, setRecallInputs] = useState<Record<string, string>>({});
  const [recallRevealed, setRecallRevealed] = useState<Record<string, boolean>>({});
  const [recallRatings, setRecallRatings] = useState<Record<string, RecallQuality>>({});

  const [elaborationRevealed, setElaborationRevealed] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const allRecallRated = activeRecall.every((item) => Boolean(recallRatings[item.id]));
  const allQuizAnswered = interleavedQuiz.every((q) => quizAnswers[q.id] !== undefined);

  const quizCorrect = interleavedQuiz.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleFinish = () => {
    setSubmitted(true);
    onCompletePractice({
      quizCorrect,
      quizTotal: interleavedQuiz.length,
      recallRatings,
    });
  };

  return (
    <main className="reader-frame">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <button className="btn btn-ghost btn-sm" onClick={onBackToChapter}>
          <ArrowLeft size={15} />
          Voltar ao capítulo
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onBackToRoadmap}>
          Ver Roadmap
        </button>
      </div>

      <header style={{ marginBottom: '2rem' }}>
        <span className="pill pill-accent" style={{ marginBottom: '0.5rem' }}>
          <Brain size={13} />
          Caderno de Prática · Dunlosky et al. (2013)
        </span>
        <h1 className="font-serif-book" style={{ margin: '0.25rem 0', fontSize: '1.9rem' }}>
          Prática do Capítulo {chapter.order}: {chapter.title}
        </h1>
        <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
          {book.title} — Responder sem consultar fixa o conhecimento muito mais do que reler.
        </p>
      </header>

      {/* Bloco 1: Recordação Ativa */}
      <section style={{ marginBottom: '2.25rem' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
          1. Recordação Ativa (Sem olhar o texto)
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activeRecall.map((item, idx) => {
            const isRevealed = Boolean(recallRevealed[item.id]);
            const selectedQuality = recallRatings[item.id];

            return (
              <div key={item.id} className="card">
                <p style={{ margin: '0 0 0.65rem', fontWeight: 600 }}>
                  {idx + 1}. {item.prompt}
                </p>

                <textarea
                  className="textarea-clean"
                  rows={2}
                  placeholder="Escreva o que você lembra antes de revelar..."
                  value={recallInputs[item.id] ?? ''}
                  onChange={(e) =>
                    setRecallInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                />

                {!isRevealed ? (
                  <div style={{ marginTop: '0.75rem' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setRecallRevealed((prev) => ({ ...prev, [item.id]: true }))
                      }
                    >
                      Revelar resposta ideal
                    </button>
                  </div>
                ) : (
                  <div style={{ marginTop: '0.85rem' }}>
                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        padding: '0.8rem 0.95rem',
                        borderRadius: '8px',
                        fontSize: '0.9rem',
                        lineHeight: 1.55,
                        marginBottom: '0.75rem',
                      }}
                    >
                      <strong>Resposta ideal:</strong> {item.idealAnswer}
                    </div>

                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginBottom: '0.4rem' }}>
                      Como foi sua recordação? (agenda a próxima revisão espaçada):
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {QUALITY_LABELS.map((opt) => (
                        <button
                          key={opt.value}
                          className={`btn btn-sm ${selectedQuality === opt.value ? 'btn-primary' : ''}`}
                          onClick={() =>
                            setRecallRatings((prev) => ({ ...prev, [item.id]: opt.value }))
                          }
                        >
                          {opt.label} · {opt.hint}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bloco 2: Interrogação Elaborativa + Feynman */}
      <section style={{ marginBottom: '2.25rem' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
          2. Por quê? & Explique como para uma criança (Self-Explanation)
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {elaboration.map((item) => {
            const revealed = Boolean(elaborationRevealed[item.id]);
            return (
              <div key={item.id} className="card">
                <p style={{ margin: '0 0 0.35rem', fontWeight: 600 }}>
                  <HelpCircle
                    size={15}
                    style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }}
                    color="var(--accent)"
                  />
                  {item.whyQuestion}
                </p>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  {item.feynmanPrompt}
                </p>
                <textarea
                  className="textarea-clean"
                  rows={3}
                  placeholder="Explique com suas próprias palavras de forma simples..."
                  value={savedFeynmanNotes[item.id] ?? ''}
                  onChange={(e) => onSaveFeynmanNote(item.id, e.target.value)}
                />
                <ExplainWidget
                  bookTitle={book.title}
                  topic={`${chapter.title}: ${item.whyQuestion}`}
                  prompt={`${item.whyQuestion} ${item.feynmanPrompt}`}
                  reference={item.modelAnswer}
                  heading="Corrigir com IA"
                  value={savedFeynmanNotes[item.id] ?? ''}
                  onChange={(next) => onSaveFeynmanNote(item.id, next)}
                />
                <div style={{ marginTop: '0.7rem' }}>
                  <button
                    className="btn btn-sm"
                    onClick={() =>
                      setElaborationRevealed((prev) => ({ ...prev, [item.id]: !revealed }))
                    }
                  >
                    {revealed ? 'Ocultar explicação-modelo' : 'Comparar com explicação-modelo'}
                  </button>
                </div>
                {revealed && (
                  <div
                    style={{
                      marginTop: '0.75rem',
                      background: 'var(--eli5-bg)',
                      color: 'var(--eli5-ink)',
                      padding: '0.8rem 0.95rem',
                      borderRadius: '8px',
                      fontSize: '0.9rem',
                      lineHeight: 1.55,
                    }}
                  >
                    <strong>Modelo:</strong> {item.modelAnswer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bloco 3: Quiz Intercalado */}
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
          3. Aplicação & Quiz Intercalado
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {interleavedQuiz.map((q, qIdx) => {
            const chosen = quizAnswers[q.id];
            const showResult = submitted || chosen !== undefined;

            return (
              <div key={q.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600 }}>
                    {qIdx + 1}. {q.question}
                  </span>
                  {q.reviewsPreviousChapter && (
                    <span className="pill">Intercalado (Cap. anterior)</span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {q.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let borderColor = 'var(--border-subtle)';
                    let bg = 'var(--bg-page)';

                    if (showResult && isSelected) {
                      borderColor = isCorrect ? 'var(--success)' : 'var(--danger)';
                      bg = isCorrect ? 'var(--success-soft)' : 'var(--danger-soft)';
                    } else if (showResult && isCorrect) {
                      borderColor = 'var(--success)';
                      bg = 'var(--success-soft)';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={chosen !== undefined}
                        aria-pressed={isSelected}
                        onClick={() =>
                          // First answer is final: the explanation shows right after it,
                          // so allowing changes would let the score be gamed.
                          setQuizAnswers((prev) =>
                            prev[q.id] !== undefined ? prev : { ...prev, [q.id]: optIdx }
                          )
                        }
                        style={{
                          textAlign: 'left',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          border: `1px solid ${borderColor}`,
                          background: bg,
                          color: 'var(--ink-primary)',
                          cursor: chosen === undefined ? 'pointer' : 'default',
                          opacity: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          fontSize: '0.9rem',
                        }}
                      >
                        <span>{opt}</span>
                        {showResult && isSelected && (
                          isCorrect ? (
                            <CheckCircle2 size={16} color="var(--success)" />
                          ) : (
                            <XCircle size={16} color="var(--danger)" />
                          )
                        )}
                      </button>
                    );
                  })}
                </div>

                {showResult && (
                  <p
                    style={{
                      margin: '0.75rem 0 0',
                      fontSize: '0.86rem',
                      color: 'var(--ink-secondary)',
                      lineHeight: 1.5,
                    }}
                  >
                    <strong>Explicação:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Finalizar prática */}
      <div className="card" style={{ background: 'var(--bg-surface)' }}>
        {!submitted ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              {!allRecallRated || !allQuizAnswered
                ? 'Avalie todos os itens de Recordação Ativa e responda ao Quiz para concluir.'
                : 'Tudo pronto! Ao concluir, seus cartões entram na Fila de Revisão Espaçada.'}
            </div>
            <button
              className="btn btn-primary"
              disabled={!allRecallRated || !allQuizAnswered}
              onClick={handleFinish}
            >
              <Sparkles size={15} />
              Concluir Capítulo e Agendar Revisões
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <strong style={{ color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={17} />
                Capítulo {chapter.order} concluído!
              </strong>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Quiz: {quizCorrect}/{interleavedQuiz.length} acertos · {activeRecall.length} cartões agendados na fila espaçada.
              </p>
            </div>
            <button className="btn btn-primary" onClick={onBackToRoadmap}>
              Voltar ao Roadmap
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
