import { useState } from 'react'
import { Folder, Box, Type, Lock } from 'lucide-react'

interface TreeNode {
  id: string
  label: string
  type: 'group' | 'node' | 'edge' | 'annotation'
  locked?: boolean
  children?: TreeNode[]
}

const mockData: TreeNode[] = [
  {
    id: 'g1', label: '主架构', type: 'group',
    children: [
      { id: 'n1', label: 'API Gateway', type: 'node' },
      { id: 'n2', label: 'Auth Service', type: 'node', locked: true },
      { id: 'n3', label: 'User Service', type: 'node' },
    ]
  },
  { id: 'n4', label: 'Database', type: 'node' },
  { id: 'a1', label: '备注：需要缓存层', type: 'annotation' },
]

function TreeItem({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const [expanded, setExpanded] = useState(true)
  const icon = node.type === 'group' ? <Folder size={14} className="text-amber-400" /> :
    node.type === 'annotation' ? <Type size={14} className="text-purple-400" /> :
    <Box size={14} className="text-blue-400" />

  return (
    <div>
      <div
        className="flex items-center gap-1.5 py-1 px-2 hover:bg-gray-700/50 cursor-pointer text-sm"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => node.children && setExpanded(!expanded)}
      >
        {node.children && <span className="text-gray-500 w-3">{expanded ? '▼' : '▶'}</span>}
        {icon}
        <span className="truncate flex-1">{node.label}</span>
        {node.locked && <Lock size={12} className="text-amber-400 flex-shrink-0" />}
      </div>
      {expanded && node.children?.map(child => (
        <TreeItem key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  )
}

export default function StructurePanel() {
  return (
    <div className="p-2">
      <div className="text-xs font-semibold text-gray-400 mb-2 px-1">图结构</div>
      {mockData.map(node => <TreeItem key={node.id} node={node} />)}
    </div>
  )
}
