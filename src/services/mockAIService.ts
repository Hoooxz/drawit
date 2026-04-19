import type { PatchProposal } from '../types'

interface DiagramNode {
  id: string
  label: string
  x: number
  y: number
  width: number
  height: number
  fillColor: string
  strokeColor: string
}

const colorPairs = [
  ['#dbeafe', '#2563eb'],
  ['#dcfce7', '#16a34a'],
  ['#fee2e2', '#dc2626'],
  ['#fef3c7', '#d97706'],
  ['#ede9fe', '#7c3aed'],
]

const sanitizeId = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `node-${Date.now()}`

const titleCase = (value: string): string =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const extractItems = (prompt: string): string[] => {
  const normalized = prompt
    .replace(/\band\b/gi, ',')
    .replace(/[，、]/g, ',')
    .replace(/\bwith\b/gi, ',')
    .replace(/\binclude\b/gi, ',')

  const splitItems = normalized
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const candidates = splitItems.flatMap((item) => {
    const match = item.match(/(?:diagram|with|of|including)\s+(.+)/i)
    if (match?.[1]) {
      return match[1]
        .split(/\s+/)
        .join(' ')
        .split(/\s{2,}/)
        .map((part) => part.trim())
    }
    return [item]
  })

  const cleaned = candidates
    .map((item) =>
      item
        .replace(/\b(create|build|make|draw|a|an|the|simple|architecture|diagram|flowchart)\b/gi, '')
        .trim(),
    )
    .filter(Boolean)

  const unique = Array.from(new Set(cleaned))
  return unique.length > 0 ? unique : ['Client', 'Service', 'Database']
}

const buildNodes = (labels: string[]): DiagramNode[] =>
  labels.map((label, index) => {
    const [fillColor, strokeColor] = colorPairs[index % colorPairs.length]
    const row = Math.floor(index / 3)
    const column = index % 3

    return {
      id: sanitizeId(label),
      label: titleCase(label),
      x: 80 + column * 260,
      y: 90 + row * 160,
      width: 190,
      height: 72,
      fillColor,
      strokeColor,
    }
  })

export function generateFromPrompt(prompt: string): PatchProposal {
  const labels = extractItems(prompt)
  const nodes = buildNodes(labels)

  const graphPatches = nodes.map((node) => ({
    op: 'add_node' as const,
    target: node.id,
    payload: {
      label: node.label,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
    },
  }))

  const propertyPatches = nodes.map((node) => ({
    target: node.id,
    changes: {
      rounded: 1,
      whiteSpace: 'wrap',
      html: 1,
      fillColor: node.fillColor,
      strokeColor: node.strokeColor,
      fontColor: '#0f172a',
    },
  }))

  const edgePatches = nodes.slice(1).map((node, index) => ({
    op: 'add_edge' as const,
    target: `edge-${nodes[index].id}-${node.id}`,
    payload: {
      source: nodes[index].id,
      target: node.id,
      label: '',
      style: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;',
    },
  }))

  return {
    graphPatches: [...graphPatches, ...edgePatches],
    propertyPatches,
    editorCommands: [{ cmd: 'fit' }],
  }
}
