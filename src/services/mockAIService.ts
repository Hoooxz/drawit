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
  shape?: string
  extraStyle?: string
}

type DiagramKind = 'architecture' | 'flowchart' | 'database' | 'microservices' | 'generic'

interface DiagramBlueprint {
  kind: DiagramKind
  labels: string[]
  edges: Array<{ source: string; target: string; label?: string }>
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
    .replace(/^-+|-+$/g, '') || 'node'

const titleCase = (value: string): string =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const baseNodeStyle =
  'rounded=1;whiteSpace=wrap;html=1;shadow=0;strokeWidth=2;fontSize=14;spacing=8;'

const edgeStyle = 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;'

const stopWords = /\b(create|build|make|draw|generate|design|show|a|an|the|simple|diagram|for|of|using)\b/gi

const normalizeToken = (value: string): string =>
  value
    .replace(stopWords, '')
    .replace(/\s+/g, ' ')
    .trim()

const uniqueLabels = (labels: string[]): string[] =>
  Array.from(
    new Set(
      labels
        .map((label) => normalizeToken(label))
        .filter(Boolean)
        .map((label) => titleCase(label)),
    ),
  )

const extractList = (prompt: string): string[] => {
  const normalized = prompt
    .replace(/[，、]/g, ',')
    .replace(/\band\b/gi, ',')
    .replace(/\bwith\b/gi, ',')
    .replace(/\binclude(?:s|d)?\b/gi, ',')
    .replace(/\bconsists? of\b/gi, ',')

  const directList = normalized
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const extracted = directList.flatMap((item) => {
    const match = item.match(/(?:for|of|showing|containing|containing the)\s+(.+)/i)
    return match?.[1] ? [match[1].trim()] : [item]
  })

  const labels = uniqueLabels(extracted)
  return labels.length > 0 ? labels : ['Client', 'API', 'Database']
}

const detectKind = (prompt: string): DiagramKind => {
  const lower = prompt.toLowerCase()
  if (/\bmicroservices?\b/.test(lower)) {
    return 'microservices'
  }
  if (/\bdatabase|erd|schema|table\b/.test(lower)) {
    return 'database'
  }
  if (/\bflowchart|workflow|decision|process\b/.test(lower)) {
    return 'flowchart'
  }
  if (/\barchitecture|system design|infra|deployment\b/.test(lower)) {
    return 'architecture'
  }
  return 'generic'
}

const ensureUniqueNodeIds = (labels: string[]): Array<{ id: string; label: string }> => {
  const counts = new Map<string, number>()

  return labels.map((label) => {
    const baseId = sanitizeId(label)
    const nextCount = (counts.get(baseId) ?? 0) + 1
    counts.set(baseId, nextCount)

    return {
      id: nextCount === 1 ? baseId : `${baseId}-${nextCount}`,
      label,
    }
  })
}

const buildNodes = (labels: string[], kind: DiagramKind): DiagramNode[] =>
  ensureUniqueNodeIds(labels).map(({ id, label }, index) => {
    const [fillColor, strokeColor] = colorPairs[index % colorPairs.length]
    const row = Math.floor(index / 3)
    const column = index % 3
    const isDecision = kind === 'flowchart' && /decision|approve|valid|check|review|condition|是否|审批/i.test(label)
    const isTerminator = kind === 'flowchart' && /start|end|begin|finish|结束|开始/i.test(label)

    return {
      id,
      label: titleCase(label),
      x: 80 + column * 260,
      y: 90 + row * 160,
      width: 190,
      height: 72,
      fillColor,
      strokeColor,
      shape:
        kind === 'database'
          ? 'shape=partialRectangle;top=0;bottom=0;'
          : isDecision
            ? 'rhombus;'
            : isTerminator
              ? 'ellipse;'
              : undefined,
      extraStyle: kind === 'database' ? 'whiteSpace=wrap;html=1;' : undefined,
    }
  })

const buildBlueprint = (prompt: string): DiagramBlueprint => {
  const kind = detectKind(prompt)

  if (kind === 'microservices') {
    const labels = [
      'API Gateway',
      'Auth Service',
      'User Service',
      'Order Service',
      'Notification Service',
      'Shared Database',
    ]

    return {
      kind,
      labels,
      edges: [
        { source: 'API Gateway', target: 'Auth Service', label: 'auth' },
        { source: 'API Gateway', target: 'User Service', label: 'users' },
        { source: 'API Gateway', target: 'Order Service', label: 'orders' },
        { source: 'Order Service', target: 'Notification Service', label: 'events' },
        { source: 'Auth Service', target: 'Shared Database' },
        { source: 'User Service', target: 'Shared Database' },
        { source: 'Order Service', target: 'Shared Database' },
      ],
    }
  }

  if (kind === 'database') {
    const labels = ['Users', 'Orders', 'Products', 'Payments']
    return {
      kind,
      labels,
      edges: [
        { source: 'Users', target: 'Orders', label: 'places' },
        { source: 'Orders', target: 'Products', label: 'contains' },
        { source: 'Orders', target: 'Payments', label: 'paid by' },
      ],
    }
  }

  if (kind === 'flowchart') {
    const requested = extractList(prompt)
    const labels =
      requested.length >= 3
        ? requested
        : uniqueLabels(['Start', 'Validate Request', 'Process Data', 'Decision', 'End'])

    const edges = labels.slice(1).map((label, index) => ({
      source: labels[index],
      target: label,
      label: index === 2 && labels.some((item) => item === 'Decision') ? 'next' : '',
    }))

    return { kind, labels, edges }
  }

  if (kind === 'architecture') {
    const requested = extractList(prompt)
    const labels =
      requested.length >= 3
        ? requested
        : ['Client', 'Load Balancer', 'API Service', 'Worker', 'Database']

    const edges = labels.slice(1).map((label, index) => ({
      source: labels[index],
      target: label,
      label: '',
    }))

    return { kind, labels, edges }
  }

  const labels = extractList(prompt)
  return {
    kind,
    labels,
    edges: labels.slice(1).map((label, index) => ({
      source: labels[index],
      target: label,
      label: '',
    })),
  }
}

export function generateFromPrompt(prompt: string): PatchProposal {
  const blueprint = buildBlueprint(prompt)
  const nodes = buildNodes(blueprint.labels, blueprint.kind)
  const nodeIdByLabel = new Map(nodes.map((node) => [node.label, node.id]))

  const graphPatches = nodes.map((node) => ({
    op: 'add_node' as const,
    target: node.id,
    payload: {
      label: node.label,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
      style: `${baseNodeStyle}${node.shape ?? ''}${node.extraStyle ?? ''}`,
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

  const edgePatches = blueprint.edges.flatMap((edge, index) => {
    const sourceId = nodeIdByLabel.get(titleCase(edge.source))
    const targetId = nodeIdByLabel.get(titleCase(edge.target))
    if (!sourceId || !targetId) {
      return []
    }

    return [
      {
        op: 'add_edge' as const,
        target: `edge-${index + 1}-${sourceId}-${targetId}`,
        payload: {
          source: sourceId,
          target: targetId,
          label: edge.label ?? '',
          style: edgeStyle,
        },
      },
    ]
  })

  return {
    graphPatches: [...graphPatches, ...edgePatches],
    propertyPatches,
    editorCommands: [{ cmd: 'fit' }],
  }
}
