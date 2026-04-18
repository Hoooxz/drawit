interface SnapshotParams {
  xml: string
  selectedIds: string[]
  lockedIds: string[]
  chatHistory: { role: string; content: string }[]
  recentVersions: { id: string; intent: string }[]
}

const XML_LIMIT = 50000

const summarizeXml = (xml: string): string => {
  const xmlDoc = new DOMParser().parseFromString(xml, 'text/xml')
  const cells = Array.from(xmlDoc.querySelectorAll('mxCell'))
  const summary = cells.slice(0, 24).map((cell) => {
    const id = cell.getAttribute('id') ?? 'unknown'
    const label = cell.getAttribute('value') ?? '(empty)'
    const parent = cell.getAttribute('parent') ?? 'none'
    const kind = cell.getAttribute('edge') === '1' ? 'edge' : cell.getAttribute('vertex') === '1' ? 'node' : 'cell'
    return `- ${id} | ${kind} | parent=${parent} | label=${label}`
  })

  return [
    `XML too large: ${xml.length} chars`,
    `Cell count: ${cells.length}`,
    'Top cells:',
    ...summary,
  ].join('\n')
}

export function buildSnapshot(params: SnapshotParams): string {
  const xmlBlock = params.xml.length > XML_LIMIT ? summarizeXml(params.xml) : params.xml
  const chatBlock = params.chatHistory.length > 0
    ? params.chatHistory.map((message) => `- ${message.role}: ${message.content}`).join('\n')
    : '- none'
  const versionBlock = params.recentVersions.length > 0
    ? params.recentVersions.map((version) => `- ${version.id}: ${version.intent}`).join('\n')
    : '- none'

  return [
    '# DrawIt Snapshot',
    '## Selection',
    params.selectedIds.length > 0 ? params.selectedIds.join(', ') : 'none',
    '## Locked',
    params.lockedIds.length > 0 ? params.lockedIds.join(', ') : 'none',
    '## Recent Chat',
    chatBlock,
    '## Recent Versions',
    versionBlock,
    '## Document XML',
    '```xml',
    xmlBlock,
    '```',
  ].join('\n')
}
