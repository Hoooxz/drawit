import React, { useMemo, useState } from 'react'
import { Box, ChevronDown, ChevronRight, FolderTree, GitBranch, Lock, MessageSquareText } from 'lucide-react'
import { useDocumentStore } from '../store'

type StructureNodeType = 'group' | 'node' | 'edge' | 'annotation'

interface StructureNode {
  id: string
  label: string
  type: StructureNodeType
  children: StructureNode[]
}

const indentClassNames = [
  'pl-2',
  'pl-5',
  'pl-8',
  'pl-11',
  'pl-14',
  'pl-[4.25rem]',
  'pl-[5rem]',
  'pl-[5.75rem]',
]

const getNodeIcon = (type: StructureNodeType): React.JSX.Element => {
  if (type === 'group') {
    return <FolderTree size={14} className="text-amber-300" />
  }
  if (type === 'edge') {
    return <GitBranch size={14} className="text-cyan-300" />
  }
  if (type === 'annotation') {
    return <MessageSquareText size={14} className="text-fuchsia-300" />
  }
  return <Box size={14} className="text-blue-300" />
}

const parseStructure = (xml: string): StructureNode[] => {
  if (!xml.trim()) {
    return []
  }

  const xmlDoc = new DOMParser().parseFromString(xml, 'text/xml')
  if (xmlDoc.querySelector('parsererror')) {
    return []
  }

  const cells = Array.from(xmlDoc.querySelectorAll('mxCell'))
  const byId = new Map<string, StructureNode>()
  const parentMap = new Map<string, string>()
  const childCounts = new Map<string, number>()

  cells.forEach((cell) => {
    const id = cell.getAttribute('id')
    if (!id || id === '0' || id === '1') {
      return
    }

    const value = (cell.getAttribute('value') ?? '').trim()
    const style = cell.getAttribute('style') ?? ''
    const isEdge = cell.getAttribute('edge') === '1'
    const isAnnotation = style.includes('shape=note')
    const isGroup = /\b(group|swimlane|container)\b/.test(style)
    const type: StructureNodeType = isEdge ? 'edge' : isAnnotation ? 'annotation' : isGroup ? 'group' : 'node'

    byId.set(id, {
      id,
      label: value || id,
      type,
      children: [],
    })

    const parent = cell.getAttribute('parent')
    if (parent) {
      parentMap.set(id, parent)
      childCounts.set(parent, (childCounts.get(parent) ?? 0) + 1)
    }
  })

  const roots: StructureNode[] = []

  byId.forEach((node, id) => {
    if (node.type === 'node' && (childCounts.get(id) ?? 0) > 0) {
      node.type = 'group'
    }

    const parentId = parentMap.get(id)
    const parentNode = parentId ? byId.get(parentId) : undefined
    if (parentNode) {
      parentNode.children.push(node)
      return
    }
    roots.push(node)
  })

  return roots
}

function TreeItem({
  depth,
  expandedIds,
  lockedIds,
  node,
  selectedIds,
  toggleExpanded,
  handleSelect,
}: {
  depth: number
  expandedIds: Set<string>
  lockedIds: string[]
  node: StructureNode
  selectedIds: string[]
  toggleExpanded: (id: string) => void
  handleSelect: (id: string) => void
}): React.JSX.Element {
  const isExpanded = expandedIds.has(node.id)
  const isSelected = selectedIds.includes(node.id)
  const indentClass = indentClassNames[Math.min(depth, indentClassNames.length - 1)]

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          handleSelect(node.id)
          if (node.children.length > 0) {
            toggleExpanded(node.id)
          }
        }}
        className={`flex w-full items-center gap-2 py-1.5 pr-2 text-left text-sm transition ${indentClass} ${
          isSelected ? 'bg-blue-500/15 text-white' : 'text-gray-300 hover:bg-gray-700/50'
        }`}
      >
        {node.children.length > 0 ? (
          isExpanded ? <ChevronDown size={14} className="text-gray-500" /> : <ChevronRight size={14} className="text-gray-500" />
        ) : (
          <span className="w-[14px]" />
        )}
        {getNodeIcon(node.type)}
        <span className="flex-1 truncate">{node.label}</span>
        {lockedIds.includes(node.id) && <Lock size={12} className="text-amber-300" />}
      </button>
      {isExpanded &&
        node.children.map((child) => (
          <TreeItem
            key={child.id}
            depth={depth + 1}
            expandedIds={expandedIds}
            lockedIds={lockedIds}
            node={child}
            selectedIds={selectedIds}
            toggleExpanded={toggleExpanded}
            handleSelect={handleSelect}
          />
        ))}
    </div>
  )
}

export default function StructurePanel(): React.JSX.Element {
  const { lockedIds, selectedIds, setSelectedIds, xml } = useDocumentStore()
  const tree = useMemo(() => parseStructure(xml), [xml])
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const toggleExpanded = (id: string): void => {
    setExpandedIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleSelect = (id: string): void => {
    setSelectedIds([id])
  }

  if (tree.length === 0) {
    return <div className="p-3 text-sm text-gray-500">当前图中还没有可解析的结构。</div>
  }

  return (
    <div className="p-2">
      <div className="px-1 pb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">图结构</div>
      {tree.map((node) => (
        <TreeItem
          key={node.id}
          depth={0}
          expandedIds={expandedIds}
          lockedIds={lockedIds}
          node={node}
          selectedIds={selectedIds}
          toggleExpanded={toggleExpanded}
          handleSelect={handleSelect}
        />
      ))}
    </div>
  )
}
