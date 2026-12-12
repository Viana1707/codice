import { Book, BookPhase } from '../types/book';
import { playLine, squareIndex } from './chess';

const VALID_PHASES: BookPhase[] = ['Fundamentos', 'Mecanismos', 'Aplicação', 'Domínio'];

export type BookValidationResult =
  | { ok: true; book: Book }
  | { ok: false; errors: string[] };

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function containsUnsafeSvgScript(svg: string): boolean {
  return /<script[\s/>]|[\s/"']on[a-z]+\s*=|javascript:|<foreignObject|<iframe|<object|<embed/i.test(svg);
}

/** Checks a hands-on SQL exercise's shape (execution is checked by the test suite). */
function validateSqlExercise(raw: unknown, where: string): string[] {
  const e = raw as Record<string, unknown> | null;
  if (!e || typeof e !== 'object') return [`${where}: exercício SQL deve ser um objeto.`];
  const label = isNonEmptyString(e.id) ? `${where}, exercício "${e.id}"` : where;
  const errors: string[] = [];
  if (!isNonEmptyString(e.id)) errors.push(`${where}: exercício SQL sem id.`);
  for (const field of ['title', 'prompt', 'setupSql', 'solutionSql']) {
    if (!isNonEmptyString(e[field])) errors.push(`${label}: ${field} obrigatório.`);
  }
  for (const field of ['checkSql', 'hint', 'starterSql']) {
    if (e[field] !== undefined && typeof e[field] !== 'string') errors.push(`${label}: ${field} deve ser texto.`);
  }
  if (e.orderMatters !== undefined && typeof e.orderMatters !== 'boolean') {
    errors.push(`${label}: orderMatters deve ser true ou false.`);
  }
  return errors;
}

const CODE_LANGUAGES = ['python', 'javascript', 'typescript'];

/** Checks a programming exercise's shape (execution is checked by the test suite). */
function validateCodeExercise(raw: unknown, where: string): string[] {
  const e = raw as Record<string, unknown> | null;
  if (!e || typeof e !== 'object') return [`${where}: exercício de código deve ser um objeto.`];
  const label = isNonEmptyString(e.id) ? `${where}, exercício "${e.id}"` : where;
  const errors: string[] = [];
  if (!isNonEmptyString(e.id)) errors.push(`${where}: exercício de código sem id.`);
  for (const field of ['title', 'prompt', 'solution']) {
    if (!isNonEmptyString(e[field])) errors.push(`${label}: ${field} obrigatório.`);
  }
  if (!CODE_LANGUAGES.includes(e.language as string)) {
    errors.push(`${label}: language deve ser python, javascript ou typescript.`);
  }
  for (const field of ['hint', 'starterCode']) {
    if (e[field] !== undefined && typeof e[field] !== 'string') errors.push(`${label}: ${field} deve ser texto.`);
  }
  if (e.environment !== undefined && !(e.environment === 'pyspark' && e.language === 'python')) {
    errors.push(`${label}: environment só aceita "pyspark", e só com language python.`);
  }
  const tests = e.tests;
  if (!Array.isArray(tests) || tests.length === 0) {
    errors.push(`${label}: tests precisa de ao menos 1 teste.`);
  } else if (tests.some((t) => !t || !isNonEmptyString((t as Record<string, unknown>).description) || !isNonEmptyString((t as Record<string, unknown>).code))) {
    errors.push(`${label}: todo teste precisa de description e code.`);
  }
  return errors;
}

/** Checks a list of references: title required, url must be https. */
function validateReferences(raw: unknown, where: string): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return [`${where}: deve ser uma lista de referências.`];
  const errors: string[] = [];
  raw.forEach((r, i) => {
    const ref = r as Record<string, unknown> | null;
    const label = `${where}, referência ${i + 1}`;
    if (!ref || typeof ref !== 'object' || !isNonEmptyString(ref.title)) {
      errors.push(`${label}: title obrigatório.`);
      return;
    }
    if (ref.url !== undefined && (typeof ref.url !== 'string' || !/^https:\/\/[^\s"'<>]+$/.test(ref.url))) {
      errors.push(`${label}: url deve começar com https:// e não ter espaços.`);
    }
    for (const field of ['author', 'note']) {
      if (ref[field] !== undefined && typeof ref[field] !== 'string') errors.push(`${label}: ${field} deve ser texto.`);
    }
  });
  return errors;
}

const BOARD_MODES = ['replay', 'explore', 'puzzle'];

/** Checks an interactive chess board: shape, FEN and that every scripted move is legal. */
function validateBoard(raw: unknown, where: string): string[] {
  const errors: string[] = [];
  const b = raw as Record<string, unknown> | null;
  if (!b || typeof b !== 'object') return [`${where}: tabuleiro deve ser um objeto.`];
  const label = isNonEmptyString(b.id) ? `${where}, tabuleiro "${b.id}"` : where;
  if (!isNonEmptyString(b.id)) errors.push(`${where}: tabuleiro sem id.`);
  if (!isNonEmptyString(b.title)) errors.push(`${label}: title obrigatório.`);
  if (!BOARD_MODES.includes(b.mode as string)) {
    errors.push(`${label}: mode deve ser replay, explore ou puzzle.`);
  }
  if (!isNonEmptyString(b.fen)) {
    errors.push(`${label}: fen obrigatório (FEN completa ou "start").`);
    return errors;
  }
  if (b.orientation !== undefined && b.orientation !== 'white' && b.orientation !== 'black') {
    errors.push(`${label}: orientation deve ser "white" ou "black".`);
  }
  if (b.highlights !== undefined) {
    if (!Array.isArray(b.highlights) || b.highlights.some((h) => typeof h !== 'string' || squareIndex(h) < 0)) {
      errors.push(`${label}: highlights deve ser uma lista de casas como "e4".`);
    }
  }
  const moves = b.moves;
  if (moves !== undefined && !Array.isArray(moves)) {
    errors.push(`${label}: moves deve ser uma lista.`);
    return errors;
  }
  const steps = (moves ?? []) as Record<string, unknown>[];
  if ((b.mode === 'replay' || b.mode === 'puzzle') && steps.length === 0) {
    errors.push(`${label}: modo ${b.mode as string} precisa de ao menos 1 lance em moves.`);
  }
  if (steps.some((m) => !m || !isNonEmptyString(m.uci))) {
    errors.push(`${label}: todo lance precisa de "uci" (ex.: "e2e4").`);
    return errors;
  }
  const line = playLine(b.fen, steps.map((m) => m.uci as string));
  if (line.error) errors.push(`${label}: ${line.error}`);
  return errors;
}

/**
 * Structural consistency checks that only make sense once every required field exists:
 * slug format, unique ids (they key progress, review cards and Obsidian file names),
 * chapter order, and roadmap/prerequisite references.
 */
function checkCrossReferences(book: Book): string[] {
  const errors: string[] = [];

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(book.slug)) {
    errors.push('slug deve ser kebab-case (minúsculas, números e hífens), ex.: "banco-de-dados".');
  }

  const seen = new Set<string>();
  const claim = (id: string, where: string) => {
    if (seen.has(id)) errors.push(`id duplicado "${id}" (${where}).`);
    seen.add(id);
  };

  const chapterIds = new Set(book.chapters.map((c) => c.id));
  book.chapters.forEach((ch, idx) => {
    claim(ch.id, `capítulo ${idx + 1}`);
    if (ch.order !== idx + 1) {
      errors.push(`Capítulo "${ch.id}": order deve ser ${idx + 1} (sequencial a partir de 1).`);
    }
    ch.sections.forEach((s) => {
      claim(s.id, `seção do capítulo ${ch.id}`);
      for (const b of s.boards ?? []) claim(b.id, `tabuleiro da seção ${s.id}`);
      for (const x of s.sqlExercises ?? []) claim(x.id, `exercício SQL da seção ${s.id}`);
      for (const x of s.codeExercises ?? []) claim(x.id, `exercício de código da seção ${s.id}`);
    });
    for (const item of [
      ...ch.practice.activeRecall,
      ...ch.practice.elaboration,
      ...ch.practice.interleavedQuiz,
    ]) {
      if (!isNonEmptyString(item?.id)) {
        errors.push(`Capítulo "${ch.id}": todo item de practice precisa de id.`);
      } else {
        claim(item.id, `prática do capítulo ${ch.id}`);
      }
    }
    for (const pre of ch.prerequisites ?? []) {
      if (!chapterIds.has(pre)) {
        errors.push(`Capítulo "${ch.id}": pré-requisito "${pre}" não existe.`);
      }
    }
  });

  for (const node of book.roadmap) {
    if (!chapterIds.has(node.chapterId)) {
      errors.push(`roadmap aponta para capítulo inexistente "${node.chapterId}".`);
    }
  }

  return errors;
}

/**
 * Validates that an imported or generated JSON payload conforms to the Códice Book schema.
 */
export function validateBook(input: unknown): BookValidationResult {
  const errors: string[] = [];

  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['O livro precisa ser um objeto JSON válido.'] };
  }

  const raw = input as Record<string, unknown>;

  if (!isNonEmptyString(raw.id)) errors.push('Campo obrigatório ausente: id.');
  if (!isNonEmptyString(raw.slug)) errors.push('Campo obrigatório ausente: slug.');
  if (!isNonEmptyString(raw.title)) errors.push('Campo obrigatório ausente: title.');
  if (!isNonEmptyString(raw.subtitle)) errors.push('Campo obrigatório ausente: subtitle.');
  if (!isNonEmptyString(raw.topic)) errors.push('Campo obrigatório ausente: topic.');

  errors.push(...validateReferences(raw.references, 'references'));

  if (!Array.isArray(raw.roadmap) || raw.roadmap.length === 0) {
    errors.push('O livro precisa conter ao menos 1 item no roadmap.');
  }

  if (!Array.isArray(raw.chapters) || raw.chapters.length === 0) {
    errors.push('O livro precisa conter ao menos 1 capítulo.');
  } else {
    raw.chapters.forEach((chapterRaw, cIdx) => {
      const ch = chapterRaw as Record<string, unknown>;
      const prefix = `Capítulo ${cIdx + 1}`;
      if (!isNonEmptyString(ch?.id)) errors.push(`${prefix}: id obrigatório.`);
      if (!isNonEmptyString(ch?.title)) errors.push(`${prefix}: title obrigatório.`);
      if (!isNonEmptyString(ch?.objective)) errors.push(`${prefix}: objective obrigatório.`);
      if (!VALID_PHASES.includes(ch?.phase as BookPhase)) {
        errors.push(`${prefix}: phase deve ser Fundamentos, Mecanismos, Aplicação ou Domínio.`);
      }

      if (!Array.isArray(ch?.sections) || ch.sections.length === 0) {
        errors.push(`${prefix}: precisa de ao menos 1 seção de leitura.`);
      } else {
        ch.sections.forEach((secRaw, sIdx) => {
          const sec = secRaw as Record<string, unknown>;
          const sPrefix = `${prefix}, Seção ${sIdx + 1}`;
          if (!isNonEmptyString(sec?.id)) errors.push(`${sPrefix}: id obrigatório.`);
          if (!isNonEmptyString(sec?.heading)) errors.push(`${sPrefix}: heading obrigatório.`);
          if (!isNonEmptyString(sec?.essence)) errors.push(`${sPrefix}: essence obrigatório.`);

          const check = sec?.microCheck as Record<string, unknown> | undefined;
          if (!check || !isNonEmptyString(check.question) || !isNonEmptyString(check.answer)) {
            errors.push(`${sPrefix}: microCheck (question e answer) obrigatório.`);
          }

          if (sec?.boards !== undefined) {
            if (!Array.isArray(sec.boards)) {
              errors.push(`${sPrefix}: boards deve ser uma lista.`);
            } else {
              sec.boards.forEach((b) => errors.push(...validateBoard(b, sPrefix)));
            }
          }

          if (sec?.sqlExercises !== undefined) {
            if (!Array.isArray(sec.sqlExercises)) {
              errors.push(`${sPrefix}: sqlExercises deve ser uma lista.`);
            } else {
              sec.sqlExercises.forEach((x) => errors.push(...validateSqlExercise(x, sPrefix)));
            }
          }

          if (sec?.codeExercises !== undefined) {
            if (!Array.isArray(sec.codeExercises)) {
              errors.push(`${sPrefix}: codeExercises deve ser uma lista.`);
            } else {
              sec.codeExercises.forEach((x) => errors.push(...validateCodeExercise(x, sPrefix)));
            }
          }

          const ill = sec?.illustration as Record<string, unknown> | undefined;
          if (ill) {
            if (!isNonEmptyString(ill.svg) || !ill.svg.includes('<svg')) {
              errors.push(`${sPrefix}: illustration.svg deve conter um SVG válido.`);
            } else if (containsUnsafeSvgScript(ill.svg)) {
              errors.push(`${sPrefix}: illustration.svg contém conteúdo potencialmente inseguro.`);
            }
          }
        });
      }

      errors.push(...validateReferences(ch?.furtherReading, `${prefix}: furtherReading`));

      const practice = ch?.practice as Record<string, unknown> | undefined;
      if (!practice) {
        errors.push(`${prefix}: practice obrigatório.`);
      } else {
        if (!Array.isArray(practice.activeRecall) || practice.activeRecall.length === 0) {
          errors.push(`${prefix}: practice.activeRecall precisa ter ao menos 1 item.`);
        }
        if (!Array.isArray(practice.elaboration) || practice.elaboration.length === 0) {
          errors.push(`${prefix}: practice.elaboration precisa ter ao menos 1 item.`);
        }
        if (!Array.isArray(practice.interleavedQuiz) || practice.interleavedQuiz.length === 0) {
          errors.push(`${prefix}: practice.interleavedQuiz precisa ter ao menos 1 questão.`);
        } else {
          practice.interleavedQuiz.forEach((qRaw, qIdx) => {
            const q = qRaw as Record<string, unknown>;
            const options = q?.options;
            const correct = q?.correctIndex;
            if (
              !Array.isArray(options) ||
              options.length < 2 ||
              typeof correct !== 'number' ||
              !Number.isInteger(correct) ||
              correct < 0 ||
              correct >= options.length
            ) {
              errors.push(
                `${prefix}, Quiz ${qIdx + 1}: precisa de ao menos 2 options e correctIndex válido.`
              );
            }
          });
        }
      }
    });
  }

  if (errors.length === 0) {
    errors.push(...checkCrossReferences(raw as unknown as Book));
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, book: input as Book };
}
