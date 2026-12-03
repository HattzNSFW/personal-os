export interface Env {
  GROK_API_KEY: string;
  GROK_MODEL: string;
  ALLOWED_ORIGINS: string;
  GROK_API_BASE_URL?: string;
}

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

const MAX_BODY_BYTES = 32_000;
const MAX_PROMPT_CHARS = 12_000;
const MAX_MESSAGES = 20;

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : null;
}

function corsHeaders(origin: string | null): HeadersInit {
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
}

function json(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(origin) });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(request, env);
    if (request.method === 'OPTIONS') {
      if (!origin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
    if (request.headers.get('Origin') && !origin) return json({ error: 'Origin not allowed' }, 403, null);
    if (!env.GROK_API_KEY || !env.GROK_MODEL) return json({ error: 'Worker is missing GROK_API_KEY or GROK_MODEL secret/variable.' }, 503, origin);

    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      return json({ error: 'Could not read request body.' }, 400, origin);
    }
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ error: 'Request body too large.' }, 413, origin);
    }

    let payload: { system?: unknown; prompt?: unknown; messages?: unknown };
    try {
      payload = JSON.parse(rawBody) as typeof payload;
    } catch {
      return json({ error: 'Invalid JSON body.' }, 400, origin);
    }

    const system = typeof payload.system === 'string' ? payload.system.slice(0, MAX_PROMPT_CHARS) : '';
    const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
    if (!prompt || prompt.length > MAX_PROMPT_CHARS) return json({ error: 'Prompt is required and must be within the allowed length.' }, 400, origin);

    const incoming = Array.isArray(payload.messages) ? payload.messages.slice(0, MAX_MESSAGES) : [];
    const messages: ChatMessage[] = [];
    if (system) messages.push({ role: 'system', content: system });
    for (const item of incoming) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Record<string, unknown>;
      if (!['user', 'assistant'].includes(String(candidate.role))) continue;
      if (typeof candidate.content !== 'string') continue;
      messages.push({ role: candidate.role as 'user' | 'assistant', content: candidate.content.slice(0, MAX_PROMPT_CHARS) });
    }
    if (!messages.some((message) => message.role === 'user')) messages.push({ role: 'user', content: prompt });

    const apiBase = (env.GROK_API_BASE_URL || 'https://api.x.ai/v1').replace(/\/$/, '');
    let upstream: Response;
    try {
      upstream = await fetch(`${apiBase}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GROK_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: env.GROK_MODEL,
          messages,
          temperature: 0.3,
          max_tokens: 1200,
          stream: false,
        }),
      });
    } catch {
      return json({ error: 'Could not reach the Grok provider.' }, 502, origin);
    }

    const raw = await upstream.text();
    if (!upstream.ok) {
      return json({ error: 'Grok provider returned an error.', providerStatus: upstream.status, detail: raw.slice(0, 500) }, 502, origin);
    }

    try {
      const data = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) return json({ error: 'Grok returned an empty response.' }, 502, origin);
      return json({ text }, 200, origin);
    } catch {
      return json({ error: 'Grok returned an invalid response.' }, 502, origin);
    }
  },
};
