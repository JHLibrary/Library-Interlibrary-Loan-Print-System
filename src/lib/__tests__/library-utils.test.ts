import { describe, expect, it } from 'vitest'
import { getLibraryColor, normalizeLibraryName } from '@/lib/library-utils'

// 테스트 환경에는 Supabase 설정이 없으므로 library-config.json 기본값이 쓰인다
describe('normalizeLibraryName (기본값)', () => {
  it('긴 이름을 카드용 짧은 이름으로 바꾼다', () => {
    expect(normalizeLibraryName('자양한강도서관')).toBe('한강도서관')
    expect(normalizeLibraryName('광진구민체육센터스마트도서관')).toBe('구민체육센터 스마트')
  })
  it('목록에 없는 스마트도서관은 "스마트"로 줄인다', () => {
    expect(normalizeLibraryName('새동네스마트도서관')).toBe('새동네 스마트')
  })
  it('모르는 이름·빈 값은 그대로', () => {
    expect(normalizeLibraryName('어딘가도서관')).toBe('어딘가도서관')
    expect(normalizeLibraryName('')).toBe('')
  })
})

describe('getLibraryColor (기본값)', () => {
  it('원본명·표시명·띄어쓰기 차이 모두 같은 색', () => {
    expect(getLibraryColor('자양한강도서관')).toBe('#e8630f') // 표시명 "한강도서관" 색
    expect(getLibraryColor('광진정보도서관')).toBe('#044984')
    expect(getLibraryColor('광진 정보도서관')).toBe('#044984')
  })
  it('스마트도서관은 키워드로 색을 찾는다', () => {
    expect(getLibraryColor('중곡역앞스마트도서관')).toBe('#abe46e')
  })
  it('처음 보는 도서관도 항상 같은 색', () => {
    expect(getLibraryColor('처음보는도서관')).toBe(getLibraryColor('처음보는도서관'))
    expect(getLibraryColor('')).toBe('#6366F1')
  })
})
