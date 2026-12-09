import { supabase, type LibraryRow, type LibraryType } from '@/lib/supabase'

// ============================================================================
// Supabase `libraries` 테이블 읽기·쓰기
// ----------------------------------------------------------------------------
// - 읽기: 누구나 가능 (RLS로 SELECT만 공개)
// - 쓰기: 관리자 PIN을 DB 안에서 검증하는 함수(admin_*)로만 가능
//   함수 정의는 supabase/setup.sql 참고
// ============================================================================

/** DB 함수가 PIN이 틀렸을 때 보내는 오류 코드 (setup.sql의 ERRCODE) */
const INVALID_PIN_CODE = '28000'
/** 이름이 겹칠 때 PostgreSQL이 보내는 오류 코드 (UNIQUE 위반) */
const DUPLICATE_CODE = '23505'

/** 쓰기 결과: 성공이면 null, 실패면 화면에 보여줄 한국어 메시지 */
export type WriteResult = string | null

const NOT_CONFIGURED = 'Supabase가 설정되지 않아 저장할 수 없습니다. 환경변수를 확인해 주세요.'

interface SupabaseError {
  code?: string
  message: string
}

function toMessage(action: string, error: SupabaseError): string {
  if (error.code === INVALID_PIN_CODE) return 'PIN 인증이 만료되었습니다. 다시 로그인해 주세요.'
  if (error.code === DUPLICATE_CODE) return '이미 등록된 도서관명입니다'
  return `${action} 실패: ${error.message}`
}

/**
 * 도서관 목록을 정렬 순서대로 가져온다.
 * 연결 실패·미설정이면 null을 돌려준다 (호출한 쪽에서 기본값으로 대체).
 */
export async function fetchLibraries(): Promise<LibraryRow[] | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase
      .from('libraries')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    return error || !data ? null : (data as LibraryRow[])
  } catch {
    return null
  }
}

/** 관리자 PIN이 맞는지 DB에서 확인 */
export async function verifyAdminPin(pin: string): Promise<boolean> {
  if (!supabase) return false
  try {
    const { data, error } = await supabase.rpc('verify_admin_pin', { p_pin: pin })
    return !error && data === true
  } catch {
    return false
  }
}

export interface NewLibrary {
  name: string
  displayName: string
  color: string
  type: LibraryType
  sortOrder: number
}

export async function addLibrary(pin: string, lib: NewLibrary): Promise<WriteResult> {
  if (!supabase) return NOT_CONFIGURED
  const { error } = await supabase.rpc('admin_add_library', {
    p_pin: pin,
    p_name: lib.name,
    p_display_name: lib.displayName,
    p_color: lib.color,
    p_type: lib.type,
    p_sort_order: lib.sortOrder,
  })
  return error ? toMessage('추가', error) : null
}

export async function updateLibrary(
  pin: string,
  id: string,
  displayName: string,
  color: string,
): Promise<WriteResult> {
  if (!supabase) return NOT_CONFIGURED
  const { error } = await supabase.rpc('admin_update_library', {
    p_pin: pin,
    p_id: id,
    p_display_name: displayName,
    p_color: color,
  })
  return error ? toMessage('저장', error) : null
}

export async function deleteLibrary(pin: string, id: string): Promise<WriteResult> {
  if (!supabase) return NOT_CONFIGURED
  const { error } = await supabase.rpc('admin_delete_library', { p_pin: pin, p_id: id })
  return error ? toMessage('삭제', error) : null
}
