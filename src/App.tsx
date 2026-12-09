import { useEffect, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, rectSortingStrategy } from '@dnd-kit/sortable'
import { Header } from '@/components/Header'
import { DropZone } from '@/components/DropZone'
import { A4Page } from '@/components/A4Page'
import { LoanCard } from '@/components/LoanCard'
import { ErrorBanner } from '@/components/ErrorBanner'
import { PinDialog } from '@/components/PinDialog'
import { AdminPanel } from '@/components/AdminPanel'
import { FloatingPrintButton } from '@/components/FloatingPrintButton'
import { Toast } from '@/components/Toast'
import { loadLibraries, invalidateCache } from '@/lib/library-utils'
import { useAdminMode } from '@/hooks/useAdminMode'
import { useLoanRecords } from '@/hooks/useLoanRecords'

/** 다음 화면 그리기가 두 번 지난 뒤 실행 — 카드가 나타나는 애니메이션이 보이도록 */
const afterNextPaint = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn))

export default function App() {
  const loans = useLoanRecords()
  const { isAdmin, adminPin, showPinDialog, verifyPin, exitAdmin, closePinDialog } = useAdminMode()

  // A4 페이지 나타나기 애니메이션 상태
  const [visible, setVisible] = useState(false)
  // 드래그 중인 카드 id
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    // 8px 이상 움직여야 드래그 시작 — 클릭(삭제 버튼 등)과 구분
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // 앱 시작 시 도서관 정보를 미리 받아 둔다
  useEffect(() => {
    loadLibraries()
  }, [])

  const handleFile = async (file: File) => {
    setVisible(false)
    if (await loans.loadFile(file)) afterNextPaint(() => setVisible(true))
  }

  const handleReset = () => {
    loans.reset()
    setVisible(false)
  }

  const handlePrint = () => {
    setVisible(true)
    requestAnimationFrame(() => window.print())
  }

  // 관리자가 도서관 정보를 바꾸면 캐시를 비우고 다시 받는다
  const handleAdminUpdate = () => {
    invalidateCache()
    loadLibraries()
  }

  const handleDragStart = (event: DragStartEvent) => setActiveId(String(event.active.id))

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    if (over && active.id !== over.id) loans.moveRecord(String(active.id), String(over.id))
  }

  const activeRecord = activeId ? (loans.records.find((r) => r.id === activeId) ?? null) : null

  return (
    <div style={{ backgroundColor: '#F2F4F6', minHeight: '100vh', fontFamily: 'var(--font-sans)' }}>
      <Header />

      <DropZone
        onFile={handleFile}
        filename={loans.filename}
        recordCount={loans.records.length}
        pageCount={loans.pages.length}
        onReset={handleReset}
        onPrint={handlePrint}
        onRestoreSort={loans.restoreSort}
        canRestoreSort={loans.isEdited}
      />

      {loans.error && <ErrorBanner message={loans.error} />}

      {/* A4 페이지 영역 */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={loans.records.map((r) => r.id)} strategy={rectSortingStrategy}>
          <div
            className="flex flex-col items-center gap-8 pb-20 print:gap-0 print:pb-0 print:bg-white"
            style={{ backgroundColor: '#E5E7EB' }}
          >
            {loans.pages.length === 0 && (
              <div className="no-print text-center py-20">
                <p className="font-semibold text-gray-400" style={{ fontSize: '0.95rem' }}>
                  엑셀 파일을 업로드하면 A4 인쇄 카드가 여기에 표시됩니다.
                </p>
              </div>
            )}
            {loans.pages.map((pageRecords, pi) => (
              <A4Page key={pi} records={pageRecords} visible={visible} onDelete={loans.deleteRecord} />
            ))}
          </div>
        </SortableContext>

        {/* 드래그 중인 카드가 마우스를 부드럽게 따라다니는 오버레이 */}
        <DragOverlay dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
          {activeRecord ? (
            <div style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.28)', cursor: 'grabbing', width: '100%', height: '100%' }}>
              <LoanCard record={activeRecord} overlay />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* 관리자 PIN 입력 (Shift 5번) */}
      {showPinDialog && <PinDialog onVerify={verifyPin} onClose={closePinDialog} />}

      {/* 관리자 화면 */}
      {isAdmin && adminPin && <AdminPanel pin={adminPin} onExit={exitAdmin} onUpdate={handleAdminUpdate} />}

      {/* 스크롤을 내리면 나타나는 인쇄 버튼 */}
      <FloatingPrintButton onPrint={handlePrint} show={loans.records.length > 0} />

      {/* 카드 삭제 실행 취소 */}
      {loans.canUndoDelete && (
        <Toast
          key={loans.deleteCount}
          message="카드를 삭제했습니다."
          type="success"
          actionLabel="실행 취소"
          onAction={loans.undoDelete}
          onClose={loans.dismissUndo}
        />
      )}
    </div>
  )
}
