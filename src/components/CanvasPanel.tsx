import React, { useEffect, useRef } from 'react'
import { ChevronDown, Download, FolderOpen, LoaderCircle, Lock, RotateCcw, Save, Unlock, ZoomIn, ZoomOut } from 'lucide-react'
import { drawioProtocol } from '../utils/drawioProtocol'
import { useDocumentStore, useUIStore } from '../store'
import { blankDiagram } from '../utils/templates'

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&configure=1&splash=0'

export default function CanvasPanel(): React.JSX.Element {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const {
    iframeReady,
    selectedIds,
    lockedIds,
    setIframeReady,
    setSelectedIds,
    toggleLock,
    setXml,
    loadXml,
    markSaved,
  } = useDocumentStore()
  const { zoom, setZoom } = useUIStore()

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) {
      return
    }

    drawioProtocol.init(iframe)

    const handleInit = (): void => {
      setIframeReady(true)
      const initialXml = blankDiagram()
      void drawioProtocol.load(initialXml).then(() => {
        loadXml(initialXml)
      })
    }

    const handleSave = (xml: string): void => {
      setXml(xml)
    }

    const handleSelect = (ids: string[]): void => {
      setSelectedIds(ids)
    }

    const offInit = drawioProtocol.onInit(handleInit)
    const offSave = drawioProtocol.onSave(handleSave)
    const offSelect = drawioProtocol.onSelect(handleSelect)

    return () => {
      offInit()
      offSave()
      offSelect()
      setIframeReady(false)
      drawioProtocol.destroy()
    }
  }, [loadXml, setIframeReady, setSelectedIds, setXml])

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

  const handleOpenFile = async (): Promise<void> => {
    if (!window.electronAPI) {
      return
    }

    try {
      const result = await window.electronAPI.openFile({
        filters: [
          { name: 'Draw.io files', extensions: ['drawio', 'xml'] },
          { name: 'All files', extensions: ['*'] },
        ],
      })

      if (result.canceled || typeof result.content !== 'string') {
        return
      }

      await drawioProtocol.load(result.content)
      loadXml(result.content)
    } catch (error) {
      console.error('Failed to open file', error)
    }
  }

  const handleSaveFile = async (): Promise<void> => {
    if (!window.electronAPI) {
      return
    }

    try {
      const currentXml = await drawioProtocol.export('xml')
      if (!currentXml.trim()) {
        return
      }

      const result = await window.electronAPI.saveFile({
        content: currentXml,
        defaultPath: 'diagram.drawio',
      })

      if (!result.canceled) {
        markSaved()
      }
    } catch (error) {
      console.error('Failed to save file', error)
    }
  }

  const handleExport = async (format: 'png' | 'svg' | 'xml'): Promise<void> => {
    if (!window.electronAPI) {
      return
    }

    try {
      const exportedContent = await drawioProtocol.export(format)
      if (!exportedContent) {
        return
      }

      const extension = format
      await window.electronAPI.saveFile({
        content: exportedContent,
        defaultPath: `diagram.${extension}`,
      })
    } catch (error) {
      console.error(`Failed to export ${format}`, error)
    }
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
            onClick={() => void handleOpenFile()}
            className="flex items-center gap-1 rounded px-2 py-1.5 text-gray-200 transition hover:bg-gray-700"
            title="打开"
          >
            <FolderOpen size={14} />
            <span className="text-xs">Open</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSaveFile()}
            className="flex items-center gap-1 rounded px-2 py-1.5 text-gray-200 transition hover:bg-gray-700"
            title="保存"
          >
            <Save size={14} />
            <span className="text-xs">Save</span>
          </button>
          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1 rounded px-2 py-1.5 text-gray-200 transition hover:bg-gray-700"
              title="导出"
            >
              <Download size={14} />
              <span className="text-xs">Export</span>
              <ChevronDown size={12} />
            </button>
            <div className="absolute right-0 top-full z-20 mt-1 hidden min-w-28 rounded-md border border-gray-700 bg-gray-850 p-1 shadow-lg group-hover:block">
              <button
                type="button"
                onClick={() => void handleExport('png')}
                className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-200 transition hover:bg-gray-700"
              >
                Export PNG
              </button>
              <button
                type="button"
                onClick={() => void handleExport('svg')}
                className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-200 transition hover:bg-gray-700"
              >
                Export SVG
              </button>
              <button
                type="button"
                onClick={() => void handleExport('xml')}
                className="block w-full rounded px-2 py-1.5 text-left text-xs text-gray-200 transition hover:bg-gray-700"
              >
                Export XML
              </button>
            </div>
          </div>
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
