/**
 * Safe public configuration.
 *
 * The AI Worker URL is public and contains no secret. Provider keys live only
 * as Cloudflare Worker secrets. The default provider is the free Groq plan;
 * Grok/xAI is optional and paid. Builds may override the URL with
 * VITE_GROK_PROXY_URL (for example, when using a custom domain).
 */
export const DEFAULT_GROK_PROXY_URL =
  import.meta.env.VITE_GROK_PROXY_URL?.trim() ||
  'https://personal-agent-dashboard-ai.kl-santdev.workers.dev/api/grok';
