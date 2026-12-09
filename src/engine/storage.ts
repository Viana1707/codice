import {
  Book,
  BookProgressMap,
  ChapterProgress,
  ReaderPreferences,
  RecallQuality,
  ReviewCardState,
} from '../types/book';
import { validateBook } from './bookValidator';
import { createInitialReviewState, scheduleNextReview } from './spacedRepetition';

const KEYS = {
  customBooks: 'codice_custom_books_v1',
  progress: 'codice_progress_v1',
  preferences: 'codice_preferences_v1',
  reviews: 'codice_reviews_v1',
} as const;

export const DEFAULT_PREFERENCES: ReaderPreferences = {
  theme: 'paper',
  fontSizePx: 19,
  lineHeight: 1.75,
  showEli5Expanded: true,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPreferences(): ReaderPreferences {
  return {
    ...DEFAULT_PREFERENCES,
    ...safeReadJson<Partial<ReaderPreferences>>(KEYS.preferences, {}),
  };
}

export function savePreferences(prefs: ReaderPreferences): void {
  safeWriteJson(KEYS.preferences, prefs);
}

/** Keeps only books that pass validation, so tampered storage never reaches the reader. */
function onlyValidBooks(raw: unknown): Book[] {
  if (!Array.isArray(raw)) return [];
  const books: Book[] = [];
  for (const candidate of raw) {
    const result = validateBook(candidate);
    if (result.ok) books.push(result.book);
  }
  return books;
}

export function loadCustomBooks(): Book[] {
  return onlyValidBooks(safeReadJson<unknown>(KEYS.customBooks, []));
}

export function saveCustomBooks(books: Book[]): void {
  safeWriteJson(KEYS.customBooks, books);
}

export function addOrUpdateCustomBook(book: Book): Book[] {
  const current = loadCustomBooks();
  const filtered = current.filter((b) => b.id !== book.id && b.slug !== book.slug);
  const next = [book, ...filtered];
  saveCustomBooks(next);
  return next;
}

export function removeCustomBook(bookId: string): Book[] {
  const next = loadCustomBooks().filter((b) => b.id !== bookId);
  saveCustomBooks(next);
  return next;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function loadProgress(): BookProgressMap {
  const raw = safeReadJson<unknown>(KEYS.progress, {});
  return isPlainObject(raw) ? (raw as BookProgressMap) : {};
}

export function saveProgress(progress: BookProgressMap): void {
  safeWriteJson(KEYS.progress, progress);
}

export function getEmptyChapterProgress(): ChapterProgress {
  return {
    completedSectionIds: [],
    practiceCompleted: false,
    completedAt: null,
    feynmanNotes: {},
  };
}

export function getChapterProgress(
  progress: BookProgressMap,
  bookId: string,
  chapterId: string
): ChapterProgress {
  return progress[bookId]?.chapters?.[chapterId] ?? getEmptyChapterProgress();
}

export function markSectionCompleted(
  progress: BookProgressMap,
  bookId: string,
  chapterId: string,
  sectionId: string,
  sectionIndex: number
): BookProgressMap {
  const bookEntry = progress[bookId] ?? { chapters: {} };
  const chapterEntry = bookEntry.chapters[chapterId] ?? getEmptyChapterProgress();
  const completedSectionIds = chapterEntry.completedSectionIds.includes(sectionId)
    ? chapterEntry.completedSectionIds
    : [...chapterEntry.completedSectionIds, sectionId];

  const next: BookProgressMap = {
    ...progress,
    [bookId]: {
      ...bookEntry,
      lastOpenedChapterId: chapterId,
      lastOpenedSectionIndex: sectionIndex,
      chapters: {
        ...bookEntry.chapters,
        [chapterId]: {
          ...chapterEntry,
          completedSectionIds,
        },
      },
    },
  };
  saveProgress(next);
  return next;
}

export function markSectionOpened(
  progress: BookProgressMap,
  bookId: string,
  chapterId: string,
  sectionIndex: number
): BookProgressMap {
  const bookEntry = progress[bookId] ?? { chapters: {} };
  const chapterEntry = bookEntry.chapters[chapterId] ?? getEmptyChapterProgress();
  if (
    chapterEntry.lastSectionIndex === sectionIndex &&
    bookEntry.lastOpenedChapterId === chapterId &&
    bookEntry.lastOpenedSectionIndex === sectionIndex
  ) {
    return progress;
  }
  const next: BookProgressMap = {
    ...progress,
    [bookId]: {
      ...bookEntry,
      lastOpenedChapterId: chapterId,
      lastOpenedSectionIndex: sectionIndex,
      chapters: {
        ...bookEntry.chapters,
        [chapterId]: { ...chapterEntry, lastSectionIndex: sectionIndex },
      },
    },
  };
  saveProgress(next);
  return next;
}

export function saveFeynmanNote(
  progress: BookProgressMap,
  bookId: string,
  chapterId: string,
  itemId: string,
  note: string
): BookProgressMap {
  const bookEntry = progress[bookId] ?? { chapters: {} };
  const chapterEntry = bookEntry.chapters[chapterId] ?? getEmptyChapterProgress();
  const next: BookProgressMap = {
    ...progress,
    [bookId]: {
      ...bookEntry,
      chapters: {
        ...bookEntry.chapters,
        [chapterId]: {
          ...chapterEntry,
          feynmanNotes: {
            ...chapterEntry.feynmanNotes,
            [itemId]: note,
          },
        },
      },
    },
  };
  saveProgress(next);
  return next;
}

function isReviewCard(value: unknown): value is ReviewCardState {
  if (!isPlainObject(value)) return false;
  return (
    typeof value.cardId === 'string' &&
    typeof value.prompt === 'string' &&
    typeof value.idealAnswer === 'string' &&
    typeof value.nextReviewAt === 'string' &&
    !Number.isNaN(Date.parse(value.nextReviewAt)) &&
    typeof value.intervalDays === 'number' &&
    typeof value.easeFactor === 'number' &&
    typeof value.repetitions === 'number'
  );
}

export function loadReviewCards(): ReviewCardState[] {
  const raw = safeReadJson<unknown>(KEYS.reviews, []);
  return Array.isArray(raw) ? raw.filter(isReviewCard) : [];
}

export function saveReviewCards(cards: ReviewCardState[]): void {
  safeWriteJson(KEYS.reviews, cards);
}

export function completeChapterPractice(params: {
  progress: BookProgressMap;
  reviews: ReviewCardState[];
  book: Book;
  chapterId: string;
  quizCorrect: number;
  quizTotal: number;
  recallRatings: Record<string, RecallQuality>;
  now?: Date;
}): { progress: BookProgressMap; reviews: ReviewCardState[] } {
  const { book, chapterId, quizCorrect, quizTotal, recallRatings } = params;
  const now = params.now ?? new Date();
  const chapter = book.chapters.find((c) => c.id === chapterId);

  const bookEntry = params.progress[book.id] ?? { chapters: {} };
  const chapterEntry = bookEntry.chapters[chapterId] ?? getEmptyChapterProgress();

  const nextProgress: BookProgressMap = {
    ...params.progress,
    [book.id]: {
      ...bookEntry,
      chapters: {
        ...bookEntry.chapters,
        [chapterId]: {
          ...chapterEntry,
          practiceCompleted: true,
          completedAt: chapterEntry.completedAt ?? now.toISOString(),
          lastQuizScore: { correct: quizCorrect, total: quizTotal },
        },
      },
    },
  };

  let nextReviews = [...params.reviews];
  if (chapter) {
    for (const item of chapter.practice.activeRecall) {
      const cardId = `${book.id}::${chapter.id}::${item.id}`;
      const quality = recallRatings[item.id] ?? 'good';
      const existingIdx = nextReviews.findIndex((c) => c.cardId === cardId);

      if (existingIdx >= 0) {
        // Re-practicing a chapter must not push a card further out before it is due;
        // only a card whose review is already due gets rescheduled here.
        const existing = nextReviews[existingIdx];
        if (Date.parse(existing.nextReviewAt) <= now.getTime()) {
          nextReviews[existingIdx] = scheduleNextReview(existing, quality, now);
        }
      } else {
        const initial = createInitialReviewState({
          cardId,
          bookId: book.id,
          bookTitle: book.title,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          prompt: item.prompt,
          idealAnswer: item.idealAnswer,
          now,
        });
        nextReviews.push(scheduleNextReview(initial, quality, now));
      }
    }
  }

  saveProgress(nextProgress);
  saveReviewCards(nextReviews);

  return { progress: nextProgress, reviews: nextReviews };
}

export interface CodiceBackup {
  version: 1;
  exportedAt: string;
  customBooks: Book[];
  progress: BookProgressMap;
  reviews: ReviewCardState[];
  preferences: ReaderPreferences;
}

export function exportFullBackup(): CodiceBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    customBooks: loadCustomBooks(),
    progress: loadProgress(),
    reviews: loadReviewCards(),
    preferences: loadPreferences(),
  };
}

export type BackupImportResult =
  | { ok: true; booksImported: number; booksRejected: number }
  | { ok: false; error: string };

/**
 * Restores a backup after validating every part of it. Books that fail validation
 * (including unsafe SVG) are dropped instead of being stored.
 */
export function importFullBackup(input: unknown): BackupImportResult {
  if (!isPlainObject(input) || input.version !== 1) {
    return { ok: false, error: 'Arquivo de backup incompatível.' };
  }
  const rawBooks = Array.isArray(input.customBooks) ? input.customBooks : [];
  const books = onlyValidBooks(rawBooks);
  const progress = isPlainObject(input.progress) ? (input.progress as BookProgressMap) : {};
  const reviews = Array.isArray(input.reviews) ? input.reviews.filter(isReviewCard) : [];
  const prefs = isPlainObject(input.preferences) ? input.preferences : {};

  const theme = ['paper', 'editorial', 'night'].includes(String(prefs.theme))
    ? (prefs.theme as ReaderPreferences['theme'])
    : DEFAULT_PREFERENCES.theme;
  const num = (v: unknown, fallback: number, min: number, max: number) =>
    typeof v === 'number' && v >= min && v <= max ? v : fallback;

  saveCustomBooks(books);
  saveProgress(progress);
  saveReviewCards(reviews);
  savePreferences({
    theme,
    fontSizePx: num(prefs.fontSizePx, DEFAULT_PREFERENCES.fontSizePx, 16, 24),
    lineHeight: num(prefs.lineHeight, DEFAULT_PREFERENCES.lineHeight, 1.2, 2.4),
    showEli5Expanded:
      typeof prefs.showEli5Expanded === 'boolean'
        ? prefs.showEli5Expanded
        : DEFAULT_PREFERENCES.showEli5Expanded,
  });
  return { ok: true, booksImported: books.length, booksRejected: rawBooks.length - books.length };
}
