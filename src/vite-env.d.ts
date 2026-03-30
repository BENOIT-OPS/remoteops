/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  /** Optionnel : affiché dans l’exemple PowerShell (même valeur que le backend). */
  readonly VITE_AGENT_SHARED_SECRET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
