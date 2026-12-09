import { describe, expect, it } from 'vitest';
import { BUILT_IN_BOOKS } from '../../books';
import { Book } from '../../types/book';
import { validateBook } from '../bookValidator';

describe('bookValidator & built-in books', () => {
  it('validates all built-in books without errors', () => {
    expect(BUILT_IN_BOOKS.length).toBeGreaterThanOrEqual(2);
    for (const book of BUILT_IN_BOOKS) {
      const result = validateBook(book);
      const details = result.ok ? '' : `\n- ${result.errors.join('\n- ')}`;
      expect(result.ok, `Book "${book.title}" failed validation:${details}`).toBe(true);
    }
  });

  it('keeps generated book files named after their slug and ids unique across books', () => {
    const files = import.meta.glob('../../books/generated/*.json', {
      eager: true,
      import: 'default',
    }) as Record<string, Book>;
    for (const [file, book] of Object.entries(files)) {
      expect(file.endsWith(`/${book.slug}.json`), `${file} deve se chamar ${book.slug}.json`).toBe(true);
    }

    const owner = new Map<string, string>();
    for (const book of BUILT_IN_BOOKS) {
      for (const key of [`book:${book.id}`, `slug:${book.slug}`]) {
        expect(owner.has(key), `${key} repetido em "${book.title}" e "${owner.get(key)}"`).toBe(false);
        owner.set(key, book.title);
      }
    }
  });

  it('rejects duplicate ids, broken prerequisites and non-kebab slugs', () => {
    const book = structuredClone(BUILT_IN_BOOKS[0]);
    book.slug = 'Meu Livro';
    book.chapters[1].sections[0].id = book.chapters[0].sections[0].id;
    book.chapters[1].prerequisites = ['cap-que-nao-existe'];
    const res = validateBook(book);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.some((e) => e.includes('kebab-case'))).toBe(true);
      expect(res.errors.some((e) => e.includes('id duplicado'))).toBe(true);
      expect(res.errors.some((e) => e.includes('cap-que-nao-existe'))).toBe(true);
    }
  });

  it('rejects books with missing required fields or unsafe SVG scripts', () => {
    const invalid = {
      id: 'bad',
      slug: 'bad',
      title: 'Bad Book',
      subtitle: 'Missing fields',
      topic: 'Test',
      roadmap: [{ chapterId: 'c1', phase: 'Fundamentos', title: 'C1', summary: 'S', estimatedMinutes: 5 }],
      chapters: [
        {
          id: 'c1',
          order: 1,
          phase: 'Fundamentos',
          title: 'C1',
          objective: 'Obj',
          estimatedMinutes: 5,
          prerequisites: [],
          sections: [
            {
              id: 's1',
              heading: 'H',
              essence: 'Text',
              illustration: {
                caption: 'Unsafe',
                svg: '<svg><script>alert(1)</script></svg>',
              },
              microCheck: { question: 'Q?', answer: 'A.' },
            },
          ],
          practice: {
            activeRecall: [{ id: 'ar1', prompt: 'Q', idealAnswer: 'A' }],
            elaboration: [{ id: 'el1', whyQuestion: 'Why?', feynmanPrompt: 'Explain', modelAnswer: 'M' }],
            interleavedQuiz: [{ id: 'q1', question: 'Q?', options: ['A', 'B'], correctIndex: 0, explanation: 'E' }],
          },
        },
      ],
    };

    const res = validateBook(invalid);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.some((e) => e.includes('inseguro'))).toBe(true);
    }
  });
});
