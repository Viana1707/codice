import React from 'react';
import { ExternalLink, Library } from 'lucide-react';
import type { BookReference } from '../types/book';

function safeUrl(url?: string): string | null {
  return url && /^https:\/\/[^\s"'<>]+$/.test(url) ? url : null;
}

/** Lista de referências / leitura complementar, com links que abrem em outra aba. */
export const ReferenceList: React.FC<{
  title: string;
  references?: BookReference[];
  printUrls?: boolean;
}> = ({ title, references, printUrls = false }) => {
  if (!references || references.length === 0) return null;
  return (
    <section className="reference-box">
      <h3>
        <Library size={16} />
        {title}
      </h3>
      <ul>
        {references.map((ref, i) => {
          const url = safeUrl(ref.url);
          return (
            <li key={i}>
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {ref.title}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              ) : (
                <strong>{ref.title}</strong>
              )}
              {ref.author && <span className="reference-author"> — {ref.author}</span>}
              {ref.note && <div className="reference-note">{ref.note}</div>}
              {printUrls && url && <div className="reference-url">{url}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
