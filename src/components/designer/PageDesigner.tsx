import React from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Component as ComponentIconBase,
  Eye,
  Info,
  Layers,
  Minus,
  Monitor,
  PanelLeftOpen,
  PanelRightOpen,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
  X,
} from 'lucide-react'
import type { ComponentDef, DesignNode, PageDef, PageSettings, StyleSpec, ThemeDef } from '@/types'
import { COMPONENT_TYPE_LABEL } from '@/types'
import { useStore } from '@/store/useStore'
import {
  appendToParent,
  canContain,
  countNodes,
  findParent,
  getComponentUpgrades,
  getNodeById,
  insertNode,
  isDescendant,
  removeNode,
  updateNode,
} from '@/lib/design'
import { clone, cn, formatDateTime, uid } from '@/lib/utils'
import { clearDesignGuard, setDesignGuard } from '@/lib/designGuard'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { ComponentIcon } from './ComponentIcon'
import { PageRenderer, type DesignerActions } from './DesignRenderer'
import { DesignerInspector } from './DesignerInspector'
import { StructureTree } from './StructureTree'
import { PagePreview } from './PagePreview'

const DEVICES = [
  { key: 'desktop', label: '桌面端', icon: Monitor, width: 960 },
  { key: 'tablet', label: '平板', icon: Tablet, width: 768 },
  { key: 'mobile', label: '移动端', icon: Smartphone, width: 390 },
] as const

type DeviceKey = (typeof DEVICES)[number]['key']

function defaultProps(def: ComponentDef): Record<string, any> {
  const props: Record<string, any> = {}
  def.props.forEach((prop) => {
    if (prop.dataType === 'Boolean') props[prop.code] = prop.defaultValue === 'true'
    else if (prop.dataType === 'Number') {
      const num = Number(prop.defaultValue)
      props[prop.code] = Number.isNaN(num) ? '' : num
    } else props[prop.code] = prop.defaultValue
  })
  return props
}

function countByCode(nodes: DesignNode[], code: string): number {
  return nodes.reduce(
    (total, node) => total + (node.componentCode === code ? 1 : 0) + (node.children ? countByCode(node.children, code) : 0),
    0,
  )
}

function createInstance(def: ComponentDef, nodes: DesignNode[]): DesignNode {
  const count = countByCode(nodes, def.code)
  const baseName = def.code === 'Section' ? '新区域' : def.name
  return {
    id: uid('node'),
    kind: def.code === 'Section' ? 'section' : 'component',
    componentCode: def.code,
    componentVersion: def.version,
    name: count > 0 ? `${baseName} ${count + 1}` : baseName,
    props: defaultProps(def),
    styles: {},
    layout:
      def.code === 'Section'
        ? { direction: 'column', gap: '12px', padding: '16px', alignItems: 'stretch' }
        : {},
  }
}

function duplicateDeep(node: DesignNode): DesignNode {
  const copy = clone(node)
  const walk = (item: DesignNode) => {
    item.id = uid('node')
    item.name = `${item.name} 副本`
    if (item.children) item.children.forEach(walk)
  }
  walk(copy)
  return copy
}

function insertSibling(nodes: DesignNode[], targetId: string, newNode: DesignNode): DesignNode[] {
  const index = nodes.findIndex((node) => node.id === targetId)
  if (index >= 0) {
    return [...nodes.slice(0, index + 1), newNode, ...nodes.slice(index + 1)]
  }
  return nodes.map((node) =>
    node.children ? { ...node, children: insertSibling(node.children, targetId, newNode) } : node,
  )
}

function reorderSibling(nodes: DesignNode[], id: string, dir: -1 | 1): DesignNode[] {
  const index = nodes.findIndex((node) => node.id === id)
  if (index >= 0) {
    const target = index + dir
    if (target < 0 || target >= nodes.length) return nodes
    const next = [...nodes]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    return next
  }
  return nodes.map((node) => (node.children ? { ...node, children: reorderSibling(node.children, id, dir) } : node))
}

export function PageDesigner({ pageId, onBack }: { pageId: string; onBack: () => void }) {
  const store = useStore()
  const toast = useToast()
  const source = store.pages.find((item) => item.id === pageId) || store.pages[0]
  const [page, setPage] = React.useState<PageDef>(() => clone(source))
  const [savedJson, setSavedJson] = React.useState(() => JSON.stringify(source))
  const [lastSaved, setLastSaved] = React.useState(source.updatedAt)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [leftTab, setLeftTab] = React.useState<'library' | 'tree'>('library')
  const [libraryQuery, setLibraryQuery] = React.useState('')
  const [libraryType, setLibraryType] = React.useState<'all' | keyof typeof COMPONENT_TYPE_LABEL>('all')
  const [device, setDevice] = React.useState<DeviceKey>('desktop')
  const [zoom, setZoom] = React.useState(() => (window.innerWidth >= 1680 ? 0.9 : window.innerWidth >= 1500 ? 0.8 : 0.68))
  const [leftCollapsed, setLeftCollapsed] = React.useState(false)
  const [rightCollapsed, setRightCollapsed] = React.useState(false)
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  const [submitOpen, setSubmitOpen] = React.useState(false)
  const [submitNote, setSubmitNote] = React.useState('')
  const [submitEnv, setSubmitEnv] = React.useState('production')
  const [backConfirm, setBackConfirm] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<DesignNode | null>(null)
  const [infoComponent, setInfoComponent] = React.useState<ComponentDef | null>(null)

  const history = React.useRef<PageDef[]>([])
  const future = React.useRef<PageDef[]>([])
  const lastCoalesce = React.useRef<{ key: string; time: number }>({ key: '', time: 0 })
  const [, forceTick] = React.useState(0)

  const components = store.components
  const specs = React.useMemo(
    () => Object.fromEntries(store.styleSpecs.map((spec) => [spec.id, spec])) as Record<string, StyleSpec>,
    [store.styleSpecs],
  )
  const themes = store.themes
  const theme = themes.find((item) => item.id === page.settings.themeId)
  const deviceWidth = DEVICES.find((item) => item.key === device)!.width
  const selectedNode = selectedId ? getNodeById(page.nodes, selectedId) || null : null
  const parentNode = selectedId ? findParent(page.nodes, selectedId) : null
  const selectedComponent = selectedNode
    ? components.find((item) => item.code === selectedNode.componentCode)
    : undefined
  const dirty = JSON.stringify(page) !== savedJson
  const upgrades = getComponentUpgrades(page.nodes, components, specs)
  const nodeUpgrade = selectedNode ? upgrades.find((item) => item.nodeId === selectedNode.id) : undefined

  React.useEffect(() => {
    if (selectedId && !getNodeById(page.nodes, selectedId)) setSelectedId(null)
  }, [page.nodes, selectedId])

  const commit = (next: PageDef, coalesceKey?: string) => {
    const now = Date.now()
    const shouldRecord =
      !coalesceKey ||
      lastCoalesce.current.key !== coalesceKey ||
      now - lastCoalesce.current.time > 900
    if (shouldRecord) {
      history.current.push(clone(page))
      if (history.current.length > 60) history.current.shift()
      future.current = []
    }
    lastCoalesce.current = { key: coalesceKey || '', time: now }
    setPage(next)
    forceTick((value) => value + 1)
  }

  const undo = () => {
    if (history.current.length === 0) {
      toast.info('没有可撤销的操作')
      return
    }
    const previous = history.current.pop()!
    future.current.push(clone(page))
    setPage(previous)
    forceTick((value) => value + 1)
  }

  const redo = () => {
    if (future.current.length === 0) {
      toast.info('没有可重做的操作')
      return
    }
    const next = future.current.pop()!
    history.current.push(clone(page))
    setPage(next)
    forceTick((value) => value + 1)
  }

  const savePage = () => {
    if (!page.settings.name.trim()) {
      toast.error('保存失败', '页面名称不能为空')
      return
    }
    if (!page.settings.code.trim()) {
      toast.error('保存失败', '页面编码不能为空')
      return
    }
    const next = { ...page, updatedAt: formatDateTime() }
    setPage(next)
    store.updatePage(page.id, next)
    setSavedJson(JSON.stringify(next))
    setLastSaved(next.updatedAt)
    toast.success('页面已保存', `「${next.settings.name}」已保存至本地，刷新后可恢复`)
  }

  const saveRef = React.useRef(savePage)
  saveRef.current = savePage

  React.useEffect(() => {
    setDesignGuard(dirty, () => saveRef.current(), page.settings.name)
    return () => clearDesignGuard()
  }, [dirty, page.settings.name])

  const patchNode = (nodeId: string, updater: (node: DesignNode) => DesignNode, coalesceKey?: string) => {
    commit({ ...page, nodes: updateNode(page.nodes, nodeId, updater) }, coalesceKey)
  }

  const updateProps = (code: string, value: any) => {
    if (!selectedNode) return
    patchNode(
      selectedNode.id,
      (node) => ({ ...node, props: { ...node.props, [code]: value } }),
      `prop-${selectedNode.id}-${code}`,
    )
  }

  const updateStyle = (mappingId: string, value: string) => {
    if (!selectedNode) return
    patchNode(
      selectedNode.id,
      (node) => {
        const styles = { ...node.styles }
        if (value === '') delete styles[mappingId]
        else styles[mappingId] = value
        return { ...node, styles }
      },
      `style-${selectedNode.id}-${mappingId}`,
    )
  }

  const resetStyle = (mappingId: string) => {
    if (!selectedNode) return
    patchNode(selectedNode.id, (node) => {
      const styles = { ...node.styles }
      delete styles[mappingId]
      return { ...node, styles }
    })
  }

  const resetAllStyles = (mode: 'theme' | 'component') => {
    if (!selectedNode || !selectedComponent) return
    if (mode === 'component') {
      patchNode(selectedNode.id, (node) => ({ ...node, styles: {} }))
      toast.success('已恢复组件默认样式', selectedComponent.name)
      return
    }
    const styles: Record<string, string> = {}
    selectedComponent.styleMappings.forEach((mapping) => {
      const spec = specs[mapping.styleSpecId]
      if (!spec) return
      if (spec.code === 'backgroundColor') styles[mapping.id] = '@color-surface'
      else if (spec.code === 'borderColor') styles[mapping.id] = '@color-border'
      else if (spec.code === 'textColor') styles[mapping.id] = '@color-text'
    })
    patchNode(selectedNode.id, (node) => ({ ...node, styles }))
    toast.success('已恢复主题默认样式', '颜色类样式已切换为主题变量引用')
  }

  const updateLayout = (patch: Record<string, string>) => {
    if (!selectedNode) return
    patchNode(
      selectedNode.id,
      (node) => {
        const layout = { ...node.layout, ...patch }
        Object.keys(layout).forEach((key) => {
          if (layout[key] === '') delete layout[key]
        })
        return { ...node, layout }
      },
      `layout-${selectedNode.id}-${Object.keys(patch).join('-')}`,
    )
  }

  const updateSettings = (patch: Partial<PageSettings>) => {
    commit(
      { ...page, settings: { ...page.settings, ...patch } },
      `settings-${Object.keys(patch).join('-')}`,
    )
  }

  const updateThemeOverride = (code: string, value: string | null) => {
    const overrides = { ...page.settings.themeOverrides }
    if (value === null) delete overrides[code]
    else overrides[code] = value
    commit({ ...page, settings: { ...page.settings, themeOverrides: overrides } }, `override-${code}`)
  }

  const handleDuplicate = (nodeId: string) => {
    const node = getNodeById(page.nodes, nodeId)
    if (!node) return
    const copy = duplicateDeep(node)
    commit({ ...page, nodes: insertSibling(page.nodes, nodeId, copy) })
    setSelectedId(copy.id)
    toast.success('组件已复制', `已生成「${copy.name}」`)
  }

  const handleMove = (nodeId: string, dir: -1 | 1) => {
    commit({ ...page, nodes: reorderSibling(page.nodes, nodeId, dir) })
  }

  const handleMoveNode = (nodeId: string, targetId: string | null, position: 'inside' | 'before' | 'after') => {
    if (nodeId === targetId) {
      toast.warning('无法移动', '组件不能拖拽到自身')
      return
    }
    if (targetId && isDescendant(page.nodes, nodeId, targetId)) {
      toast.error('拖拽被阻止', '不能将容器拖入其自身的子节点中')
      return
    }
    const node = getNodeById(page.nodes, nodeId)
    if (!node) return
    if (targetId) {
      const target = getNodeById(page.nodes, targetId)
      if (!target) return
      const targetComponent = components.find((item) => item.code === target.componentCode)
      if (position === 'inside' && !canContain(targetComponent)) {
        toast.error('拖拽被阻止', `「${target.name}」不是容器，无法放置子组件`)
        return
      }
    }
    let nodes = removeNode(page.nodes, nodeId)
    if (targetId === null) {
      nodes = [...nodes, node]
    } else {
      nodes = insertNode(nodes, targetId, node, position)
    }
    commit({ ...page, nodes })
    setSelectedId(node.id)
    forceTick((value) => value + 1)
  }

  const handleDropNew = (targetId: string | null, position: 'inside' | 'after', componentCode: string) => {
    const def = components.find((item) => item.code === componentCode)
    if (!def) return
    if (def.status === 'disabled') {
      toast.error('组件已停用', `「${def.name}」已停用，请先在组件管理中启用`)
      return
    }
    if (targetId) {
      const target = getNodeById(page.nodes, targetId)
      if (!target) return
      const targetComponent = components.find((item) => item.code === target.componentCode)
      if (position === 'inside' && !canContain(targetComponent)) {
        toast.error('无法放入', `「${target.name}」不是容器，不能放置子组件`)
        return
      }
    }
    const node = createInstance(def, page.nodes)
    let nodes: DesignNode[]
    if (targetId === null) {
      if (def.code === 'Section') {
        nodes = appendToParent(page.nodes, null, node)
      } else {
        const sectionDef = components.find((item) => item.code === 'Section')
        const wrapper: DesignNode = {
          id: uid('node'),
          kind: 'section',
          componentCode: 'Section',
          componentVersion: sectionDef?.version || '1.0.0',
          name: '内容区域',
          props: { title: '', variant: 'card' },
          styles: {},
          layout: { direction: 'column', gap: '12px', padding: '16px', alignItems: 'stretch' },
          children: [node],
        }
        nodes = appendToParent(page.nodes, null, wrapper)
      }
      setSelectedId(node.id)
      toast.success(`${def.name}已添加`, '已创建内容区域并加入组件')
    } else {
      nodes = insertNode(page.nodes, targetId, node, position === 'inside' ? 'inside' : 'after')
      setSelectedId(node.id)
      const target = getNodeById(page.nodes, targetId)
      toast.success(`${def.name}已添加`, position === 'inside' ? `已添加到「${target?.name}」` : `已添加到「${target?.name}」之后`)
    }
    // 新建组件也记录一次历史
    history.current.push(clone(page))
    future.current = []
    setPage({ ...page, nodes })
    forceTick((value) => value + 1)
  }

  const addFromPalette = (def: ComponentDef) => {
    if (def.status === 'disabled') {
      toast.error('组件已停用', `「${def.name}」已停用`)
      return
    }
    const container = (node: DesignNode | null | undefined) => {
      if (!node) return false
      const comp = components.find((item) => item.code === node.componentCode)
      return canContain(comp)
    }
    let targetId: string | null = null
    if (selectedNode && container(selectedNode)) targetId = selectedNode.id
    else if (parentNode && container(parentNode)) targetId = parentNode.id
    handleDropNew(targetId, 'inside', def.code)
  }

  const handleUpgradeNode = (nodeId: string) => {
    const node = getNodeById(page.nodes, nodeId)
    if (!node) return
    const def = components.find((item) => item.code === node.componentCode)
    if (!def) return
    patchNode(nodeId, (current) => {
      const props = { ...current.props }
      def.props.forEach((prop) => {
        if (props[prop.code] === undefined) {
          props[prop.code] = prop.dataType === 'Boolean' ? prop.defaultValue === 'true' : prop.defaultValue
        }
      })
      return { ...current, props, componentVersion: def.version }
    })
    toast.success('组件已升级', `${def.name} 已升级至 v${def.version}`)
  }

  const handleUpgradeAll = () => {
    let nodes = page.nodes
    upgrades.forEach((upgrade) => {
      const def = components.find((item) => item.code === upgrade.componentCode)
      if (!def) return
      nodes = updateNode(nodes, upgrade.nodeId, (node) => {
        const props = { ...node.props }
        def.props.forEach((prop) => {
          if (props[prop.code] === undefined) {
            props[prop.code] = prop.dataType === 'Boolean' ? prop.defaultValue === 'true' : prop.defaultValue
          }
        })
        return { ...node, props, componentVersion: def.version }
      })
    })
    commit({ ...page, nodes })
    setUpgradeOpen(false)
    toast.success('组件批量升级完成', `${upgrades.length} 个组件已升级至最新版本`)
  }

  const requestDelete = (nodeId: string) => {
    const node = getNodeById(page.nodes, nodeId)
    if (!node) return
    setDeleteTarget(node)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    commit({ ...page, nodes: removeNode(page.nodes, deleteTarget.id) })
    if (selectedId === deleteTarget.id) setSelectedId(null)
    toast.success('组件已删除', `「${deleteTarget.name}」已从页面移除，可使用撤销恢复`)
    setDeleteTarget(null)
  }

  const requestBack = () => {
    if (dirty) setBackConfirm(true)
    else onBack()
  }

  // 快捷键
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const typing =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable || !!target.closest('[contenteditable="true"]')
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        saveRef.current()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !typing) {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y' && !typing) {
        event.preventDefault()
        redo()
        return
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && !typing && selectedId) {
        event.preventDefault()
        requestDelete(selectedId)
      }
      if (event.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  const actions: DesignerActions = {
    select: setSelectedId,
    move: handleMove,
    duplicate: handleDuplicate,
    remove: requestDelete,
    dropNew: handleDropNew,
    moveNode: handleMoveNode,
  }

  const enabledComponents = components.filter((item) => item.status === 'enabled')
  const filteredComponents = enabledComponents.filter((item) => {
    const keyword = libraryQuery.trim().toLowerCase()
    const matchKeyword = !keyword || item.name.toLowerCase().includes(keyword) || item.code.toLowerCase().includes(keyword)
    const matchType = libraryType === 'all' || item.type === libraryType
    return matchKeyword && matchType
  })
  const componentGroups = (Object.keys(COMPONENT_TYPE_LABEL) as Array<keyof typeof COMPONENT_TYPE_LABEL>).map((type) => ({
    type,
    label: COMPONENT_TYPE_LABEL[type],
    items: filteredComponents.filter((item) => item.type === type),
  }))

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#EEF1F5]">
      {/* 区域一：顶部操作栏 */}
      <div className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line bg-white px-3">
        <button
          onClick={requestBack}
          title="返回页面列表"
          className="flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-[12px] text-ink-500 transition hover:bg-[#F5F7FA] hover:text-ink-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden xl:inline">返回列表</span>
        </button>
        <div className="h-5 w-px bg-[#EDF0F4]" />
        <InlinePageName
          value={page.settings.name}
          onCommit={(value) => {
            if (!value || value === page.settings.name) return
            commit({ ...page, settings: { ...page.settings, name: value } })
          }}
        />
        <Badge tone={page.status === 'published' ? 'green' : 'gray'} dot>
          {page.status === 'published' ? '已发布' : '草稿'}
        </Badge>
        {dirty && <Badge tone="amber">未保存</Badge>}
        <div className="flex-1" />
        <div className="flex items-center gap-0.5">
          <IconButton size="sm" title="撤销 (⌘Z)" onClick={undo} disabled={history.current.length === 0}>
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <IconButton size="sm" title="重做 (⇧⌘Z)" onClick={redo} disabled={future.current.length === 0}>
            <Redo2 className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="mx-1 h-5 w-px bg-[#EDF0F4]" />
        <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-[#D9DDE5] bg-white p-0.5">
          {DEVICES.map((item) => (
            <button
              key={item.key}
              onClick={() => setDevice(item.key)}
              title={item.label}
              className={cn(
                'flex h-7 items-center gap-1 rounded px-2 text-[12px] transition-colors',
                device === item.key
                  ? 'bg-[#EEF2F7] font-medium text-ink-800'
                  : 'text-ink-500 hover:text-ink-700',
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="mx-1 h-5 w-px bg-[#EDF0F4]" />
        <div className="flex items-center gap-0.5 rounded-md border border-[#D9DDE5] bg-white px-0.5">
          <button
            onClick={() => setZoom((value) => Math.max(0.4, Math.round((value - 0.05) * 100) / 100))}
            className="flex h-7 w-7 items-center justify-center rounded text-ink-500 hover:bg-[#F1F4F8]"
            title="缩小"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setZoom(0.8)}
            className="w-[46px] text-center text-[11px] text-ink-600 hover:text-brand-600"
            title="恢复 80%"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom((value) => Math.min(1.5, Math.round((value + 0.05) * 100) / 100))}
            className="flex h-7 w-7 items-center justify-center rounded text-ink-500 hover:bg-[#F1F4F8]"
            title="放大"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1" />
        {upgrades.length > 0 && (
          <button
            onClick={() => setUpgradeOpen(true)}
            title={`${upgrades.length} 个组件有新版本`}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 text-[11px] text-amber-800 transition hover:bg-amber-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{upgrades.length} 个组件有新版本</span>
            <span className="xl:hidden">{upgrades.length}</span>
          </button>
        )}
        <Button
          size="sm"
          variant="secondary"
          className="shrink-0"
          icon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => setPreviewOpen(true)}
        >
          预览
        </Button>
        <Button size="sm" variant="primary" className="shrink-0" icon={<Save className="h-3.5 w-3.5" />} onClick={() => savePage()}>
          保存
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="shrink-0"
          icon={<Send className="h-3.5 w-3.5" />}
          onClick={() => setSubmitOpen(true)}
        >
          提交发布
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* 区域二：左侧组件面板 */}
        {leftCollapsed ? (
          <div className="flex w-9 shrink-0 flex-col items-center border-r border-line bg-white py-2">
            <IconButton size="sm" title="展开组件面板" onClick={() => setLeftCollapsed(false)}>
              <PanelLeftOpen className="h-4 w-4" />
            </IconButton>
          </div>
        ) : (
          <div className="flex w-[264px] shrink-0 flex-col border-r border-line bg-white">
            <div className="flex items-center gap-1 border-b border-[#F0F2F5] px-2 py-2">
              <Tabs
                items={[
                  { key: 'library', label: '组件库' },
                  { key: 'tree', label: '页面结构' },
                ]}
                value={leftTab}
                onChange={(value) => setLeftTab(value as 'library' | 'tree')}
                variant="pills"
                className="flex-1"
              />
              <IconButton size="sm" title="收起面板" onClick={() => setLeftCollapsed(true)}>
                <X className="h-3.5 w-3.5" />
              </IconButton>
            </div>

            {leftTab === 'library' ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="px-2.5 pt-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                    <Input
                      value={libraryQuery}
                      onChange={(e) => setLibraryQuery(e.target.value)}
                      placeholder="搜索组件"
                      className="h-8 pl-8 text-[12px]"
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-0.5">
                    {[
                      { key: 'all', label: '全部' },
                      ...(Object.keys(COMPONENT_TYPE_LABEL) as Array<keyof typeof COMPONENT_TYPE_LABEL>).map((key) => ({
                        key,
                        label: COMPONENT_TYPE_LABEL[key],
                      })),
                    ].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => setLibraryType(item.key as typeof libraryType)}
                        className={cn(
                          'rounded px-1.5 py-0.5 text-[10px] transition-colors',
                          libraryType === item.key
                            ? 'bg-brand-50 font-medium text-brand-700'
                            : 'text-ink-400 hover:bg-[#F5F7FA] hover:text-ink-700',
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-2">
                  {componentGroups.map((group) =>
                    group.items.length === 0 ? null : (
                      <div key={group.type} className="mb-3">
                        <div className="mb-1.5 flex items-center gap-1.5 px-0.5">
                          <span className="text-[10.5px] font-medium text-ink-500">{group.label}</span>
                          <span className="text-[9.5px] text-ink-300">{group.items.length}</span>
                          <span className="h-px flex-1 bg-[#F0F2F5]" />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {group.items.map((item) => (
                            <div
                              key={item.id}
                              draggable
                              onDragStart={(event) => {
                                event.dataTransfer.setData('application/x-lowcode-component', item.code)
                                event.dataTransfer.effectAllowed = 'copy'
                              }}
                              onClick={() => addFromPalette(item)}
                              title={item.description}
                              className="group relative flex cursor-grab flex-col gap-1.5 rounded-md border border-[#EAEDF3] bg-white px-2 py-2 transition hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-sm active:cursor-grabbing"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded bg-[#F3F6FA] text-ink-500 group-hover:bg-white group-hover:text-brand-600">
                                  <ComponentIcon icon={item.icon} className="h-3.5 w-3.5" />
                                </span>
                                <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink-700">{item.name}</span>
                              </div>
                              <span className="truncate pl-0.5 font-mono text-[9px] text-ink-300">{item.code}</span>
                              <button
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setInfoComponent(item)
                                }}
                                className="absolute right-1 top-1 hidden rounded p-0.5 text-ink-300 hover:bg-white hover:text-brand-600 group-hover:block"
                                title="查看组件说明"
                              >
                                <Info className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ),
                  )}
                  {filteredComponents.length === 0 && (
                    <p className="py-10 text-center text-[11px] text-ink-400">未找到匹配的组件</p>
                  )}
                </div>
                <div className="border-t border-[#F0F2F5] px-3 py-2 text-[9.5px] leading-4 text-ink-400">
                  拖拽组件至画布，或点击添加到当前选中容器
                </div>
              </div>
            ) : (
              <StructureTree
                page={page}
                components={components}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onMoveNode={handleMoveNode}
                onDropNew={handleDropNew}
                onDuplicate={handleDuplicate}
                onDeleteNode={requestDelete}
              />
            )}
          </div>
        )}

        {/* 区域三：中央画布 */}
        <div className="relative flex min-w-0 flex-1 flex-col">
          {upgrades.length > 0 && (
            <div className="flex h-8 shrink-0 items-center gap-2 border-b border-amber-100 bg-amber-50/80 px-3 text-[11px] text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="flex-1">
                检测到 {upgrades.length} 个组件实例存在新版本，升级前将进行属性与样式兼容性检查。
              </span>
              <button onClick={() => setUpgradeOpen(true)} className="rounded border border-amber-300 bg-white/70 px-1.5 py-0.5 text-[10.5px] hover:bg-white">
                查看差异
              </button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-auto canvas-grid p-6">
            <div className="mx-auto" style={{ width: deviceWidth * zoom }}>
              <div
                className={cn(
                  'overflow-hidden bg-white shadow-[0_8px_28px_rgba(16,24,40,0.16)]',
                  device === 'desktop' ? 'rounded-[3px]' : 'rounded-[14px] border-[6px] border-[#1F2937]',
                )}
                style={{ width: deviceWidth, zoom } as React.CSSProperties}
              >
                <PageRenderer
                  page={page}
                  components={components}
                  specs={specs}
                  themes={themes}
                  surfaceWidth={deviceWidth}
                  mode="design"
                  selectedId={selectedId}
                  actions={actions}
                />
              </div>
              <div className="mt-2 text-center text-[10px] text-[#9AA6B8]">
                {DEVICES.find((item) => item.key === device)!.label} · {deviceWidth}px · {Math.round(zoom * 100)}%
              </div>
            </div>
          </div>

          {/* 区域五：底部状态栏 */}
          <div className="flex h-8 shrink-0 items-center gap-4 border-t border-line bg-white px-3 text-[10px] text-ink-400">
            <span className="flex items-center gap-1">
              <Monitor className="h-3 w-3" />
              {deviceWidth} px
            </span>
            <span className="h-3 w-px bg-[#EEF1F5]" />
            <span className="flex items-center gap-1">
              <Layers className="h-3 w-3" />
              {countNodes(page.nodes)} 个节点
            </span>
            <span className="h-3 w-px bg-[#EEF1F5]" />
            <span className="max-w-[220px] truncate">
              选中：{selectedNode ? selectedNode.name : '页面（未选中组件）'}
            </span>
            <span className="h-3 w-px bg-[#EEF1F5]" />
            <span className={cn(dirty ? 'text-amber-600' : 'text-emerald-600')}>
              {dirty ? '未保存更改' : `已保存 ${lastSaved}`}
            </span>
            <div className="flex-1" />
            <span className="hidden items-center gap-1 lg:flex">
              ⌘S 保存 · ⌘Z 撤销 · Delete 删除
            </span>
            <span className="h-3 w-px bg-[#EEF1F5]" />
            <span>{Math.round(zoom * 100)}%</span>
          </div>
        </div>

        {/* 区域四：右侧属性面板 */}
        {rightCollapsed ? (
          <div className="flex w-9 shrink-0 flex-col items-center border-l border-line bg-white py-2">
            <IconButton size="sm" title="展开属性面板" onClick={() => setRightCollapsed(false)}>
              <PanelRightOpen className="h-4 w-4" />
            </IconButton>
          </div>
        ) : (
          <div className="relative flex w-[328px] shrink-0 flex-col border-l border-line bg-white">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] px-2 py-1">
              <span className="pl-2 text-[10px] font-medium tracking-wide text-ink-400">属性配置</span>
              <IconButton size="sm" title="收起面板" onClick={() => setRightCollapsed(true)}>
                <X className="h-3.5 w-3.5" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1">
              <DesignerInspector
                page={page}
                node={selectedNode}
                parent={parentNode}
                component={selectedComponent}
                theme={theme}
                themes={themes}
                specs={specs}
                styleSpecs={store.styleSpecs}
                hasUpgrade={nodeUpgrade ? { latestVersion: nodeUpgrade.latestVersion, changes: nodeUpgrade.changes } : undefined}
                onPropChange={updateProps}
                onStyleChange={updateStyle}
                onResetStyle={resetStyle}
                onResetAllStyles={resetAllStyles}
                onLayoutChange={updateLayout}
                onSettingsChange={updateSettings}
                onThemeOverride={updateThemeOverride}
                onUpgrade={() => setUpgradeOpen(true)}
              />
            </div>
          </div>
        )}
      </div>

      {/* 预览 */}
      {previewOpen && (
        <PagePreview
          page={page}
          components={components}
          specs={specs}
          themes={themes}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      {/* 组件说明 */}
      <ComponentInfoModal component={infoComponent} onClose={() => setInfoComponent(null)} onAdd={(def) => { setInfoComponent(null); addFromPalette(def) }} />

      {/* 删除确认 */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="删除组件"
        message={
          deleteTarget?.children && deleteTarget.children.length > 0
            ? `「${deleteTarget?.name}」包含 ${countNodes(deleteTarget.children)} 个子组件，删除后子组件将一并移除。可通过撤销恢复。`
            : `确认删除「${deleteTarget?.name || ''}」？删除后可通过撤销恢复。`
        }
        confirmText="确认删除"
        danger
      />

      {/* 返回列表确认 */}
      <Modal
        open={backConfirm}
        onClose={() => setBackConfirm(false)}
        width="sm"
        title="返回页面列表"
        description="当前页面存在未保存的修改，请选择离开方式。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBackConfirm(false)}>
              取消
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setBackConfirm(false)
                onBack()
              }}
            >
              放弃更改
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                savePage()
                setBackConfirm(false)
                onBack()
              }}
            >
              保存并返回
            </Button>
          </>
        }
      >
        <div className="rounded-md border border-amber-100 bg-amber-50/60 px-3 py-2.5 text-[12px] leading-5 text-amber-800">
          放弃更改后，本次对页面结构、组件属性与样式的调整将丢失。
        </div>
      </Modal>

      {/* 版本升级 */}
      <UpgradeModal
        open={upgradeOpen}
        upgrades={upgrades}
        onClose={() => setUpgradeOpen(false)}
        onUpgrade={(nodeId) => {
          handleUpgradeNode(nodeId)
          const remaining = upgrades.filter((item) => item.nodeId !== nodeId)
          if (remaining.length === 0) setUpgradeOpen(false)
        }}
        onUpgradeAll={handleUpgradeAll}
      />

      {/* 提交发布 */}
      <Modal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        width="sm"
        title="提交发布申请"
        description="设计成果将提交至应用发布中心，由发布流程完成构建与上线。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubmitOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!submitNote.trim()) {
                  toast.error('请填写版本说明')
                  return
                }
                setSubmitOpen(false)
                toast.success('已提交发布申请', '应用发布中心将基于最新保存的设计成果进行构建')
              }}
            >
              提交申请
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-md bg-[#F7F9FC] px-3 py-2.5 text-[11.5px] leading-5 text-ink-500">
            页面：<span className="font-medium text-ink-800">{page.settings.name}</span>
            <br />
            版本：v1.2.0 · 设计快照需先在「设计版本」中创建后再提交。
          </div>
          <Field label="发布环境" required>
            <Select
              value={submitEnv}
              onChange={(e) => setSubmitEnv(e.target.value)}
              options={[
                { label: '生产环境', value: 'production' },
                { label: '预发布环境', value: 'staging' },
              ]}
            />
          </Field>
          <Field label="版本说明" required>
            <Textarea value={submitNote} onChange={(e) => setSubmitNote(e.target.value)} placeholder="说明本次设计变更内容" />
          </Field>
        </div>
      </Modal>
    </div>
  )
}

function InlinePageName({ value, onCommit }: { value: string; onCommit: (value: string) => void }) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  React.useEffect(() => setDraft(value), [value])
  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="flex h-7 max-w-[220px] items-center gap-1 rounded px-1.5 text-[13px] font-medium text-ink-900 transition hover:bg-[#F5F7FA]"
        title="点击编辑页面名称"
      >
        <span className="truncate">{value}</span>
      </button>
    )
  }
  return (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setEditing(false)
        onCommit(draft.trim())
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
        if (e.key === 'Escape') {
          setDraft(value)
          setEditing(false)
        }
      }}
      className="h-7 w-[190px] rounded border border-brand-400 px-1.5 text-[13px] font-medium text-ink-900 outline-none ring-2 ring-brand-500/15"
    />
  )
}

function ComponentInfoModal({
  component,
  onClose,
  onAdd,
}: {
  component: ComponentDef | null
  onClose: () => void
  onAdd: (component: ComponentDef) => void
}) {
  return (
    <Modal
      open={!!component}
      onClose={onClose}
      width="sm"
      title="组件说明"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            关闭
          </Button>
          <Button variant="primary" onClick={() => component && onAdd(component)}>
            添加到页面
          </Button>
        </>
      }
    >
      {component && (
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6EBF2] bg-[#F7F9FC] text-ink-600">
              <ComponentIcon icon={component.icon} className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[14px] font-semibold text-ink-900">{component.name}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">
                <span className="font-mono">{component.code}</span> · {COMPONENT_TYPE_LABEL[component.type]} · v{component.version}
              </p>
            </div>
          </div>
          <p className="mt-3 text-[12px] leading-6 text-ink-600">{component.description}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: '配置属性', value: `${component.props.length} 项` },
              { label: '样式映射', value: `${component.styleMappings.length} 项` },
              { label: '事件 / 插槽', value: `${component.events.length} / ${component.slots.length}` },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-2.5 py-2">
                <p className="text-[9.5px] text-ink-400">{item.label}</p>
                <p className="mt-0.5 text-[12px] font-medium text-ink-700">{item.value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-md bg-brand-50/60 px-3 py-2 text-[10.5px] leading-4 text-brand-800">
            该组件的样式面板将根据 SD-078 的样式映射动态生成，不会出现无效样式项。
          </p>
        </div>
      )}
    </Modal>
  )
}

function UpgradeModal({
  open,
  upgrades,
  onClose,
  onUpgrade,
  onUpgradeAll,
}: {
  open: boolean
  upgrades: ReturnType<typeof getComponentUpgrades>
  onClose: () => void
  onUpgrade: (nodeId: string) => void
  onUpgradeAll: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      width="lg"
      title="组件版本升级"
      description="组件规范升级不会自动影响已有页面。请确认版本差异后主动升级。"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            稍后处理
          </Button>
          <Button variant="primary" onClick={onUpgradeAll} disabled={upgrades.length === 0}>
            全部升级（{upgrades.length}）
          </Button>
        </>
      }
    >
      {upgrades.length === 0 ? (
        <div className="py-8 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="mt-2 text-[13px] font-medium text-ink-700">所有组件均为最新版本</p>
          <p className="mt-1 text-[11px] text-ink-400">组件规范升级后可在此查看差异并升级对应实例。</p>
        </div>
      ) : (
        <div className="space-y-3">
          {upgrades.map((upgrade) => (
            <div key={upgrade.nodeId} className="rounded-lg border border-[#E8ECF2] bg-white">
              <div className="flex flex-wrap items-center gap-2 border-b border-[#F2F4F7] px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-medium text-ink-800">{upgrade.nodeName}</span>
                    <Badge tone="gray" size="sm">
                      {upgrade.componentName}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-ink-400">
                    实例版本 v{upgrade.currentVersion} → 最新版本 v{upgrade.latestVersion}
                  </p>
                </div>
                <Button size="xs" variant="primary" onClick={() => onUpgrade(upgrade.nodeId)}>
                  升级此实例
                </Button>
              </div>
              <div className="px-4 py-3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10.5px] font-medium text-ink-500">版本变更</p>
                    <ul className="mt-1.5 space-y-1">
                      {upgrade.changes.map((change) => (
                        <li key={change} className="flex items-start gap-1.5 text-[11px] leading-4 text-ink-600">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                          {change}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-medium text-ink-500">兼容性检查</p>
                    <div className="mt-1.5 space-y-1 rounded-md border border-emerald-100 bg-emerald-50/50 px-2.5 py-2 text-[10.5px] leading-4 text-emerald-700">
                      <p className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        新增属性 {upgrade.addedProps.length} 项，未设置时使用默认值
                      </p>
                      <p className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        新增样式 {upgrade.addedStyles.length} 项，继承组件默认样式
                      </p>
                      <p className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        现有属性与样式无破坏性变更
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <div className="flex items-start gap-2 rounded-md border border-amber-100 bg-amber-50/60 px-3 py-2 text-[10.5px] leading-4 text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            升级后页面实例将引用新组件版本，建议升级后预览确认渲染效果，再保存设计成果。
          </div>
        </div>
      )}
    </Modal>
  )
}
