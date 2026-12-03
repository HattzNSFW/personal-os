/**
 * Safe public configuration.
 *
 * The Grok Worker URL is public and contains no secret. The xAI API key lives
 * only as a Cloudflare Worker secret. Builds may override the URL with
 * VITE_GROK_PROXY_URL (for example, when using a custom domain).
 */
export const DEFAULT_GROK_PROXY_URL =
  import.meta.env.VITE_GROK_PROXY_URL?.trim() ||
  'https://personal-agent-dashboard-ai.kl-santdev.workers.dev/api/grok';
