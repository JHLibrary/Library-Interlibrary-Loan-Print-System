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
