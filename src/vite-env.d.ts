/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MCP_URL?: string;
  readonly VITE_TENSORPASS_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
