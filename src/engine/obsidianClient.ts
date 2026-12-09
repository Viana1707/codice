import { Book, BookProgressMap, ReviewCardState } from '../types/book';
import { buildVaultFiles } from './obsidianExporter';

const OBSIDIAN_CONFIG_KEY = 'codice_obsidian_config_v1';

export interface ObsidianConfig {
  vaultPath: string;
  autoSync: boolean;
}

export interface ObsidianStatusResponse {
  ok: boolean;
  vaultPath: string;
  vaultName: string;
  exists?: boolean;
  noteCount: number;
  canvasCount: number;
  syncedAt?: string;
  writtenCount?: number;
  prunedCount?: number;
  error?: string;
}

/** Empty vaultPath = the server's default `obsidian-vault` folder next to the project. */
export const DEFAULT_OBSIDIAN_CONFIG: ObsidianConfig = {
  vaultPath: '',
  autoSync: true,
};

export function loadObsidianConfig(): ObsidianConfig {
  try {
    const raw = window.localStorage.getItem(OBSIDIAN_CONFIG_KEY);
    if (!raw) return DEFAULT_OBSIDIAN_CONFIG;
    return {
      ...DEFAULT_OBSIDIAN_CONFIG,
      ...(JSON.parse(raw) as Partial<ObsidianConfig>),
    };
  } catch {
    return DEFAULT_OBSIDIAN_CONFIG;
  }
}

export function saveObsidianConfig(config: ObsidianConfig): void {
  try {
    window.localStorage.setItem(OBSIDIAN_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchObsidianStatus(vaultPath?: string): Promise<ObsidianStatusResponse> {
  const query = vaultPath ? `?vaultPath=${encodeURIComponent(vaultPath)}` : '';
  const response = await fetch(`/api/obsidian/status${query}`);
  const data = (await response.json().catch(() => ({}))) as Partial<ObsidianStatusResponse>;
  if (!response.ok || !data.ok) {
    throw new Error(data.error ?? `HTTP ${response.status}`);
  }
  return data as ObsidianStatusResponse;
}

export async function syncVaultToObsidian(params: {
  books: Book[];
  progress: BookProgressMap;
  reviews: ReviewCardState[];
  vaultPath?: string;
}): Promise<ObsidianStatusResponse> {
  const files = buildVaultFiles({
    books: params.books,
    progress: params.progress,
    reviews: params.reviews,
  });

  const response = await fetch('/api/obsidian/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vaultPath: params.vaultPath || undefined,
      files,
      prune: true,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<ObsidianStatusResponse>;
  if (!response.ok || !data.ok) {
    throw new Error(data.error ?? 'Falha ao sincronizar com o Obsidian.');
  }
  return data as ObsidianStatusResponse;
}

export function extractVaultName(vaultPath: string): string {
  const parts = vaultPath.replace(/[\\/]+$/, '').split(/[\\/]/);
  return parts[parts.length - 1] || 'obsidian-vault';
}

export function buildObsidianOpenUri(vaultPath: string, relativeFile?: string): string {
  const vaultName = extractVaultName(vaultPath);
  const filePart = relativeFile
    ? `&file=${encodeURIComponent(relativeFile.replace(/\.md$/, ''))}`
    : '';
  return `obsidian://open?vault=${encodeURIComponent(vaultName)}${filePart}`;
}
