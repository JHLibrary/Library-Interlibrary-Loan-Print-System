import { useRef, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { parseExcel } from '@/lib/excel-parser'
import { sortByCallNumber } from '@/lib/call-number-sort'
import { loadLibraries } from '@/lib/library-utils'
import { CARDS_PER_PAGE } from '@/lib/layout'
import type { LoanRecord } from '@/types/loan'

const ERROR_NOT_EXCEL = '올바른 엑셀 파일(.xlsx, .xls)을 업로드해 주세요.'
const ERROR_NO_DATA = "데이터를 찾을 수 없습니다. '이용자명'과 '서명' 컬럼이 포함된 상호대차 양식인지 확인해 주세요."
const ERROR_READ_FAILED = '파일을 읽는 중 오류가 발생했습니다. 파일이 손상되지 않았는지 확인해 주세요.'

/**
 * 업로드한 상호대차 목록(카드) 상태를 관리한다.
 * - 엑셀 읽기 → 청구기호 순 정렬
 * - 카드 삭제와 실행 취소
 * - 드래그로 순서 바꾸기, 청구기호 순으로 되돌리기
 */
export function useLoanRecords() {
  // 원본(청구기호 정렬) — "정렬 초기화" 때 되돌릴 기준
  const [sortedRecords, setSortedRecords] = useState<LoanRecord[]>([])
  // 화면·인쇄에 실제로 쓰는 순서 (삭제·드래그가 반영됨)
  const [records, setRecords] = useState<LoanRecord[]>([])
  const [filename, setFilename] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // 실행 취소용: 마지막으로 지운 카드와 원래 위치
  const deletedRef = useRef<{ record: LoanRecord; index: number } | null>(null)
  const [canUndoDelete, setCanUndoDelete] = useState(false)
  // 삭제할 때마다 1씩 올라감 — 실행 취소 알림을 새로 띄우는(시간을 다시 세는) 데 쓴다
  const [deleteCount, setDeleteCount] = useState(0)

  const clearUndo = () => {
    deletedRef.current = null
    setCanUndoDelete(false)
  }

  /** 엑셀 파일을 읽어 카드 목록을 만든다. 성공하면 true */
  const loadFile = async (file: File): Promise<boolean> => {
    setError(null)
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setError(ERROR_NOT_EXCEL)
      return false
    }
    try {
      // 표시명·색상이 최신이 되도록 파싱 전에 도서관 정보를 먼저 받아 둔다
      await loadLibraries()
      const parsed = await parseExcel(await file.arrayBuffer())
      if (parsed.length === 0) {
        setError(ERROR_NO_DATA)
        return false
      }
      const sorted = sortByCallNumber(parsed)
      setSortedRecords(sorted)
      setRecords(sorted)
      setFilename(file.name)
      return true
    } catch {
      setError(ERROR_READ_FAILED)
      return false
    }
  }

  const reset = () => {
    setSortedRecords([])
    setRecords([])
    setFilename(null)
    setError(null)
    clearUndo()
  }

  const restoreSort = () => {
    setRecords(sortedRecords)
    clearUndo()
  }

  const deleteRecord = (id: string) => {
    setRecords((prev) => {
      const index = prev.findIndex((r) => r.id === id)
      if (index === -1) return prev
      deletedRef.current = { record: prev[index], index }
      return prev.filter((r) => r.id !== id)
    })
    setCanUndoDelete(true)
    setDeleteCount((n) => n + 1)
  }

  const undoDelete = () => {
    const deleted = deletedRef.current
    if (!deleted) return
    setRecords((prev) => {
      const next = [...prev]
      next.splice(Math.min(deleted.index, next.length), 0, deleted.record)
      return next
    })
    clearUndo()
  }

  /** 카드 끼워넣기 — 페이지를 넘나들어도 전체 목록 기준으로 옮긴다 */
  const moveRecord = (fromId: string, toId: string) => {
    setRecords((prev) => {
      const from = prev.findIndex((r) => r.id === fromId)
      const to = prev.findIndex((r) => r.id === toId)
      if (from === -1 || to === -1) return prev
      return arrayMove(prev, from, to)
    })
  }

  // A4 한 장에 CARDS_PER_PAGE장씩 나눈다
  const pages: LoanRecord[][] = []
  for (let i = 0; i < records.length; i += CARDS_PER_PAGE) {
    pages.push(records.slice(i, i + CARDS_PER_PAGE))
  }

  // 순서가 원본과 다르거나 지운 카드가 있으면 "편집됨"
  const isEdited =
    records.length !== sortedRecords.length || records.some((r, i) => r.id !== sortedRecords[i]?.id)

  return {
    records,
    pages,
    filename,
    error,
    isEdited,
    canUndoDelete,
    deleteCount,
    loadFile,
    reset,
    restoreSort,
    deleteRecord,
    undoDelete,
    moveRecord,
    dismissUndo: () => setCanUndoDelete(false),
  }
}
