import React from 'react'
import { ChevronDown, ChevronRight, Copy, Frame, GripVertical, Trash2 } from 'lucide-react'
import type { ComponentDef, DesignNode, PageDef } from '@/types'
import { canContain, findNodePath } from '@/lib/design'
import { cn } from '@/lib/utils'
import { ComponentIcon } from './ComponentIcon'

type DropPosition = 'inside' | 'before' | 'after'

export function StructureTree({
  page,
  components,
  selectedId,
  onSelect,
  onMoveNode,
  onDropNew,
  onDuplicate,
  onDeleteNode,
}: {
  page: PageDef
  components: ComponentDef[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMoveNode: (nodeId: string, targetId: string | null, position: DropPosition) => void
  onDropNew: (targetId: string | null, position: 'inside' | 'after', componentCode: string) => void
  onDuplicate: (id: string) => void
  onDeleteNode: (id: string) => void
}) {
  const [expanded, setExpanded] = React.useState<Set<string>>(() => {
    const ids = new Set<string>()
    const walk = (nodes: DesignNode[]) => {
      nodes.forEach((node) => {
        if (node.children && node.children.length > 0) {
          ids.add(node.id)
          walk(node.children)
        }
      })
    }
    walk(page.nodes)
    return ids
  })
  const [drop, setDrop] = React.useState<{ id: string | null; position: DropPosition } | null>(null)
  const [rootHover, setRootHover] = React.useState(false)

  React.useEffect(() => {
    if (!selectedId) return
    const path = findNodePath(page.nodes, selectedId)
    if (!path || path.length <= 1) return
    setExpanded((prev) => {
      let changed = false
      const next = new Set(prev)
      path.slice(0, -1).forEach((node) => {
        if (!next.has(node.id)) {
          next.add(node.id)
          changed = true
        }
      })
      return changed ? next : prev
    })
  }, [selectedId, page.nodes])

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleDropOnRoot = (event: React.DragEvent) => {
    event.preventDefault()
    const movingId = event.dataTransfer.getData('application/x-lowcode-node')
    const newCode = event.dataTransfer.getData('application/x-lowcode-component')
    if (movingId) onMoveNode(movingId, null, 'inside')
    else if (newCode) onDropNew(null, 'inside', newCode)
    setDrop(null)
    setRootHover(false)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#F0F2F5] px-3 py-2">
        <span className="text-[10px] text-ink-400">共 {countTree(page.nodes)} 个节点</span>
        <span className="text-[10px] text-ink-400">拖动调整层级</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5">
        <div
          onClick={() => onSelect(null)}
          className={cn(
            'mb-1 flex cursor-pointer items-center gap-1.5 rounded px-2 py-1.5 text-[12px]',
            selectedId === null ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-[#F6F8FB]',
            rootHover && 'ring-2 ring-brand-400 ring-inset',
          )}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('application/x-lowcode-node') || e.dataTransfer.types.includes('application/x-lowcode-component')) {
              e.preventDefault()
              setRootHover(true)
            }
          }}
          onDragLeave={() => setRootHover(false)}
          onDrop={handleDropOnRoot}
        >
          <Frame className="h-3.5 w-3.5 text-brand-500" />
          <span className="flex-1 truncate font-medium">{page.settings.name}</span>
          <span className="rounded bg-white px-1 text-[9px] text-ink-400">页面</span>
        </div>

        <div>
          {page.nodes.map((node) => (
            <TreeNode
              key={node.id}
              node={node}
              depth={0}
              components={components}
              selectedId={selectedId}
              expanded={expanded}
              onToggle={toggle}
              onSelect={onSelect}
              onDuplicate={onDuplicate}
              onDeleteNode={onDeleteNode}
              onMoveNode={onMoveNode}
              onDropNew={onDropNew}
              drop={drop}
              setDrop={setDrop}
            />
          ))}
          {page.nodes.length === 0 && (
            <div className="px-2 py-8 text-center text-[11px] text-ink-400">
              页面暂无组件
              <br />
              从组件库拖入开始编排
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function countTree(nodes: DesignNode[]): number {
  return nodes.reduce((total, node) => total + 1 + (node.children ? countTree(node.children) : 0), 0)
}

function TreeNode({
  node,
  depth,
  components,
  selectedId,
  expanded,
  onToggle,
  onSelect,
  onDuplicate,
  onDeleteNode,
  onMoveNode,
  onDropNew,
  drop,
  setDrop,
}: {
  node: DesignNode
  depth: number
  components: ComponentDef[]
  selectedId: string | null
  expanded: Set<string>
  onToggle: (id: string) => void
  onSelect: (id: string) => void
  onDuplicate: (id: string) => void
  onDeleteNode: (id: string) => void
  onMoveNode: (nodeId: string, targetId: string | null, position: DropPosition) => void
  onDropNew: (targetId: string | null, position: 'inside' | 'after', componentCode: string) => void
  drop: { id: string | null; position: DropPosition } | null
  setDrop: (value: { id: string | null; position: DropPosition } | null) => void
}) {
  const resolvedCode = node.componentCode || (node.kind === 'section' ? 'Section' : '')
  const component = components.find((item) => item.code === resolvedCode)
  const isContainer = !!component && canContain(component)
  const hasChildren = !!node.children && node.children.length > 0
  const isOpen = expanded.has(node.id)
  const active = selectedId === node.id
  const dropState = drop?.id === node.id ? drop.position : null

  return (
    <div>
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('application/x-lowcode-node', node.id)
          e.dataTransfer.effectAllowed = 'move'
          e.currentTarget.classList.add('dragging-node')
        }}
        onDragEnd={(e) => e.currentTarget.classList.remove('dragging-node')}
        onClick={() => onSelect(node.id)}
        onDragOver={(e) => {
          const types = Array.from(e.dataTransfer.types)
          if (!types.includes('application/x-lowcode-node') && !types.includes('application/x-lowcode-component')) return
          e.preventDefault()
          e.stopPropagation()
          const rect = e.currentTarget.getBoundingClientRect()
          const position: DropPosition = isContainer
            ? 'inside'
            : e.clientY - rect.top < rect.height / 2
              ? 'before'
              : 'after'
          setDrop({ id: node.id, position })
        }}
        onDragLeave={() => {
          if (drop?.id === node.id) setDrop(null)
        }}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const movingId = e.dataTransfer.getData('application/x-lowcode-node')
          const newCode = e.dataTransfer.getData('application/x-lowcode-component')
          const position = drop?.id === node.id ? drop.position : 'inside'
          if (movingId) onMoveNode(movingId, node.id, position)
          else if (newCode) onDropNew(node.id, position === 'inside' ? 'inside' : 'after', newCode)
          setDrop(null)
        }}
        className={cn(
          'group relative mb-0.5 flex cursor-pointer items-center gap-1 rounded px-1.5 py-[5px] text-[11.5px]',
          active ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-[#F6F8FB]',
          dropState === 'inside' && 'ring-2 ring-inset ring-brand-400 bg-brand-50/60',
          dropState === 'before' && 'before:absolute before:left-0 before:right-0 before:top-0 before:h-0.5 before:bg-brand-500',
          dropState === 'after' && 'after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-500',
        )}
        style={{ paddingLeft: 6 + depth * 14 }}
      >
        {isContainer ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggle(node.id)
            }}
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-ink-400 hover:bg-white"
          >
            {hasChildren ? (
              isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />
            ) : (
              <span className="h-1 w-1 rounded-full bg-ink-300" />
            )}
          </button>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        <span className={cn('shrink-0', active ? 'text-brand-600' : 'text-ink-400')}>
          {component ? <ComponentIcon icon={component.icon} className="h-3.5 w-3.5" /> : <Frame className="h-3.5 w-3.5" />}
        </span>
        <span className="min-w-0 flex-1 truncate">{node.name}</span>
        {node.kind === 'section' && (
          <span className="rounded bg-white/80 px-1 text-[9px] text-ink-400">区域</span>
        )}
        <span className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
          <button
            title="复制"
            onClick={(e) => {
              e.stopPropagation()
              onDuplicate(node.id)
            }}
            className="rounded p-0.5 text-ink-400 hover:bg-white hover:text-ink-700"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            title="删除"
            onClick={(e) => {
              e.stopPropagation()
              onDeleteNode(node.id)
            }}
            className="rounded p-0.5 text-ink-400 hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 className="h-3 w-3" />
          </button>
          <GripVertical className="ml-0.5 h-3 w-3 cursor-grab text-ink-300" />
        </span>
      </div>

      {isContainer && isOpen && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              components={components}
              selectedId={selectedId}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
              onDuplicate={onDuplicate}
              onDeleteNode={onDeleteNode}
              onMoveNode={onMoveNode}
              onDropNew={onDropNew}
              drop={drop}
              setDrop={setDrop}
            />
          ))}
        </div>
      )}
    </div>
  )
}
