import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Map,
} from 'lucide-react';
import { Book, BookPhase, BookProgressMap } from '../types/book';
import { ReferenceList } from './ReferenceList';

interface RoadmapViewProps {
  book: Book;
  progress: BookProgressMap;
  onBackToShelf: () => void;
  onStartChapter: (chapterId: string, sectionIndex?: number) => void;
  onOpenPractice: (chapterId: string) => void;
  onExportPdf: () => void;
  obsidianCanvasUri?: string;
}

const PHASES: BookPhase[] = ['Fundamentos', 'Mecanismos', 'Aplicação', 'Domínio'];

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  book,
  progress,
  onBackToShelf,
  onStartChapter,
  onOpenPractice,
  onExportPdf,
  obsidianCanvasUri,
}) => {
  const bookProgress = progress[book.id];
  const chapterProgressMap = bookProgress?.chapters ?? {};

  return (
    <main className="container-wide" style={{ maxWidth: '880px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <button className="btn btn-ghost" onClick={onBackToShelf}>
          <ArrowLeft size={16} />
          Voltar à estante
        </button>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {obsidianCanvasUri && (
            <a className="btn" href={obsidianCanvasUri}>
              <ExternalLink size={15} />
              Canvas no Obsidian
            </a>
          )}
          <button className="btn" onClick={onExportPdf}>
            <FileText size={16} />
            Exportar livro em PDF
          </button>
        </div>
      </div>

      {/* Cabeçalho do Livro */}
      <header className="card" style={{ marginBottom: '2rem', background: 'var(--bg-surface)' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
          <span className="pill pill-accent">
            <Map size={13} />
            Roadmap do Livro
          </span>
          <span className="pill">{book.topic}</span>
          <span className="pill">
            <Clock size={13} />
            {book.estimatedTotalMinutes} min totais
          </span>
        </div>

        <h1
          className="font-serif-book"
          style={{ margin: '0.25rem 0 0.5rem', fontSize: '2.1rem', lineHeight: 1.15 }}
        >
          {book.title}
        </h1>
        <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '1rem', lineHeight: 1.55 }}>
          {book.subtitle}
        </p>

        {book.authorNote && (
          <p
            style={{
              margin: '0.85rem 0 0',
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.88rem',
              color: 'var(--ink-secondary)',
            }}
          >
            {book.authorNote}
          </p>
        )}
      </header>

      {/* Fases do Roadmap */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        {PHASES.map((phase) => {
          const phaseChapters = book.chapters.filter((ch) => ch.phase === phase);
          if (phaseChapters.length === 0) return null;

          return (
            <section key={phase}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  marginBottom: '0.85rem',
                }}
              >
                <span className="pill pill-accent">{phase}</span>
                <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {phaseChapters.map((chapter) => {
                  const chProg = chapterProgressMap[chapter.id];
                  const sectionsDone = chProg?.completedSectionIds.length ?? 0;
                  const totalSections = chapter.sections.length;
                  const practiceDone = Boolean(chProg?.practiceCompleted);
                  const firstUnread = chapter.sections.findIndex(
                    (sec) => !chProg?.completedSectionIds.includes(sec.id)
                  );
                  const resumeIndex = Math.min(
                    chProg?.lastSectionIndex ?? (firstUnread >= 0 ? firstUnread : 0),
                    totalSections - 1
                  );
                  const canResume = !practiceDone && (sectionsDone > 0 || resumeIndex > 0);

                  return (
                    <article
                      key={chapter.id}
                      className="card"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1.25rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: '1 1 380px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginBottom: '0.35rem',
                          }}
                        >
                          {practiceDone ? (
                            <CheckCircle2 size={18} color="var(--success)" />
                          ) : (
                            <Circle size={18} color="var(--ink-muted)" />
                          )}
                          <span
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              color: 'var(--ink-muted)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                            }}
                          >
                            Capítulo {chapter.order} · {chapter.estimatedMinutes} min
                          </span>
                          {practiceDone && <span className="pill pill-success">Praticado</span>}
                          {!practiceDone && sectionsDone > 0 && (
                            <span className="pill pill-warning">
                              {sectionsDone}/{totalSections} páginas
                            </span>
                          )}
                        </div>

                        <h2
                          className="font-serif-book"
                          style={{ margin: '0 0 0.35rem', fontSize: '1.35rem' }}
                        >
                          {chapter.title}
                        </h2>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.9rem',
                            color: 'var(--ink-secondary)',
                            lineHeight: 1.5,
                          }}
                        >
                          <strong>Objetivo:</strong> {chapter.objective}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => onStartChapter(chapter.id, canResume ? resumeIndex : 0)}
                        >
                          <BookOpen size={15} />
                          {canResume ? `Continuar leitura (pág. ${resumeIndex + 1})` : 'Ler capítulo'}
                        </button>
                        <button
                          className="btn"
                          onClick={() => onOpenPractice(chapter.id)}
                        >
                          Prática ({chapter.practice.activeRecall.length + chapter.practice.interleavedQuiz.length})
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <ReferenceList title="Referências e leitura complementar" references={book.references} />
    </main>
  );
};
