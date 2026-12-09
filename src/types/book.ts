export type ReadingTheme = 'paper' | 'editorial' | 'night';

export type BookPhase = 'Fundamentos' | 'Mecanismos' | 'Aplicação' | 'Domínio';

export type RecallQuality = 'again' | 'hard' | 'good' | 'easy';

export interface RoadmapNode {
  chapterId: string;
  phase: BookPhase;
  title: string;
  summary: string;
  estimatedMinutes: number;
}

export interface BookSection {
  id: string;
  heading: string;
  /** Direct, high-signal explanation without fluff (supports simple markdown paragraphs/lists/bold). */
  essence: string;
  /** Optional "Explain Like I'm 5" analogy to build an intuitive mental model. */
  eli5?: {
    title: string;
    analogy: string;
  };
  /** Concrete technical example, code snippet, or real-world architecture case. */
  technicalExample?: {
    title: string;
    language?: string;
    codeOrCase: string;
    walkthrough: string;
  };
  /** Visual diagram (Dual Coding Theory) rendered inline as clean SVG. */
  illustration?: {
    caption: string;
    svg: string;
  };
  /** Anti-skimming comprehension checkpoint at the end of the page. */
  microCheck: {
    question: string;
    answer: string;
  };
  /** Optional explicit atomic concept tags for the Obsidian Knowledge Graph. */
  concepts?: string[];
  /** Optional interactive chess boards (replay a line, explore piece moves, solve a puzzle). */
  boards?: InteractiveBoard[];
}

export type InteractiveBoardMode = 'replay' | 'explore' | 'puzzle';

export interface BoardStep {
  /** Move in coordinate notation, e.g. "e2e4", "e1g1" (castling), "e7e8q" (promotion). */
  uci: string;
  /** Short explanation shown when this move is on the board. */
  comment?: string;
}

/**
 * Interactive chess board.
 * - replay: step through `moves` with buttons; clicking a piece shows its legal moves.
 * - explore: start from `fen` and move any piece freely (legal moves only).
 * - puzzle: the reader must find the moves at even indexes of `moves`; odd ones are replies.
 */
export interface InteractiveBoard {
  id: string;
  title: string;
  mode: InteractiveBoardMode;
  /** Full FEN or "start" for the initial position. */
  fen: string;
  prompt?: string;
  moves?: BoardStep[];
  /** Squares to highlight on the starting position, e.g. ["d4", "e4"]. */
  highlights?: string[];
  orientation?: 'white' | 'black';
}

export interface ActiveRecallItem {
  id: string;
  prompt: string;
  idealAnswer: string;
}

export interface ElaborationItem {
  id: string;
  whyQuestion: string;
  feynmanPrompt: string;
  modelAnswer: string;
}

export interface InterleavedQuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reviewsPreviousChapter?: boolean;
}

export interface PracticeSet {
  activeRecall: ActiveRecallItem[];
  elaboration: ElaborationItem[];
  interleavedQuiz: InterleavedQuizItem[];
}

export interface Chapter {
  id: string;
  order: number;
  phase: BookPhase;
  title: string;
  objective: string;
  estimatedMinutes: number;
  prerequisites: string[];
  sections: BookSection[];
  practice: PracticeSet;
  /** Optional chapter-level concept tags for Obsidian graph linking. */
  concepts?: string[];
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  topic: string;
  authorNote?: string;
  estimatedTotalMinutes: number;
  createdAt: string;
  roadmap: RoadmapNode[];
  chapters: Chapter[];
}

export interface ReviewCardState {
  cardId: string;
  bookId: string;
  bookTitle: string;
  chapterId: string;
  chapterTitle: string;
  prompt: string;
  idealAnswer: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  lastReviewedAt: string | null;
  nextReviewAt: string;
}

export interface ChapterProgress {
  completedSectionIds: string[];
  practiceCompleted: boolean;
  completedAt: string | null;
  /** Última página (seção) aberta no capítulo, para "Continuar leitura". */
  lastSectionIndex?: number;
  lastQuizScore?: {
    correct: number;
    total: number;
  };
  feynmanNotes: Record<string, string>;
}

export interface BookProgressMap {
  [bookId: string]: {
    chapters: Record<string, ChapterProgress>;
    lastOpenedChapterId?: string;
    lastOpenedSectionIndex?: number;
  };
}

export interface ReaderPreferences {
  theme: ReadingTheme;
  fontSizePx: number;
  lineHeight: number;
  showEli5Expanded: boolean;
}
