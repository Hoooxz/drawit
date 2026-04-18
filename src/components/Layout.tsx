import { useState } from 'react'
import ChatPanel from './ChatPanel'
import CanvasPanel from './CanvasPanel'
import StructurePanel from './StructurePanel'
import HistoryPanel from './HistoryPanel'

export default function Layout() {
  const [activeRightTab, setActiveRightTab] = useState<'structure' | 'history'>('structure')

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-gray-100">
      {/* Left: Chat */}
      <div className="w-80 flex-shrink-0 border-r border-gray-700 flex flex-col">
        <ChatPanel />
      </div>

      {/* Center: Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        <CanvasPanel />
      </div>

      {/* Right: Structure / History */}
      <div className="w-72 flex-shrink-0 border-l border-gray-700 flex flex-col bg-gray-800">
        <div className="flex border-b border-gray-700">
          <button
            className={`flex-1 py-2 text-sm font-medium ${activeRightTab === 'structure' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
            onClick={() => setActiveRightTab('structure')}
          >
            结构
          </button>
          <button
            className={`flex-1 py-2 text-sm font-medium ${activeRightTab === 'history' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
            onClick={() => setActiveRightTab('history')}
          >
            历史
          </button>
        </div>
        <div className="flex-1 overflow-auto">
          {activeRightTab === 'structure' ? <StructurePanel /> : <HistoryPanel />}
        </div>
      </div>
    </div>
  )
}
