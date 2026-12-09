import { describe, expect, it } from 'vitest';
import {
  createInitialReviewState,
  getDueReviews,
  scheduleNextReview,
} from '../spacedRepetition';

describe('spacedRepetition engine', () => {
  const baseDate = new Date('2026-12-01T12:00:00.000Z');

  it('creates initial review state due in 1 day', () => {
    const card = createInitialReviewState({
      cardId: 'c1',
      bookId: 'b1',
      bookTitle: 'Book 1',
      chapterId: 'ch1',
      chapterTitle: 'Chapter 1',
      prompt: 'What is TCP?',
      idealAnswer: 'Reliable transport protocol.',
      now: baseDate,
    });

    expect(card.intervalDays).toBe(1);
    expect(card.repetitions).toBe(0);
    expect(card.nextReviewAt).toBe('2026-12-02T12:00:00.000Z');
  });

  it('expands intervals on repeated good ratings and resets on again', () => {
    let card = createInitialReviewState({
      cardId: 'c1',
      bookId: 'b1',
      bookTitle: 'Book 1',
      chapterId: 'ch1',
      chapterTitle: 'Chapter 1',
      prompt: 'Q',
      idealAnswer: 'A',
      now: baseDate,
    });

    card = scheduleNextReview(card, 'good', baseDate);
    expect(card.repetitions).toBe(1);
    expect(card.intervalDays).toBe(1);

    card = scheduleNextReview(card, 'good', baseDate);
    expect(card.repetitions).toBe(2);
    expect(card.intervalDays).toBe(3);

    card = scheduleNextReview(card, 'good', baseDate);
    expect(card.repetitions).toBe(3);
    expect(card.intervalDays).toBeGreaterThan(3);

    card = scheduleNextReview(card, 'again', baseDate);
    expect(card.repetitions).toBe(0);
    expect(card.intervalDays).toBe(1);
    expect(card.lapses).toBe(1);
  });

  it('filters and sorts due cards oldest first', () => {
    const dueOld = {
      ...createInitialReviewState({
        cardId: 'old',
        bookId: 'b1',
        bookTitle: 'B',
        chapterId: 'ch1',
        chapterTitle: 'C1',
        prompt: 'Old',
        idealAnswer: 'A',
        now: new Date('2026-11-28T12:00:00.000Z'),
      }),
      nextReviewAt: '2026-11-29T12:00:00.000Z',
    };

    const dueRecent = {
      ...createInitialReviewState({
        cardId: 'recent',
        bookId: 'b1',
        bookTitle: 'B',
        chapterId: 'ch1',
        chapterTitle: 'C1',
        prompt: 'Recent',
        idealAnswer: 'A',
        now: new Date('2026-11-30T12:00:00.000Z'),
      }),
      nextReviewAt: '2026-12-01T10:00:00.000Z',
    };

    const future = {
      ...createInitialReviewState({
        cardId: 'future',
        bookId: 'b1',
        bookTitle: 'B',
        chapterId: 'ch1',
        chapterTitle: 'C1',
        prompt: 'Future',
        idealAnswer: 'A',
        now: baseDate,
      }),
      nextReviewAt: '2026-12-05T12:00:00.000Z',
    };

    const due = getDueReviews([future, dueRecent, dueOld], baseDate);
    expect(due.map((c) => c.cardId)).toEqual(['old', 'recent']);
  });
});
