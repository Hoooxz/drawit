/// <reference types="vite/client" />

import type { PatchProposal } from '../types'
import { generateFromPrompt } from './mockAIService'

export interface AIService {
  generateDiagram(
    prompt: string,
    mode: 'quick' | 'expert' | 'review',
    context?: string,
  ): Promise<{
    content: string
    patches?: PatchProposal
  }>
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>
    }
  }>
}

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'
const MODEL = 'gpt-4o-mini'
const EXPERT_CONFIRMATION_TOKEN = 'EXPERT_CONFIRMED'

const systemPrompt = `你是 DrawIt 的 diagram copilot。
你的职责：
1. 理解用户的图表意图，并结合上下文中的当前 XML、选中节点、锁定节点生成方案。
2. 输出自然语言说明 content，以及可执行的 patches。
3. patches 必须符合 PatchProposal 格式：graphPatches、propertyPatches、editorCommands。
4. graphPatches 仅可使用 add_node、remove_node、update_node、add_edge、remove_edge、update_edge、add_group、update_group。
5. 图结构基于 draw.io 的 mxGraphModel XML；新增节点和连线时要给出完整坐标、尺寸、source、target、label、style 等必要信息。
6. 必须尊重 locked 节点：不要修改或删除锁定节点，也不要把连线重新挂到锁定节点上，除非上下文明确允许。
7. quick 模式：直接给出可应用 patches。
8. expert 模式：
   - 如果上下文里没有 ${EXPERT_CONFIRMATION_TOKEN}，只输出结构分析、澄清问题、实施计划，不要输出 patches。
   - 如果上下文里包含 ${EXPERT_CONFIRMATION_TOKEN}，再输出最终 patches。
9. 响应必须是 JSON 对象，形如 {"content":"...","patches":{"graphPatches":[],"propertyPatches":[],"editorCommands":[]}}。
10. 如果当前阶段不应生成补丁，则省略 patches 字段。`

const extractContent = (payload: ChatCompletionResponse): string => {
  const content = payload.choices?.[0]?.message?.content
  if (typeof content === 'string') {
    return content
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => item.text ?? '')
      .join('')
      .trim()
  }

  return ''
}

const extractJsonObject = (value: string): string => {
  const fencedMatch = value.match(/```(?:json)?\s*([\s\S]+?)```/i)
  const candidate = fencedMatch?.[1] ?? value
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model response did not contain a JSON object')
  }

  return candidate.slice(start, end + 1)
}

const isExpertConfirmed = (context?: string): boolean =>
  typeof context === 'string' && context.includes(EXPERT_CONFIRMATION_TOKEN)

const buildMockResponse = (
  prompt: string,
  mode: 'quick' | 'expert' | 'review',
  context?: string,
): { content: string; patches?: PatchProposal } => {
  if (mode === 'expert' && !isExpertConfirmed(context)) {
    return {
      content: [
        '结构分析：我会先把你的需求拆成核心节点、连接关系和版式。',
        `识别到的重点：${prompt}`,
        '建议确认：1. 是否保留当前锁定节点不变 2. 是否需要按从左到右布局 3. 是否需要补充外部用户或监控组件。',
        '回复“确认生成”后，我再输出可应用补丁。',
      ].join('\n'),
    }
  }

  const patches = generateFromPrompt(prompt)
  return {
    content:
      mode === 'expert'
        ? '已根据确认结果生成专家模式补丁。'
        : '已生成可直接应用的图表补丁。',
    patches,
  }
}

const getApiKey = async (): Promise<string | null> => {
  const fromVite = import.meta.env.VITE_OPENAI_API_KEY
  if (typeof fromVite === 'string' && fromVite.trim()) {
    return fromVite.trim()
  }

  if (typeof window.electronAPI?.getConfig === 'function') {
    const config = await window.electronAPI.getConfig()
    if (typeof config.openAIApiKey === 'string' && config.openAIApiKey.trim()) {
      return config.openAIApiKey.trim()
    }
  }

  return null
}

class OpenAIAIService implements AIService {
  public async  generateDiagram(
    prompt: string,
    mode: 'quick' | 'expert' | 'review',
    context?: string,
  ): Promise<{ content: string; patches?: PatchProposal }>{
    const apiKey = await getApiKey()
    if (!apiKey) {
      return buildMockResponse(prompt, mode, context)
    }

    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              `Mode: ${mode}`,
              `Prompt: ${prompt}`,
              context ? `Context:\n${context}` : 'Context: none',
            ].join('\n\n'),
          },
        ],
      }),
    })

    if (!response.ok) {
      return buildMockResponse(prompt, mode, context)
    }

    const payload = (await response.json()) as ChatCompletionResponse
    const rawContent = extractContent(payload)
    const parsed = JSON.parse(extractJsonObject(rawContent)) as {
      content?: string
      patches?: PatchProposal
    }

    if (typeof parsed.content !== 'string' || parsed.content.trim().length === 0) {
      return buildMockResponse(prompt, mode, context)
    }

    return {
      content: parsed.content,
      patches: parsed.patches,
    }
  }
}

export const aiService: AIService = new OpenAIAIService()
export { EXPERT_CONFIRMATION_TOKEN }
