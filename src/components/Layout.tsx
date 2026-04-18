import React, { useEffect, useRef } from 'react'
import ChatPanel from './ChatPanel'
import CanvasPanel from './CanvasPanel'
import HistoryPanel from './HistoryPanel'
import StructurePanel from './StructurePanel'
import { useChatStore, useDocumentStore, useHistoryStore, useUIStore } from '../store'
import { buildSnapshot } from '../utils/snapshotBuilder'
import { compilePatches } from '../utils/patchCompiler'
import { drawioProtocol } from '../utils/drawioProtocol'

const lastPatchMessageRefState = {
  timestamp: 0,
}

export default function Layout(): React.JSX.Element {
  const { messages } = useChatStore()
  const { iframeReady, lockedIds, selectedIds, setXml, xml } = useDocumentStore()
  const { addVersion, versions } = useHistoryStore()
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

    const currentXml = xml.trim()
    if (currentXml.length === 0) {
      return
    }

    const latestMessage = [...messages]
      .reverse()
      .find((message) => message.role === 'assistant' && message.patches !== undefined)

    if (!latestMessage || latestMessage.timestamp === lastPatchMessageRefState.timestamp) {
      return
    }

    lastPatchMessageRefState.timestamp = latestMessage.timestamp

    const { newXml, results } = compilePatches(
      currentXml,
      latestMessage.patches?.graphPatches ?? [],
      latestMessage.patches?.propertyPatches ?? [],
      latestMessage.patches?.editorCommands ?? [],
    )

    if (results.some((result) => !result.success)) {
      return
    }

    setXml(newXml)

    const snapshot = buildSnapshot({
      xml: newXml,
      selectedIds,
      lockedIds,
      chatHistory: messages.slice(-6).map((message) => ({
        role: message.role,
        content: message.content,
      })),
      recentVersions: versions.slice(-4).map((version) => ({
        id: version.id,
        intent: version.intent,
      })),
    })

    const patches = latestMessage.patches
    if (!patches) return

    addVersion({
      timestamp: latestMessage.timestamp,
      trigger: 'ai',
      intent: latestMessage.content,
      patches,
      snapshot,
    })

    patches.editorCommands.forEach((command) => {
      if (command.cmd === 'fit') {
        drawioProtocol.resetView()
      }
      if (command.cmd === 'zoom') {
        drawioProtocol.zoomIn()
      }
    })
  }, [addVersion, iframeReady, lockedIds, messages, selectedIds, setXml, versions, xml])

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
