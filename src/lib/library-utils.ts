import localConfig from '@/data/library-config.json'
import type { LibraryRow } from '@/lib/supabase'
import { fetchLibraries } from '@/lib/library-api'

// ============================================================================
// 도서관 표시명·배지 색상 결정
// ----------------------------------------------------------------------------
// 1순위: Supabase `libraries` 테이블 (관리자 화면에서 고친 값)
// 2순위: src/data/library-config.json (Supabase에 연결되지 않을 때만 쓰는 비상용 기본값)
// ============================================================================

type ColorMap = Record<string, string>

const nameMap: ColorMap = localConfig.nameMap
const smartNameMap: ColorMap = localConfig.smartNameMap
const libraryColors: ColorMap = localConfig.libraryColors
const smartLibraryColors: ColorMap = localConfig.smartLibraryColors
const smartKeywordColors = localConfig.smartKeywordColors as [keyword: string, color: string][]
const fallbackColors: string[] = localConfig.fallbackColors

/** 띄어쓰기 차이("자양 한강도서관" / "자양한강도서관")를 무시하고 비교하기 위한 정규화 */
const stripSpaces = (s: string) => s.replace(/\s/g, '')

// 런타임 캐시 — 한 번 받아 온 도서관 목록을 재사용한다
let cachedLibraries: LibraryRow[] | null = null

/** Supabase에서 도서관 목록을 받아 캐시에 담는다. 실패하거나 비어 있으면 빈 배열(기본값 사용) */
export async function loadLibraries(): Promise<LibraryRow[]> {
  if (cachedLibraries) return cachedLibraries
  const rows = await fetchLibraries()
  if (rows && rows.length > 0) {
    cachedLibraries = rows
    return rows
  }
  return []
}

/** 캐시 비우기 (관리자 화면에서 데이터를 바꾼 뒤 호출) */
export function invalidateCache() {
  cachedLibraries = null
}

function findCachedLibrary(name: string): LibraryRow | undefined {
  if (!cachedLibraries) return undefined
  const stripped = stripSpaces(name)
  return cachedLibraries.find((lib) => lib.name === name || stripSpaces(lib.name) === stripped)
}

/** 엑셀의 도서관 원본명을 카드에 넣을 짧은 표시명으로 바꾼다 */
export function normalizeLibraryName(name: string): string {
  if (!name) return ''

  const found = findCachedLibrary(name)
  if (found) return found.display_name

  // 비상용 기본값
  if (nameMap[name]) return nameMap[name]
  if (smartNameMap[name]) return smartNameMap[name]
  if (name.includes('스마트도서관')) return name.replace('스마트도서관', ' 스마트')
  return name
}

/** 도서관 원본명으로 카드 배지 색상을 정한다 */
export function getLibraryColor(originalName: string): string {
  if (!originalName) return fallbackColors[0]

  const found = findCachedLibrary(originalName)
  if (found) return found.color

  // 비상용 기본값: 이름 그대로 → 띄어쓰기 무시 → 표시명 기준 → 스마트도서관 키워드 순서로 찾는다
  if (libraryColors[originalName]) return libraryColors[originalName]
  if (smartLibraryColors[originalName]) return smartLibraryColors[originalName]

  const stripped = stripSpaces(originalName)
  for (const map of [libraryColors, smartLibraryColors]) {
    for (const [key, color] of Object.entries(map)) {
      if (stripSpaces(key) === stripped) return color
    }
  }

  const displayName = normalizeLibraryName(originalName)
  if (libraryColors[displayName]) return libraryColors[displayName]

  if (stripped.includes('스마트')) {
    const match = smartKeywordColors.find(([keyword]) => stripped.includes(keyword))
    if (match) return match[1]
  }

  return hashColor(originalName)
}

/** 처음 보는 도서관도 매번 같은 색이 나오도록 이름으로 색을 고른다 */
function hashColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return fallbackColors[Math.abs(hash) % fallbackColors.length]
}
