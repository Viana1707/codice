import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { previewIntervalLabel } from '../engine/spacedRepetition';
import { RecallQuality, ReviewCardState } from '../types/book';

interface SpacedReviewViewProps {
  dueCards: ReviewCardState[];
  onGradeCard: (cardId: string, quality: RecallQuality) => void;
  onBackToShelf: () => void;
}

const GRADE_OPTIONS: Array<{ quality: RecallQuality; label: string }> = [
  { quality: 'again', label: 'Errei' },
  { quality: 'hard', label: 'Difícil' },
  { quality: 'good', label: 'Bom' },
  { quality: 'easy', label: 'Fácil' },
];

export const SpacedReviewView: React.FC<SpacedReviewViewProps> = ({
  dueCards,
  onGradeCard,
  onBackToShelf,
}) => {
  const [attempt, setAttempt] = useState('');
  const [revealed, setRevealed] = useState(false);

  const currentCard = dueCards[0];

  const handleGrade = (quality: RecallQuality) => {
    if (!currentCard) return;
    setAttempt('');
    setRevealed(false);
    onGradeCard(currentCard.cardId, quality);
  };

  return (
    <main className="reader-frame">
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={onBackToShelf}>
          <ArrowLeft size={15} />
          Voltar à estante
        </button>
      </div>

      {!currentCard ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <CheckCircle2 size={36} color="var(--success)" style={{ marginBottom: '0.6rem' }} />
          <h1 className="font-serif-book" style={{ margin: '0 0 0.4rem' }}>
            Revisão de hoje concluída!
          </h1>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--ink-secondary)' }}>
            Todos os cartões pendentes foram reagendados no seu intervalo ideal.
          </p>
          <button className="btn btn-primary" onClick={onBackToShelf}>
            Voltar para a estante
          </button>
        </div>
      ) : (
        <section className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <span className="pill pill-accent">
              <RotateCcw size={13} />
              Revisão Espaçada ({dueCards.length} restante{dueCards.length > 1 ? 's' : ''})
            </span>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {currentCard.bookTitle} · {currentCard.chapterTitle}
            </span>
          </div>

          <h2 className="font-serif-book" style={{ margin: '0 0 1rem', fontSize: '1.45rem' }}>
            {currentCard.prompt}
          </h2>

          <textarea
            className="textarea-clean"
            rows={3}
            placeholder="Force a memória a buscar a resposta antes de revelar..."
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
          />

          {!revealed ? (
            <div style={{ marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => setRevealed(true)}>
                Revelar resposta
              </button>
            </div>
          ) : (
            <div style={{ marginTop: '1rem' }}>
              <div
                style={{
                  background: 'var(--bg-surface)',
                  padding: '0.95rem 1.1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  lineHeight: 1.6,
                }}
              >
                <strong>Resposta ideal:</strong> {currentCard.idealAnswer}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {GRADE_OPTIONS.map((opt) => (
                  <button
                    key={opt.quality}
                    className="btn"
                    onClick={() => handleGrade(opt.quality)}
                  >
                    {opt.label} ({previewIntervalLabel(currentCard, opt.quality)})
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
};
