import { type Piece, type Position, squareIndex } from './chess';

/** Glifos do conjunto "cheio"; a cor vem do preenchimento, o que fica legível nas duas cores. */
export const PIECE_GLYPH: Record<Piece['type'], string> = {
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟︎',
};

export const BOARD_COLORS = {
  light: '#f0dfbf',
  dark: '#b5875c',
  lastMove: 'rgba(214, 170, 40, 0.45)',
  highlight: 'rgba(80, 160, 90, 0.55)',
  selected: 'rgba(29, 78, 216, 0.35)',
  check: 'rgba(200, 40, 40, 0.6)',
  whiteFill: '#fffdf8',
  blackFill: '#24211d',
  outline: '#24211d',
};

export const SQUARE = 45;
export const BOARD_PX = SQUARE * 8;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface StaticBoardOptions {
  highlights?: string[];
  lastMove?: { from: number; to: number };
  flipped?: boolean;
}

/** Coordenadas (x, y) do canto superior esquerdo de uma casa. */
export function squareXY(index: number, flipped = false): [number, number] {
  const file = index % 8;
  const rank = Math.floor(index / 8);
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return [col * SQUARE, row * SQUARE];
}

/** SVG estático e seguro de uma posição (para PDF e Obsidian). */
export function chessPositionSvg(pos: Position, opts: StaticBoardOptions = {}): string {
  const parts: string[] = [];
  const marks = new Set((opts.highlights ?? []).map(squareIndex).filter((i) => i >= 0));
  for (let i = 0; i < 64; i++) {
    const [x, y] = squareXY(i, opts.flipped);
    const light = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
    parts.push(`<rect x="${x}" y="${y}" width="${SQUARE}" height="${SQUARE}" fill="${light ? BOARD_COLORS.light : BOARD_COLORS.dark}"/>`);
    if (opts.lastMove && (opts.lastMove.from === i || opts.lastMove.to === i)) {
      parts.push(`<rect x="${x}" y="${y}" width="${SQUARE}" height="${SQUARE}" fill="${BOARD_COLORS.lastMove}"/>`);
    }
    if (marks.has(i)) {
      parts.push(`<rect x="${x}" y="${y}" width="${SQUARE}" height="${SQUARE}" fill="${BOARD_COLORS.highlight}"/>`);
    }
  }
  for (let i = 0; i < 8; i++) {
    const file = opts.flipped ? 7 - i : i;
    const rank = opts.flipped ? i + 1 : 8 - i;
    parts.push(
      `<text x="${i * SQUARE + SQUARE - 4}" y="${BOARD_PX - 4}" text-anchor="end" font-size="10" font-weight="600" fill="${BOARD_COLORS.outline}" opacity="0.7">${'abcdefgh'[file]}</text>`,
      `<text x="3" y="${i * SQUARE + 12}" font-size="10" font-weight="600" fill="${BOARD_COLORS.outline}" opacity="0.7">${rank}</text>`
    );
  }
  pos.board.forEach((piece, i) => {
    if (!piece) return;
    const [x, y] = squareXY(i, opts.flipped);
    const fill = piece.color === 'w' ? BOARD_COLORS.whiteFill : BOARD_COLORS.blackFill;
    parts.push(
      `<text x="${x + SQUARE / 2}" y="${y + SQUARE * 0.8}" text-anchor="middle" font-size="${Math.round(SQUARE * 0.82)}" fill="${fill}" stroke="${BOARD_COLORS.outline}" stroke-width="1.1" paint-order="stroke">${esc(PIECE_GLYPH[piece.type])}</text>`
    );
  });
  return `<svg viewBox="0 0 ${BOARD_PX} ${BOARD_PX}" xmlns="http://www.w3.org/2000/svg" role="img">${parts.join('')}<rect x="0.5" y="0.5" width="${BOARD_PX - 1}" height="${BOARD_PX - 1}" fill="none" stroke="${BOARD_COLORS.outline}" stroke-width="1"/></svg>`;
}
