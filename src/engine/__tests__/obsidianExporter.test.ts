import { describe, expect, it } from 'vitest';
import { BUILT_IN_BOOKS } from '../../books';
import { BookProgressMap } from '../../types/book';
import {
  USER_NOTES_END,
  USER_NOTES_START,
  buildBookCanvasJson,
  buildVaultFiles,
  extractConceptsFromSection,
  mergeUserNotesBlock,
} from '../obsidianExporter';

describe('obsidianExporter', () => {
  it('generates MOC, chapter notes with Feynman notes, SVG assets, Canvas, and cross-book concepts', () => {
    const progress: BookProgressMap = {
      'book-ai-engineering': {
        chapters: {
          'ai-cap-1': {
            completedSectionIds: ['ai-1-1'],
            practiceCompleted: true,
            completedAt: '2026-12-08T18:00:00.000Z',
            lastQuizScore: { correct: 1, total: 1 },
            feynmanNotes: {
              'ai1-el-1': 'Minha explicação simples sobre janela de contexto e custo.',
            },
          },
        },
      },
    };

    const files = buildVaultFiles({
      books: BUILT_IN_BOOKS,
      progress,
      reviews: [],
      now: new Date('2026-12-08T18:45:00.000Z'),
    });

    const moc = files.find((f) => f.relativePath === '00 - Índice Códice (MOC).md');
    expect(moc).toBeDefined();
    expect(moc?.content).toContain('AI Engineering: Do Token à Produção Confiável');

    const graphCfg = files.find((f) => f.relativePath === '.obsidian/graph.json');
    expect(graphCfg?.onlyIfMissing).toBe(true);

    const aiCap1 = files.find((f) =>
      f.relativePath.includes('Livros/ai-engineering/Capítulos/Cap 01')
    );
    expect(aiCap1).toBeDefined();
    expect(aiCap1?.content).toContain('> [!info] Essência');
    expect(aiCap1?.content).toContain('> [!tip] Como para uma criança');
    expect(aiCap1?.content).toContain('Minha explicação simples sobre janela de contexto e custo.');
    expect(aiCap1?.content).toContain('![[ai-1-1.svg]]');

    const svgAsset = files.find(
      (f) => f.relativePath === 'Livros/ai-engineering/assets/ai-1-1.svg'
    );
    expect(svgAsset?.content).toContain('<svg');

    // Cross-book concept note (e.g. Latência or Cache appears in both Internet & AI Engineering)
    const latencyConcept = files.find((f) => f.relativePath === 'Conceitos/Latência.md');
    expect(latencyConcept).toBeDefined();
    expect(latencyConcept?.content).toContain('Como a Internet Realmente Funciona');
  });

  it('produces valid Obsidian JSON Canvas with phase nodes and prerequisite edges', () => {
    const aiBook = BUILT_IN_BOOKS.find((b) => b.slug === 'ai-engineering')!;
    const canvasRaw = buildBookCanvasJson(aiBook, {});
    const canvas = JSON.parse(canvasRaw) as {
      nodes: Array<{ id: string; type: string; file?: string }>;
      edges: Array<{ fromNode: string; toNode: string }>;
    };

    const fileNodes = canvas.nodes.filter((n) => n.type === 'file');
    expect(fileNodes.length).toBe(aiBook.chapters.length);
    expect(canvas.edges.some((e) => e.fromNode === 'ai-cap-1' && e.toNode === 'ai-cap-2')).toBe(
      true
    );
  });

  it('preserves manual Obsidian notes inside USER-NOTES markers during re-sync', () => {
    const existing = `old header\n${USER_NOTES_START}\n- Minha nota manual [[Link Extra]]\n${USER_NOTES_END}\ntrailer`;
    const generated = `new header\n${USER_NOTES_START}\n- Texto padrão\n${USER_NOTES_END}\n`;

    const merged = mergeUserNotesBlock(existing, generated);
    expect(merged).toContain('new header');
    expect(merged).toContain('- Minha nota manual [[Link Extra]]');
    expect(merged).not.toContain('- Texto padrão');
  });
});

describe('extractConceptsFromSection', () => {
  const base = {
    id: 's',
    heading: 'h',
    essence: 'O **Delta Lake** guarda versões. **Ler menos dados** e **Bronze / raw** são só ênfase.',
    microCheck: { question: 'q', answer: 'a' },
  };

  it('uses only the declared concepts when the section has them', () => {
    expect(extractConceptsFromSection({ ...base, concepts: ['Delta Lake', 'Time Travel'] } as never)).toEqual(['Delta Lake', 'Time Travel']);
  });

  it('falls back to bold terms only for sections without declared concepts', () => {
    expect(extractConceptsFromSection(base as never)).toContain('Delta Lake');
  });
});
