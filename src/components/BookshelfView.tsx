import React from 'react';
import {
  BookOpen,
  Clock,
  FileText,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Book, BookProgressMap, ReviewCardState } from '../types/book';

interface BookshelfViewProps {
  books: Book[];
  customBookIds: Set<string>;
  progress: BookProgressMap;
  dueReviews: ReviewCardState[];
  totalReviewCards: number;
  onOpenBook: (bookId: string) => void;
  onExportPdf: (bookId: string) => void;
  onStartReviews: () => void;
  onOpenImportModal: () => void;
  onRemoveCustomBook: (bookId: string) => void;
}

export const BookshelfView: React.FC<BookshelfViewProps> = ({
  books,
  customBookIds,
  progress,
  dueReviews,
  totalReviewCards,
  onOpenBook,
  onExportPdf,
  onStartReviews,
  onOpenImportModal,
  onRemoveCustomBook,
}) => {
  return (
    <main className="container-wide">
      {/* Hero / Conceito */}
      <section
        className="card"
        style={{
          marginBottom: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
          background: 'var(--bg-surface)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ maxWidth: '64ch' }}>
            <span className="pill pill-accent" style={{ marginBottom: '0.6rem' }}>
              <Sparkles size={13} />
              Leitura Ativa + Ciência Cognitiva
            </span>
            <h1
              className="font-serif-book"
              style={{ margin: '0.2rem 0 0.45rem', fontSize: '2rem', lineHeight: 1.18 }}
            >
              Sua estante de estudo profundo
            </h1>
            <p style={{ margin: 0, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
              Sem vídeos longos e sem releitura passiva. Cada livro segue um{' '}
              <strong>roadmap progressivo</strong>, alterna explicação direta com{' '}
              <strong>analogias simples</strong>, <strong>ilustrações visuais</strong> e{' '}
              <strong>prática de recordação ativa</strong> no final.
            </p>
          </div>

          <button className="btn btn-primary" onClick={onOpenImportModal}>
            <Plus size={16} />
            Novo Livro / Tema
          </button>
        </div>
      </section>

      {/* Fila de Revisão Espaçada */}
      <section
        className="card"
        style={{
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <RotateCcw size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
              Fila de Revisão Espaçada (Hoje)
            </h2>
            {dueReviews.length > 0 ? (
              <span className="pill pill-warning">{dueReviews.length} pendente(s)</span>
            ) : (
              <span className="pill pill-success">Em dia</span>
            )}
          </div>
          <p
            style={{
              margin: '0.35rem 0 0',
              fontSize: '0.88rem',
              color: 'var(--ink-secondary)',
            }}
          >
            {dueReviews.length > 0
              ? 'Revisar agora no intervalo ideal consolida a memória de longo prazo (Cepeda et al. / Dunlosky et al.).'
              : totalReviewCards > 0
                ? `Você tem ${totalReviewCards} cartão(ões) agendado(s) para os próximos dias.`
                : 'Conclua o Caderno de Prática de qualquer capítulo para alimentar sua fila automática.'}
          </p>
        </div>

        <button
          className={dueReviews.length > 0 ? 'btn btn-primary' : 'btn'}
          disabled={dueReviews.length === 0}
          onClick={onStartReviews}
        >
          Revisar agora ({dueReviews.length})
        </button>
      </section>

      {/* Estante */}
      <section>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Biblioteca ({books.length})
          </h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            Dica: peça um tema no Antigravity ou importe um JSON
          </span>
        </div>

        <div className="grid-books">
          {books.map((book) => {
            const bookProg = progress[book.id]?.chapters ?? {};
            const practicedCount = book.chapters.filter(
              (ch) => bookProg[ch.id]?.practiceCompleted
            ).length;
            const totalChapters = book.chapters.length;
            const pct =
              totalChapters > 0 ? Math.round((practicedCount / totalChapters) * 100) : 0;
            const isCustom = customBookIds.has(book.id);

            return (
              <article
                key={book.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.6rem',
                    }}
                  >
                    <span className="pill">{book.topic}</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.78rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <Clock size={13} />
                      {book.estimatedTotalMinutes} min
                    </span>
                  </div>

                  <h3
                    className="font-serif-book"
                    style={{ margin: '0 0 0.35rem', fontSize: '1.32rem', lineHeight: 1.25 }}
                  >
                    {book.title}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.88rem',
                      color: 'var(--ink-secondary)',
                      lineHeight: 1.5,
                    }}
                  >
                    {book.subtitle}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      color: 'var(--ink-secondary)',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <span>
                      {practicedCount}/{totalChapters} capítulos dominados
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-track" style={{ marginBottom: '1rem' }}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => onOpenBook(book.id)}
                    >
                      <BookOpen size={15} />
                      Abrir livro
                    </button>
                    <button
                      className="btn"
                      title="Visualizar e exportar PDF estilo livro"
                      onClick={() => onExportPdf(book.id)}
                    >
                      <FileText size={15} />
                      PDF
                    </button>
                    {isCustom && (
                      <button
                        className="btn btn-ghost"
                        title="Remover livro importado"
                        onClick={() => onRemoveCustomBook(book.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
