import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { ChatMessage } from '../types'

export type ChatMode = 'quick' | 'expert' | 'review'

export interface ChatState {
  messages: ChatMessage[]
  mode: ChatMode
  isLoading: boolean
}

export interface ChatActions {
  addMessage: (message: ChatMessage) => void
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void
  setMode: (mode: ChatMode) => void
  setLoading: (isLoading: boolean) => void
  clearMessages: () => void
}

export type ChatStore = ChatState & ChatActions

const initialMessages: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    content:
      '欢迎使用 DrawIt。\n\n你可以描述图结构、选中局部修改，或让 AI 直接补充节点与连线。',
    timestamp: Date.now(),
  },
]

export const useChatStore = create<ChatStore>()(
  devtools(
    (set) => ({
      messages: initialMessages,
      mode: 'quick',
      isLoading: false,
      addMessage: (message: ChatMessage) => {
        set(
          (state) => ({ messages: [...state.messages, message] }),
          false,
          'chat/addMessage',
        )
      },
      updateMessage: (id: string, updates: Partial<ChatMessage>) => {
        set(
          (state) => ({
            messages: state.messages.map((message) =>
              message.id === id ? { ...message, ...updates } : message,
            ),
          }),
          false,
          'chat/updateMessage',
        )
      },
      setMode: (mode: ChatMode) => {
        set({ mode }, false, 'chat/setMode')
      },
      setLoading: (isLoading: boolean) => {
        set({ isLoading }, false, 'chat/setLoading')
      },
      clearMessages: () => {
        set({ messages: initialMessages }, false, 'chat/clearMessages')
      },
    }),
    { name: 'chat-store' },
  ),
)
