import React, { useMemo } from 'react';
import { sanitizeSvg } from '../engine/svgSanitizer';

interface SvgIllustrationProps {
  svg: string;
  caption: string;
}

export const SvgIllustration: React.FC<SvgIllustrationProps> = ({ svg, caption }) => {
  const cleanSvg = useMemo(() => sanitizeSvg(svg), [svg]);

  return (
    <figure className="illustration-box">
      <div
        dangerouslySetInnerHTML={{ __html: cleanSvg }}
        aria-label={caption}
      />
      <figcaption
        style={{
          marginTop: '0.65rem',
          fontSize: '0.82rem',
          color: 'var(--ink-secondary)',
          fontStyle: 'italic',
        }}
      >
        {caption}
      </figcaption>
    </figure>
  );
};
