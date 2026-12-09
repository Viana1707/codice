import React, { useMemo } from 'react';
import type { InteractiveBoard } from '../types/book';
import { formatMoveList, playLine } from '../engine/chess';
import { chessPositionSvg } from '../engine/chessSvg';
import { sanitizeSvg } from '../engine/svgSanitizer';

/** Versão impressa de um tabuleiro interativo: posição inicial e a linha de lances. */
export const ChessBoardStatic: React.FC<{ board: InteractiveBoard }> = ({ board }) => {
  const { svg, moveText } = useMemo(() => {
    const line = playLine(board.fen, (board.moves ?? []).map((m) => m.uci));
    const start = line.positions[0];
    if (!start) return { svg: '', moveText: '' };
    return {
      svg: sanitizeSvg(
        chessPositionSvg(start, { highlights: board.highlights, flipped: board.orientation === 'black' })
      ),
      moveText: line.sans.length ? formatMoveList(start, line.sans) : '',
    };
  }, [board]);

  if (!svg) return null;

  return (
    <figure className="illustration-box chess-print">
      <div dangerouslySetInnerHTML={{ __html: svg }} aria-label={board.title} />
      <figcaption style={{ flex: '1 1 200px', fontSize: '0.88rem', lineHeight: 1.5 }}>
        <strong>{board.title}</strong>
        {board.prompt && <div style={{ marginTop: '0.3rem' }}>{board.prompt}</div>}
        {moveText && (
          <div style={{ marginTop: '0.4rem', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem' }}>
            {board.mode === 'puzzle' ? `Solução: ${moveText}` : moveText}
          </div>
        )}
      </figcaption>
    </figure>
  );
};
