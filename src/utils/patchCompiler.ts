import type { EditorCommand, GraphPatch, PropertyPatch } from '../types'

export interface PatchResult {
  success: boolean
  affectedIds: string[]
  error?: string
}

type XmlDocument = Document

const CELL_SELECTOR = 'mxCell'

const parseStyle = (style: string): Map<string, string> => {
  const entries = style
    .split(';')
    .filter(Boolean)
    .map((item) => item.split('='))
    .filter((item): item is [string, string] => item.length === 2)

  return new Map(entries)
}

const serializeStyle = (styleMap: Map<string, string>): string =>
  Array.from(styleMap.entries())
    .map(([key, value]) => `${key}=${value}`)
    .join(';')

const findCell = (xmlDoc: XmlDocument, id: string): Element | null =>
  Array.from(xmlDoc.querySelectorAll(CELL_SELECTOR)).find((cell) => cell.getAttribute('id') === id) ?? null

const ensureGeometry = (xmlDoc: XmlDocument, cell: Element): Element => {
  const existing = cell.querySelector('mxGeometry')
  if (existing) {
    return existing
  }

  const geometry = xmlDoc.createElement('mxGeometry')
  geometry.setAttribute('as', 'geometry')
  cell.appendChild(geometry)
  return geometry
}

const toNumber = (value: unknown): string | null => {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : null
}

const setGeometryFields = (xmlDoc: XmlDocument, cell: Element, payload: Record<string, unknown>): void => {
  const geometry = ensureGeometry(xmlDoc, cell)
  const mappings: Record<string, string> = {
    x: 'x',
    y: 'y',
    width: 'width',
    height: 'height',
  }

  Object.entries(mappings).forEach(([payloadKey, attribute]) => {
    const numericValue = toNumber(payload[payloadKey])
    if (numericValue !== null) {
      geometry.setAttribute(attribute, numericValue)
    }
  })
}

const applyGraphPatch = (xmlDoc: XmlDocument, graphPatch: GraphPatch): PatchResult => {
  const root = xmlDoc.querySelector('root')
  if (!root) {
    return { success: false, affectedIds: [], error: 'Missing XML root element' }
  }

  if (graphPatch.op === 'add_node' || graphPatch.op === 'add_group') {
    if (findCell(xmlDoc, graphPatch.target)) {
      return { success: false, affectedIds: [], error: `Cell ${graphPatch.target} already exists` }
    }

    const cell = xmlDoc.createElement('mxCell')
    cell.setAttribute('id', graphPatch.target)
    cell.setAttribute('vertex', '1')
    cell.setAttribute('parent', String(graphPatch.payload?.parent ?? '1'))
    if (graphPatch.op === 'add_group') {
      cell.setAttribute('connectable', '0')
    }
    if (typeof graphPatch.payload?.style === 'string') {
      cell.setAttribute('style', graphPatch.payload.style)
    } else if (graphPatch.op === 'add_group') {
      cell.setAttribute('style', 'group;whiteSpace=wrap;html=1;')
    }

    if (typeof graphPatch.payload?.label === 'string') {
      cell.setAttribute('value', graphPatch.payload.label)
    }

    const geometry = xmlDoc.createElement('mxGeometry')
    geometry.setAttribute('as', 'geometry')
    geometry.setAttribute('x', String(graphPatch.payload?.x ?? 40))
    geometry.setAttribute('y', String(graphPatch.payload?.y ?? 40))
    geometry.setAttribute('width', String(graphPatch.payload?.width ?? 160))
    geometry.setAttribute('height', String(graphPatch.payload?.height ?? 80))
    cell.appendChild(geometry)
    root.appendChild(cell)

    return { success: true, affectedIds: [graphPatch.target] }
  }

  if (graphPatch.op === 'add_edge') {
    if (findCell(xmlDoc, graphPatch.target)) {
      return { success: false, affectedIds: [], error: `Cell ${graphPatch.target} already exists` }
    }

    const cell = xmlDoc.createElement('mxCell')
    cell.setAttribute('id', graphPatch.target)
    cell.setAttribute('edge', '1')
    cell.setAttribute('parent', String(graphPatch.payload?.parent ?? '1'))
    if (typeof graphPatch.payload?.source === 'string') {
      cell.setAttribute('source', graphPatch.payload.source)
    }
    if (typeof graphPatch.payload?.target === 'string') {
      cell.setAttribute('target', graphPatch.payload.target)
    }
    if (typeof graphPatch.payload?.label === 'string') {
      cell.setAttribute('value', graphPatch.payload.label)
    }
    cell.setAttribute(
      'style',
      typeof graphPatch.payload?.style === 'string'
        ? graphPatch.payload.style
        : 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;',
    )

    const geometry = xmlDoc.createElement('mxGeometry')
    geometry.setAttribute('relative', '1')
    geometry.setAttribute('as', 'geometry')
    cell.appendChild(geometry)
    root.appendChild(cell)

    return { success: true, affectedIds: [graphPatch.target] }
  }

  const cell = findCell(xmlDoc, graphPatch.target)
  if (!cell) {
    return { success: false, affectedIds: [], error: `Cell ${graphPatch.target} not found` }
  }

  if (graphPatch.op === 'remove_node') {
    const affectedIds = [graphPatch.target]
    Array.from(xmlDoc.querySelectorAll(CELL_SELECTOR)).forEach((candidate) => {
      if (
        candidate.getAttribute('source') === graphPatch.target ||
        candidate.getAttribute('target') === graphPatch.target ||
        candidate.getAttribute('parent') === graphPatch.target
      ) {
        const candidateId = candidate.getAttribute('id')
        if (candidateId) {
          affectedIds.push(candidateId)
        }
        candidate.remove()
      }
    })

    cell.remove()
    return { success: true, affectedIds }
  }

  if (graphPatch.op === 'remove_edge') {
    cell.remove()
    return { success: true, affectedIds: [graphPatch.target] }
  }

  if (graphPatch.op === 'update_node' || graphPatch.op === 'update_group') {
    if (typeof graphPatch.payload?.label === 'string') {
      cell.setAttribute('value', graphPatch.payload.label)
    }
    if (typeof graphPatch.payload?.style === 'string') {
      cell.setAttribute('style', graphPatch.payload.style)
    }
    if (graphPatch.payload) {
      setGeometryFields(xmlDoc, cell, graphPatch.payload)
    }
    return { success: true, affectedIds: [graphPatch.target] }
  }

  if (graphPatch.op === 'update_edge') {
    if (typeof graphPatch.payload?.source === 'string') {
      cell.setAttribute('source', graphPatch.payload.source)
    }
    if (typeof graphPatch.payload?.target === 'string') {
      cell.setAttribute('target', graphPatch.payload.target)
    }
    if (typeof graphPatch.payload?.label === 'string') {
      cell.setAttribute('value', graphPatch.payload.label)
    }
    return { success: true, affectedIds: [graphPatch.target] }
  }

  return {
    success: false,
    affectedIds: [],
    error: `Unsupported graph patch op: ${graphPatch.op}`,
  }
}

const applyPropertyPatch = (xmlDoc: XmlDocument, propertyPatch: PropertyPatch): PatchResult => {
  const cell = findCell(xmlDoc, propertyPatch.target)
  if (!cell) {
    return { success: false, affectedIds: [], error: `Cell ${propertyPatch.target} not found` }
  }

  const styleMap = parseStyle(cell.getAttribute('style') ?? '')
  Object.entries(propertyPatch.changes).forEach(([key, value]) => {
    if (value === '' || value === null || value === undefined) {
      styleMap.delete(key)
      return
    }

    styleMap.set(key, String(value))
  })
  cell.setAttribute('style', serializeStyle(styleMap))

  return { success: true, affectedIds: [propertyPatch.target] }
}

const applyEditorCommand = (editorCommand: EditorCommand): PatchResult => {
  if (editorCommand.cmd === 'zoom' || editorCommand.cmd === 'fit') {
    return { success: true, affectedIds: [] }
  }

  return {
    success: false,
    affectedIds: [],
    error: `Unsupported editor command: ${editorCommand.cmd}`,
  }
}

export function compilePatches(
  xml: string,
  graphPatches: GraphPatch[],
  propertyPatches: PropertyPatch[],
  editorCommands: EditorCommand[],
): { newXml: string; results: PatchResult[] } {
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(xml, 'text/xml')
  const parseError = xmlDoc.querySelector('parsererror')

  if (parseError) {
    return {
      newXml: xml,
      results: [{ success: false, affectedIds: [], error: 'Invalid XML input' }],
    }
  }

  const results = [
    ...graphPatches.map((patch) => applyGraphPatch(xmlDoc, patch)),
    ...propertyPatches.map((patch) => applyPropertyPatch(xmlDoc, patch)),
    ...editorCommands.map((command) => applyEditorCommand(command)),
  ]

  const serializer = new XMLSerializer()
  return {
    newXml: serializer.serializeToString(xmlDoc),
    results,
  }
}
