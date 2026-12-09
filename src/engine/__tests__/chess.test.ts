import { describe, expect, it } from 'vitest';
import {
  applyMove,
  formatMoveList,
  gameStatus,
  legalMoves,
  movesForSquare,
  parseFen,
  playLine,
  type Position,
  squareIndex,
  START_FEN,
} from '../chess';
import { chessPositionSvg } from '../chessSvg';
import { validateBook } from '../bookValidator';
import { containsUnsafeSvgScript } from '../bookValidator';
import { sanitizeSvg } from '../svgSanitizer';
import xadrez from '../../books/generated/xadrez.json';

function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(pos)) n += perft(applyMove(pos, m), depth - 1);
  return n;
}

describe('motor de xadrez', () => {
  it('gera o número correto de lances (perft) na posição inicial', () => {
    const pos = parseFen(START_FEN);
    expect(perft(pos, 1)).toBe(20);
    expect(perft(pos, 2)).toBe(400);
    expect(perft(pos, 3)).toBe(8902);
  });

  it('acerta o perft da posição "Kiwipete" (roque, en passant, promoção e cravadas)', () => {
    const pos = parseFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
    expect(perft(pos, 1)).toBe(48);
    expect(perft(pos, 2)).toBe(2039);
  });

  it('escreve a notação em português com xeque e mate', () => {
    const fool = playLine('start', ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(fool.error).toBeUndefined();
    expect(fool.sans).toEqual(['f3', 'e5', 'g4', 'Dh4#']);
    expect(gameStatus(fool.positions[4])).toBe('checkmate');

    const ruy = playLine('start', ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6', 'd7c6', 'e1g1']);
    expect(formatMoveList(ruy.positions[0], ruy.sans)).toBe('1.e4 e5 2.Cf3 Cc6 3.Bb5 a6 4.Bxc6 dxc6 5.O-O');
  });

  it('aplica en passant, promoção e afogamento', () => {
    const ep = playLine('start', ['e2e4', 'g8f6', 'e4e5', 'd7d5', 'e5d6']);
    expect(ep.sans[4]).toBe('exd6');
    expect(ep.positions[5].board[squareIndex('d5')]).toBeNull();

    const promo = playLine('7k/P7/8/8/8/8/8/K7 w - - 0 1', ['a7a8q']);
    expect(promo.sans[0]).toBe('a8=D+');

    const stalemate = playLine('k7/3Q4/1K6/8/8/8/8/8 w - - 0 1', ['d7c7']);
    expect(gameStatus(stalemate.positions[1])).toBe('stalemate');
  });

  it('respeita cravadas absolutas ao listar lances de uma peça', () => {
    const pos = parseFen('4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1');
    expect(movesForSquare(pos, squareIndex('c6'))).toHaveLength(0);
  });

  it('recusa linhas com lance ilegal', () => {
    expect(playLine('start', ['e2e5']).error).toMatch(/lance 1/);
  });

  it('gera SVG estático seguro', () => {
    const svg = chessPositionSvg(parseFen('start'), { highlights: ['e4'] });
    expect(containsUnsafeSvgScript(svg)).toBe(false);
    expect(sanitizeSvg(svg)).toContain('<svg');
  });
});

describe('tabuleiros no validador', () => {
  it('aceita o livro de xadrez e recusa um lance ilegal num tabuleiro', () => {
    expect(validateBook(xadrez).ok).toBe(true);

    const broken = structuredClone(xadrez) as typeof xadrez;
    const section = broken.chapters[0].sections[0] as { boards?: unknown[] };
    section.boards = [{ id: 'quebrado', title: 'x', mode: 'replay', fen: 'start', moves: [{ uci: 'e2e5' }] }];
    const result = validateBook(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(' ')).toMatch(/ilegal/);
  });
});
