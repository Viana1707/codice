import { RecallQuality, ReviewCardState } from '../types/book';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MIN_EASE_FACTOR = 1.3;
const MAX_EASE_FACTOR = 2.8;
const DEFAULT_EASE_FACTOR = 2.5;

/**
 * Adds a number of days to a Date and returns an ISO timestamp.
 */
export function addDaysIso(baseDate: Date, days: number): string {
  return new Date(baseDate.getTime() + days * MS_PER_DAY).toISOString();
}

/**
 * Creates the initial spaced-repetition card state when a chapter is practiced.
 * First scheduled review defaults to 1 day later (Cepeda et al. spacing effect).
 */
export function createInitialReviewState(params: {
  cardId: string;
  bookId: string;
  bookTitle: string;
  chapterId: string;
  chapterTitle: string;
  prompt: string;
  idealAnswer: string;
  now?: Date;
}): ReviewCardState {
  const now = params.now ?? new Date();
  return {
    cardId: params.cardId,
    bookId: params.bookId,
    bookTitle: params.bookTitle,
    chapterId: params.chapterId,
    chapterTitle: params.chapterTitle,
    prompt: params.prompt,
    idealAnswer: params.idealAnswer,
    repetitions: 0,
    intervalDays: 1,
    easeFactor: DEFAULT_EASE_FACTOR,
    lapses: 0,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: addDaysIso(now, 1),
  };
}

/**
 * Computes the next spaced-repetition interval using an adapted SM-2 algorithm.
 */
export function scheduleNextReview(
  card: ReviewCardState,
  quality: RecallQuality,
  now: Date = new Date()
): ReviewCardState {
  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;
  let lapses = card.lapses;

  switch (quality) {
    case 'again': {
      repetitions = 0;
      intervalDays = 1;
      easeFactor = Math.max(MIN_EASE_FACTOR, Number((easeFactor - 0.2).toFixed(2)));
      lapses += 1;
      break;
    }
    case 'hard': {
      if (repetitions === 0) {
        intervalDays = 1;
      } else {
        intervalDays = Math.max(2, Math.round(intervalDays * 1.2));
      }
      repetitions += 1;
      easeFactor = Math.max(MIN_EASE_FACTOR, Number((easeFactor - 0.15).toFixed(2)));
      break;
    }
    case 'good': {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 3;
      } else {
        intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * easeFactor));
      }
      repetitions += 1;
      break;
    }
    case 'easy': {
      if (repetitions === 0) {
        intervalDays = 4;
      } else if (repetitions === 1) {
        intervalDays = 7;
      } else {
        intervalDays = Math.max(intervalDays + 2, Math.round(intervalDays * easeFactor * 1.3));
      }
      repetitions += 1;
      easeFactor = Math.min(MAX_EASE_FACTOR, Number((easeFactor + 0.15).toFixed(2)));
      break;
    }
  }

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: addDaysIso(now, intervalDays),
  };
}

/**
 * Returns cards due for review at or before `now`, ordered oldest-due first.
 */
export function getDueReviews(
  cards: ReviewCardState[],
  now: Date = new Date()
): ReviewCardState[] {
  const nowMs = now.getTime();
  return cards
    .filter((card) => Date.parse(card.nextReviewAt) <= nowMs)
    .sort((a, b) => Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt));
}

/**
 * Preview label for how many days a quality button will schedule next.
 */
export function previewIntervalLabel(card: ReviewCardState, quality: RecallQuality): string {
  const simulated = scheduleNextReview(card, quality);
  return simulated.intervalDays === 1 ? '1 dia' : `${simulated.intervalDays} dias`;
}
