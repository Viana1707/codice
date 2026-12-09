/**
 * Shared helpers for the user-editable block inside generated Obsidian notes.
 * Imported by both the browser exporter and the Vite sync plugin (Node), so it
 * must stay dependency-free.
 */
export const USER_NOTES_START = '<!-- CODICE:USER-NOTES-START -->';
export const USER_NOTES_END = '<!-- CODICE:USER-NOTES-END -->';
export const USER_NOTES_PLACEHOLDER =
  '- Espaço livre para suas próprias ideias, dúvidas e links `[[...]]`. Este bloco é preservado nas sincronizações automáticas do Códice.';

export function buildUserNotesBlock(heading: string): string {
  return `${USER_NOTES_START}\n## ${heading}\n\n${USER_NOTES_PLACEHOLDER}\n${USER_NOTES_END}`;
}

/**
 * Merges newly generated markdown with any existing user-edited block.
 */
export function mergeUserNotesBlock(existingContent: string | null, generatedContent: string): string {
  if (!existingContent) return generatedContent;
  const startIdx = existingContent.indexOf(USER_NOTES_START);
  const endIdx = existingContent.indexOf(USER_NOTES_END);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return generatedContent;
  }

  const preservedBlock = existingContent.slice(startIdx, endIdx + USER_NOTES_END.length);
  const genStart = generatedContent.indexOf(USER_NOTES_START);
  const genEnd = generatedContent.indexOf(USER_NOTES_END);
  if (genStart === -1 || genEnd === -1) return generatedContent;

  return (
    generatedContent.slice(0, genStart) +
    preservedBlock +
    generatedContent.slice(genEnd + USER_NOTES_END.length)
  );
}

/**
 * True when the note's user block holds anything beyond the generated heading
 * and placeholder. Notes without markers count as edited, so they are never
 * deleted by the stale-note cleanup.
 */
export function hasUserEdits(content: string): boolean {
  const startIdx = content.indexOf(USER_NOTES_START);
  const endIdx = content.indexOf(USER_NOTES_END);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return true;
  const inner = content.slice(startIdx + USER_NOTES_START.length, endIdx);
  return inner
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('## ') && l !== USER_NOTES_PLACEHOLDER)
    .some(Boolean);
}
