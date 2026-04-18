export interface BookmarkNode {
  id: string
  label: string
  type: 'node' | 'group' | 'annotation'
  parent?: string
  locked?: boolean
}

export interface GraphPatch {
  op: 'add_node' | 'remove_node' | 'update_node' | 'add_edge' | 'remove_edge' | 'update_edge' | 'add_group' | 'update_group'
  target: string
  payload?: Record<string, unknown>
}

export interface PropertyPatch {
  target: string
  changes: Record<string, string | number>
}

export interface EditorCommand {
  cmd: string
  args?: unknown[]
}

export interface PatchProposal {
  graphPatches: GraphPatch[]
  propertyPatches: PropertyPatch[]
  editorCommands: EditorCommand[]
}

export interface VersionRecord {
  id: string
  timestamp: number
  trigger: 'ai' | 'user' | 'system'
  intent: string
  patches: PatchProposal
  snapshot: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  patches?: PatchProposal
}
