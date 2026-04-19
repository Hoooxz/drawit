import React, { useEffect, useRef } from 'react'
import ChatPanel from './ChatPanel'
import CanvasPanel from './CanvasPanel'
import HistoryPanel from './HistoryPanel'
import StructurePanel from './StructurePanel'
import { useDocumentStore, useUIStore } from '../store'
import { drawioProtocol } from '../utils/drawioProtocol'

export default function Layout(): React.JSX.Element {
  const { iframeReady, selectedIds, setXml, xml } = useDocumentStore()
  const { rightPanelTab, setRightPanelTab } = useUIStore()
  const lastSyncedXmlRef = useRef('')

  useEffect(() => {
    if (!iframeReady || !xml || lastSyncedXmlRef.current === xml) {
      return
    }

    lastSyncedXmlRef.current = xml
    void drawioProtocol.setXml(xml)
  }, [iframeReady, xml])

  useEffect(() => {
    if (!iframeReady) {
      return
    }

    void drawioProtocol.selectCells(selectedIds)
  }, [iframeReady, selectedIds])

  useEffect(() => {
    if (!iframeReady) {
      return
    }

    drawioProtocol.onSave((nextXml) => {
      setXml(nextXml)
    })
  }, [iframeReady, setXml])

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-gray-100">
      <div className="flex w-80 flex-shrink-0 flex-col border-r border-gray-700 bg-gray-900">
        <ChatPanel />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <CanvasPanel />
      </div>

      <div className="flex w-72 flex-shrink-0 flex-col border-l border-gray-700 bg-gray-850">
        <div className="flex border-b border-gray-700">
          <button
            type="button"
            className={`flex-1 py-2 text-sm font-medium transition ${
              rightPanelTab === 'structure' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
            }`}
            onClick={() => setRightPanelTab('structure')}
          >
            结构
          </button>
          <button
            type="button"
            className={`flex-1 py-2 text-sm font-medium transition ${
              rightPanelTab === 'history' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
            }`}
            onClick={() => setRightPanelTab('history')}
          >
            历史
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          {rightPanelTab === 'structure' ? <StructurePanel /> : <HistoryPanel />}
        </div>
      </div>
    </div>
  )
}
