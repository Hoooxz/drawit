import { useState, useRef, useEffect } from 'react'
import { Send, User, Bot } from 'lucide-react'
import type { ChatMessage } from '../types'

const mockMessages: ChatMessage[] = [
  { role: 'assistant', content: '欢迎使用 DrawIt！我是你的 AI 图解助手。

你可以：
1. 一句话快速出图
2. 上传资料生成图
3. 圈选区域让我局部修改
4. 上传现有图分析/复刻', timestamp: Date.now() },
]

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>(mockMessages)
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg: ChatMessage = { role: 'user', content: input, timestamp: Date.now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    // TODO: AI 响应
    setTimeout(() => {
      const aiMsg: ChatMessage = {
        role: 'assistant',
        content: '我理解了你的需求。请先在右侧画布区创建或上传一张图，我可以帮你分析和修改。',
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, aiMsg])
    }, 600)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-700 font-semibold text-sm">
        💬 对话
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-blue-600' : 'bg-green-600'}`}>
              {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-blue-600/20 text-blue-100' : 'bg-gray-700 text-gray-200'}`}>
              {m.content}
            </div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-gray-700">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="输入指令..."
            className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <button onClick={handleSend} className="bg-blue-600 hover:bg-blue-500 px-3 py-2 rounded">
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
