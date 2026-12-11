import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AiError,
  buildExplainMessages,
  evaluateExplanation,
  hasAiKey,
  loadAiSettings,
  parseFeedback,
  saveAiSettings,
  transcribeAudio,
} from '../aiClient';
import { exportFullBackup } from '../storage';

const req = {
  bookTitle: 'SQL na Prática',
  topic: 'JOIN',
  prompt: 'Explique JOIN',
  reference: 'INNER JOIN devolve só as linhas com correspondência nas duas tabelas.',
  explanation: 'O join junta duas tabelas pelas colunas em comum.',
};

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe('aiClient', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('saves, loads and removes the key, and keeps it out of the backup', () => {
    expect(hasAiKey()).toBe(false);
    saveAiSettings({ apiKey: '  gsk_teste  ', model: 'openai/gpt-oss-20b' });
    expect(loadAiSettings()).toEqual({ apiKey: 'gsk_teste', model: 'openai/gpt-oss-20b' });
    expect(JSON.stringify(exportFullBackup())).not.toContain('gsk_teste');
    saveAiSettings({ apiKey: '', model: 'openai/gpt-oss-20b' });
    expect(hasAiKey()).toBe(false);
  });

  it('puts the book material and the explanation in the prompt', () => {
    const [system, user] = buildExplainMessages(req);
    expect(system.content).toMatch(/Feynman/);
    expect(user.content).toContain(req.reference);
    expect(user.content).toContain(req.explanation);
  });

  it('parses and sanitizes the feedback JSON', () => {
    const f = parseFeedback('```json\n{"nota": 7.4, "resumo": "Bom", "acertos": ["a", 3, ""], "lacunas": [], "equivocos": "x", "perguntaSeguinte": "E o LEFT JOIN?"}\n```');
    expect(f).toEqual({ nota: 5, resumo: 'Bom', acertos: ['a'], lacunas: [], equivocos: [], perguntaSeguinte: 'E o LEFT JOIN?' });
    expect(() => parseFeedback('não sei')).toThrow(AiError);
  });

  it('asks for a key before calling the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(evaluateExplanation(req)).rejects.toThrow(/chave/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('uses strict json_schema with gpt-oss and json_object with other models', async () => {
    const content = JSON.stringify({ nota: 3, resumo: 'ok', acertos: [], lacunas: ['INNER'], equivocos: [], perguntaSeguinte: '?' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ok({ choices: [{ message: { content } }] }));

    saveAiSettings({ apiKey: 'gsk_x', model: 'openai/gpt-oss-120b' });
    const f = await evaluateExplanation(req);
    expect(f.lacunas).toEqual(['INNER']);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer gsk_x');
    expect(JSON.parse(String(init!.body)).response_format.type).toBe('json_schema');

    saveAiSettings({ apiKey: 'gsk_x', model: 'llama-3.3-70b-versatile' });
    await evaluateExplanation(req);
    expect(JSON.parse(String(fetchSpy.mock.calls[1][1]!.body)).response_format).toEqual({ type: 'json_object' });
  });

  it('turns HTTP errors into readable messages', async () => {
    saveAiSettings({ apiKey: 'gsk_x', model: 'openai/gpt-oss-120b' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{}', { status: 401 }));
    await expect(evaluateExplanation(req)).rejects.toThrow(/inválida/);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{}', { status: 429 }));
    await expect(evaluateExplanation(req)).rejects.toThrow(/Limite/);
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(evaluateExplanation(req)).rejects.toThrow(/conexão/);
  });

  it('sends audio to Whisper in Portuguese', async () => {
    saveAiSettings({ apiKey: 'gsk_x', model: 'openai/gpt-oss-120b' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(ok({ text: ' O join junta tabelas. ' }));
    const text = await transcribeAudio(new Blob(['abc'], { type: 'audio/webm' }));
    expect(text).toBe('O join junta tabelas.');
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/audio/transcriptions');
    const form = init!.body as FormData;
    expect(form.get('model')).toBe('whisper-large-v3-turbo');
    expect(form.get('language')).toBe('pt');
  });
});
