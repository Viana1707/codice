import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_IN_BOOKS } from '../../books';
import { Book } from '../../types/book';
import { validateBook } from '../bookValidator';
import { extractChapterConcepts } from '../obsidianExporter';
import { createInitialReviewState } from '../spacedRepetition';
import {
  completeChapterPractice,
  importFullBackup,
  loadCustomBooks,
  loadReviewCards,
} from '../storage';
import { sanitizeSvg } from '../svgSanitizer';
import { hasUserEdits, buildUserNotesBlock } from '../userNotes';

function bookWithSvg(svg: string): Book {
  const base = structuredClone(BUILT_IN_BOOKS[0]);
  base.id = 'custom-x';
  base.slug = 'custom-x';
  base.chapters[0].sections[0].illustration = { caption: 'c', svg };
  return base;
}

describe('svg sanitizer', () => {
  it('strips unquoted handlers, javascript: links and foreignObject', () => {
    const dirty =
      '<svg xmlns="http://www.w3.org/2000/svg"><image href=x onerror=alert(1) /><a href="javascript:alert(2)"><text>t</text></a><foreignObject><img src=x onerror="alert(3)"></foreignObject><rect width="10" height="10"/></svg>';
    const clean = sanitizeSvg(dirty);
    expect(clean).not.toMatch(/onerror|javascript:|foreignObject|<img/i);
    expect(clean).toContain('<rect');
  });

  it('keeps every built-in illustration intact enough to render', () => {
    for (const book of BUILT_IN_BOOKS) {
      for (const ch of book.chapters) {
        for (const sec of ch.sections) {
          if (sec.illustration) expect(sanitizeSvg(sec.illustration.svg)).toContain('<svg');
        }
      }
    }
  });
});

describe('book validator', () => {
  it('rejects SVG handlers without quotes or whitespace', () => {
    expect(validateBook(bookWithSvg('<svg/onload=alert(1)></svg>')).ok).toBe(false);
    expect(validateBook(bookWithSvg('<svg><image href=x onerror=alert(1) /></svg>')).ok).toBe(false);
  });

  it('rejects quiz questions whose correctIndex is out of range', () => {
    const book = structuredClone(BUILT_IN_BOOKS[0]);
    book.chapters[0].practice.interleavedQuiz[0].correctIndex = 99;
    expect(validateBook(book).ok).toBe(false);
  });
});

describe('storage & backup', () => {
  beforeEach(() => window.localStorage.clear());

  it('drops unsafe books from a restored backup and reports them', () => {
    const result = importFullBackup({
      version: 1,
      customBooks: [bookWithSvg('<svg><image href=x onerror=alert(1) /></svg>')],
      progress: {},
      reviews: [{ junk: true }],
      preferences: { theme: 'hacker', fontSizePx: 999 },
    });
    expect(result).toEqual({ ok: true, booksImported: 0, booksRejected: 1 });
    expect(loadCustomBooks()).toEqual([]);
    expect(loadReviewCards()).toEqual([]);
  });

  it('rejects backups with an unknown version', () => {
    expect(importFullBackup({ version: 2 }).ok).toBe(false);
  });

  it('ignores tampered custom books already in localStorage', () => {
    window.localStorage.setItem(
      'codice_custom_books_v1',
      JSON.stringify([bookWithSvg('<svg/onload=alert(1)></svg>')])
    );
    expect(loadCustomBooks()).toEqual([]);
  });

  it('does not push a not-yet-due card further out when a chapter is practiced again', () => {
    const book = BUILT_IN_BOOKS[0];
    const chapter = book.chapters[0];
    const item = chapter.practice.activeRecall[0];
    const now = new Date('2026-12-01T12:00:00.000Z');
    const existing = {
      ...createInitialReviewState({
        cardId: `${book.id}::${chapter.id}::${item.id}`,
        bookId: book.id,
        bookTitle: book.title,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        prompt: item.prompt,
        idealAnswer: item.idealAnswer,
        now,
      }),
    };
    const ratings = Object.fromEntries(
      chapter.practice.activeRecall.map((i) => [i.id, 'easy' as const])
    );

    const res = completeChapterPractice({
      progress: {},
      reviews: [existing],
      book,
      chapterId: chapter.id,
      quizCorrect: 1,
      quizTotal: 1,
      recallRatings: ratings,
      now,
    });
    const after = res.reviews.find((c) => c.cardId === existing.cardId)!;
    expect(after.nextReviewAt).toBe(existing.nextReviewAt);
  });
});

describe('concept extraction', () => {
  it('ignores emphasized phrases that are not concepts', () => {
    const all = BUILT_IN_BOOKS.flatMap((b) => b.chapters.flatMap(extractChapterConcepts));
    expect(all).not.toContain('não executa');
    expect(all).not.toContain('analogia simples');
    expect(all).toContain('Latência');
    expect(all).toContain('RAG');
  });

  it('detects whether a user block was edited', () => {
    const block = buildUserNotesBlock('Notas');
    expect(hasUserEdits(block)).toBe(false);
    expect(hasUserEdits(block.replace('## Notas', '## Notas\n- minha ideia'))).toBe(true);
    expect(hasUserEdits('# sem marcadores')).toBe(true);
  });
});
