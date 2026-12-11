import React from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Book } from '../types/book';
import { ProseContent } from './ProseContent';
import { SvgIllustration } from './SvgIllustration';
import { ChessBoardStatic } from './ChessBoardStatic';
import { SqlExerciseStatic } from './SqlExerciseStatic';
import { CodeExerciseStatic } from './CodeExerciseStatic';
import { ReferenceList } from './ReferenceList';

interface BookPrintExportProps {
  book: Book;
  onBack: () => void;
}

export const BookPrintExport: React.FC<BookPrintExportProps> = ({ book, onBack }) => {
  return (
    <div className="print-book-root">
      {/* Barra superior (oculta na impressão/PDF) */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          padding: '0.85rem 1rem',
          marginBottom: '1.5rem',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '10px',
          flexWrap: 'wrap',
        }}
      >
        <button className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={15} />
          Voltar ao livro
        </button>

        <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
          Dica: escolha <strong>&quot;Salvar como PDF&quot;</strong> na janela de impressão para gerar seu livro offline.
        </div>

        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
          <Printer size={15} />
          Imprimir / Salvar PDF
        </button>
      </div>

      {/* Capa e Sumário / Roadmap */}
      <section className="print-cover">
        <p style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)', margin: '0 0 0.75rem' }}>
          Códice · Edição de Estudo Profundo · {book.topic}
        </p>
        <h1 className="font-serif-book" style={{ fontSize: '2.5rem', lineHeight: 1.12, margin: '0 0 0.75rem' }}>
          {book.title}
        </h1>
        <p style={{ fontSize: '1.12rem', color: 'var(--ink-secondary)', margin: '0 0 1.25rem', lineHeight: 1.5 }}>
          {book.subtitle}
        </p>
        <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', margin: 0 }}>
          Tempo estimado de leitura e prática: {book.estimatedTotalMinutes} minutos · {book.chapters.length} capítulos
        </p>
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 className="font-serif-book" style={{ fontSize: '1.5rem', marginBottom: '0.85rem' }}>
          Roadmap de Aprendizado
        </h2>
        <ol style={{ paddingLeft: '1.35rem', lineHeight: 1.7 }}>
          {book.roadmap.map((node) => (
            <li key={node.chapterId} style={{ marginBottom: '0.55rem' }}>
              <strong>[{node.phase}] {node.title}</strong> ({node.estimatedMinutes} min) —{' '}
              <span style={{ color: 'var(--ink-secondary)' }}>{node.summary}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Capítulos completos */}
      {book.chapters.map((chapter) => (
        <article key={chapter.id} className="print-chapter">
          <header style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)' }}>
              {chapter.phase} · Capítulo {chapter.order} · {chapter.estimatedMinutes} min
            </div>
            <h2 className="font-serif-book" style={{ fontSize: '1.9rem', margin: '0.25rem 0 0.45rem' }}>
              {chapter.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--ink-secondary)' }}>
              <strong>Objetivo:</strong> {chapter.objective}
            </p>
          </header>

          {chapter.sections.map((section) => (
            <section key={section.id} style={{ marginBottom: '2rem' }}>
              <h3 className="font-serif-book" style={{ fontSize: '1.38rem', marginBottom: '0.65rem' }}>
                {section.heading}
              </h3>

              <ProseContent text={section.essence} />

              {section.illustration && (
                <SvgIllustration
                  svg={section.illustration.svg}
                  caption={section.illustration.caption}
                />
              )}

              {section.boards?.map((b) => (
                <ChessBoardStatic key={b.id} board={b} />
              ))}

              {section.sqlExercises?.map((x) => (
                <SqlExerciseStatic key={x.id} exercise={x} />
              ))}

              {section.codeExercises?.map((x) => (
                <CodeExerciseStatic key={x.id} exercise={x} />
              ))}

              {section.eli5 && (
                <div className="eli5-box">
                  <strong>Como para uma criança — {section.eli5.title}</strong>
                  <div style={{ marginTop: '0.4rem' }}>
                    <ProseContent text={section.eli5.analogy} />
                  </div>
                </div>
              )}

              {section.technicalExample && (
                <div className="tech-box">
                  <strong>Exemplo Técnico — {section.technicalExample.title}</strong>
                  <pre className="code-block">
                    <code>{section.technicalExample.codeOrCase}</code>
                  </pre>
                  <ProseContent text={section.technicalExample.walkthrough} />
                </div>
              )}

              <div className="print-avoid-break" style={{ padding: '0.7rem 0.95rem', borderLeft: '3px solid var(--accent)', background: 'var(--bg-surface)', borderRadius: '6px' }}>
                <strong>Checkpoint rápido:</strong> {section.microCheck.question}
              </div>
            </section>
          ))}

          <ReferenceList title="Para se aprofundar" references={chapter.furtherReading} printUrls />

          {/* Caderno de Prática impresso (sem spoiler das respostas) */}
          <section className="print-avoid-break" style={{ marginTop: '1.75rem', paddingTop: '1rem', borderTop: '1px dashed var(--border-subtle)' }}>
            <h3 className="font-serif-book" style={{ fontSize: '1.3rem', marginBottom: '0.65rem' }}>
              Caderno de Prática — Capítulo {chapter.order}
            </h3>

            <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>Recordação Ativa:</p>
            <ol style={{ paddingLeft: '1.35rem', marginBottom: '1rem' }}>
              {chapter.practice.activeRecall.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.75rem' }}>
                  {item.prompt}
                  <div style={{ borderBottom: '1px dotted var(--border-subtle)', height: '1.6rem', marginTop: '0.35rem' }} />
                </li>
              ))}
            </ol>

            <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>Por quê? & Explique Simples:</p>
            <ul style={{ paddingLeft: '1.35rem', marginBottom: '1rem' }}>
              {chapter.practice.elaboration.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.75rem' }}>
                  {item.whyQuestion} <em>({item.feynmanPrompt})</em>
                  <div style={{ borderBottom: '1px dotted var(--border-subtle)', height: '1.8rem', marginTop: '0.35rem' }} />
                </li>
              ))}
            </ul>

            <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>Quiz de Aplicação:</p>
            <ol style={{ paddingLeft: '1.35rem' }}>
              {chapter.practice.interleavedQuiz.map((q) => (
                <li key={q.id} style={{ marginBottom: '0.75rem' }}>
                  <div>{q.question}</div>
                  <ul style={{ listStyle: 'none', paddingLeft: '0.5rem', marginTop: '0.25rem' }}>
                    {q.options.map((opt, idx) => (
                      <li key={idx}>( ) {String.fromCharCode(65 + idx)}. {opt}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </article>
      ))}

      {/* Apêndice: Gabarito Comentado */}
      <section className="print-appendix">
        <h2 className="font-serif-book" style={{ fontSize: '1.8rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
          Apêndice — Gabarito Comentado
        </h2>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
          Consulte apenas depois de tentar responder sem ajuda.
        </p>

        {book.chapters.map((chapter) => (
          <div key={chapter.id} style={{ marginTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
              Capítulo {chapter.order}: {chapter.title}
            </h3>

            <ul style={{ paddingLeft: '1.25rem', fontSize: '0.9rem', lineHeight: 1.55 }}>
              {chapter.sections.map((sec) => (
                <li key={sec.id} style={{ marginBottom: '0.35rem' }}>
                  <strong>Checkpoint ({sec.heading}):</strong> {sec.microCheck.answer}
                </li>
              ))}
              {chapter.practice.activeRecall.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.35rem' }}>
                  <strong>Recordação ({item.prompt}):</strong> {item.idealAnswer}
                </li>
              ))}
              {chapter.practice.elaboration.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.35rem' }}>
                  <strong>Elaboração ({item.whyQuestion}):</strong> {item.modelAnswer}
                </li>
              ))}
              {chapter.practice.interleavedQuiz.map((q, qIdx) => (
                <li key={q.id} style={{ marginBottom: '0.35rem' }}>
                  <strong>Quiz {qIdx + 1}:</strong> Alternativa {String.fromCharCode(65 + q.correctIndex)} — {q.explanation}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {book.references && book.references.length > 0 && (
        <section className="print-appendix">
          <ReferenceList title="Referências" references={book.references} printUrls />
        </section>
      )}
    </div>
  );
};
