import { formatMoveList, playLine } from './chess';
import { chessPositionSvg } from './chessSvg';
import {
  Book,
  BookPhase,
  BookReference,
  BookProgressMap,
  BookSection,
  Chapter,
  ChapterProgress,
  ReviewCardState,
} from '../types/book';
import { getDueReviews } from './spacedRepetition';
import { sanitizeSvg } from './svgSanitizer';
import { buildUserNotesBlock } from './userNotes';

export { USER_NOTES_END, USER_NOTES_START, mergeUserNotesBlock } from './userNotes';

export interface VaultFile {
  relativePath: string;
  content: string;
  onlyIfMissing?: boolean;
}

const DEFAULT_USER_NOTES_BLOCK = buildUserNotesBlock('Minhas Conexões e Notas no Obsidian');

const PHASE_ORDER: BookPhase[] = ['Fundamentos', 'Mecanismos', 'Aplicação', 'Domínio'];

const CONCEPT_ALIASES: Record<string, string> = {
  'active recall': 'Recordação Ativa',
  'practice testing': 'Recordação Ativa',
  'recordação ativa': 'Recordação Ativa',
  'distributed practice': 'Revisão Espaçada',
  'revisão espaçada': 'Revisão Espaçada',
  'elaborative interrogation': 'Interrogação Elaborativa',
  'self-explanation': 'Autoexplicação',
  'dual coding': 'Codificação Dupla',
  'teoria da codificação dupla': 'Codificação Dupla',
  'teoria da carga cognitiva': 'Carga Cognitiva',
  'skimming': 'Leitura Superficial (Skimming)',
  'varredura rápida (skimming)': 'Leitura Superficial (Skimming)',
  'pacotes': 'Pacotes IP',
  'cabeçalho ip': 'Pacotes IP',
  'roteadores': 'Roteadores',
  'dns (domain name system)': 'DNS',
  'three-way handshake': 'Handshake TCP',
  'tcp': 'TCP',
  'http': 'HTTP',
  'api': 'APIs',
  'apis': 'APIs',
  'latência': 'Latência',
  'cache (cache-control / cdn)': 'Cache',
  'cache': 'Cache',
  'tokens': 'Tokens',
  'temperature': 'Temperature',
  'self-attention': 'Self-Attention',
  'janela de contexto': 'Janela de Contexto',
  'lost in the middle': 'Lost in the Middle',
  'prompt injection': 'Prompt Injection',
  'few-shot examples': 'Few-Shot Prompting',
  'structured outputs (json schema)': 'Structured Outputs',
  'tool calling (function calling)': 'Tool Calling',
  'embedding': 'Embeddings',
  'embeddings': 'Embeddings',
  'similaridade de cosseno': 'Similaridade de Cosseno',
  'bm25 / busca híbrida': 'Busca Híbrida',
  'rag (retrieval-augmented generation)': 'RAG',
  'chunks': 'Chunking',
  'reranker': 'Reranking',
  'react (reason + act)': 'Agentes ReAct',
  'guardrails operacionais': 'Guardrails',
  'evals': 'Evals',
  'llm-as-a-judge': 'LLM-as-a-Judge',
  'llm-as-a-judge com rubrica': 'LLM-as-a-Judge',
  'latency': 'Latência',
  'ttft (time to first token)': 'TTFT e Streaming',
  'streaming (sse)': 'TTFT e Streaming',
  'prompt caching': 'Prompt Caching',
  'model routing': 'Model Routing',
};

const STOP_CONCEPTS = new Set([
  'alta utilidade',
  'utilidade moderada',
  'baixa utilidade',
  'essência',
  'objetivo',
  'stateless',
  'offline (ingestão)',
  'online (consulta)',
  'papel e objetivo',
  'critérios explícitos e casos de borda',
  'asserções determinísticas',
  'avaliação de rag',
  'tps (tokens per second)',
]);

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getChapterNoteBaseName(chapter: Chapter): string {
  const num = String(chapter.order).padStart(2, '0');
  return sanitizeFileName(`Cap ${num} - ${chapter.title}`);
}

export function getChapterNotePath(book: Book, chapter: Chapter): string {
  return `Livros/${sanitizeFileName(book.slug)}/Capítulos/${getChapterNoteBaseName(chapter)}.md`;
}

export function getBookRoadmapPath(book: Book): string {
  return `Livros/${sanitizeFileName(book.slug)}/00 - Roadmap.md`;
}

export function getBookCanvasPath(book: Book): string {
  return `Livros/${sanitizeFileName(book.slug)}/${sanitizeFileName(book.slug)}.canvas`;
}

/**
 * Normalizes a concept candidate. Explicit tags (`concepts` arrays) are trusted; text
 * merely highlighted in bold becomes a concept only if it is a curated alias or reads
 * like a proper term (starts uppercase / is an acronym), which filters out emphasized
 * phrases such as "não executa" or "analogia simples".
 */
function normalizeConceptName(raw: string, source: 'tag' | 'bold' = 'tag'): string | null {
  const cleaned = raw
    .replace(/[`*_]/g, '')
    .replace(/[:.,;!?]+$/g, '')
    .trim();
  if (cleaned.length < 2 || cleaned.length > 44) return null;
  const lower = cleaned.toLowerCase();
  if (STOP_CONCEPTS.has(lower)) return null;
  if (CONCEPT_ALIASES[lower]) return CONCEPT_ALIASES[lower];
  if (source === 'bold' && !/^[A-ZÀ-Ý0-9]/.test(cleaned)) return null;
  // Ignore multi-word sentences that aren't curated aliases
  const wordCount = cleaned.split(/\s+/).length;
  if (wordCount > 4) return null;
  return sanitizeFileName(cleaned);
}

/**
 * Extracts the atomic concepts of a section. When the section declares `concepts`, only
 * those become notes: bold text is emphasis, and turning it into notes flooded the graph
 * with phrases like "Ler menos dados". Bold highlights are only a fallback for older
 * sections written before the `concepts` field existed.
 */
export function extractConceptsFromSection(section: BookSection): string[] {
  const concepts = new Set<string>();

  for (const tag of section.concepts ?? []) {
    const normalized = normalizeConceptName(tag);
    if (normalized) concepts.add(normalized);
  }
  if (section.concepts?.length) return Array.from(concepts);

  const boldMatches = section.essence.matchAll(/\*\*([^*]+)\*\*/g);
  for (const match of boldMatches) {
    const candidate = match[1];
    const normalized = normalizeConceptName(candidate, 'bold');
    if (normalized) {
      concepts.add(normalized);
    }
  }

  return Array.from(concepts);
}

export function extractChapterConcepts(chapter: Chapter): string[] {
  const concepts = new Set<string>();
  for (const tag of chapter.concepts ?? []) {
    const normalized = normalizeConceptName(tag);
    if (normalized) concepts.add(normalized);
  }
  for (const sec of chapter.sections) {
    for (const c of extractConceptsFromSection(sec)) {
      concepts.add(c);
    }
  }
  return Array.from(concepts);
}

function toCalloutLines(text: string): string {
  return text
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
}

function escapeYaml(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function formatReference(ref: BookReference): string {
  const safe =
    ref.url && /^https:\/\/[^\s"'<>]+$/.test(ref.url)
      ? ref.url.replace(/\(/g, '%28').replace(/\)/g, '%29')
      : null;
  const title = safe ? `[${ref.title.replace(/[[\]]/g, '')}](${safe})` : `**${ref.title}**`;
  const author = ref.author ? ` — ${ref.author}` : '';
  const note = ref.note ? `. ${ref.note}` : '';
  return `- ${title}${author}${note}`;
}

function buildChapterMarkdown(params: {
  book: Book;
  chapter: Chapter;
  chapterProgress?: ChapterProgress;
  chapterReviews: ReviewCardState[];
}): string {
  const { book, chapter, chapterProgress, chapterReviews } = params;
  const concepts = extractChapterConcepts(chapter);
  const practiced = Boolean(chapterProgress?.practiceCompleted);
  const sectionsDone = chapterProgress?.completedSectionIds.length ?? 0;
  const totalSections = chapter.sections.length;
  const quizScore = chapterProgress?.lastQuizScore
    ? `${chapterProgress.lastQuizScore.correct}/${chapterProgress.lastQuizScore.total}`
    : 'pendente';

  const earliestNextReview =
    chapterReviews
      .map((r) => r.nextReviewAt)
      .sort()[0]
      ?.slice(0, 10) ?? 'não agendada';

  const prereqLinks = chapter.prerequisites
    .map((preId) => book.chapters.find((c) => c.id === preId))
    .filter((c): c is Chapter => Boolean(c))
    .map((c) => `[[${getChapterNoteBaseName(c)}]]`);

  const lines: string[] = [
    '---',
    'type: codice-chapter',
    `book: ${escapeYaml(book.title)}`,
    `book_slug: ${escapeYaml(book.slug)}`,
    `topic: ${escapeYaml(book.topic)}`,
    `phase: ${escapeYaml(chapter.phase)}`,
    `order: ${chapter.order}`,
    `practiced: ${practiced}`,
    `sections_progress: "${sectionsDone}/${totalSections}"`,
    `quiz_score: ${escapeYaml(quizScore)}`,
    `next_review: ${escapeYaml(earliestNextReview)}`,
    `tags:`,
    `  - codice`,
    `  - ${sanitizeFileName(book.slug)}`,
    `  - ${chapter.phase.toLowerCase()}`,
    '---',
    '',
    `# Capítulo ${chapter.order}: ${chapter.title}`,
    '',
    `> **Livro:** [[${getBookRoadmapPath(book)}|${book.title}]] · **Fase:** ${chapter.phase} · **Tempo estimado:** ${chapter.estimatedMinutes} min`,
    '',
    `**Objetivo:** ${chapter.objective}`,
    '',
  ];

  if (prereqLinks.length > 0) {
    lines.push(`**Pré-requisitos:** ${prereqLinks.join(', ')}`, '');
  }

  if (concepts.length > 0) {
    lines.push(
      `**Conceitos conectados:** ${concepts.map((c) => `[[${c}]]`).join(' · ')}`,
      ''
    );
  }

  lines.push('---', '');

  for (const section of chapter.sections) {
    lines.push(`## ${section.heading}`, '');
    lines.push('> [!info] Essência');
    lines.push(toCalloutLines(section.essence), '');

    if (section.illustration) {
      lines.push(`![[${sanitizeFileName(section.id)}.svg]]`);
      lines.push(`*${section.illustration.caption}*`, '');
    }

    for (const board of section.boards ?? []) {
      const line = playLine(board.fen, (board.moves ?? []).map((m) => m.uci));
      const start = line.positions[0];
      if (!start) continue;
      lines.push(`> [!example] Tabuleiro — ${board.title}`);
      if (board.prompt) lines.push(toCalloutLines(board.prompt));
      if (line.sans.length > 0) {
        const label = board.mode === 'puzzle' ? 'Solução' : 'Lances';
        lines.push('>', `> **${label}:** ${formatMoveList(start, line.sans)}`);
      }
      lines.push('', `![[${sanitizeFileName(board.id)}.svg]]`, '');
    }

    if (section.eli5) {
      lines.push(`> [!tip] Como para uma criança — ${section.eli5.title}`);
      lines.push(toCalloutLines(section.eli5.analogy), '');
    }

    if (section.technicalExample) {
      const lang = section.technicalExample.language ?? 'text';
      lines.push(`> [!example] Exemplo Técnico — ${section.technicalExample.title}`);
      lines.push(`> \`\`\`${lang}`);
      lines.push(toCalloutLines(section.technicalExample.codeOrCase));
      lines.push('> ```');
      lines.push('>');
      lines.push(toCalloutLines(section.technicalExample.walkthrough), '');
    }

    for (const ex of section.sqlExercises ?? []) {
      lines.push(`> [!example] Exercício SQL — ${ex.title}`);
      lines.push(toCalloutLines(ex.prompt));
      if (ex.hint) lines.push('>', toCalloutLines(`**Dica:** ${ex.hint}`));
      lines.push('', `> [!success]- Solução — ${ex.title}`, '> ```sql', toCalloutLines(ex.solutionSql), '> ```', '');
    }

    for (const ex of section.codeExercises ?? []) {
      const lang = ex.language === 'typescript' ? 'ts' : ex.language === 'javascript' ? 'js' : 'python';
      lines.push(`> [!example] Exercício de ${ex.environment === 'pyspark' ? 'PySpark' : 'programação'} — ${ex.title}`);
      lines.push(toCalloutLines(ex.prompt), '>', '> **Testes:**');
      for (const t of ex.tests) lines.push(`> - ${t.description}`);
      if (ex.hint) lines.push('>', toCalloutLines(`**Dica:** ${ex.hint}`));
      lines.push('', `> [!success]- Solução — ${ex.title}`, `> \`\`\`${lang}`, toCalloutLines(ex.solution), '> ```', '');
    }

    lines.push(`> [!question]- Checkpoint de Compreensão: ${section.microCheck.question}`);
    lines.push(toCalloutLines(`**Resposta-chave:** ${section.microCheck.answer}`), '');
  }

  if (chapter.furtherReading?.length) {
    lines.push('## Para se aprofundar', '', ...chapter.furtherReading.map(formatReference), '');
  }

  lines.push('---', '', '## Caderno de Prática & Suas Notas Feynman', '');

  for (const elab of chapter.practice.elaboration) {
    const userNote = chapterProgress?.feynmanNotes?.[elab.id]?.trim();
    lines.push(`### ${elab.whyQuestion}`, '');
    if (userNote) {
      lines.push('> [!success] Sua Explicação Feynman (Códice)');
      lines.push(toCalloutLines(userNote), '');
    } else {
      lines.push('*Ainda não preenchido no Códice — responda no Caderno de Prática para registrar sua síntese aqui.*', '');
    }
    lines.push('> [!abstract]- Explicação-modelo');
    lines.push(toCalloutLines(elab.modelAnswer), '');
  }

  lines.push('### Recordação Ativa', '');
  chapter.practice.activeRecall.forEach((item, idx) => {
    lines.push(`> [!question]- ${idx + 1}. ${item.prompt}`);
    lines.push(toCalloutLines(item.idealAnswer), '');
  });

  lines.push(DEFAULT_USER_NOTES_BLOCK, '');

  return lines.join('\n');
}

function buildBookRoadmapMarkdown(
  book: Book,
  progress: BookProgressMap
): string {
  const bookProg = progress[book.id]?.chapters ?? {};
  const practicedCount = book.chapters.filter((ch) => bookProg[ch.id]?.practiceCompleted).length;
  const pct = book.chapters.length > 0 ? Math.round((practicedCount / book.chapters.length) * 100) : 0;

  const lines: string[] = [
    '---',
    'type: codice-book',
    `title: ${escapeYaml(book.title)}`,
    `topic: ${escapeYaml(book.topic)}`,
    `progress_percent: ${pct}`,
    `chapters_practiced: "${practicedCount}/${book.chapters.length}"`,
    'tags:',
    '  - codice',
    '  - roadmap',
    '---',
    '',
    `# ${book.title}`,
    '',
    `> ${book.subtitle}`,
    '',
    `- **Progresso:** ${practicedCount}/${book.chapters.length} capítulos dominados (${pct}%)`,
    `- **Quadro visual:** [[${sanitizeFileName(book.slug)}.canvas|Abrir Roadmap no Obsidian Canvas]]`,
    `- **Voltar ao índice:** [[00 - Índice Códice (MOC)]]`,
    '',
    '## Mapa do Roadmap',
    '',
    '```mermaid',
    'flowchart LR',
  ];

  book.chapters.forEach((ch, idx) => {
    const nodeId = `C${ch.order}`;
    const safeTitle = ch.title.replace(/"/g, "'");
    lines.push(`  ${nodeId}["Cap ${ch.order}: ${safeTitle}"]`);
    if (ch.prerequisites.length > 0) {
      for (const preId of ch.prerequisites) {
        const pre = book.chapters.find((c) => c.id === preId);
        if (pre) {
          lines.push(`  C${pre.order} --> ${nodeId}`);
        }
      }
    } else if (idx > 0) {
      lines.push(`  C${book.chapters[idx - 1].order} --> ${nodeId}`);
    }
  });

  lines.push('```', '', '## Capítulos por Fase', '');

  for (const phase of PHASE_ORDER) {
    const phaseChapters = book.chapters.filter((c) => c.phase === phase);
    if (phaseChapters.length === 0) continue;
    lines.push(`### ${phase}`, '');
    for (const ch of phaseChapters) {
      const done = bookProg[ch.id]?.practiceCompleted ? 'x' : ' ';
      lines.push(
        `- [${done}] [[${getChapterNoteBaseName(ch)}]] (${ch.estimatedMinutes} min) — ${ch.objective}`
      );
    }
    lines.push('');
  }

  if (book.references?.length) {
    lines.push('## Referências', '', ...book.references.map(formatReference), '');
  }

  return lines.join('\n');
}

/**
 * Generates an Obsidian JSON Canvas (.canvas) representing the book's 4-phase roadmap.
 */
export function buildBookCanvasJson(book: Book, progress: BookProgressMap): string {
  const bookProg = progress[book.id]?.chapters ?? {};
  const nodes: Array<Record<string, unknown>> = [];
  const edges: Array<Record<string, unknown>> = [];

  nodes.push({
    id: `header-${book.slug}`,
    type: 'text',
    x: 0,
    y: -150,
    width: 680,
    height: 110,
    color: '2',
    text: `# ${book.title}\n${book.subtitle}`,
  });

  const colWidth = 360;
  const rowHeight = 200;

  PHASE_ORDER.forEach((phase, colIdx) => {
    const phaseChapters = book.chapters.filter((c) => c.phase === phase);
    if (phaseChapters.length === 0) return;

    nodes.push({
      id: `phase-${phase}`,
      type: 'text',
      x: colIdx * colWidth,
      y: 0,
      width: 300,
      height: 54,
      color: '5',
      text: `### ${phase}`,
    });

    phaseChapters.forEach((ch, rowIdx) => {
      const practiced = Boolean(bookProg[ch.id]?.practiceCompleted);
      nodes.push({
        id: ch.id,
        type: 'file',
        file: getChapterNotePath(book, ch),
        x: colIdx * colWidth,
        y: 80 + rowIdx * rowHeight,
        width: 300,
        height: 150,
        color: practiced ? '4' : '1',
      });

      for (const preId of ch.prerequisites) {
        edges.push({
          id: `edge-${preId}-${ch.id}`,
          fromNode: preId,
          fromSide: 'right',
          toNode: ch.id,
          toSide: 'left',
        });
      }
    });
  });

  return JSON.stringify({ nodes, edges }, null, 2);
}

function buildConceptNotes(books: Book[]): VaultFile[] {
  const conceptMap = new Map<
    string,
    Array<{ book: Book; chapter: Chapter; contexts: string[] }>
  >();

  for (const book of books) {
    for (const chapter of book.chapters) {
      const chapterConcepts = extractChapterConcepts(chapter);
      for (const concept of chapterConcepts) {
        const list = conceptMap.get(concept) ?? [];
        const matchingHeadings = chapter.sections
          .filter((sec) => extractConceptsFromSection(sec).includes(concept))
          .map((sec) => sec.heading);

        list.push({
          book,
          chapter,
          contexts: matchingHeadings.length > 0 ? matchingHeadings : [chapter.title],
        });
        conceptMap.set(concept, list);
      }
    }
  }

  const files: VaultFile[] = [];

  for (const [concept, refs] of conceptMap.entries()) {
    const uniqueBooks = new Set(refs.map((r) => r.book.title));
    const lines: string[] = [
      '---',
      'type: codice-concept',
      `concept: ${escapeYaml(concept)}`,
      `books_count: ${uniqueBooks.size}`,
      `mentions_count: ${refs.length}`,
      'tags:',
      '  - codice',
      '  - conceito',
      '---',
      '',
      `# ${concept}`,
      '',
      `> Conceito conectado automaticamente pelo Códice em **${refs.length}** capítulo(s) de **${uniqueBooks.size}** livro(s).`,
      '',
      '## Onde aparece nos seus estudos',
      '',
    ];

    for (const ref of refs) {
      lines.push(
        `- **${ref.book.title}** → [[${getChapterNoteBaseName(ref.chapter)}]] (${ref.contexts.join('; ')})`
      );
    }

    lines.push('', buildUserNotesBlock('Síntese Pessoal do Conceito'), '');

    files.push({
      relativePath: `Conceitos/${sanitizeFileName(concept)}.md`,
      content: lines.join('\n'),
    });
  }

  return files;
}

function buildMasterMoc(
  books: Book[],
  progress: BookProgressMap,
  reviews: ReviewCardState[],
  now: Date
): string {
  const dueCount = getDueReviews(reviews, now).length;
  const totalPracticed = books.reduce((sum, b) => {
    const map = progress[b.id]?.chapters ?? {};
    return sum + b.chapters.filter((ch) => map[ch.id]?.practiceCompleted).length;
  }, 0);
  const totalChapters = books.reduce((sum, b) => sum + b.chapters.length, 0);

  const lines: string[] = [
    '---',
    'type: codice-moc',
    `updated_at: ${escapeYaml(now.toISOString())}`,
    `books_count: ${books.length}`,
    `due_reviews: ${dueCount}`,
    'tags:',
    '  - codice',
    '  - moc',
    '---',
    '',
    '# Índice Códice — Ecossistema de Aprendizado',
    '',
    `> Sincronizado em **${now.toLocaleString('pt-BR')}** · **${totalPracticed}/${totalChapters}** capítulos dominados · **${dueCount}** revisão(ões) espaçada(s) pendente(s) no Códice.`,
    '',
    '## Seus Livros e Roadmaps',
    '',
  ];

  for (const book of books) {
    const map = progress[book.id]?.chapters ?? {};
    const done = book.chapters.filter((ch) => map[ch.id]?.practiceCompleted).length;
    lines.push(
      `- [[${getBookRoadmapPath(book)}|${book.title}]] — *${book.topic}* (${done}/${book.chapters.length} capítulos) · [[${getBookCanvasPath(book)}|Canvas]]`
    );
  }

  lines.push(
    '',
    '## Como explorar este Vault no Obsidian',
    '',
    '- Abra o **Graph View** (`Ctrl+G`) para visualizar conceitos como `[[Latência]]`, `[[Recordação Ativa]]` e `[[RAG]]` conectando livros diferentes.',
    '- Abra qualquer arquivo `.canvas` na pasta de um livro para navegar visualmente pelas 4 fases do roadmap.',
    '- Escreva livremente dentro do bloco `Minhas Conexões e Notas no Obsidian` ao final de cada nota: suas anotações pessoais nunca serão apagadas nas atualizações do Códice.',
    ''
  );

  return lines.join('\n');
}

function buildDefaultObsidianConfig(): VaultFile[] {
  const graphConfig = {
    'collapse-filter': false,
    search: '',
    showTags: false,
    showAttachments: false,
    hideUnresolved: false,
    showOrphans: true,
    colorGroups: [
      { query: 'path:Conceitos', color: { a: 1, rgb: 5025616 } },
      { query: 'path:Capítulos', color: { a: 1, rgb: 3707346 } },
      { query: 'tag:#moc OR tag:#roadmap', color: { a: 1, rgb: 14701138 } },
    ],
  };

  return [
    {
      relativePath: '.obsidian/graph.json',
      content: JSON.stringify(graphConfig, null, 2),
      onlyIfMissing: true,
    },
    {
      relativePath: '.obsidian/app.json',
      content: JSON.stringify({ attachmentFolderPath: 'assets', showUnsupportedFiles: true }, null, 2),
      onlyIfMissing: true,
    },
  ];
}

/**
 * Compiles the full Obsidian Vault file tree from Códice books, user progress, and review state.
 */
export function buildVaultFiles(params: {
  books: Book[];
  progress: BookProgressMap;
  reviews: ReviewCardState[];
  now?: Date;
}): VaultFile[] {
  const { books, progress, reviews } = params;
  const now = params.now ?? new Date();
  const files: VaultFile[] = [];

  files.push(...buildDefaultObsidianConfig());
  files.push({
    relativePath: '00 - Índice Códice (MOC).md',
    content: buildMasterMoc(books, progress, reviews, now),
  });

  for (const book of books) {
    const bookDir = `Livros/${sanitizeFileName(book.slug)}`;
    files.push({
      relativePath: getBookRoadmapPath(book),
      content: buildBookRoadmapMarkdown(book, progress),
    });
    files.push({
      relativePath: getBookCanvasPath(book),
      content: buildBookCanvasJson(book, progress),
    });

    const bookProg = progress[book.id]?.chapters ?? {};
    for (const chapter of book.chapters) {
      const chapterReviews = reviews.filter(
        (r) => r.bookId === book.id && r.chapterId === chapter.id
      );

      files.push({
        relativePath: getChapterNotePath(book, chapter),
        content: buildChapterMarkdown({
          book,
          chapter,
          chapterProgress: bookProg[chapter.id],
          chapterReviews,
        }),
      });

      for (const section of chapter.sections) {
        if (section.illustration) {
          files.push({
            relativePath: `${bookDir}/assets/${sanitizeFileName(section.id)}.svg`,
            content: sanitizeSvg(section.illustration.svg),
          });
        }
        for (const board of section.boards ?? []) {
          const start = playLine(board.fen, []).positions[0];
          if (!start) continue;
          files.push({
            relativePath: `${bookDir}/assets/${sanitizeFileName(board.id)}.svg`,
            content: sanitizeSvg(
              chessPositionSvg(start, { highlights: board.highlights, flipped: board.orientation === 'black' })
            ),
          });
        }
      }
    }
  }

  files.push(...buildConceptNotes(books));

  return files;
}
