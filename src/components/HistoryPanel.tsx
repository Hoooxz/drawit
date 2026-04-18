import { useState } from 'react'
import { GitCommit, User, Bot, RotateCcw } from 'lucide-react'
import type { VersionRecord } from '../types'

const mockVersions: VersionRecord[] = [
  {
    id: 'v3',
    timestamp: Date.now() - 300000,
    trigger: 'ai',
    intent: '添加缓存层节点',
    patches: { graphPatches: [], propertyPatches: [], editorCommands: [] },
    snapshot: '',
  },
  {
    id: 'v2',
    timestamp: Date.now() - 900000,
    trigger: 'user',
    intent: '手动调整节点位置',
    patches: { graphPatches: [], propertyPatches: [], editorCommands: [] },
    snapshot: '',
  },
  {
    id: 'v1',
    timestamp: Date.now() - 3600000,
    trigger: 'ai',
    intent: '初始生成架构图',
    patches: { graphPatches: [], propertyPatches: [], editorCommands: [] },
    snapshot: '',
  },
]

function timeAgo(ts: number) {
  const min = Math.floor((Date.now() - ts) / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min}分钟前`
  return `${Math.floor(min / 60)}小时前`
}

export default function HistoryPanel() {
  const [versions] = useState<VersionRecord[]>(mockVersions)

  return (
    <div className="p-2">
      <div className="text-xs font-semibold text-gray-400 mb-2 px-1">版本历史</div>
      <div className="space-y-2">
        {versions.map((v, i) => (
          <div key={v.id} className="bg-gray-700/40 rounded p-2 text-xs">
            <div className="flex items-center gap-1.5 mb-1">
              <GitCommit size={12} className="text-blue-400" />
              <span className="font-mono text-blue-300">{v.id}</span>
              {v.trigger === 'ai' ? <Bot size={12} className="text-green-400 ml-auto" /> : <User size={12} className="text-amber-400 ml-auto" />}
            </div>
            <div className="text-gray-300 mb-1">{v.intent}</div>
            <div className="flex items-center justify-between text-gray-500">
              <span>{timeAgo(v.timestamp)}</span>
              <button className="hover:text-white flex items-center gap-0.5">
                <RotateCcw size={10} /> 回滚
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
