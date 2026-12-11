import React from 'react';

interface ProseContentProps {
  text: string;
  className?: string;
}

function renderInline(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders structured book prose with paragraphs, bullet lists, bold emphasis, inline code
 * and fenced code blocks (```).
 */
export const ProseContent: React.FC<ProseContentProps> = ({ text, className = '' }) => {
  const blocks: { code?: string; text?: string }[] = [];
  text
    .trim()
    .split(/^```[a-z]*[ \t]*$/m)
    .forEach((chunk, i) => {
      if (i % 2 === 1) {
        blocks.push({ code: chunk.replace(/^\n|\n$/g, '') });
        return;
      }
      chunk
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((b) => blocks.push({ text: b }));
    });

  return (
    <div className={`book-prose ${className}`}>
      {blocks.map(({ code, text: block = '' }, bIdx) => {
        if (code !== undefined) {
          return (
            <pre key={bIdx} className="code-block">
              <code>{code}</code>
            </pre>
          );
        }
        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

        if (isBulletList) {
          return (
            <ul key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        const isOrderedList = lines.every((l) => /^\d+\.\s+/.test(l));
        if (isOrderedList) {
          return (
            <ol key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^\d+\.\s+/, ''))}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && ' '}
                {renderInline(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};
