import React, { useEffect, useRef } from 'react'
import { LoaderCircle, Lock, RotateCcw, Unlock, ZoomIn, ZoomOut } from 'lucide-react'
import { drawioProtocol } from '../utils/drawioProtocol'
import { useDocumentStore, useUIStore } from '../store'

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&configure=1&splash=0'

const EMPTY_DIAGRAM_XML = `<mxGraphModel dx="1426" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1600" pageHeight="1200" math="0" shadow="0"><root><mxCell id="0" /><mxCell id="1" parent="0" /></root></mxGraphModel>`

export default function CanvasPanel(): React.JSX.Element {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const { iframeReady, selectedIds, lockedIds, setIframeReady, setSelectedIds, toggleLock, setXml } = useDocumentStore()
  const { zoom, setZoom } = useUIStore()

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) {
      return
    }

    drawioProtocol.init(iframe)

    const handleInit = (): void => {
      setIframeReady(true)
      void drawioProtocol.load(EMPTY_DIAGRAM_XML).then(() => {
        setXml(EMPTY_DIAGRAM_XML)
      })
    }

    const handleSave = (xml: string): void => {
      setXml(xml)
    }

    const handleSelect = (ids: string[]): void => {
      setSelectedIds(ids)
    }

    drawioProtocol.onInit(handleInit)
    drawioProtocol.onSave(handleSave)
    drawioProtocol.onSelect(handleSelect)
  }, [setIframeReady, setSelectedIds, setXml])

  const selectedLocked = selectedIds.every((id) => lockedIds.includes(id))

  const handleToggleLock = (): void => {
    if (selectedIds.length === 0) {
      return
    }

    if (selectedLocked) {
      selectedIds.forEach((id) => {
        if (lockedIds.includes(id)) {
          toggleLock(id)
        }
      })
      void drawioProtocol.unlockCells(selectedIds)
      return
    }

    selectedIds.forEach((id) => {
      if (!lockedIds.includes(id)) {
        toggleLock(id)
      }
    })
    void drawioProtocol.lockCells(selectedIds)
  }

  const handleZoomIn = (): void => {
    drawioProtocol.zoomIn()
    setZoom(Number((zoom + 0.1).toFixed(1)))
  }

  const handleZoomOut = (): void => {
    drawioProtocol.zoomOut()
    setZoom(Number(Math.max(0.1, zoom - 0.1).toFixed(1)))
  }

  const handleResetView = (): void => {
    drawioProtocol.resetView()
    setZoom(1)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-11 items-center justify-between border-b border-gray-700 bg-gray-800 px-3">
        <div className="text-xs text-gray-400">
          画布
          <span className="ml-2 rounded-full bg-gray-700 px-2 py-0.5 text-[11px] text-gray-300">
            {iframeReady ? `Ready · ${Math.round(zoom * 100)}%` : 'Connecting'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomIn}
            className="rounded p-1.5 text-gray-200 transition hover:bg-gray-700"
            title="放大"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="rounded p-1.5 text-gray-200 transition hover:bg-gray-700"
            title="缩小"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="rounded p-1.5 text-gray-200 transition hover:bg-gray-700"
            title="重置视图"
          >
            <RotateCcw size={14} />
          </button>
          <div className="mx-1 h-4 w-px bg-gray-600" />
          <button
            type="button"
            onClick={handleToggleLock}
            disabled={selectedIds.length === 0}
            className={`rounded p-1.5 transition ${
              selectedIds.length === 0
                ? 'cursor-not-allowed text-gray-500'
                : selectedLocked
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'text-gray-200 hover:bg-gray-700'
            }`}
            title={selectedLocked ? '解锁选中内容' : '锁定选中内容'}
          >
            {selectedLocked ? <Unlock size={14} /> : <Lock size={14} />}
          </button>
        </div>
      </div>
      <div className="relative flex-1 bg-gray-950">
        {!iframeReady && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-950/90">
            <div className="flex items-center gap-2 rounded-full border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-gray-300">
              <LoaderCircle size={16} className="animate-spin" />
              正在连接 draw.io
            </div>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={DRAWIO_URL}
          className="h-full w-full border-0"
          allow="fullscreen"
          title="Draw.io Canvas"
        />
      </div>
    </div>
  )
}
