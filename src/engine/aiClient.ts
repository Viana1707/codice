// IA integrada via Groq (gratuito com chave pessoal). A chave fica só no
// localStorage deste navegador e vai direto para api.groq.com.

const SETTINGS_KEY = 'codice_ai_settings_v1';
const API = 'https://api.groq.com/openai/v1';

export const AI_MODELS = [
  { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (melhor avaliação)' },
  { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (mais rápido)' },
  { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
] as const;

export const TRANSCRIBE_MODEL = 'whisper-large-v3-turbo';
export const OPEN_AI_SETTINGS_EVENT = 'codice:open-ai-settings';

export interface AiSettings {
  apiKey: string;
  model: string;
}

export function loadAiSettings(): AiSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return {
      apiKey: typeof raw.apiKey === 'string' ? raw.apiKey : '',
      model: typeof raw.model === 'string' && raw.model ? raw.model : AI_MODELS[0].id,
    };
  } catch {
    return { apiKey: '', model: AI_MODELS[0].id };
  }
}

export function saveAiSettings(s: AiSettings): void {
  if (!s.apiKey.trim()) localStorage.removeItem(SETTINGS_KEY);
  else localStorage.setItem(SETTINGS_KEY, JSON.stringify({ apiKey: s.apiKey.trim(), model: s.model }));
  window.dispatchEvent(new Event('codice:ai-settings-changed'));
}

export function hasAiKey(): boolean {
  return Boolean(loadAiSettings().apiKey);
}

export function openAiSettings(): void {
  window.dispatchEvent(new Event(OPEN_AI_SETTINGS_EVENT));
}

export interface ExplanationFeedback {
  nota: number; // 0 a 5
  resumo: string;
  acertos: string[];
  lacunas: string[];
  equivocos: string[];
  perguntaSeguinte: string;
}

export interface ExplainRequest {
  bookTitle: string;
  topic: string; // título da seção ou do item de prática
  prompt: string; // o desafio feito ao leitor
  reference: string; // material do livro que serve de gabarito
  explanation: string; // o que o leitor disse ou escreveu
}

export class AiError extends Error {}

const FEEDBACK_SCHEMA = {
  type: 'object',
  properties: {
    nota: { type: 'integer', description: '0 a 5' },
    resumo: { type: 'string' },
    acertos: { type: 'array', items: { type: 'string' } },
    lacunas: { type: 'array', items: { type: 'string' } },
    equivocos: { type: 'array', items: { type: 'string' } },
    perguntaSeguinte: { type: 'string' },
  },
  required: ['nota', 'resumo', 'acertos', 'lacunas', 'equivocos', 'perguntaSeguinte'],
  additionalProperties: false,
};

export function buildExplainMessages(req: ExplainRequest) {
  const system = [
    'Você é um tutor que aplica a Técnica Feynman. O aluno explicou um conceito com as próprias palavras, por voz ou texto.',
    'Avalie a explicação comparando com o MATERIAL DE REFERÊNCIA do livro. Seja honesto, específico e gentil, em português do Brasil.',
    'Regras:',
    '- "acertos": ideias que o aluno explicou corretamente (cite a ideia, não elogios genéricos).',
    '- "lacunas": ideias importantes do material que ficaram de fora.',
    '- "equivocos": afirmações erradas ou confusas, cada uma com a correção.',
    '- "nota": 0 (não explicou ou tudo errado) a 5 (completo, correto e com palavras simples).',
    '- "resumo": 1 a 2 frases dizendo como foi.',
    '- "perguntaSeguinte": uma pergunta curta que o faça pensar no ponto mais fraco.',
    '- Texto transcrito de voz pode ter erros de transcrição e vícios de fala: ignore isso, avalie as ideias.',
    '- Não invente fatos fora do material. Listas vazias são permitidas. Máximo de 4 itens por lista.',
    'Responda só com JSON: {"nota", "resumo", "acertos", "lacunas", "equivocos", "perguntaSeguinte"}.',
  ].join('\n');
  const user = [
    `LIVRO: ${req.bookTitle}`,
    `TEMA: ${req.topic}`,
    `DESAFIO FEITO AO ALUNO: ${req.prompt}`,
    '',
    'MATERIAL DE REFERÊNCIA:',
    req.reference,
    '',
    'EXPLICAÇÃO DO ALUNO:',
    req.explanation,
  ].join('\n');
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').slice(0, 6) : [];
}

export function parseFeedback(content: string): ExplanationFeedback {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end <= start) throw new AiError('A IA respondeu num formato inesperado. Tente de novo.');
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(content.slice(start, end + 1));
  } catch {
    throw new AiError('A IA respondeu num formato inesperado. Tente de novo.');
  }
  const nota = Math.round(Number(raw.nota));
  return {
    nota: Number.isFinite(nota) ? Math.min(5, Math.max(0, nota)) : 0,
    resumo: typeof raw.resumo === 'string' ? raw.resumo : '',
    acertos: strings(raw.acertos),
    lacunas: strings(raw.lacunas),
    equivocos: strings(raw.equivocos),
    perguntaSeguinte: typeof raw.perguntaSeguinte === 'string' ? raw.perguntaSeguinte : '',
  };
}

async function errorFrom(res: Response): Promise<AiError> {
  let detail = '';
  try {
    const body = await res.json();
    detail = body?.error?.message ?? '';
  } catch {
    /* corpo vazio */
  }
  if (res.status === 401) return new AiError('Chave da Groq inválida. Confira se copiou a chave inteira (começa com gsk_).');
  if (res.status === 429) return new AiError('Limite gratuito da Groq atingido por agora. Espere um pouco e tente de novo.');
  if (res.status === 413) return new AiError('Áudio grande demais. Grave explicações mais curtas (até alguns minutos).');
  return new AiError(`A Groq recusou o pedido (${res.status}). ${detail}`.trim());
}

function requireKey(): AiSettings {
  const s = loadAiSettings();
  if (!s.apiKey) throw new AiError('Configure sua chave gratuita da Groq em "IA", no topo da página.');
  return s;
}

async function call(path: string, init: RequestInit, apiKey: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), Authorization: `Bearer ${apiKey}` },
    });
  } catch {
    throw new AiError('Sem conexão com a Groq. Verifique sua internet.');
  }
  if (!res.ok) throw await errorFrom(res);
  return res;
}

export async function transcribeAudio(audio: Blob): Promise<string> {
  const { apiKey } = requireKey();
  const ext = audio.type.includes('ogg') ? 'ogg' : audio.type.includes('mp4') ? 'mp4' : 'webm';
  const form = new FormData();
  form.append('file', audio, `explicacao.${ext}`);
  form.append('model', TRANSCRIBE_MODEL);
  form.append('language', 'pt');
  form.append('response_format', 'json');
  const res = await call('/audio/transcriptions', { method: 'POST', body: form }, apiKey);
  const body = await res.json();
  return String(body?.text ?? '').trim();
}

export async function evaluateExplanation(req: ExplainRequest): Promise<ExplanationFeedback> {
  const { apiKey, model } = requireKey();
  const strict = model.startsWith('openai/gpt-oss');
  const res = await call(
    '/chat/completions',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_completion_tokens: 2000,
        messages: buildExplainMessages(req),
        response_format: strict
          ? { type: 'json_schema', json_schema: { name: 'feedback', strict: true, schema: FEEDBACK_SCHEMA } }
          : { type: 'json_object' },
      }),
    },
    apiKey
  );
  const body = await res.json();
  return parseFeedback(String(body?.choices?.[0]?.message?.content ?? ''));
}

export async function testAiKey(apiKey: string): Promise<void> {
  await call('/models', { method: 'GET' }, apiKey.trim());
}
