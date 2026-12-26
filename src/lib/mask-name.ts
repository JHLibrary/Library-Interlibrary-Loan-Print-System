/**
 * 개인정보 보호를 위해 이용자명의 첫 글자와 끝 글자만 남기고 가린다.
 * 최영미 → 최*미, 남궁민수 → 남**수, 두 글자 이름은 이산 → 이*
 */
export function maskName(name: string): string {
  const chars = Array.from(name.trim())
  if (chars.length <= 1) return chars.join('')
  if (chars.length === 2) return `${chars[0]}*`
  return chars.map((c, i) => (i === 0 || i === chars.length - 1 || /\s/.test(c) ? c : '*')).join('')
}

/**
 * 이용자명의 끝 글자만 가린다.
 * 홍길동 → 홍길*, 남궁민수 → 남궁민*, 이산 → 이*
 */
export function maskNameEnd(name: string): string {
  const chars = Array.from(name.trim())
  if (chars.length <= 1) return chars.join('')
  return `${chars.slice(0, -1).join('')}*`
}

/** 끝자리 마스킹을 쓰는 도서관 (엑셀의 요청도서관 이름, 띄어쓰기는 무시) */
const END_MASK_LIBRARIES = ['구의제3동도서관', '구의3동도서관']

/** 회원번호의 끝 4자리. 띄어쓰기와 하이픈은 무시한다 */
function lastFourDigits(memberNo: string): string {
  return memberNo.replace(/[\s-]/g, '').slice(-4)
}

/**
 * 간지에 넣을 이용자 표시: 가린 이름(회원번호 끝 4자리)
 * - 구의제3동도서관으로 보내는 책: 홍길*(5678)
 * - 그 외 도서관: 홍*동(5678)
 * - 회원번호가 없으면 이름만 표시
 */
export function formatUserLabel(name: string, memberNo: string, requestLibrary: string): string {
  const useEndMask = END_MASK_LIBRARIES.includes(requestLibrary.replace(/\s/g, ''))
  const masked = useEndMask ? maskNameEnd(name) : maskName(name)
  const lastFour = lastFourDigits(memberNo)
  return masked && lastFour ? `${masked}(${lastFour})` : masked
}
