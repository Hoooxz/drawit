import React, { useEffect, useRef, useState } from 'react'
import { Bot, Paperclip, Send, User } from 'lucide-react'
import { useChatStore } from '../store'
import type { ChatMode } from '../store'
import type { ChatMessage, PatchProposal } from '../types'

const modes: Array<{ key: ChatMode; label: string }> = [
  { key: 'quick', label: '快速' },
  { key: 'expert', label: '专家' },
  { key: 'review', label: '审阅' },
]

const buildPatchBadges = (patches: PatchProposal): string[] => {
  const badges: string[] = []
  if (patches.graphPatches.length > 0) {
    badges.push(`graph ${patches.graphPatches.length}`)
  }
  if (patches.propertyPatches.length > 0) {
    badges.push(`property ${patches.propertyPatches.length}`)
  }
  if (patches.editorCommands.length > 0) {
    badges.push(`command ${patches.editorCommands.length}`)
  }
  return badges
}

const buildMockAssistantMessage = (input: string, mode: ChatMode): ChatMessage => {
  const trimmed = input.trim()
  const id = `node-${Date.now()}`
  const patches: PatchProposal = {
    graphPatches: [
      {
        op: 'add_node',
        target: id,
        payload: {
          label: trimmed.slice(0, 28) || 'New Node',
          x: 120,
          y: 120,
          width: mode === 'quick' ? 180 : 220,
          height: 72,
        },
      },
    ],
    propertyPatches: [
      {
        target: id,
        changes: {
          fillColor: mode === 'review' ? '#7f1d1d' : mode === 'expert' ? '#1d4ed8' : '#0f766e',
          strokeColor: '#e5e7eb',
          fontColor: '#f9fafb',
          rounded: 1,
        },
      },
    ],
    editorCommands: [{ cmd: 'fit' }],
  }

  return {
    role: 'assistant',
    content: `已根据“${trimmed}”生成一组补丁，当前模式为 ${mode}。`,
    timestamp: Date.now(),
    patches,
  }
}

export default function ChatPanel(): React.JSX.Element {
  const { messages, mode, isLoading, addMessage, setMode, setLoading } = useChatStore()
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, isLoading])

  const handleSend = (): void => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) {
      return
    }

    addMessage({
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    })
    setInput('')
    setLoading(true)

    window.setTimeout(() => {
      addMessage(buildMockAssistantMessage(trimmed, mode))
      setLoading(false)
    }, 500)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-gray-700 px-4 py-3">
        <div className="text-sm font-semibold text-gray-100">对话</div>
        <div className="mt-3 flex gap-2">
          {modes.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                mode === item.key
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((message) => {
          const badges = message.patches ? buildPatchBadges(message.patches) : []

          return (
            <div
              key={`${message.role}-${message.timestamp}`}
              className={`flex gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                  message.role === 'user' ? 'bg-blue-500/30 text-blue-100' : 'bg-emerald-500/20 text-emerald-200'
                }`}
              >
                {message.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div
                className={`max-w-[82%] rounded-2xl px-3 py-2 text-sm ${
                  message.role === 'user'
                    ? 'bg-blue-500/15 text-blue-50'
                    : 'border border-gray-700 bg-gray-800 text-gray-100'
                }`}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>
                {badges.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded-full border border-gray-600 bg-gray-900 px-2 py-0.5 text-[11px] text-gray-300"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}

        {isLoading && (
          <div className="rounded-2xl border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-400">
            正在生成补丁…
          </div>
        )}
      </div>

      <div className="border-t border-gray-700 p-3">
        <div className="flex items-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-gray-700 bg-gray-800 p-2 text-gray-400 transition hover:text-white"
            title="上传文件（占位）"
          >
            <Paperclip size={16} />
          </button>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                handleSend()
              }
            }}
            rows={3}
            placeholder="描述要生成或修改的内容…"
            className="min-h-[76px] flex-1 resize-none rounded-xl border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={isLoading || input.trim().length === 0}
            className={`rounded-xl px-3 py-3 transition ${
              isLoading || input.trim().length === 0
                ? 'cursor-not-allowed bg-gray-700 text-gray-500'
                : 'bg-blue-500 text-white hover:bg-blue-400'
            }`}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
