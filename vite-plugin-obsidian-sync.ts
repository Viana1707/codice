import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { hasUserEdits, mergeUserNotesBlock } from './src/engine/userNotes';

interface IncomingVaultFile {
  relativePath: string;
  content: string;
  onlyIfMissing?: boolean;
}

interface SyncPayload {
  vaultPath?: string;
  files?: IncomingVaultFile[];
  /** Remove Códice-generated files that are no longer part of the vault (user-edited notes are kept). */
  prune?: boolean;
}

export interface ObsidianSyncPluginOptions {
  /** Extra vault folders the sync endpoint may write to. The default `obsidian-vault` folder is always allowed. */
  allowedVaults?: string[];
}

const MAX_BODY_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.md', '.canvas', '.svg']);

class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

function normalizeForCompare(p: string): string {
  const resolved = path.resolve(p).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

/**
 * Accepts only requests issued by the app's own page (or by non-browser local tools,
 * which send neither Origin nor Sec-Fetch-Site). Blocks cross-site requests from any
 * other web page open in the browser.
 */
export function isSameOriginRequest(req: IncomingMessage): boolean {
  const fetchSite = req.headers['sec-fetch-site'];
  if (typeof fetchSite === 'string' && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** Only Markdown, Canvas, SVG and the vault's own `.obsidian/*.json` settings may be written. */
export function isAllowedVaultFile(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, '/');
  const ext = path.extname(normalized).toLowerCase();
  if (ALLOWED_EXTENSIONS.has(ext)) return true;
  return ext === '.json' && /^\.obsidian\/[^/]+\.json$/.test(normalized);
}

function readJsonBody(req: IncomingMessage): Promise<SyncPayload> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Payload grande demais.'));
        req.destroy();
        return;
      }
      chunks.push(Buffer.from(chunk));
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as SyncPayload) : {});
      } catch {
        reject(new HttpError(400, 'JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function walkFiles(dir: string, visit: (full: string) => void): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, visit);
    else visit(full);
  }
}

function countVaultFiles(dir: string): { noteCount: number; canvasCount: number } {
  let noteCount = 0;
  let canvasCount = 0;
  walkFiles(dir, (full) => {
    if (full.endsWith('.md')) noteCount += 1;
    else if (full.endsWith('.canvas')) canvasCount += 1;
  });
  return { noteCount, canvasCount };
}

function toVaultRelative(root: string, full: string): string {
  return path.relative(root, full).split(path.sep).join('/');
}

/** True for files the Códice generates and therefore may remove when they go stale. */
function isGeneratedFile(relative: string, full: string): boolean {
  if (relative.endsWith('.md')) {
    const head = fs.readFileSync(full, 'utf8').slice(0, 200).replace(/\r\n/g, '\n');
    return /^---\ntype: codice-/.test(head);
  }
  const canvas = relative.match(/^Livros\/([^/]+)\/([^/]+)\.canvas$/);
  if (canvas) return canvas[1] === canvas[2];
  return /^Livros\/[^/]+\/assets\/[^/]+\.svg$/.test(relative);
}

function removeEmptyDirs(dir: string, stopAt: string): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name), stopAt);
  }
  if (dir !== stopAt && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

/**
 * Deletes generated files absent from the current sync. Notes whose user block was
 * edited are kept, so personal writing is never lost.
 */
export function pruneStaleFiles(root: string, keep: Set<string>): string[] {
  const removed: string[] = [];
  for (const area of ['Livros', 'Conceitos']) {
    walkFiles(path.join(root, area), (full) => {
      const relative = toVaultRelative(root, full);
      if (keep.has(relative) || !isGeneratedFile(relative, full)) return;
      if (relative.endsWith('.md') && hasUserEdits(fs.readFileSync(full, 'utf8'))) return;
      fs.unlinkSync(full);
      removed.push(relative);
    });
    removeEmptyDirs(path.join(root, area), path.join(root, area));
  }
  return removed;
}

export function createObsidianHandlers(options: ObsidianSyncPluginOptions & { cwd?: string } = {}) {
  const defaultVault = path.resolve(options.cwd ?? process.cwd(), 'obsidian-vault');
  const envVaults = (process.env.CODICE_VAULTS ?? '')
    .split(';')
    .map((v) => v.trim())
    .filter(Boolean);
  const allowed = new Set(
    [defaultVault, ...envVaults, ...(options.allowedVaults ?? [])].map(normalizeForCompare)
  );

  const resolveVault = (requested: string | null | undefined): string => {
    const trimmed = requested?.trim();
    const target = trimmed ? path.resolve(trimmed) : defaultVault;
    if (!allowed.has(normalizeForCompare(target))) {
      throw new HttpError(
        403,
        `Pasta de vault não autorizada: ${target}. Para usar outra pasta, inicie o app com a variável de ambiente CODICE_VAULTS="${target}".`
      );
    }
    return target;
  };

  const status = (req: IncomingMessage, res: ServerResponse) => {
    try {
      if (req.method !== 'GET') throw new HttpError(405, 'Method not allowed');
      if (!isSameOriginRequest(req)) throw new HttpError(403, 'Origem não permitida.');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const targetRoot = resolveVault(url.searchParams.get('vaultPath'));
      sendJson(res, 200, {
        ok: true,
        vaultPath: targetRoot,
        vaultName: path.basename(targetRoot),
        exists: fs.existsSync(targetRoot),
        ...countVaultFiles(targetRoot),
      });
    } catch (error) {
      sendError(res, error);
    }
  };

  const sync = async (req: IncomingMessage, res: ServerResponse) => {
    try {
      if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed');
      if (!isSameOriginRequest(req)) throw new HttpError(403, 'Origem não permitida.');
      const contentType = String(req.headers['content-type'] ?? '');
      if (!contentType.toLowerCase().startsWith('application/json')) {
        throw new HttpError(415, 'Content-Type deve ser application/json.');
      }

      const body = await readJsonBody(req);
      const targetRoot = resolveVault(body.vaultPath);
      const files = Array.isArray(body.files) ? body.files : [];

      // Validate everything before touching the disk.
      const planned: Array<{ file: IncomingVaultFile; resolved: string }> = [];
      for (const file of files) {
        if (!file?.relativePath || typeof file.content !== 'string') continue;
        const resolved = path.resolve(targetRoot, file.relativePath);
        if (!resolved.startsWith(targetRoot + path.sep)) {
          throw new HttpError(400, `Caminho inválido fora do vault: ${file.relativePath}`);
        }
        if (!isAllowedVaultFile(file.relativePath)) {
          throw new HttpError(400, `Tipo de arquivo não permitido: ${file.relativePath}`);
        }
        planned.push({ file, resolved });
      }

      fs.mkdirSync(targetRoot, { recursive: true });

      let writtenCount = 0;
      let skippedCount = 0;
      for (const { file, resolved } of planned) {
        if (file.onlyIfMissing && fs.existsSync(resolved)) {
          skippedCount += 1;
          continue;
        }
        fs.mkdirSync(path.dirname(resolved), { recursive: true });
        let nextContent = file.content;
        if (resolved.endsWith('.md') && fs.existsSync(resolved)) {
          nextContent = mergeUserNotesBlock(fs.readFileSync(resolved, 'utf8'), file.content);
        }
        fs.writeFileSync(resolved, nextContent, 'utf8');
        writtenCount += 1;
      }

      const removed = body.prune
        ? pruneStaleFiles(
            targetRoot,
            new Set(planned.map(({ resolved }) => toVaultRelative(targetRoot, resolved)))
          )
        : [];

      sendJson(res, 200, {
        ok: true,
        vaultPath: targetRoot,
        vaultName: path.basename(targetRoot),
        exists: true,
        writtenCount,
        skippedCount,
        prunedCount: removed.length,
        ...countVaultFiles(targetRoot),
        syncedAt: new Date().toISOString(),
      });
    } catch (error) {
      sendError(res, error);
    }
  };

  return { status, sync, defaultVault };
}

function sendError(res: ServerResponse, error: unknown): void {
  if (error instanceof HttpError) {
    sendJson(res, error.status, { ok: false, error: error.message });
    return;
  }
  sendJson(res, 500, {
    ok: false,
    error: error instanceof Error ? error.message : 'Erro interno ao sincronizar vault.',
  });
}

export function obsidianSyncPlugin(options: ObsidianSyncPluginOptions = {}): Plugin {
  const attach = (middlewares: {
    use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void;
  }) => {
    const handlers = createObsidianHandlers(options);
    middlewares.use('/api/obsidian/status', handlers.status);
    middlewares.use('/api/obsidian/sync', (req, res) => void handlers.sync(req, res));
  };

  return {
    name: 'codice-obsidian-sync',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}
