import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Supabase `libraries` 테이블의 한 행 */
export interface LibraryRow {
  id: string
  name: string
  display_name: string
  color: string
  type: LibraryType
  sort_order: number
  created_at: string
}

export type LibraryType = 'general' | 'smart'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Supabase 클라이언트.
 *
 * 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)가 비어 있으면 null이다.
 * 이때도 화면이 멈추지 않고, 도서관 이름·색상은 library-config.json 기본값으로 표시된다.
 * (관리자 모드만 쓸 수 없다)
 */
export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null

if (!supabase) {
  console.warn(
    '[설정 확인] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 환경변수가 없습니다. 도서관 기본값으로 동작하며 관리자 모드는 쓸 수 없습니다.',
  )
}
