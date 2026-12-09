/**
 * Motor de xadrez mínimo para os tabuleiros interativos dos livros:
 * leitura de FEN, geração de lances legais (com roque, en passant e promoção),
 * detecção de xeque/mate/afogamento e notação algébrica em português (R, D, T, B, C).
 */

export type Color = 'w' | 'b';
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface CastlingRights {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

export interface Position {
  /** 64 casas; índice = fileira * 8 + coluna (a1 = 0, h1 = 7, a8 = 56). */
  board: (Piece | null)[];
  turn: Color;
  castling: CastlingRights;
  /** Casa de en passant (a casa "pulada" pelo peão), ou null. */
  ep: number | null;
  halfmove: number;
  fullmove: number;
}

export interface Move {
  from: number;
  to: number;
  piece: Piece;
  captured?: Piece;
  promotion?: PieceType;
  castle?: 'K' | 'Q';
  enPassant?: boolean;
}

export type GameStatus = 'normal' | 'check' | 'checkmate' | 'stalemate';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = 'abcdefgh';

export function squareName(index: number): string {
  return FILES[index % 8] + String(Math.floor(index / 8) + 1);
}

export function squareIndex(name: string): number {
  if (!/^[a-h][1-8]$/.test(name)) return -1;
  return (Number(name[1]) - 1) * 8 + FILES.indexOf(name[0]);
}

export const fileOf = (sq: number) => sq % 8;
export const rankOf = (sq: number) => Math.floor(sq / 8);

/** Lê uma FEN completa, só a parte do tabuleiro, ou a palavra "start". Lança Error se inválida. */
export function parseFen(fen: string): Position {
  const source = fen.trim() === 'start' ? START_FEN : fen.trim();
  const parts = source.split(/\s+/);
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('FEN precisa de 8 fileiras separadas por "/".');

  const board: (Piece | null)[] = new Array(64).fill(null);
  rows.forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch);
      } else if (/[kqrbnpKQRBNP]/.test(ch)) {
        if (file > 7) throw new Error(`Fileira ${rank + 1} da FEN tem mais de 8 casas.`);
        const color: Color = ch === ch.toUpperCase() ? 'w' : 'b';
        board[rank * 8 + file] = { color, type: ch.toLowerCase() as PieceType };
        file += 1;
      } else {
        throw new Error(`Caractere inválido na FEN: "${ch}".`);
      }
    }
    if (file !== 8) throw new Error(`Fileira ${rank + 1} da FEN não soma 8 casas.`);
  });

  const kings = (c: Color) => board.filter((p) => p?.type === 'k' && p.color === c).length;
  if (kings('w') !== 1 || kings('b') !== 1) throw new Error('A posição precisa de exatamente um rei de cada cor.');
  for (let f = 0; f < 8; f++) {
    if (board[f]?.type === 'p' || board[56 + f]?.type === 'p') {
      throw new Error('Peões não podem estar na primeira nem na última fileira.');
    }
  }

  const turnPart = parts[1] ?? 'w';
  if (turnPart !== 'w' && turnPart !== 'b') throw new Error('Vez de jogar na FEN deve ser "w" ou "b".');
  const castlingPart = parts[2] ?? '-';
  if (!/^(-|[KQkq]{1,4})$/.test(castlingPart)) throw new Error('Direitos de roque inválidos na FEN.');
  const epPart = parts[3] ?? '-';
  if (epPart !== '-' && !/^[a-h][36]$/.test(epPart)) throw new Error('Casa de en passant inválida na FEN.');

  const has = (sq: string, type: PieceType, color: Color) => {
    const p = board[squareIndex(sq)];
    return p?.type === type && p.color === color;
  };
  const castling: CastlingRights = {
    K: castlingPart.includes('K') && has('e1', 'k', 'w') && has('h1', 'r', 'w'),
    Q: castlingPart.includes('Q') && has('e1', 'k', 'w') && has('a1', 'r', 'w'),
    k: castlingPart.includes('k') && has('e8', 'k', 'b') && has('h8', 'r', 'b'),
    q: castlingPart.includes('q') && has('e8', 'k', 'b') && has('a8', 'r', 'b'),
  };

  const pos: Position = {
    board,
    turn: turnPart,
    castling,
    ep: epPart === '-' ? null : squareIndex(epPart),
    halfmove: Number(parts[4] ?? 0) || 0,
    fullmove: Number(parts[5] ?? 1) || 1,
  };

  const opponent: Color = pos.turn === 'w' ? 'b' : 'w';
  if (isInCheck(pos, opponent)) {
    throw new Error('O lado que não está a jogar não pode estar em xeque.');
  }
  return pos;
}

const KNIGHT = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];
const KING = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function offset(sq: number, df: number, dr: number): number {
  const f = fileOf(sq) + df;
  const r = rankOf(sq) + dr;
  if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return r * 8 + f;
}

/** A casa `sq` está atacada por alguma peça da cor `by`? */
export function isSquareAttacked(board: (Piece | null)[], sq: number, by: Color): boolean {
  const pawnDir = by === 'w' ? -1 : 1; // olhamos "para trás" a partir da casa alvo
  for (const df of [-1, 1]) {
    const s = offset(sq, df, pawnDir);
    const p = s >= 0 ? board[s] : null;
    if (p && p.color === by && p.type === 'p') return true;
  }
  for (const [df, dr] of KNIGHT) {
    const s = offset(sq, df, dr);
    const p = s >= 0 ? board[s] : null;
    if (p && p.color === by && p.type === 'n') return true;
  }
  for (const [df, dr] of KING) {
    const s = offset(sq, df, dr);
    const p = s >= 0 ? board[s] : null;
    if (p && p.color === by && p.type === 'k') return true;
  }
  const slide = (dirs: number[][], types: PieceType[]) => {
    for (const [df, dr] of dirs) {
      let s = offset(sq, df, dr);
      while (s >= 0) {
        const p = board[s];
        if (p) {
          if (p.color === by && types.includes(p.type)) return true;
          break;
        }
        s = offset(s, df, dr);
      }
    }
    return false;
  };
  return slide(ROOK_DIRS, ['r', 'q']) || slide(BISHOP_DIRS, ['b', 'q']);
}

export function findKing(board: (Piece | null)[], color: Color): number {
  return board.findIndex((p) => p?.type === 'k' && p.color === color);
}

export function isInCheck(pos: Position, color: Color): boolean {
  const k = findKing(pos.board, color);
  return k >= 0 && isSquareAttacked(pos.board, k, color === 'w' ? 'b' : 'w');
}

function pseudoMoves(pos: Position): Move[] {
  const moves: Move[] = [];
  const { board, turn } = pos;
  const enemy: Color = turn === 'w' ? 'b' : 'w';

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== turn) continue;

    const add = (to: number, extra: Partial<Move> = {}) => {
      const target = board[to];
      const base: Move = { from, to, piece, ...(target ? { captured: target } : {}), ...extra };
      if (piece.type === 'p' && (rankOf(to) === 7 || rankOf(to) === 0)) {
        for (const promotion of ['q', 'r', 'b', 'n'] as PieceType[]) moves.push({ ...base, promotion });
      } else {
        moves.push(base);
      }
    };

    switch (piece.type) {
      case 'p': {
        const dir = turn === 'w' ? 1 : -1;
        const startRank = turn === 'w' ? 1 : 6;
        const one = offset(from, 0, dir);
        if (one >= 0 && !board[one]) {
          add(one);
          const two = offset(from, 0, 2 * dir);
          if (rankOf(from) === startRank && two >= 0 && !board[two]) add(two);
        }
        for (const df of [-1, 1]) {
          const to = offset(from, df, dir);
          if (to < 0) continue;
          const target = board[to];
          if (target && target.color === enemy) add(to);
          else if (!target && pos.ep === to) {
            const capturedSq = offset(to, 0, -dir);
            const captured = board[capturedSq];
            if (captured && captured.type === 'p' && captured.color === enemy) {
              moves.push({ from, to, piece, captured, enPassant: true });
            }
          }
        }
        break;
      }
      case 'n':
      case 'k': {
        for (const [df, dr] of piece.type === 'n' ? KNIGHT : KING) {
          const to = offset(from, df, dr);
          if (to < 0) continue;
          const target = board[to];
          if (!target || target.color === enemy) add(to);
        }
        if (piece.type === 'k') {
          const home = turn === 'w' ? 4 : 60;
          const rights = turn === 'w' ? { K: pos.castling.K, Q: pos.castling.Q } : { K: pos.castling.k, Q: pos.castling.q };
          if (from === home && !isSquareAttacked(board, home, enemy)) {
            if (
              rights.K &&
              !board[home + 1] &&
              !board[home + 2] &&
              board[home + 3]?.type === 'r' &&
              board[home + 3]?.color === turn &&
              !isSquareAttacked(board, home + 1, enemy) &&
              !isSquareAttacked(board, home + 2, enemy)
            ) {
              moves.push({ from, to: home + 2, piece, castle: 'K' });
            }
            if (
              rights.Q &&
              !board[home - 1] &&
              !board[home - 2] &&
              !board[home - 3] &&
              board[home - 4]?.type === 'r' &&
              board[home - 4]?.color === turn &&
              !isSquareAttacked(board, home - 1, enemy) &&
              !isSquareAttacked(board, home - 2, enemy)
            ) {
              moves.push({ from, to: home - 2, piece, castle: 'Q' });
            }
          }
        }
        break;
      }
      default: {
        const dirs =
          piece.type === 'r' ? ROOK_DIRS : piece.type === 'b' ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS];
        for (const [df, dr] of dirs) {
          let to = offset(from, df, dr);
          while (to >= 0) {
            const target = board[to];
            if (!target) add(to);
            else {
              if (target.color === enemy) add(to);
              break;
            }
            to = offset(to, df, dr);
          }
        }
      }
    }
  }
  return moves;
}

/** Aplica um lance (assumido legal) e devolve uma nova posição. */
export function applyMove(pos: Position, move: Move): Position {
  const board = pos.board.slice();
  const { from, to, piece } = move;
  board[from] = null;
  if (move.enPassant) {
    board[to + (piece.color === 'w' ? -8 : 8)] = null;
  }
  board[to] = move.promotion ? { color: piece.color, type: move.promotion } : piece;
  if (move.castle) {
    const rookFrom = move.castle === 'K' ? from + 3 : from - 4;
    const rookTo = move.castle === 'K' ? from + 1 : from - 1;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }

  const castling = { ...pos.castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') castling.K = castling.Q = false;
    else castling.k = castling.q = false;
  }
  const touch = (sq: number) => {
    if (sq === 7) castling.K = false;
    if (sq === 0) castling.Q = false;
    if (sq === 63) castling.k = false;
    if (sq === 56) castling.q = false;
  };
  touch(from);
  touch(to);

  const double = piece.type === 'p' && Math.abs(to - from) === 16;
  return {
    board,
    turn: piece.color === 'w' ? 'b' : 'w',
    castling,
    ep: double ? (from + to) / 2 : null,
    halfmove: piece.type === 'p' || move.captured ? 0 : pos.halfmove + 1,
    fullmove: piece.color === 'b' ? pos.fullmove + 1 : pos.fullmove,
  };
}

/** Lances legais do lado a jogar (opcionalmente só os que saem de `from`). */
export function legalMoves(pos: Position, from?: number): Move[] {
  return pseudoMoves(pos).filter((m) => {
    if (from !== undefined && m.from !== from) return false;
    const next = applyMove(pos, m);
    return !isInCheck(next, pos.turn);
  });
}

/**
 * Lances legais da peça em `sq`, seja de quem for a vez. Se a peça não é do lado a jogar,
 * a posição é avaliada como se fosse a vez dela (sem en passant), útil para explorar.
 */
export function movesForSquare(pos: Position, sq: number): Move[] {
  const piece = pos.board[sq];
  if (!piece) return [];
  const view = piece.color === pos.turn ? pos : { ...pos, turn: piece.color, ep: null };
  return legalMoves(view, sq);
}

export function gameStatus(pos: Position): GameStatus {
  const inCheck = isInCheck(pos, pos.turn);
  const hasMoves = legalMoves(pos).length > 0;
  if (!hasMoves) return inCheck ? 'checkmate' : 'stalemate';
  return inCheck ? 'check' : 'normal';
}

const PT_LETTER: Record<PieceType, string> = { k: 'R', q: 'D', r: 'T', b: 'B', n: 'C', p: '' };

/** Notação algébrica em português (ex.: Cf3, exd5, O-O, e8=D+, Dxf7#). */
export function moveToSan(pos: Position, move: Move): string {
  let san: string;
  if (move.castle) {
    san = move.castle === 'K' ? 'O-O' : 'O-O-O';
  } else if (move.piece.type === 'p') {
    san = move.captured ? `${FILES[fileOf(move.from)]}x${squareName(move.to)}` : squareName(move.to);
    if (move.promotion) san += `=${PT_LETTER[move.promotion]}`;
  } else {
    const rivals = legalMoves(pos).filter(
      (m) => m.piece.type === move.piece.type && m.to === move.to && m.from !== move.from
    );
    let disambig = '';
    if (rivals.length > 0) {
      const sameFile = rivals.some((m) => fileOf(m.from) === fileOf(move.from));
      const sameRank = rivals.some((m) => rankOf(m.from) === rankOf(move.from));
      if (!sameFile) disambig = FILES[fileOf(move.from)];
      else if (!sameRank) disambig = String(rankOf(move.from) + 1);
      else disambig = squareName(move.from);
    }
    san = `${PT_LETTER[move.piece.type]}${disambig}${move.captured ? 'x' : ''}${squareName(move.to)}`;
  }
  const status = gameStatus(applyMove(pos, move));
  if (status === 'checkmate') san += '#';
  else if (status === 'check') san += '+';
  return san;
}

const PROMO_LETTERS: Record<string, PieceType> = { q: 'q', r: 'r', b: 'b', n: 'n' };

/** Converte um lance no formato "e2e4" / "e7e8q" no lance legal correspondente, ou null. */
export function findMoveByUci(pos: Position, uci: string): Move | null {
  const m = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci.trim());
  if (!m) return null;
  const from = squareIndex(m[1]);
  const to = squareIndex(m[2]);
  const promo = m[3] ? PROMO_LETTERS[m[3]] : undefined;
  const candidates = legalMoves(pos, from).filter((mv) => mv.to === to);
  if (candidates.length === 0) return null;
  if (candidates.some((c) => c.promotion)) {
    return candidates.find((c) => c.promotion === (promo ?? 'q')) ?? null;
  }
  return promo ? null : candidates[0];
}

export function moveToUci(move: Move): string {
  return squareName(move.from) + squareName(move.to) + (move.promotion ?? '');
}

export interface PlayedLine {
  positions: Position[];
  moves: Move[];
  sans: string[];
  /** Mensagem de erro do primeiro lance ilegal, se houver. */
  error?: string;
}

/** Joga uma sequência de lances UCI a partir de uma FEN, parando no primeiro lance ilegal. */
export function playLine(fen: string, ucis: string[]): PlayedLine {
  let pos: Position;
  try {
    pos = parseFen(fen);
  } catch (err) {
    return { positions: [], moves: [], sans: [], error: (err as Error).message };
  }
  const positions = [pos];
  const moves: Move[] = [];
  const sans: string[] = [];
  for (let i = 0; i < ucis.length; i++) {
    const move = findMoveByUci(pos, ucis[i]);
    if (!move) {
      return { positions, moves, sans, error: `lance ${i + 1} ("${ucis[i]}") é ilegal ou malformado.` };
    }
    sans.push(moveToSan(pos, move));
    moves.push(move);
    pos = applyMove(pos, move);
    positions.push(pos);
  }
  return { positions, moves, sans };
}

/** Numera lances em SAN: "1.e4 e5 2.Cf3" (ou "1...e5" se as pretas começam). */
export function formatMoveList(start: Position, sans: string[]): string {
  const out: string[] = [];
  let num = start.fullmove;
  let color = start.turn;
  sans.forEach((san, i) => {
    if (color === 'w') out.push(`${num}.${san}`);
    else out.push(i === 0 ? `${num}...${san}` : san);
    if (color === 'b') num += 1;
    color = color === 'w' ? 'b' : 'w';
  });
  return out.join(' ');
}

/** Número e reticências do lance de índice `ply` (para listas de lances). */
export function moveNumberLabel(start: Position, ply: number): string | null {
  const whiteFirst = start.turn === 'w';
  const isWhite = whiteFirst ? ply % 2 === 0 : ply % 2 === 1;
  const num = start.fullmove + Math.floor((ply + (whiteFirst ? 0 : 1)) / 2);
  if (isWhite) return `${num}.`;
  return ply === 0 ? `${num}...` : null;
}
