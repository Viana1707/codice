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
  /** Optional hands-on SQL exercises that run in the browser (SQLite). */
  sqlExercises?: SqlExercise[];
  /** Optional hands-on programming exercises (Python, JavaScript, TypeScript) checked by tests. */
  codeExercises?: CodeExercise[];
}

export type CodeLanguage = 'python' | 'javascript' | 'typescript';

/** One automatic check run after the reader's code, in the same scope. */
export interface CodeTest {
  /** What is being checked, shown to the reader (e.g. "media([2, 4]) devolve 3"). */
  description: string;
  /**
   * Python: statements using `assert`.
   * JavaScript/TypeScript: statements using `assert(cond, msg)`, `assertEqual(actual, expected)`
   * or `assertClose(actual, expected, tol)`.
   */
  code: string;
}

/**
 * Hands-on programming exercise. The reader's code runs in a sandboxed Web Worker
 * (Python via Pyodide, TypeScript transpiled to JavaScript) and then each test runs
 * in the same scope.
 */
export interface CodeExercise {
  id: string;
  title: string;
  prompt: string;
  language: CodeLanguage;
  /** Initial text in the editor (usually the function signature). Must not pass the tests. */
  starterCode?: string;
  /** Reference solution; must pass every test. */
  solution: string;
  tests: CodeTest[];
  hint?: string;
  /**
   * Extra runtime for the exercise. 'pyspark': a PySpark simulator is installed first
   * (`from pyspark.sql import functions as F`, `Window`, `spark.createDataFrame`...), `spark`
   * is predefined as in a Databricks notebook and tests get `_linhas(df, ordem)`.
   * Only for Python.
   */
  environment?: CodeEnvironment;
}

export type CodeEnvironment = 'pyspark';

/**
 * Hands-on SQL exercise, run in the browser with SQLite (sql.js).
 * The reader's query runs on a fresh database built from `setupSql`; its result is
 * compared with the result of `solutionSql` (columns by position, names ignored).
 * When `checkSql` is set (exercises that change data: INSERT, UPDATE, CREATE…),
 * both scripts run and the result of `checkSql` afterwards is compared instead.
 */
export interface SqlExercise {
  id: string;
  title: string;
  prompt: string;
  /** SQLite statements that create and fill the tables. */
  setupSql: string;
  /** Reference solution. */
  solutionSql: string;
  /** Query run after the reader's script, for exercises that change data. */
  checkSql?: string;
  hint?: string;
  /** Row order must match (use when the prompt asks for ORDER BY). */
  orderMatters?: boolean;
  /** Initial text in the editor. */
  starterSql?: string;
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
  /** Optional sources to go deeper on this chapter's subject. */
  furtherReading?: BookReference[];
}

/** A real source used as basis or recommended for deeper reading. */
export interface BookReference {
  title: string;
  /** Author, organization or publisher. */
  author?: string;
  /** https link to the source (official page, article, book page). */
  url?: string;
  /** One sentence on what the reader will find there. */
  note?: string;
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
  /** Main sources and references of the book (bibliography). */
  references?: BookReference[];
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
