/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GROK_PROXY_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
