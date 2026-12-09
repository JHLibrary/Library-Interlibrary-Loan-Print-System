/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase 프로젝트 주소 (예: https://xxxx.supabase.co) */
  readonly VITE_SUPABASE_URL?: string
  /** Supabase 공개(anon) 키 — 브라우저에 노출돼도 되는 키 */
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
