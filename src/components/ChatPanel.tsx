import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, User, Bot, Paperclip, Loader2, Zap, Brain, Eye, Check, X } from 'lucide-react'
import { useChatStore, useDocumentStore, useHistoryStore } from '../store'
import { aiService, EXPERT_CONFIRMATION_TOKEN } from '../services/aiService'
import { compilePatches } from '../utils/patchCompiler'
import { buildSnapshot } from '../utils/snapshotBuilder'
import type { ChatMessage, PatchProposal } from '../types'
import { architectureTemplate, blankDiagram, flowchartTemplate } from '../utils/templates'

let messageIdCounter = 0
const genId = () => `msg-${++messageIdCounter}`

function formatPatchPreview(patches: PatchProposal): string[] {
  const lines: string[] = []
  const gCount = patches.graphPatches.length
  const pCount = patches.propertyPatches.length
  const eCount = patches.editorCommands.length
  if (gCount > 0) lines.push(`图结构: ${gCount} 项操作`)
  if (pCount > 0) lines.push(`属性: ${pCount} 项修改`)
  if (eCount > 0) lines.push(`编辑器: ${eCount} 项命令`)
  return lines.length > 0 ? lines : ['无具体变更']
}

export default function ChatPanel(): React.JSX.Element {
  const { messages, mode, isLoading, addMessage, setMode, setLoading, updateMessage } = useChatStore()
  const { xml, selectedIds, lockedIds, setXml, loadXml } = useDocumentStore()
  const { versions, addVersion } = useHistoryStore()
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const handleApplyPatches = useCallback((message: ChatMessage) => {
    if (!message.patches || message.status === 'applied') return

    const baseXml = xml || blankDiagram()
    const { newXml, results } = compilePatches(
      baseXml,
      message.patches.graphPatches,
      message.patches.propertyPatches,
      message.patches.editorCommands,
    )
    if (results.some((r) => !r.success)) {
      addMessage({
        id: genId(),
        role: 'system',
        content: `补丁应用失败: ${results.filter((r) => !r.success).map((r) => r.error).join('; ')}`,
        timestamp: Date.now(),
      })
      return
    }

    setXml(newXml)
    updateMessage(message.id, { status: 'applied' })
    addVersion({
      timestamp: Date.now(),
      trigger: 'ai',
      intent: message.content,
      patches: message.patches,
      snapshot: newXml,
    })
    addMessage({
      id: genId(),
      role: 'system',
      content: '补丁已应用。',
      timestamp: Date.now(),
    })
  }, [addMessage, addVersion, setXml, updateMessage, xml])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return
    const userMsg: ChatMessage = {
      id: genId(),
      role: 'user',
      content: input.trim(),
      timestamp: Date.now(),
    }
    addMessage(userMsg)
    setInput('')
    setLoading(true)

    // Check for template shortcuts
    const lower = userMsg.content.toLowerCase()
    if (lower.includes('architecture') || lower.includes('架构')) {
      const template = architectureTemplate()
      loadXml(template)
      addMessage({
        id: genId(),
        role: 'assistant',
        content: '已加载架构图模板。',
        timestamp: Date.now(),
      })
      setLoading(false)
      return
    }
    if (lower.includes('flowchart') || lower.includes('流程')) {
      const template = flowchartTemplate()
      loadXml(template)
      addMessage({
        id: genId(),
        role: 'assistant',
        content: '已加载流程图模板。',
        timestamp: Date.now(),
      })
      setLoading(false)
      return
    }

    try {
      const context = buildSnapshot({
        xml: xml || blankDiagram(),
        selectedIds,
        lockedIds,
        chatHistory: [...messages, userMsg].slice(-5).map((m) => ({ role: m.role, content: m.content })),
        recentVersions: versions.slice(-5).map((version) => ({ id: version.id, intent: version.intent })),
      })

      const isExpertConfirm = mode === 'expert' && userMsg.content.includes('确认')
      const response = await aiService.generateDiagram(
        userMsg.content,
        mode,
        isExpertConfirm ? `${context}
${EXPERT_CONFIRMATION_TOKEN}` : context,
      )

      const aiMsg: ChatMessage = {
        id: genId(),
        role: 'assistant',
        content: response.content,
        timestamp: Date.now(),
        patches: response.patches,
        previewLines: response.patches ? formatPatchPreview(response.patches) : undefined,
        status: mode === 'review' && response.patches ? 'pending' : undefined,
      }
      addMessage(aiMsg)

      if (mode === 'quick' && response.patches) {
        handleApplyPatches(aiMsg)
      }
    } catch (error) {
      addMessage({
        id: genId(),
        role: 'system',
        content: `请求失败: ${String(error)}`,
        timestamp: Date.now(),
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async () => {
    if (!window.electronAPI) {
      addMessage({
        id: genId(),
        role: 'system',
        content: '文件上传需要 Electron 环境。',
        timestamp: Date.now(),
      })
      return
    }
    try {
      const result = await window.electronAPI.openFile()
      if (result.canceled || !result.content) return
      if (result.filePath?.endsWith('.drawio') || result.filePath?.endsWith('.xml')) {
        loadXml(result.content)
        addMessage({
          id: genId(),
          role: 'system',
          content: `已加载图表: ${result.filePath}`,
          timestamp: Date.now(),
        })
      } else {
        addMessage({
          id: genId(),
          role: 'user',
          content: `[文件: ${result.filePath}]\n${result.content.slice(0, 2000)}`,
          timestamp: Date.now(),
        })
      }
    } catch (error) {
      addMessage({
        id: genId(),
        role: 'system',
        content: `文件读取失败: ${String(error)}`,
        timestamp: Date.now(),
      })
    }
  }

  const modeConfig = {
    quick: { label: '快速', icon: Zap, color: 'text-yellow-400' },
    expert: { label: '专家', icon: Brain, color: 'text-purple-400' },
    review: { label: '审阅', icon: Eye, color: 'text-cyan-400' },
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-gray-700">
        <div className="flex gap-1 mb-1">
          {(Object.keys(modeConfig) as Array<keyof typeof modeConfig>).map((m) => {
            const config = modeConfig[m]
            const Icon = config.icon
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition ${
                  mode === m ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <Icon size={12} className={mode === m ? config.color : ''} />
                {config.label}
              </button>
            )
          })}
        </div>
        <div className="text-xs text-gray-500">
          {mode === 'quick' && '一句话快速生成，自动应用'}
          {mode === 'expert' && '先分析结构，确认后生成'}
          {mode === 'review' && '每步变更需要你的确认'}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
              m.role === 'user' ? 'bg-blue-600' : m.role === 'system' ? 'bg-gray-600' : 'bg-green-600'
            }`}>
              {m.role === 'user' ? <User size={14} /> : m.role === 'system' ? <Loader2 size={14} /> : <Bot size={14} />}
            </div>
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
              m.role === 'user' ? 'bg-blue-600/20 text-blue-100' :
              m.role === 'system' ? 'bg-amber-600/10 text-amber-200' :
              'bg-gray-700 text-gray-200'
            }`}>
              {m.content}
              {m.previewLines && m.previewLines.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-600/50 space-y-1">
                  {m.previewLines.map((line, i) => (
                    <div key={i} className="text-xs text-gray-400">{line}</div>
                  ))}
                </div>
              )}
              {m.status === 'pending' && m.patches && (
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyPatches(m)}
                    className="flex items-center gap-1 px-2 py-1 bg-green-600/20 text-green-300 rounded text-xs hover:bg-green-600/30"
                  >
                    <Check size={12} /> 应用
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateMessage(m.id, { status: 'ignored' })
                      addMessage({ id: genId(), role: 'system', content: '已忽略此补丁。', timestamp: Date.now() })
                    }}
                    className="flex items-center gap-1 px-2 py-1 bg-gray-600/20 text-gray-300 rounded text-xs hover:bg-gray-600/30"
                  >
                    <X size={12} /> 忽略
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0">
              <Bot size={14} />
            </div>
            <div className="bg-gray-700 rounded-lg px-3 py-2 text-sm text-gray-400 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> AI 思考中...
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-gray-700">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleFileUpload}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition"
            title="上传文件"
          >
            <Paperclip size={16} />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={
              mode === 'quick' ? '输入指令，例如: 创建架构图...' :
              mode === 'expert' ? '描述需求，AI 先分析...' :
              '输入指令，AI 展示变更后确认...'
            }
            className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-100 placeholder-gray-500"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 px-3 py-2 rounded transition"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
