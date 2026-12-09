import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from 'lucide-react';
import type { InteractiveBoard } from '../types/book';
import {
  applyMove,
  findKing,
  gameStatus,
  type Move,
  moveNumberLabel,
  moveToSan,
  moveToUci,
  movesForSquare,
  playLine,
  type Position,
  squareIndex,
  squareName,
} from '../engine/chess';
import { BOARD_COLORS, BOARD_PX, PIECE_GLYPH, SQUARE, squareXY } from '../engine/chessSvg';

interface ChessBoardWidgetProps {
  board: InteractiveBoard;
}

interface LineState {
  positions: Position[];
  moves: Move[];
  sans: string[];
}

const MODE_LABEL: Record<InteractiveBoard['mode'], string> = {
  replay: 'Acompanhe a partida',
  explore: 'Tabuleiro livre',
  puzzle: 'Exercício',
};

const PIECE_NAME: Record<string, string> = { k: 'rei', q: 'dama', r: 'torre', b: 'bispo', n: 'cavalo', p: 'peão' };

function statusText(pos: Position): string {
  const status = gameStatus(pos);
  const side = pos.turn === 'w' ? 'brancas' : 'pretas';
  const other = pos.turn === 'w' ? 'pretas' : 'brancas';
  if (status === 'checkmate') return `Xeque-mate: vitória das ${other}.`;
  if (status === 'stalemate') return `Afogamento: as ${side} não têm lances e não estão em xeque. Empate.`;
  if (status === 'check') return `Xeque! Vez das ${side}.`;
  return `Vez das ${side}.`;
}

export const ChessBoardWidget: React.FC<ChessBoardWidgetProps> = ({ board }) => {
  const scripted = useMemo(
    () => playLine(board.fen, (board.moves ?? []).map((m) => m.uci)),
    [board.fen, board.moves]
  );
  const flipped = board.orientation === 'black';

  const initialLine = useCallback(
    (): LineState =>
      board.mode === 'replay'
        ? { positions: scripted.positions, moves: scripted.moves, sans: scripted.sans }
        : { positions: scripted.positions.slice(0, 1), moves: [], sans: [] },
    [board.mode, scripted]
  );

  const [line, setLine] = useState<LineState>(initialLine);
  const [ply, setPly] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'bad' | 'info' } | null>(null);
  const [solved, setSolved] = useState(false);

  const reset = useCallback(() => {
    setLine(initialLine());
    setPly(0);
    setSelected(null);
    setFeedback(null);
    setSolved(false);
  }, [initialLine]);

  useEffect(() => {
    reset();
  }, [reset]);

  const position = line.positions[ply];
  const lastMove = ply > 0 ? line.moves[ply - 1] : undefined;
  const targets = useMemo(
    () => (selected !== null && position ? movesForSquare(position, selected) : []),
    [selected, position]
  );
  const totalScripted = scripted.moves.length;
  const puzzleSolved = board.mode === 'puzzle' && (solved || (ply >= totalScripted && totalScripted > 0));

  // Em exercícios, o lance de resposta (índice ímpar) é jogado automaticamente.
  useEffect(() => {
    if (board.mode !== 'puzzle' || solved || ply % 2 === 0 || ply >= totalScripted) return;
    if (line.positions.length > ply + 1) return;
    const timer = window.setTimeout(() => {
      setLine({
        positions: scripted.positions.slice(0, ply + 2),
        moves: scripted.moves.slice(0, ply + 1),
        sans: scripted.sans.slice(0, ply + 1),
      });
      setPly(ply + 1);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [board.mode, solved, ply, totalScripted, line.positions.length, scripted]);

  const comment = (() => {
    if (ply === 0) return board.prompt;
    if (board.mode === 'explore') return undefined;
    return board.moves?.[ply - 1]?.comment;
  })();

  const go = (next: number) => {
    setPly(Math.max(0, Math.min(next, line.positions.length - 1)));
    setSelected(null);
    setFeedback(null);
  };

  const playUserMove = (move: Move) => {
    if (!position) return;
    // Lances de peças fora da vez: a posição é avaliada como se fosse a vez delas.
    const base = move.piece.color === position.turn ? position : { ...position, turn: move.piece.color, ep: null };
    const san = moveToSan(base, move);
    const next = applyMove(base, move);

    if (board.mode === 'replay') {
      const expected = scripted.moves[ply];
      if (expected && moveToUci(expected) === moveToUci(move)) {
        go(ply + 1);
        setFeedback({ text: `Isso! ${san} é o lance da partida.`, tone: 'ok' });
      } else {
        setSelected(null);
        setFeedback({
          text: expected
            ? `${san} é legal, mas na partida o lance foi outro. Use ▶ para ver.`
            : `${san} é legal. A linha terminou; use ↺ para recomeçar.`,
          tone: 'info',
        });
      }
      return;
    }

    if (board.mode === 'puzzle') {
      if (puzzleSolved || move.piece.color !== position.turn) {
        setSelected(null);
        if (!puzzleSolved) setFeedback({ text: 'Mova uma peça do lado que está a jogar.', tone: 'info' });
        return;
      }
      const expected = scripted.moves[ply];
      const isMate = gameStatus(next) === 'checkmate';
      if ((expected && moveToUci(expected) === moveToUci(move)) || isMate) {
        setLine({
          positions: [...line.positions.slice(0, ply + 1), next],
          moves: [...line.moves.slice(0, ply), move],
          sans: [...line.sans.slice(0, ply), san],
        });
        setPly(ply + 1);
        setSelected(null);
        const finished = isMate || ply + 1 >= totalScripted;
        setFeedback({
          text: finished ? `Correto! ${san}${isMate ? ' — xeque-mate.' : ' resolve o exercício.'}` : `Correto! ${san}. Veja a resposta…`,
          tone: 'ok',
        });
        if (finished) setSolved(true);
      } else {
        setSelected(null);
        const stalemate = gameStatus(next) === 'stalemate';
        setFeedback({
          text: stalemate
            ? `${san} afoga o rei: ${next.turn === 'w' ? 'as brancas' : 'as pretas'} ficam sem lances e sem xeque, e a partida empata. Tente de novo.`
            : `${san} não é o melhor lance aqui. Tente de novo.`,
          tone: 'bad',
        });
      }
      return;
    }

    // explore: qualquer lance legal vira a nova continuação a partir da posição atual
    setLine({
      positions: [...line.positions.slice(0, ply + 1), next],
      moves: [...line.moves.slice(0, ply), move],
      sans: [...line.sans.slice(0, ply), san],
    });
    setPly(ply + 1);
    setSelected(null);
    setFeedback(null);
  };

  const onSquare = (sq: number) => {
    if (!position) return;
    const target = targets.find((m) => m.to === sq);
    if (selected !== null && target) {
      playUserMove(target);
      return;
    }
    const piece = position.board[sq];
    if (piece && sq !== selected) {
      setSelected(sq);
      const count = movesForSquare(position, sq).length;
      setFeedback({
        text:
          count === 0
            ? `${piece.type === 'q' || piece.type === 'r' ? 'A' : 'O'} ${PIECE_NAME[piece.type]} em ${squareName(sq)} não tem lances legais agora.`
            : `${PIECE_NAME[piece.type][0].toUpperCase()}${PIECE_NAME[piece.type].slice(1)} em ${squareName(sq)}: ${count} ${count > 1 ? 'lances legais' : 'lance legal'}.`,
        tone: 'info',
      });
    } else {
      setSelected(null);
      setFeedback(null);
    }
  };

  const showHint = () => {
    const expected = scripted.moves[ply];
    if (!expected) return;
    setSelected(expected.from);
    setFeedback({ text: `Dica: mova a peça de ${squareName(expected.from)}.`, tone: 'info' });
  };

  const showSolution = () => {
    setLine({ positions: scripted.positions, moves: scripted.moves, sans: scripted.sans });
    setPly(scripted.moves.length);
    setSelected(null);
    setFeedback({ text: `Solução: ${scripted.sans.join(' ')}`, tone: 'info' });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(ply + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(ply - 1);
    }
  };

  if (scripted.error || !position) {
    return (
      <div className="chess-widget" role="alert">
        Tabuleiro "{board.title}" inválido: {scripted.error ?? 'posição ausente'}.
      </div>
    );
  }

  const highlightSet = new Set(ply === 0 ? (board.highlights ?? []).map(squareIndex) : []);
  const status = gameStatus(position);
  const checkedKing = status === 'check' || status === 'checkmate' ? findKing(position.board, position.turn) : -1;
  const targetSet = new Map(targets.map((m) => [m.to, m]));

  return (
    <figure className="chess-widget" aria-label={`Tabuleiro interativo: ${board.title}`}>
      <div className="chess-widget-header">
        <span className="pill pill-accent">{MODE_LABEL[board.mode]}</span>
        <strong>{board.title}</strong>
      </div>

      <div className="chess-widget-body">
        <div className="chess-board-wrap" tabIndex={0} onKeyDown={onKeyDown}>
          <svg
            viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}
            role="img"
            aria-label={`Posição após ${ply} lance(s). ${statusText(position)}`}
            className="chess-board-svg"
          >
            {Array.from({ length: 64 }, (_, i) => {
              const [x, y] = squareXY(i, flipped);
              const light = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
              const overlays: string[] = [];
              if (lastMove && (lastMove.from === i || lastMove.to === i)) overlays.push(BOARD_COLORS.lastMove);
              if (highlightSet.has(i)) overlays.push(BOARD_COLORS.highlight);
              if (selected === i) overlays.push(BOARD_COLORS.selected);
              if (checkedKing === i) overlays.push(BOARD_COLORS.check);
              return (
                <g key={`sq-${i}`} onClick={() => onSquare(i)} style={{ cursor: 'pointer' }} data-square={squareName(i)}>
                  <rect x={x} y={y} width={SQUARE} height={SQUARE} fill={light ? BOARD_COLORS.light : BOARD_COLORS.dark} />
                  {overlays.map((fill, k) => (
                    <rect key={k} x={x} y={y} width={SQUARE} height={SQUARE} fill={fill} />
                  ))}
                </g>
              );
            })}

            {Array.from({ length: 8 }, (_, i) => (
              <g key={`lbl-${i}`} pointerEvents="none" fontSize="10" fontWeight={600} fill={BOARD_COLORS.outline} opacity={0.7}>
                <text x={i * SQUARE + SQUARE - 4} y={BOARD_PX - 4} textAnchor="end">
                  {'abcdefgh'[flipped ? 7 - i : i]}
                </text>
                <text x={3} y={i * SQUARE + 12}>
                  {flipped ? i + 1 : 8 - i}
                </text>
              </g>
            ))}

            {position.board.map((piece, i) => {
              if (!piece) return null;
              const [x, y] = squareXY(i, flipped);
              return (
                <text
                  key={`pc-${i}-${piece.color}${piece.type}`}
                  x={x + SQUARE / 2}
                  y={y + SQUARE * 0.8}
                  textAnchor="middle"
                  fontSize={Math.round(SQUARE * 0.82)}
                  fill={piece.color === 'w' ? BOARD_COLORS.whiteFill : BOARD_COLORS.blackFill}
                  stroke={BOARD_COLORS.outline}
                  strokeWidth={1.1}
                  paintOrder="stroke"
                  pointerEvents="none"
                  className="chess-piece"
                >
                  {PIECE_GLYPH[piece.type]}
                </text>
              );
            })}

            {[...targetSet.keys()].map((sq) => {
              const [x, y] = squareXY(sq, flipped);
              const capture = !!position.board[sq] || targetSet.get(sq)?.enPassant;
              return capture ? (
                <circle
                  key={`t-${sq}`}
                  cx={x + SQUARE / 2}
                  cy={y + SQUARE / 2}
                  r={SQUARE / 2 - 3}
                  fill="none"
                  stroke="rgba(29, 78, 216, 0.75)"
                  strokeWidth={4}
                  pointerEvents="none"
                />
              ) : (
                <circle
                  key={`t-${sq}`}
                  cx={x + SQUARE / 2}
                  cy={y + SQUARE / 2}
                  r={SQUARE * 0.16}
                  fill="rgba(29, 78, 216, 0.65)"
                  pointerEvents="none"
                />
              );
            })}
          </svg>
        </div>

        <div className="chess-side">
          {comment && <p className="chess-comment">{comment}</p>}
          <p className="chess-status">{statusText(position)}</p>
          {feedback && <p className={`chess-feedback chess-feedback-${feedback.tone}`}>{feedback.text}</p>}

          {line.sans.length > 0 && (
            <ol className="chess-moves" aria-label="Lances">
              {line.sans.map((san, i) => {
                const label = moveNumberLabel(line.positions[0], i);
                return (
                  <li key={`${i}-${san}`}>
                    {label && <span className="chess-move-num">{label}</span>}
                    <button
                      type="button"
                      className={`chess-move ${ply === i + 1 ? 'is-current' : ''}`}
                      onClick={() => go(i + 1)}
                      disabled={board.mode === 'puzzle' && !puzzleSolved && i + 1 > ply}
                    >
                      {san}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="chess-controls">
            {board.mode !== 'puzzle' && (
              <>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => go(0)} disabled={ply === 0} aria-label="Início">
                  <ChevronFirst size={16} />
                </button>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => go(ply - 1)} disabled={ply === 0} aria-label="Lance anterior">
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-icon"
                  onClick={() => go(ply + 1)}
                  disabled={ply >= line.positions.length - 1}
                  aria-label="Próximo lance"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => go(line.positions.length - 1)}
                  disabled={ply >= line.positions.length - 1}
                  aria-label="Último lance"
                >
                  <ChevronLast size={16} />
                </button>
              </>
            )}
            {board.mode === 'puzzle' && !puzzleSolved && (
              <>
                <button type="button" className="btn btn-ghost" onClick={showHint}>
                  <Lightbulb size={15} /> Dica
                </button>
                <button type="button" className="btn btn-ghost" onClick={showSolution}>
                  Ver solução
                </button>
              </>
            )}
            <button type="button" className="btn btn-ghost btn-icon" onClick={reset} aria-label="Recomeçar">
              <RotateCcw size={15} />
            </button>
          </div>
          <p className="chess-hint">
            {board.mode === 'replay' && 'Use ◀ ▶ (ou as setas do teclado). Clique numa peça para ver para onde ela pode ir.'}
            {board.mode === 'explore' && 'Clique numa peça para ver seus lances legais e clique num ponto para jogar.'}
            {board.mode === 'puzzle' && 'Clique na peça e depois na casa de destino.'}
          </p>
        </div>
      </div>
    </figure>
  );
};
