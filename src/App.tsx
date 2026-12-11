import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FolderGit2, Moon, DatabaseBackup, Sun, FileText, Sparkles } from 'lucide-react';
import { BUILT_IN_BOOKS } from './books';
import { BookPrintExport } from './components/BookPrintExport';
import { BookReaderView } from './components/BookReaderView';
import { BookshelfView } from './components/BookshelfView';
import { BackupModal } from './components/BackupModal';
import { AiSettingsModal } from './components/AiSettingsModal';
import { OPEN_AI_SETTINGS_EVENT, hasAiKey } from './engine/aiClient';
import { ObsidianModal } from './components/ObsidianModal';
import { PracticeNotebook } from './components/PracticeNotebook';
import { RoadmapView } from './components/RoadmapView';
import { SpacedReviewView } from './components/SpacedReviewView';
import {
  ObsidianConfig,
  ObsidianStatusResponse,
  buildObsidianOpenUri,
  fetchObsidianStatus,
  loadObsidianConfig,
  saveObsidianConfig,
  syncVaultToObsidian,
} from './engine/obsidianClient';
import { getBookCanvasPath } from './engine/obsidianExporter';
import { getDueReviews, scheduleNextReview } from './engine/spacedRepetition';
import {
  completeChapterPractice,
  getChapterProgress,
  loadCustomBooks,
  loadPreferences,
  loadProgress,
  loadReviewCards,
  markSectionCompleted,
  removeCustomBook,
  markSectionOpened,
  saveFeynmanNote,
  savePreferences,
  saveReviewCards,
} from './engine/storage';
import {
  Book,
  BookProgressMap,
  ReaderPreferences,
  ReadingTheme,
  RecallQuality,
  ReviewCardState,
} from './types/book';

type AppRoute =
  | { view: 'shelf' }
  | { view: 'roadmap'; bookId: string }
  | { view: 'reader'; bookId: string; chapterId: string; sectionIndex: number }
  | { view: 'practice'; bookId: string; chapterId: string }
  | { view: 'print'; bookId: string }
  | { view: 'review' };

const THEME_OPTIONS: Array<{ value: ReadingTheme; label: string; icon: React.ReactNode }> = [
  { value: 'paper', label: 'Papel', icon: <BookOpen size={14} /> },
  { value: 'editorial', label: 'Claro', icon: <Sun size={14} /> },
  { value: 'night', label: 'Noturno', icon: <Moon size={14} /> },
];

/** Custom books override built-in ones with the same id. */
function mergeBooks(customBooks: Book[]): Book[] {
  const map = new Map<string, Book>();
  for (const b of customBooks) map.set(b.id, b);
  for (const b of BUILT_IN_BOOKS) {
    if (!map.has(b.id)) map.set(b.id, b);
  }
  return Array.from(map.values());
}

export function App() {
  const [customBooks, setCustomBooks] = useState<Book[]>(() => loadCustomBooks());
  const [progress, setProgress] = useState<BookProgressMap>(() => loadProgress());
  const [preferences, setPreferences] = useState<ReaderPreferences>(() => loadPreferences());
  const [reviews, setReviews] = useState<ReviewCardState[]>(() => loadReviewCards());
  const [route, setRoute] = useState<AppRoute>({ view: 'shelf' });
  const [showImportModal, setShowImportModal] = useState(false);
  const [showObsidianModal, setShowObsidianModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiReady, setAiReady] = useState(hasAiKey);

  useEffect(() => {
    const open = () => setShowAiModal(true);
    const sync = () => setAiReady(hasAiKey());
    window.addEventListener(OPEN_AI_SETTINGS_EVENT, open);
    window.addEventListener('codice:ai-settings-changed', sync);
    return () => {
      window.removeEventListener(OPEN_AI_SETTINGS_EVENT, open);
      window.removeEventListener('codice:ai-settings-changed', sync);
    };
  }, []);
  const [obsidianConfig, setObsidianConfig] = useState<ObsidianConfig>(() => loadObsidianConfig());
  const [obsidianStatus, setObsidianStatus] = useState<ObsidianStatusResponse | null>(null);
  const [obsidianSyncing, setObsidianSyncing] = useState(false);
  const [obsidianError, setObsidianError] = useState<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const allBooks = useMemo(() => mergeBooks(customBooks), [customBooks]);

  const customBookIds = useMemo(
    () => new Set(customBooks.map((b) => b.id)),
    [customBooks]
  );

  const dueReviews = useMemo(() => getDueReviews(reviews), [reviews]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  // Lembra a última página aberta de cada capítulo para o "Continuar leitura".
  useEffect(() => {
    if (route.view !== 'reader') return;
    const chapter = allBooks
      .find((b) => b.id === route.bookId)
      ?.chapters.find((c) => c.id === route.chapterId);
    if (!chapter) return;
    const index = Math.min(Math.max(0, route.sectionIndex), chapter.sections.length - 1);
    setProgress((prev) => markSectionOpened(prev, route.bookId, route.chapterId, index));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const runObsidianSync = useCallback(
    async (
      nextBooks: Book[],
      nextProgress: BookProgressMap,
      nextReviews: ReviewCardState[],
      vaultPathOverride?: string
    ) => {
      if (import.meta.env.MODE === 'test' || typeof fetch !== 'function') return;
      setObsidianSyncing(true);
      setObsidianError(null);
      try {
        const res = await syncVaultToObsidian({
          books: nextBooks,
          progress: nextProgress,
          reviews: nextReviews,
          vaultPath: vaultPathOverride ?? obsidianConfig.vaultPath,
        });
        setObsidianStatus(res);
      } catch (err) {
        setObsidianError(err instanceof Error ? err.message : 'Erro ao sincronizar vault.');
      } finally {
        setObsidianSyncing(false);
      }
    },
    [obsidianConfig.vaultPath]
  );

  const scheduleAutoSync = useCallback(
    (
      nextBooks: Book[],
      nextProgress: BookProgressMap,
      nextReviews: ReviewCardState[],
      delayMs = 0
    ) => {
      if (!obsidianConfig.autoSync) return;
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (delayMs === 0) {
        void runObsidianSync(nextBooks, nextProgress, nextReviews);
      } else {
        debounceTimerRef.current = window.setTimeout(() => {
          void runObsidianSync(nextBooks, nextProgress, nextReviews);
        }, delayMs);
      }
    },
    [obsidianConfig.autoSync, runObsidianSync]
  );

  useEffect(() => {
    if (import.meta.env.MODE === 'test' || typeof fetch !== 'function') return;
    if (obsidianConfig.autoSync) {
      void runObsidianSync(allBooks, progress, reviews);
    } else {
      void fetchObsidianStatus(obsidianConfig.vaultPath)
        .then(setObsidianStatus)
        .catch(() => {});
    }
    // Initial sync on startup / vault config change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obsidianConfig.vaultPath]);

  const handleUpdatePreferences = (next: ReaderPreferences) => {
    setPreferences(next);
    savePreferences(next);
  };

  const findBook = (bookId: string): Book | undefined =>
    allBooks.find((b) => b.id === bookId);

  const handleGradeReviewCard = (cardId: string, quality: RecallQuality) => {
    const next = reviews.map((c) =>
      c.cardId === cardId ? scheduleNextReview(c, quality) : c
    );
    setReviews(next);
    saveReviewCards(next);
    scheduleAutoSync(allBooks, progress, next);
  };

  const handleRefreshAfterRestore = () => {
    const nextBooks = loadCustomBooks();
    const nextProgress = loadProgress();
    const nextReviews = loadReviewCards();
    setCustomBooks(nextBooks);
    setProgress(nextProgress);
    setPreferences(loadPreferences());
    setReviews(nextReviews);
    scheduleAutoSync(mergeBooks(nextBooks), nextProgress, nextReviews);
  };

  return (
    <div className="app-shell" data-theme={preferences.theme}>
      <header className="topbar no-print">
        <div className="topbar-inner">
          <button
            className="brand-btn"
            onClick={() => setRoute({ view: 'shelf' })}
          >
            <BookOpen size={20} color="var(--accent)" />
            <span>Códice</span>
            <span className="brand-badge">Leitura Profunda</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`btn btn-sm ${preferences.theme === opt.value ? 'btn-primary' : ''}`}
                  onClick={() =>
                    handleUpdatePreferences({ ...preferences, theme: opt.value })
                  }
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>

            {route.view === 'roadmap' && (
              <button
                className="btn btn-sm"
                onClick={() => setRoute({ view: 'print', bookId: route.bookId })}
              >
                <FileText size={14} />
                PDF
              </button>
            )}

            <button
              className="btn btn-sm"
              onClick={() => setShowObsidianModal(true)}
              title="Conectar e sincronizar com Obsidian Vault"
            >
              <FolderGit2 size={14} color={obsidianError ? 'var(--danger)' : 'var(--accent)'} />
              Obsidian
              {obsidianStatus?.exists && !obsidianSyncing && (
                <span className="pill pill-success" style={{ padding: '0.05rem 0.4rem', fontSize: '0.7rem' }}>
                  {obsidianStatus.noteCount}
                </span>
              )}
            </button>

            <button
              className="btn btn-sm"
              onClick={() => setShowAiModal(true)}
              title="Configurar a IA tutora (Groq, gratuita)"
            >
              <Sparkles size={14} color={aiReady ? 'var(--success)' : 'var(--accent)'} />
              IA
            </button>

            <button
              className="btn btn-sm"
              onClick={() => setShowImportModal(true)}
            >
              <DatabaseBackup size={14} />
              Backup
            </button>
          </div>
        </div>
      </header>

      {route.view === 'shelf' && (
        <BookshelfView
          books={allBooks}
          customBookIds={customBookIds}
          progress={progress}
          dueReviews={dueReviews}
          totalReviewCards={reviews.length}
          onOpenBook={(bookId) => setRoute({ view: 'roadmap', bookId })}
          onExportPdf={(bookId) => setRoute({ view: 'print', bookId })}
          onStartReviews={() => setRoute({ view: 'review' })}
          onRemoveCustomBook={(bookId) => {
            const book = findBook(bookId);
            const ok = window.confirm(
              `Remover "${book?.title ?? bookId}" da estante? O progresso salvo continua no backup, mas o livro sai da estante e as notas geradas dele são retiradas do vault (exceto as que você editou).`
            );
            if (!ok) return;
            const nextCustom = removeCustomBook(bookId);
            setCustomBooks(nextCustom);
            scheduleAutoSync(mergeBooks(nextCustom), progress, reviews);
          }}
        />
      )}

      {route.view === 'roadmap' && (() => {
        const book = findBook(route.bookId);
        if (!book) return null;
        return (
          <RoadmapView
            book={book}
            progress={progress}
            onBackToShelf={() => setRoute({ view: 'shelf' })}
            onStartChapter={(chapterId, sectionIndex = 0) =>
              setRoute({ view: 'reader', bookId: book.id, chapterId, sectionIndex })
            }
            onOpenPractice={(chapterId) =>
              setRoute({ view: 'practice', bookId: book.id, chapterId })
            }
            onExportPdf={() => setRoute({ view: 'print', bookId: book.id })}
            obsidianCanvasUri={buildObsidianOpenUri(
              obsidianConfig.vaultPath || obsidianStatus?.vaultPath || 'obsidian-vault',
              getBookCanvasPath(book)
            )}
          />
        );
      })()}

      {route.view === 'reader' && (() => {
        const book = findBook(route.bookId);
        const chapter = book?.chapters.find((c) => c.id === route.chapterId);
        if (!book || !chapter) return null;
        const chProgress = getChapterProgress(progress, book.id, chapter.id);
        const sectionIndex = Math.min(
          Math.max(0, route.sectionIndex),
          chapter.sections.length - 1
        );

        return (
          <BookReaderView
            book={book}
            chapter={chapter}
            sectionIndex={sectionIndex}
            completedSectionIds={chProgress.completedSectionIds}
            preferences={preferences}
            onChangeSection={(nextIndex) =>
              setRoute({
                view: 'reader',
                bookId: book.id,
                chapterId: chapter.id,
                sectionIndex: nextIndex,
              })
            }
            onPassMicroCheck={(sectionId, sectionIndex) => {
              const nextProgress = markSectionCompleted(
                progress,
                book.id,
                chapter.id,
                sectionId,
                sectionIndex
              );
              setProgress(nextProgress);
              scheduleAutoSync(allBooks, nextProgress, reviews);
            }}
            onOpenPractice={() =>
              setRoute({ view: 'practice', bookId: book.id, chapterId: chapter.id })
            }
            onBackToRoadmap={() => setRoute({ view: 'roadmap', bookId: book.id })}
            onUpdatePreferences={handleUpdatePreferences}
          />
        );
      })()}

      {route.view === 'practice' && (() => {
        const book = findBook(route.bookId);
        const chapter = book?.chapters.find((c) => c.id === route.chapterId);
        if (!book || !chapter) return null;
        const chProgress = getChapterProgress(progress, book.id, chapter.id);

        return (
          <PracticeNotebook
            book={book}
            chapter={chapter}
            savedFeynmanNotes={chProgress.feynmanNotes}
            onSaveFeynmanNote={(itemId, note) => {
              const nextProgress = saveFeynmanNote(progress, book.id, chapter.id, itemId, note);
              setProgress(nextProgress);
              scheduleAutoSync(allBooks, nextProgress, reviews, 1000);
            }}
            onCompletePractice={({ quizCorrect, quizTotal, recallRatings }) => {
              const res = completeChapterPractice({
                progress,
                reviews,
                book,
                chapterId: chapter.id,
                quizCorrect,
                quizTotal,
                recallRatings,
              });
              setProgress(res.progress);
              setReviews(res.reviews);
              scheduleAutoSync(allBooks, res.progress, res.reviews);
            }}
            onBackToChapter={() =>
              setRoute({
                view: 'reader',
                bookId: book.id,
                chapterId: chapter.id,
                sectionIndex: Math.max(0, chapter.sections.length - 1),
              })
            }
            onBackToRoadmap={() => setRoute({ view: 'roadmap', bookId: book.id })}
          />
        );
      })()}

      {route.view === 'print' && (() => {
        const book = findBook(route.bookId);
        if (!book) return null;
        return (
          <BookPrintExport
            book={book}
            onBack={() => setRoute({ view: 'roadmap', bookId: book.id })}
          />
        );
      })()}

      {route.view === 'review' && (
        <SpacedReviewView
          dueCards={dueReviews}
          onGradeCard={handleGradeReviewCard}
          onBackToShelf={() => setRoute({ view: 'shelf' })}
        />
      )}

      {showImportModal && (
        <BackupModal
          onClose={() => setShowImportModal(false)}
          onBackupRestored={handleRefreshAfterRestore}
        />
      )}

      {showAiModal && <AiSettingsModal onClose={() => setShowAiModal(false)} />}

      {showObsidianModal && (
        <ObsidianModal
          config={obsidianConfig}
          status={obsidianStatus}
          syncing={obsidianSyncing}
          errorMessage={obsidianError}
          onUpdateConfig={(next) => {
            setObsidianConfig(next);
            saveObsidianConfig(next);
          }}
          onSyncNow={() => void runObsidianSync(allBooks, progress, reviews)}
          onClose={() => setShowObsidianModal(false)}
        />
      )}
    </div>
  );
}

export default App;
