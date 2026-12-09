// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createObsidianHandlers } from '../../../vite-plugin-obsidian-sync';
import { USER_NOTES_END, USER_NOTES_PLACEHOLDER, USER_NOTES_START } from '../userNotes';

function makeReq(opts: {
  method: string;
  url?: string;
  headers?: Record<string, string>;
  body?: unknown;
}): IncomingMessage {
  const raw = opts.body === undefined ? '' : JSON.stringify(opts.body);
  const req = Readable.from(raw ? [Buffer.from(raw)] : []) as unknown as IncomingMessage;
  req.method = opts.method;
  req.url = opts.url ?? '/';
  req.headers = { host: 'localhost:5173', ...(opts.headers ?? {}) };
  return req;
}

function makeRes() {
  const state: { status: number; body: Record<string, unknown> | null } = { status: 0, body: null };
  const res = {
    statusCode: 200,
    setHeader() {},
    end(payload: string) {
      state.status = res.statusCode;
      state.body = JSON.parse(payload);
    },
  };
  return { res: res as unknown as ServerResponse, state };
}

const SAME_ORIGIN = {
  origin: 'http://localhost:5173',
  'sec-fetch-site': 'same-origin',
  'content-type': 'application/json',
};

const note = (type: string, userBlock: string) =>
  `---\ntype: ${type}\n---\n\n# Nota\n\n${USER_NOTES_START}\n## Minhas Notas\n\n${userBlock}\n${USER_NOTES_END}\n`;

describe('vite obsidian sync endpoint', () => {
  let tmp: string;
  let vault: string;
  let handlers: ReturnType<typeof createObsidianHandlers>;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codice-sync-'));
    vault = path.join(tmp, 'obsidian-vault');
    handlers = createObsidianHandlers({ cwd: tmp });
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('rejects cross-site requests without writing anything', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', 'content-type': 'text/plain' },
        body: { files: [{ relativePath: 'pwn.md', content: 'x' }] },
      }),
      res
    );
    expect(state.status).toBe(403);
    expect(fs.existsSync(path.join(vault, 'pwn.md'))).toBe(false);
  });

  it('rejects a foreign Origin even when Sec-Fetch-Site is missing', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
        body: { files: [] },
      }),
      res
    );
    expect(state.status).toBe(403);
  });

  it('requires application/json so browsers must preflight', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({ method: 'POST', headers: { ...SAME_ORIGIN, 'content-type': 'text/plain' }, body: {} }),
      res
    );
    expect(state.status).toBe(415);
  });

  it('refuses executable or unknown file types', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: SAME_ORIGIN,
        body: { files: [{ relativePath: 'startup.bat', content: 'echo hi' }] },
      }),
      res
    );
    expect(state.status).toBe(400);
    expect(fs.existsSync(path.join(vault, 'startup.bat'))).toBe(false);
  });

  it('refuses vault folders outside the allow-list', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: SAME_ORIGIN,
        body: { vaultPath: path.join(tmp, 'elsewhere'), files: [{ relativePath: 'a.md', content: 'x' }] },
      }),
      res
    );
    expect(state.status).toBe(403);
    expect(fs.existsSync(path.join(tmp, 'elsewhere'))).toBe(false);
  });

  it('refuses path traversal out of the vault', async () => {
    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: SAME_ORIGIN,
        body: { files: [{ relativePath: '../escape.md', content: 'x' }] },
      }),
      res
    );
    expect(state.status).toBe(400);
    expect(fs.existsSync(path.join(tmp, 'escape.md'))).toBe(false);
  });

  it('writes same-origin syncs and prunes only unedited stale generated notes', async () => {
    fs.mkdirSync(path.join(vault, 'Conceitos'), { recursive: true });
    const stale = path.join(vault, 'Conceitos', 'não executa.md');
    const edited = path.join(vault, 'Conceitos', 'Conceito Antigo.md');
    const personal = path.join(vault, 'Conceitos', 'Minha Nota.md');
    fs.writeFileSync(stale, note('codice-concept', USER_NOTES_PLACEHOLDER));
    fs.writeFileSync(edited, note('codice-concept', '- Minha síntese pessoal'));
    fs.writeFileSync(personal, '# Escrita minha, sem frontmatter do Códice');

    const { res, state } = makeRes();
    await handlers.sync(
      makeReq({
        method: 'POST',
        headers: SAME_ORIGIN,
        body: {
          prune: true,
          files: [
            { relativePath: 'Conceitos/RAG.md', content: note('codice-concept', USER_NOTES_PLACEHOLDER) },
            { relativePath: '.obsidian/app.json', content: '{}', onlyIfMissing: true },
          ],
        },
      }),
      res
    );

    expect(state.status).toBe(200);
    expect(state.body?.writtenCount).toBe(2);
    expect(state.body?.prunedCount).toBe(1);
    expect(fs.existsSync(path.join(vault, 'Conceitos', 'RAG.md'))).toBe(true);
    expect(fs.existsSync(stale)).toBe(false);
    expect(fs.existsSync(edited)).toBe(true);
    expect(fs.existsSync(personal)).toBe(true);
  });

  it('status endpoint answers same-origin and rejects cross-site', () => {
    const ok = makeRes();
    handlers.status(makeReq({ method: 'GET', headers: { 'sec-fetch-site': 'same-origin' } }), ok.res);
    expect(ok.state.status).toBe(200);
    expect(ok.state.body?.vaultName).toBe('obsidian-vault');

    const bad = makeRes();
    handlers.status(makeReq({ method: 'GET', headers: { 'sec-fetch-site': 'cross-site' } }), bad.res);
    expect(bad.state.status).toBe(403);
  });
});
