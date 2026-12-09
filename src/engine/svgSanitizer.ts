import DOMPurify from 'dompurify';

/**
 * Sanitizes untrusted SVG markup (from imported books or backups) with DOMPurify's
 * SVG profile: removes scripts, event handlers, javascript: URLs, foreignObject and
 * any HTML smuggled inside the SVG.
 */
export function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['foreignObject', 'use'],
  });
}
