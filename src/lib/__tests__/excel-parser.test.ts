import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { parseExcel } from '@/lib/excel-parser'

/** 2차원 배열로 실제 .xlsx 파일 내용을 만든다 */
function makeXlsx(rows: unknown[][]): ArrayBuffer {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Sheet1')
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
  return out
}

describe('parseExcel', () => {
  it('제목 줄이 위에 있어도 머리글을 찾아 읽는다', async () => {
    const buf = makeXlsx([
      ['상호대차 요청 목록'],
      [],
      ['이용자명', '요청도서관', '등록번호', '자료실', '청구기호', '서명', '예약자비고'],
      ['김철수', '자양한강도서관', 'EM0001', '종합자료실', '한 813.6-ㄱ123', '어떤 책', '[예약전환]'],
      [],
      ['이영희', '구의제3동도서관', 'EM0002', '신착도서', '한 100-ㅇ1', '다른 책', ''],
    ])
    const records = await parseExcel(buf)
    expect(records).toHaveLength(2)
    expect(records[0]).toMatchObject({
      이용자명: '김철수',
      요청도서관_원본: '자양한강도서관',
      요청도서관: '한강도서관', // Supabase 없이도 기본값으로 짧게 바뀐다
      등록번호: 'EM0001',
      자료실: '종합자료실',
      청구기호: '한 813.6-ㄱ123',
      서명: '어떤 책',
      예약전환: true,
    })
    expect(records[1].예약전환).toBe(false)
  })

  it('머리글 이름이 조금 달라도(띄어쓰기·다른 표현) 읽는다', async () => {
    const buf = makeXlsx([
      ['예약자', '수령 도서관', '도서명', '청구 기호'],
      ['박민수', '군자동도서관', '책 제목', '아 300'],
    ])
    const [r] = await parseExcel(buf)
    expect(r).toMatchObject({ 이용자명: '박민수', 요청도서관_원본: '군자동도서관', 서명: '책 제목', 청구기호: '아 300' })
  })

  it('상호대차 양식이 아니면 빈 배열', async () => {
    expect(await parseExcel(makeXlsx([['아무', '내용'], ['1', '2']]))).toEqual([])
  })
})
