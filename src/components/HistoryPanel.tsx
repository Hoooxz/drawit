import { Bot, GitCommitHorizontal, RotateCcw, User } from 'lucide-react'
import { useHistoryStore, useUIStore } from '../store'

const formatTimestamp = (timestamp: number): string =>
  new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).format(timestamp)

export default function HistoryPanel(): React.JSX.Element {
  const { versions, rollbackTo } = useHistoryStore()
  const { showDiff, toggleShowDiff } = useUIStore()

  return (
    <div className="flex h-full flex-col p-2">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">版本历史</div>
        <button
          type="button"
          onClick={toggleShowDiff}
          className={`rounded-full px-2 py-1 text-[11px] transition ${
            showDiff ? 'bg-blue-500 text-white' : 'bg-gray-700 text-gray-300 hover:text-white'
          }`}
        >
          Diff
        </button>
      </div>

      <div className="space-y-2 overflow-y-auto">
        {versions.length === 0 && <div className="px-1 text-sm text-gray-500">还没有版本记录。</div>}
        {versions
          .slice()
          .reverse()
          .map((version) => {
            const affectedCount =
              version.patches.graphPatches.length +
              version.patches.propertyPatches.length +
              version.patches.editorCommands.length

            return (
              <div key={version.id} className="rounded-2xl border border-gray-700 bg-gray-800/80 p-3 text-sm">
                <div className="flex items-center gap-2 text-gray-200">
                  <GitCommitHorizontal size={14} className="text-blue-300" />
                  <span className="font-mono text-blue-200">{version.id}</span>
                  <span className="ml-auto">
                    {version.trigger === 'ai' ? (
                      <Bot size={14} className="text-emerald-300" />
                    ) : (
                      <User size={14} className="text-amber-300" />
                    )}
                  </span>
                </div>
                <div className="mt-2 text-gray-100">{version.intent}</div>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                  <span>{formatTimestamp(version.timestamp)}</span>
                  <span>{affectedCount} affected</span>
                </div>
                <button
                  type="button"
                  onClick={() => rollbackTo(version.id)}
                  className="mt-3 flex items-center gap-1 text-xs text-gray-300 transition hover:text-white"
                >
                  <RotateCcw size={12} />
                  回滚到此版本
                </button>
              </div>
            )
          })}
      </div>
    </div>
  )
}
