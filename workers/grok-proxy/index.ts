/**
 * Personal OS AI proxy.
 *
 * The API key lives only in Cloudflare secrets. The browser sends only the
 * conversation and a limited workspace context, and receives `{ text }`.
 *
 * Routes:
 * - POST /api/grok  -> { prompt, system, messages } => { text, provider }
 * - POST /api/chat  -> { messages }                 => { text, provider, content }
 *
 * Grok (xAI) is preferred when GROK_API_KEY + GROK_MODEL are configured.
 * Until then, the worker can fall back to the existing Groq/OpenAI key so the
 * app remains usable, while clearly reporting `provider: "fallback"`.
 */
export interface Env {
  GROK_API_KEY?: string;
  GROK_MODEL?: string;
  GROK_API_BASE_URL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  OPENAI_API_KEY?: string;
  AI_MODEL?: string;
  ALLOWED_ORIGIN?: string;
  ALLOWED_ORIGINS?: string;
}

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };
type Provider = 'xai' | 'groq' | 'openai';

const DEFAULT_GROK_MODEL = 'grok-4.7';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
const XAI_BASE_URL = 'https://api.x.ai/v1';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const OPENAI_BASE_URL = 'https://api.openai.com/v1';
const MAX_BODY_BYTES = 32_000;
const MAX_PROMPT_CHARS = 12_000;
const MAX_MESSAGES = 20;
const TIMEOUT_MS = 45_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const configured = `${env.ALLOWED_ORIGINS ?? ''},${env.ALLOWED_ORIGIN ?? ''}`;
  const allowed = configured.split(',').map((item) => item.trim()).filter(Boolean);
  if (allowed.length === 0) return origin;
  return allowed.includes(origin) ? origin : null;
}

function corsHeaders(origin: string | null): HeadersInit {
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
}

function json(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(origin) });
}

function extractText(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  if (typeof payload.text === 'string' && payload.text.trim()) return payload.text.trim();
  if (typeof payload.content === 'string' && payload.content.trim()) return payload.content.trim();
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) return payload.output_text.trim();
  const choices = payload.choices;
  if (Array.isArray(choices)) {
    const first = choices[0];
    if (isRecord(first) && isRecord(first.message) && typeof first.message.content === 'string' && first.message.content.trim()) {
      return first.message.content.trim();
    }
  }
  return null;
}

function readRequest(raw: string): { prompt: string; messages: ChatMessage[] } | null {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(payload)) return null;

  const system = typeof payload.system === 'string' ? payload.system.slice(0, MAX_PROMPT_CHARS) : '';
  const incoming = Array.isArray(payload.messages) ? payload.messages.slice(-MAX_MESSAGES) : [];

  const messages: ChatMessage[] = [];
  if (system) messages.push({ role: 'system', content: system });

  for (const item of incoming) {
    if (!isRecord(item)) continue;
    if (!['system', 'user', 'assistant'].includes(String(item.role))) continue;
    if (typeof item.content !== 'string' || !item.content.trim()) continue;
    const role = item.role as ChatMessage['role'];
    // Avoid duplicating the system prompt if the client already included it.
    if (role === 'system' && system) continue;
    messages.push({ role, content: item.content.slice(0, MAX_PROMPT_CHARS) });
  }

  let prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
  if (!prompt) {
    const lastUser = [...messages].reverse().find((message) => message.role === 'user');
    prompt = lastUser?.content.trim() ?? '';
  }
  if (!prompt || prompt.length > MAX_PROMPT_CHARS) return null;
  if (!messages.some((message) => message.role === 'user')) messages.push({ role: 'user', content: prompt });
  return { prompt, messages };
}

async function callProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: ChatMessage[],
): Promise<{ text: string } | { error: string; status: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 1200,
        stream: false,
      }),
      signal: controller.signal,
    });

    const raw = await response.text();
    if (!response.ok) {
      return { error: `Provider returned ${response.status}.`, status: response.status };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { error: 'Provider returned invalid JSON.', status: 502 };
    }

    const text = extractText(parsed);
    if (!text) return { error: 'Provider returned an empty response.', status: 502 };
    return { text };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return { error: timedOut ? 'Provider timed out.' : 'Could not reach provider.', status: timedOut ? 504 : 502 };
  } finally {
    clearTimeout(timer);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(request, env);
    if (request.method === 'OPTIONS') {
      if (request.headers.get('Origin') && !origin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, origin);
    if (request.headers.get('Origin') && !origin) return json({ error: 'Origin not allowed.' }, 403, null);

    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      return json({ error: 'Could not read request body.' }, 400, origin);
    }
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ error: 'Request body too large.' }, 413, origin);
    }

    const parsed = readRequest(rawBody);
    if (!parsed) return json({ error: 'Prompt is required and must be within the allowed length.' }, 400, origin);
    const { messages } = parsed;

    const attempts: Array<{ provider: Provider; key: string; model: string; baseUrl: string }> = [];
    if (env.GROK_API_KEY) {
      attempts.push({
        provider: 'xai',
        key: env.GROK_API_KEY,
        model: (env.GROK_MODEL || DEFAULT_GROK_MODEL).trim(),
        baseUrl: env.GROK_API_BASE_URL || XAI_BASE_URL,
      });
    }
    if (env.GROQ_API_KEY) {
      attempts.push({
        provider: 'groq',
        key: env.GROQ_API_KEY,
        model: (env.GROQ_MODEL || env.AI_MODEL || DEFAULT_GROQ_MODEL).trim(),
        baseUrl: GROQ_BASE_URL,
      });
    }
    if (env.OPENAI_API_KEY) {
      attempts.push({
        provider: 'openai',
        key: env.OPENAI_API_KEY,
        model: (env.AI_MODEL || DEFAULT_OPENAI_MODEL).trim(),
        baseUrl: OPENAI_BASE_URL,
      });
    }

    if (attempts.length === 0) {
      return json({ error: 'AI provider is not configured on this Worker.' }, 503, origin);
    }

    let lastStatus = 502;
    for (const attempt of attempts) {
      const result = await callProvider(attempt.baseUrl, attempt.key, attempt.model, messages);
      if ('text' in result) {
        const payload = {
          text: result.text,
          content: result.text,
          provider: attempt.provider,
        };
        return json(payload, 200, origin);
      }
      lastStatus = result.status === 401 || result.status === 403 || result.status === 404 ? 502 : result.status;
      // Try the next configured provider (for example, fall back to Groq while
      // the xAI key is absent/invalid). Never expose provider error details.
    }

    return json({ error: 'The AI provider did not answer. Check the Worker secrets and model.', providerStatus: lastStatus }, lastStatus, origin);
  },
};
