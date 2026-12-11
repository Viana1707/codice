import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  PenTool,
  Timer,
} from 'lucide-react';
import { Book, Chapter, ReaderPreferences } from '../types/book';
import { ProseContent } from './ProseContent';
import { SvgIllustration } from './SvgIllustration';
import { ChessBoardWidget } from './ChessBoardWidget';
import { SqlExerciseWidget } from './SqlExerciseWidget';
import { CodeExerciseWidget } from './CodeExerciseWidget';
import { ReferenceList } from './ReferenceList';
import { ExplainWidget } from './ExplainWidget';

interface BookReaderViewProps {
  book: Book;
  chapter: Chapter;
  sectionIndex: number;
  completedSectionIds: string[];
  preferences: ReaderPreferences;
  onChangeSection: (nextIndex: number) => void;
  onPassMicroCheck: (sectionId: string, sectionIndex: number) => void;
  onOpenPractice: () => void;
  onBackToRoadmap: () => void;
  onUpdatePreferences: (next: ReaderPreferences) => void;
}

export const BookReaderView: React.FC<BookReaderViewProps> = ({
  book,
  chapter,
  sectionIndex,
  completedSectionIds,
  preferences,
  onChangeSection,
  onPassMicroCheck,
  onOpenPractice,
  onBackToRoadmap,
  onUpdatePreferences,
}) => {
  const section = chapter.sections[sectionIndex];
  const isAlreadyChecked = completedSectionIds.includes(section.id);

  const [userAttempt, setUserAttempt] = useState('');
  const [answerRevealed, setAnswerRevealed] = useState(isAlreadyChecked);
  const [focusMode, setFocusMode] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [eli5Open, setEli5Open] = useState(preferences.showEli5Expanded);

  // Reset per-page state only when the page itself changes. Depending on
  // completedSectionIds here would wipe the user's attempt the moment the
  // checkpoint is validated (progress update => new array => effect re-runs).
  useEffect(() => {
    setUserAttempt('');
    setAnswerRevealed(isAlreadyChecked);
    setEli5Open(preferences.showEli5Expanded);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const isLastSection = sectionIndex === chapter.sections.length - 1;

  const handleRevealCheckpoint = () => {
    setAnswerRevealed(true);
    onPassMicroCheck(section.id, sectionIndex);
  };

  return (
    <div className="reader-frame">
      {/* Barra de controle do leitor */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          paddingBottom: '1rem',
          marginBottom: '1.75rem',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {!focusMode && (
            <button className="btn btn-ghost btn-sm" onClick={onBackToRoadmap}>
              <ArrowLeft size={15} />
              Roadmap
            </button>
          )}
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
            {book.title} · Cap. {chapter.order} ({sectionIndex + 1}/{chapter.sections.length})
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {/* Timer de foco */}
          <button
            className={`btn btn-sm ${timerRunning ? 'btn-primary' : ''}`}
            onClick={() => {
              if (secondsLeft === 0) setSecondsLeft(20 * 60);
              setTimerRunning((v) => !v);
            }}
            title="Timer silencioso de leitura profunda (20 min)"
          >
            <Timer size={14} />
            {mins}:{secs}
          </button>

          {/* Tamanho da fonte */}
          <button
            className="btn btn-sm"
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                fontSizePx: Math.max(16, preferences.fontSizePx - 1),
              })
            }
            aria-label="Diminuir fonte"
          >
            A-
          </button>
          <button
            className="btn btn-sm"
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                fontSizePx: Math.min(24, preferences.fontSizePx + 1),
              })
            }
            aria-label="Aumentar fonte"
          >
            A+
          </button>

          {/* Modo Foco */}
          <button
            className="btn btn-sm"
            onClick={() => setFocusMode((v) => !v)}
            title="Alternar Modo Foco Profundo"
          >
            {focusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {focusMode ? 'Sair do Foco' : 'Foco'}
          </button>
        </div>
      </div>

      {/* Cabeçalho da Página do Capítulo */}
      <header style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span className="pill pill-accent">{chapter.phase}</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
            Capítulo {chapter.order}: {chapter.title}
          </span>
        </div>
        <h1
          className="font-serif-book"
          style={{ margin: '0.2rem 0 0', fontSize: '2rem', lineHeight: 1.2 }}
        >
          {section.heading}
        </h1>
      </header>

      {/* Conteúdo Principal (Essência) */}
      <article
        style={{
          fontSize: `${preferences.fontSizePx}px`,
          lineHeight: preferences.lineHeight,
        }}
      >
        <ProseContent text={section.essence} />

        {/* Ilustração Visual (Codificação Dupla) */}
        {section.illustration && (
          <SvgIllustration
            svg={section.illustration.svg}
            caption={section.illustration.caption}
          />
        )}

        {section.boards?.map((b) => (
          <ChessBoardWidget key={b.id} board={b} />
        ))}

        {section.sqlExercises?.map((x) => (
          <SqlExerciseWidget key={x.id} exercise={x} />
        ))}

        {section.codeExercises?.map((x) => (
          <CodeExerciseWidget key={x.id} exercise={x} />
        ))}

        {/* Explicação Nível Criança (ELI5) */}
        {section.eli5 && (
          <aside className="eli5-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.92rem' }}>
                <Baby size={17} />
                Como para uma criança: {section.eli5.title}
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setEli5Open((v) => !v)}
              >
                {eli5Open ? <EyeOff size={14} /> : <Eye size={14} />}
                {eli5Open ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {eli5Open && (
              <div style={{ marginTop: '0.6rem', fontSize: '0.95rem', lineHeight: 1.65 }}>
                <ProseContent text={section.eli5.analogy} />
              </div>
            )}
          </aside>
        )}

        {/* Exemplo Técnico */}
        {section.technicalExample && (
          <aside className="tech-box">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                fontSize: '0.92rem',
                marginBottom: '0.35rem',
              }}
            >
              <Code2 size={17} color="var(--accent)" />
              Exemplo Técnico: {section.technicalExample.title}
            </div>
            <pre className="code-block">
              <code>{section.technicalExample.codeOrCase}</code>
            </pre>
            <div style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
              <ProseContent text={section.technicalExample.walkthrough} />
            </div>
          </aside>
        )}
      </article>

      {/* Checkpoint Anti-Skimming (Delgado et al. 2018) */}
      <section className="microcheck-box">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '0.5rem',
          }}
        >
          <span className="pill pill-accent">Checkpoint de Compreensão</span>
          {answerRevealed && (
            <span className="pill pill-success">
              <CheckCircle2 size={13} />
              Página validada
            </span>
          )}
        </div>

        <p style={{ margin: '0.4rem 0 0.75rem', fontWeight: 600, fontSize: '0.98rem' }}>
          {section.microCheck.question}
        </p>

        {!answerRevealed && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <textarea
              className="textarea-clean"
              rows={2}
              placeholder="Tente resumir sua resposta aqui ou mentalmente antes de revelar (evita a ilusão de competência)..."
              value={userAttempt}
              onChange={(e) => setUserAttempt(e.target.value)}
            />
            <div>
              <button className="btn btn-primary" onClick={handleRevealCheckpoint}>
                Revelar resposta e validar página
              </button>
            </div>
          </div>
        )}

        {answerRevealed && (
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.85rem 1rem',
              fontSize: '0.93rem',
              lineHeight: 1.6,
            }}
          >
            {userAttempt.trim() && (
              <p style={{ margin: '0 0 0.55rem', color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                <strong>Sua resposta:</strong> {userAttempt}
              </p>
            )}
            <p style={{ margin: 0 }}>
              <strong>Resposta-chave:</strong> {section.microCheck.answer}
            </p>
          </div>
        )}
      </section>

      {/* Técnica Feynman com IA (voz ou texto) */}
      <ExplainWidget
        bookTitle={book.title}
        topic={section.heading}
        prompt={`Explique "${section.heading}" como se ensinasse a alguém que nunca viu o assunto.`}
        reference={[
          section.essence,
          section.eli5 ? `Analogia: ${section.eli5.analogy}` : '',
          section.technicalExample ? `Exemplo técnico (${section.technicalExample.title}): ${section.technicalExample.walkthrough}` : '',
          `Ponto-chave: ${section.microCheck.question} ${section.microCheck.answer}`,
        ]
          .filter(Boolean)
          .join('\n\n')}
      />

      {/* Paginação inferior */}
      {isLastSection && (
        <ReferenceList title="Para se aprofundar" references={chapter.furtherReading} />
      )}

      <footer
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginTop: '2rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <button
          className="btn"
          disabled={sectionIndex === 0}
          onClick={() => onChangeSection(sectionIndex - 1)}
        >
          <ArrowLeft size={15} />
          Página anterior
        </button>

        {!isLastSection ? (
          <button
            className="btn btn-primary"
            disabled={!answerRevealed}
            onClick={() => onChangeSection(sectionIndex + 1)}
          >
            Próxima página
            <ArrowRight size={15} />
          </button>
        ) : (
          <button
            className="btn btn-primary"
            disabled={!answerRevealed}
            onClick={onOpenPractice}
          >
            <PenTool size={15} />
            Ir para Caderno de Prática
          </button>
        )}
      </footer>
    </div>
  );
};
