import { describe, expect, it } from 'vitest'
import { sortByCallNumber } from '@/lib/call-number-sort'
import type { LoanRecord } from '@/types/loan'

let seq = 0
const rec = (over: Partial<LoanRecord>): LoanRecord => ({
  id: `r${seq++}`,
  이용자명: '홍길동',
  요청도서관: '',
  요청도서관_원본: '',
  등록번호: '',
  자료실: '종합자료실',
  청구기호: '',
  서명: '책',
  예약전환: false,
  ...over,
})

const order = (records: LoanRecord[]) => sortByCallNumber(records).map((r) => r.서명)

describe('sortByCallNumber', () => {
  it('예약전환 건이 가장 먼저 온다', () => {
    expect(order([rec({ 서명: '일반' }), rec({ 서명: '예약', 예약전환: true })])).toEqual(['예약', '일반'])
  })

  it('신착 자료실이 다른 자료실보다 먼저 온다 (띄어쓰기 무시)', () => {
    expect(
      order([
        rec({ 서명: '가', 자료실: '가나자료실' }),
        rec({ 서명: '신', 자료실: '신 착 도서' }),
      ]),
    ).toEqual(['신', '가'])
  })

  it('같은 자료실끼리 묶고, 자료실은 가나다순', () => {
    expect(
      order([
        rec({ 서명: '어1', 자료실: '어린이자료실', 청구기호: '아 100' }),
        rec({ 서명: '종', 자료실: '종합자료실', 청구기호: '한 001' }),
        rec({ 서명: '어2', 자료실: '어린이자료실', 청구기호: '아 200' }),
      ]),
    ).toEqual(['어1', '어2', '종'])
  })

  it('자료실 안에서는 분류번호 숫자 순, 같으면 저자기호 가나다순', () => {
    expect(
      order([
        rec({ 서명: 'C', 청구기호: '한 813.6-ㅅ374' }),
        rec({ 서명: 'A', 청구기호: '한 808.3-ㅅ374미' }),
        rec({ 서명: 'B', 청구기호: '한 813.6-ㄱ123' }),
      ]),
    ).toEqual(['A', 'B', 'C'])
  })

  it('청구기호가 없는 건은 맨 뒤', () => {
    expect(order([rec({ 서명: '없음', 청구기호: '' }), rec({ 서명: '있음', 청구기호: '한 100' })])).toEqual([
      '있음',
      '없음',
    ])
  })

  it('원본 배열을 바꾸지 않는다', () => {
    const input = [rec({ 청구기호: '한 900' }), rec({ 청구기호: '한 100' })]
    const before = input.map((r) => r.id)
    sortByCallNumber(input)
    expect(input.map((r) => r.id)).toEqual(before)
  })
})
