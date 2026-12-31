import React from 'react'
import {
  AlertCircle,
  Boxes,
  Check,
  ChevronRight,
  Copy,
  History,
  Layers,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type {
  ComponentDef,
  ComponentEventDef,
  ComponentPropDef,
  ComponentSlotDef,
  ComponentTypeKey,
  ComponentVersionRecord,
  StyleSpec,
  DataType,
  EnumOption,
} from '@/types'
import { COMPONENT_TYPE_LABEL } from '@/types'
import { useStore } from '@/store/useStore'
import { cn, formatDateTime } from '@/lib/utils'
import { ComponentIcon } from '@/components/designer/ComponentIcon'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Switch, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { SpecValueInput } from '@/components/common/SpecValueInput'
import { ManagementPage, PageHeader } from '@/components/layout/PageHeader'
import { PageRenderer } from '@/components/designer/DesignRenderer'

const ICON_OPTIONS = [
  { value: 'input', label: '输入框' },
  { value: 'button', label: '按钮' },
  { value: 'select', label: '下拉选择' },
  { value: 'radio', label: '单选框' },
  { value: 'calendar', label: '日期' },
  { value: 'table', label: '表格' },
  { value: 'card', label: '卡片' },
  { value: 'text', label: '文本' },
  { value: 'grid', label: '栅格' },
  { value: 'image', label: '图片' },
  { value: 'pagination', label: '分页' },
  { value: 'section', label: '区域' },
]

const DATA_TYPES: DataType[] = ['String', 'Number', 'Boolean', 'Enum', 'Color', 'Date', 'Reference']

const typeToneMap: Record<ComponentTypeKey, 'blue' | 'gray' | 'purple' | 'cyan'> = {
  basic: 'gray',
  form: 'blue',
  layout: 'purple',
  data: 'cyan',
}

function parseOptions(text: string): EnumOption[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [first, second] = line.split(/[=:：]/)
      const value = (second ?? first).trim()
      const label = (second ? first : first).trim()
      return { label, value }
    })
}

function formatOptions(options?: EnumOption[]) {
  if (!options || options.length === 0) return ''
  return options.map((item) => `${item.label}=${item.value}`).join('\n')
}

export function ComponentManagePage() {
  const store = useStore()
  const toast = useToast()
  const [selectedId, setSelectedId] = React.useState<string | null>(() => {
    const focus = sessionStorage.getItem('lc-focus-component')
    if (focus) {
      sessionStorage.removeItem('lc-focus-component')
      const found = store.components.find((item) => item.code === focus)
      if (found) return found.id
    }
    return store.components[0]?.id ?? null
  })
  const [tab, setTab] = React.useState('basic')
  const [query, setQuery] = React.useState('')
  const [typeFilter, setTypeFilter] = React.useState<'all' | ComponentTypeKey>('all')

  const [infoModal, setInfoModal] = React.useState<{ open: boolean; mode: 'create' | 'edit'; component?: ComponentDef }>({
    open: false,
    mode: 'create',
  })
  const [propModal, setPropModal] = React.useState<{ open: boolean; prop?: ComponentPropDef }>({ open: false })
  const [mappingModal, setMappingModal] = React.useState<{ open: boolean; mappingId?: string }>({ open: false })
  const [eventModal, setEventModal] = React.useState<{ open: boolean; event?: ComponentEventDef }>({ open: false })
  const [slotModal, setSlotModal] = React.useState<{ open: boolean; slot?: ComponentSlotDef }>({ open: false })
  const [confirm, setConfirm] = React.useState<{
    title: string
    message: React.ReactNode
    confirmText?: string
    danger?: boolean
    onConfirm: () => void
  } | null>(null)

  const selected = store.components.find((item) => item.id === selectedId) || store.components[0]

  React.useEffect(() => {
    if (!selected && store.components.length > 0) setSelectedId(store.components[0].id)
  }, [selected, store.components])

  const filtered = store.components.filter((component) => {
    const keyword = query.trim().toLowerCase()
    const matchQuery =
      !keyword ||
      component.name.toLowerCase().includes(keyword) ||
      component.code.toLowerCase().includes(keyword) ||
      component.description.toLowerCase().includes(keyword)
    const matchType = typeFilter === 'all' || component.type === typeFilter
    return matchQuery && matchType
  })

  const typeCounts = React.useMemo(() => {
    const map: Record<string, number> = { all: store.components.length }
    store.components.forEach((item) => {
      map[item.type] = (map[item.type] || 0) + 1
    })
    return map
  }, [store.components])

  if (!selected) {
    return (
      <ManagementPage>
        <PageHeader title="组件管理" badge={<Badge tone="blue">SD-078</Badge>} description="管理平台标准 UI 组件。" />
        <EmptyState title="暂无组件" description="创建第一个标准组件，开始定义平台的 UI 规范。" />
      </ManagementPage>
    )
  }

  const mappingCount = selected.styleMappings.length
  const propCount = selected.props.length
  const eventCount = selected.events.length + selected.slots.length

  const specsMap = Object.fromEntries(store.styleSpecs.map((spec) => [spec.id, spec]))

  const handleDuplicate = () => {
    store.duplicateComponent(selected.id)
    toast.success('组件已复制', `已生成「${selected.name} 副本」，状态为停用`)
  }

  const handleToggleStatus = () => {
    const nextEnabled = selected.status === 'disabled'
    if (nextEnabled) {
      store.toggleComponentStatus(selected.id)
      toast.success('组件已启用', `${selected.name} 现在可用于页面设计`)
      return
    }
    setConfirm({
      title: '停用组件',
      message: (
        <>
          停用后，「{selected.name}」将无法在页面设计器的组件库中添加，已使用该组件的页面不受影响。
        </>
      ),
      confirmText: '确认停用',
      danger: true,
      onConfirm: () => {
        store.toggleComponentStatus(selected.id)
        toast.success('组件已停用', `${selected.name} 已从组件库中隐藏`)
      },
    })
  }

  const handleDeleteComponent = () => {
    toast.error('无权限操作', '当前角色为「产品设计」，仅平台管理员可删除标准组件')
  }

  return (
    <ManagementPage fixed className="gap-4">
      <PageHeader
        title="组件管理"
        badge={<Badge tone="blue">SD-078</Badge>}
        description="管理平台所有标准 UI 组件，维护基础信息、配置属性、事件插槽及与样式规范的映射关系。"
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setInfoModal({ open: true, mode: 'create' })}
          >
            新建组件
          </Button>
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-lg border border-line bg-white shadow-card">
        {/* 左侧组件列表 */}
        <div className="flex w-[326px] shrink-0 flex-col border-r border-[#EDF0F4]">
          <div className="border-b border-[#F0F2F5] px-4 pb-3 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold text-ink-800">标准组件</h2>
                <span className="rounded bg-[#F1F4F8] px-1.5 py-0.5 text-[10px] text-ink-500">{store.components.length}</span>
              </div>
              <span className="text-[10px] text-ink-400">SD-078</span>
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索组件名称或编码"
                className="h-8 pl-8 text-[12px]"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {[
                { key: 'all', label: '全部' },
                ...(Object.keys(COMPONENT_TYPE_LABEL) as ComponentTypeKey[]).map((key) => ({
                  key,
                  label: COMPONENT_TYPE_LABEL[key],
                })),
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setTypeFilter(item.key as 'all' | ComponentTypeKey)}
                  className={cn(
                    'rounded px-1.5 py-1 text-[11px] transition-colors',
                    typeFilter === item.key
                      ? 'bg-brand-50 font-medium text-brand-700'
                      : 'text-ink-500 hover:bg-[#F5F7FA] hover:text-ink-800',
                  )}
                >
                  {item.label}
                  <span className="ml-1 text-[10px] text-ink-400">{typeCounts[item.key] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <EmptyState compact title="没有匹配的组件" description="尝试调整搜索关键字或分类筛选。" />
            ) : (
              <div className="space-y-0.5">
                {filtered.map((component) => {
                  const active = component.id === selected.id
                  return (
                    <button
                      key={component.id}
                      onClick={() => setSelectedId(component.id)}
                      className={cn(
                        'group flex w-full items-center gap-2.5 rounded-md border px-2 py-2 text-left transition-colors',
                        active
                          ? 'border-brand-100 bg-brand-50/70'
                          : 'border-transparent hover:border-[#EDF0F4] hover:bg-[#F8FAFC]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border',
                          active
                            ? 'border-brand-100 bg-white text-brand-600'
                            : 'border-[#EDF0F4] bg-[#F7F9FC] text-ink-500',
                        )}
                      >
                        <ComponentIcon icon={component.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'truncate text-[13px]',
                              active ? 'font-medium text-brand-800' : 'font-medium text-ink-800',
                            )}
                          >
                            {component.name}
                          </span>
                          <span className="shrink-0 rounded bg-white/80 px-1 py-px font-mono text-[9.5px] text-ink-400">
                            v{component.version}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span className="truncate font-mono text-[10px] text-ink-400">{component.code}</span>
                          <span className="h-1 w-1 shrink-0 rounded-full bg-[#D1D5DB]" />
                          <span className="shrink-0 text-[10px] text-ink-400">
                            {COMPONENT_TYPE_LABEL[component.type]}
                          </span>
                        </span>
                      </span>
                      <span
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          component.status === 'enabled' ? 'bg-emerald-500' : 'bg-gray-300',
                        )}
                        title={component.status === 'enabled' ? '已启用' : '已停用'}
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <div className="border-t border-[#F0F2F5] px-4 py-2.5 text-[10px] text-ink-400">
            共 {filtered.length} 个组件 · 组件样式映射不单独作为菜单
          </div>
        </div>

        {/* 右侧组件详情 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-b border-[#F0F2F5] px-5 pb-0 pt-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E6EBF2] bg-[#F7F9FC] text-ink-600">
                  <ComponentIcon icon={selected.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-semibold text-ink-900">{selected.name}</h2>
                    <span className="font-mono text-[11px] text-ink-400">{selected.code}</span>
                    <Badge tone={typeToneMap[selected.type]}>{COMPONENT_TYPE_LABEL[selected.type]}</Badge>
                    <StatusBadge enabled={selected.status === 'enabled'} />
                  </div>
                  <p className="mt-1 max-w-[560px] text-[12px] leading-5 text-ink-500">{selected.description}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => setInfoModal({ open: true, mode: 'edit', component: selected })}
                >
                  编辑
                </Button>
                <Button size="sm" variant="secondary" icon={<Copy className="h-3.5 w-3.5" />} onClick={handleDuplicate}>
                  复制
                </Button>
                <Button size="sm" variant="secondary" onClick={handleToggleStatus}>
                  {selected.status === 'enabled' ? '停用' : '启用'}
                </Button>
                <Popover
                  width={180}
                  trigger={({ toggle }) => (
                    <IconButton size="sm" onClick={toggle} title="更多操作">
                      <MoreHorizontal className="h-4 w-4" />
                    </IconButton>
                  )}
                >
                  {(close) => (
                    <div>
                      <button
                        onClick={() => {
                          toast.info('版本对比', '请在组件版本记录中查看 v1.0.0 与当前版本的差异（演示）')
                          close()
                        }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
                      >
                        <History className="h-3.5 w-3.5 text-ink-400" />
                        查看版本差异
                      </button>
                      <button
                        onClick={() => {
                          handleDeleteComponent()
                          close()
                        }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-[12px] text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        删除组件
                      </button>
                    </div>
                  )}
                </Popover>
              </div>
            </div>

            <div className="mt-3">
              <Tabs
                value={tab}
                onChange={setTab}
                items={[
                  { key: 'basic', label: '基础信息' },
                  { key: 'props', label: '配置属性', count: propCount },
                  { key: 'styles', label: '样式映射', count: mappingCount },
                  { key: 'events', label: '事件与插槽', count: eventCount },
                ]}
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[#FCFDFE] p-5">
            {tab === 'basic' && (
              <BasicInfoTab
                component={selected}
                onEdit={() => setInfoModal({ open: true, mode: 'edit', component: selected })}
                onDelete={handleDeleteComponent}
              />
            )}

            {tab === 'props' && (
              <div>
                <SectionToolbar
                  title="配置属性"
                  description="维护组件的功能配置属性，页面设计时由右侧属性面板动态渲染。"
                  action={
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setPropModal({ open: true })}
                    >
                      添加属性
                    </Button>
                  }
                />
                {selected.props.length === 0 ? (
                  <EmptyState
                    compact
                    title="尚未配置属性"
                    description="添加占位提示、默认值、禁用等配置属性。"
                    action={
                      <Button size="sm" variant="secondary" onClick={() => setPropModal({ open: true })}>
                        添加第一个属性
                      </Button>
                    }
                  />
                ) : (
                  <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>属性名称</th>
                          <th>编码</th>
                          <th>数据类型</th>
                          <th>默认值</th>
                          <th>必填</th>
                          <th className="text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.props.map((prop) => (
                          <tr key={prop.id} className="group">
                            <td>
                              <div className="font-medium text-ink-800">{prop.name}</div>
                              {prop.description && <div className="mt-0.5 text-[11px] text-ink-400">{prop.description}</div>}
                            </td>
                            <td>
                              <code className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[11px] text-ink-600">
                                {prop.code}
                              </code>
                            </td>
                            <td>
                              <Badge tone="gray">{prop.dataType}</Badge>
                            </td>
                            <td>
                              <span className="font-mono text-[11.5px] text-ink-600">
                                {prop.defaultValue === '' ? <span className="text-ink-300">空</span> : prop.defaultValue}
                              </span>
                            </td>
                            <td>{prop.required ? <Badge tone="amber">必填</Badge> : <span className="text-ink-300">—</span>}</td>
                            <td className="text-right">
                              <div className="flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                                <button
                                  onClick={() => setPropModal({ open: true, prop })}
                                  className="rounded px-2 py-1 text-[11px] text-brand-600 hover:bg-brand-50"
                                >
                                  编辑
                                </button>
                                <button
                                  onClick={() =>
                                    setConfirm({
                                      title: '删除配置属性',
                                      message: `确认删除属性「${prop.name}（${prop.code}）」？已配置该属性的页面实例将丢失取值。`,
                                      confirmText: '删除',
                                      danger: true,
                                      onConfirm: () => {
                                        store.deleteComponentProp(selected.id, prop.id)
                                        toast.success('属性已删除', prop.name)
                                      },
                                    })
                                  }
                                  className="rounded px-2 py-1 text-[11px] text-red-500 hover:bg-red-50"
                                >
                                  删除
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'styles' && (
              <div>
                <SectionToolbar
                  title="样式映射"
                  description="组件支持的样式项来自「样式规范」，此处仅建立映射并设置默认值，不重复创建样式规范。"
                  action={
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setMappingModal({ open: true })}
                    >
                      添加样式项
                    </Button>
                  }
                />
                <div className="mt-3 flex items-start gap-2 rounded-md border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-[11.5px] leading-5 text-brand-800">
                  <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    样式映射属于组件聚合内部对象。页面设计器中选中该组件时，右侧「样式」面板将根据此映射清单动态生成，
                    {selected.code === 'Image' ? '例如图片组件不会出现字体粗细等无效样式。' : '不同组件展示的样式项互不相同。'}
                  </span>
                </div>

                {selected.styleMappings.length === 0 ? (
                  <EmptyState
                    compact
                    title="尚未配置样式映射"
                    description="从样式规范中选择样式项，建立组件可配置的视觉样式清单。"
                    action={
                      <Button size="sm" variant="secondary" onClick={() => setMappingModal({ open: true })}>
                        添加样式项
                      </Button>
                    }
                  />
                ) : (
                  <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>样式项</th>
                          <th>类型</th>
                          <th>默认值</th>
                          <th>必填</th>
                          <th>取值约束</th>
                          <th className="text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.styleMappings.map((mapping) => {
                          const spec = specsMap[mapping.styleSpecId]
                          if (!spec) return null
                          return (
                            <tr key={mapping.id} className="group">
                              <td>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-ink-800">{spec.name}</span>
                                  <code className="rounded bg-[#F5F7FA] px-1 py-0.5 font-mono text-[10px] text-ink-400">
                                    {spec.code}
                                  </code>
                                  {mapping.sinceVersion && (
                                    <Badge tone="gray" size="sm">
                                      v{mapping.sinceVersion} 新增
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td>
                                <div className="flex items-center gap-1.5">
                                  <Badge tone="gray">{spec.category}</Badge>
                                  <span className="text-[11px] text-ink-400">{spec.dataType}</span>
                                </div>
                              </td>
                              <td>
                                <StyleValuePreview spec={spec} value={mapping.defaultValue} />
                              </td>
                              <td>{mapping.required ? <Badge tone="amber">必填</Badge> : <span className="text-ink-300">可选</span>}</td>
                              <td>
                                <span className="text-[11.5px] text-ink-500">{mapping.constraint || '—'}</span>
                              </td>
                              <td className="text-right">
                                <div className="flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                                  <button
                                    onClick={() => setMappingModal({ open: true, mappingId: mapping.id })}
                                    className="rounded px-2 py-1 text-[11px] text-brand-600 hover:bg-brand-50"
                                  >
                                    配置
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirm({
                                        title: '移除样式项',
                                        message: `确认移除「${spec.name}」样式映射？页面实例中已配置的该样式值将不再生效。`,
                                        confirmText: '移除',
                                        danger: true,
                                        onConfirm: () => {
                                          store.deleteStyleMapping(selected.id, mapping.id)
                                          toast.success('样式映射已移除', spec.name)
                                        },
                                      })
                                    }
                                    className="rounded px-2 py-1 text-[11px] text-red-500 hover:bg-red-50"
                                  >
                                    移除
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'events' && (
              <div className="space-y-5">
                <div>
                  <SectionToolbar
                    title="事件定义"
                    description="组件对外暴露的交互事件，可在页面逻辑编排中绑定动作。"
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() => setEventModal({ open: true })}
                      >
                        添加事件
                      </Button>
                    }
                  />
                  {selected.events.length === 0 ? (
                    <EmptyState compact title="暂无事件" description="为组件添加交互事件。" />
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>事件名称</th>
                            <th>编码</th>
                            <th>描述</th>
                            <th className="text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.events.map((event) => (
                            <tr key={event.id} className="group">
                              <td className="font-medium">{event.name}</td>
                              <td>
                                <code className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[11px] text-ink-600">
                                  {event.code}
                                </code>
                              </td>
                              <td className="text-ink-500">{event.description}</td>
                              <td className="text-right">
                                <div className="flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                                  <button
                                    onClick={() => setEventModal({ open: true, event })}
                                    className="rounded px-2 py-1 text-[11px] text-brand-600 hover:bg-brand-50"
                                  >
                                    编辑
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirm({
                                        title: '删除事件',
                                        message: `确认删除事件「${event.name}」？已绑定该事件的页面逻辑将失效。`,
                                        confirmText: '删除',
                                        danger: true,
                                        onConfirm: () => {
                                          store.deleteComponentEvent(selected.id, event.id)
                                          toast.success('事件已删除', event.name)
                                        },
                                      })
                                    }
                                    className="rounded px-2 py-1 text-[11px] text-red-500 hover:bg-red-50"
                                  >
                                    删除
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <SectionToolbar
                    title="插槽定义"
                    description="声明组件可接收子内容的区域，并约束允许放置的组件类型。"
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() => setSlotModal({ open: true })}
                      >
                        添加插槽
                      </Button>
                    }
                  />
                  {selected.slots.length === 0 ? (
                    <EmptyState compact title="暂无插槽" description="为容器型组件声明内容插槽。" />
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>插槽名称</th>
                            <th>编码</th>
                            <th>允许组件</th>
                            <th>多个组件</th>
                            <th className="text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.slots.map((slot) => (
                            <tr key={slot.id} className="group">
                              <td>
                                <div className="font-medium">{slot.name}</div>
                                <div className="mt-0.5 text-[11px] text-ink-400">{slot.description}</div>
                              </td>
                              <td>
                                <code className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[11px] text-ink-600">
                                  {slot.code}
                                </code>
                              </td>
                              <td>
                                <div className="flex flex-wrap gap-1">
                                  {slot.allowedComponents.map((item) => (
                                    <Badge key={item} tone="gray" size="sm">
                                      {item}
                                    </Badge>
                                  ))}
                                </div>
                              </td>
                              <td>{slot.allowMultiple ? <Badge tone="green">允许</Badge> : <Badge tone="gray">仅一个</Badge>}</td>
                              <td className="text-right">
                                <div className="flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                                  <button
                                    onClick={() => setSlotModal({ open: true, slot })}
                                    className="rounded px-2 py-1 text-[11px] text-brand-600 hover:bg-brand-50"
                                  >
                                    配置
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirm({
                                        title: '删除插槽',
                                        message: `确认删除插槽「${slot.name}」？已放置到该插槽的组件将失去容器约束。`,
                                        confirmText: '删除',
                                        danger: true,
                                        onConfirm: () => {
                                          store.deleteComponentSlot(selected.id, slot.id)
                                          toast.success('插槽已删除', slot.name)
                                        },
                                      })
                                    }
                                    className="rounded px-2 py-1 text-[11px] text-red-500 hover:bg-red-50"
                                  >
                                    删除
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ComponentInfoModal
        open={infoModal.open}
        mode={infoModal.mode}
        initial={infoModal.component}
        existing={store.components}
        onClose={() => setInfoModal({ open: false, mode: 'create' })}
        onSubmit={(data) => {
          if (infoModal.mode === 'create') {
            const created = store.addComponent({
              ...data,
              props: [],
              styleMappings: [],
              events: [],
              slots: [],
              versionHistory: [
                {
                  version: data.version,
                  date: formatDateTime(),
                  note: '首个正式版本',
                  changes: ['初始版本发布'],
                },
              ],
            })
            setSelectedId(created.id)
            setTab('basic')
            toast.success('组件已创建', `${created.name}（${created.code}）已加入标准组件库`)
          } else if (infoModal.component) {
            store.updateComponent(infoModal.component.id, data)
            toast.success('组件信息已保存', infoModal.component.name)
          }
          setInfoModal({ open: false, mode: 'create' })
        }}
      />

      <PropModal
        open={propModal.open}
        initial={propModal.prop}
        existing={selected.props}
        onClose={() => setPropModal({ open: false })}
        onSubmit={(data) => {
          if (propModal.prop) {
            store.updateComponentProp(selected.id, propModal.prop.id, data)
            toast.success('配置属性已更新', data.name)
          } else {
            store.addComponentProp(selected.id, data)
            toast.success('配置属性已添加', `${data.name}（${data.code}）`)
          }
          setPropModal({ open: false })
        }}
      />

      <MappingModal
        open={mappingModal.open}
        component={selected}
        mappingId={mappingModal.mappingId}
        specs={store.styleSpecs}
        onClose={() => setMappingModal({ open: false })}
        onSubmit={(mapping, editingId) => {
          if (editingId) {
            store.updateStyleMapping(selected.id, editingId, mapping)
            toast.success('样式映射已更新')
          } else {
            store.addStyleMapping(selected.id, mapping)
            toast.success('样式项已添加', '组件样式清单已更新，页面设计器将同步生效')
          }
          setMappingModal({ open: false })
        }}
      />

      <EventModal
        open={eventModal.open}
        initial={eventModal.event}
        existing={selected.events}
        onClose={() => setEventModal({ open: false })}
        onSubmit={(data) => {
          if (eventModal.event) {
            store.updateComponentEvent(selected.id, eventModal.event.id, data)
            toast.success('事件已更新', data.name)
          } else {
            store.addComponentEvent(selected.id, data)
            toast.success('事件已添加', data.name)
          }
          setEventModal({ open: false })
        }}
      />

      <SlotModal
        open={slotModal.open}
        initial={slotModal.slot}
        components={store.components}
        onClose={() => setSlotModal({ open: false })}
        onSubmit={(data) => {
          if (slotModal.slot) {
            store.updateComponentSlot(selected.id, slotModal.slot.id, data)
            toast.success('插槽已更新', data.name)
          } else {
            store.addComponentSlot(selected.id, data)
            toast.success('插槽已添加', data.name)
          }
          setSlotModal({ open: false })
        }}
      />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.onConfirm()
          setConfirm(null)
        }}
        title={confirm?.title || ''}
        message={confirm?.message || ''}
        confirmText={confirm?.confirmText}
        danger={confirm?.danger}
      />
    </ManagementPage>
  )
}

function SectionToolbar({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="text-[13px] font-semibold text-ink-800">{title}</h3>
        <p className="mt-0.5 max-w-[640px] text-[11.5px] leading-5 text-ink-400">{description}</p>
      </div>
      {action}
    </div>
  )
}

function StyleValuePreview({ spec, value }: { spec: { dataType: string; options?: EnumOption[] }; value: string }) {
  if (spec.dataType === 'Color') {
    return (
      <div className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded border border-black/5" style={{ backgroundColor: value }} />
        <span className="font-mono text-[11px] text-ink-600">{value}</span>
      </div>
    )
  }
  if (spec.dataType === 'Shadow') {
    const label = spec.options?.find((item) => item.value === value)?.label || value
    return <span className="text-[11.5px] text-ink-600">{label}</span>
  }
  if (spec.dataType === 'Enum') {
    const label = spec.options?.find((item) => item.value === value)?.label || value
    return <span className="text-[11.5px] text-ink-600">{label}</span>
  }
  return <span className="font-mono text-[11.5px] text-ink-600">{value || '—'}</span>
}

function BasicInfoTab({
  component,
  onEdit,
  onDelete,
}: {
  component: ComponentDef
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between border-b border-[#F0F2F5] px-5 py-3">
          <h3 className="text-[13px] font-semibold text-ink-800">基础信息</h3>
          <Button size="xs" variant="secondary" icon={<Pencil className="h-3 w-3" />} onClick={onEdit}>
            编辑信息
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-4 px-5 py-4">
          <InfoItem label="组件名称" value={component.name} />
          <InfoItem label="组件编码" value={<code className="font-mono text-[12px] text-ink-700">{component.code}</code>} />
          <InfoItem label="组件类型" value={<Badge tone={typeToneMap[component.type]}>{COMPONENT_TYPE_LABEL[component.type]}</Badge>} />
          <InfoItem label="组件状态" value={<StatusBadge enabled={component.status === 'enabled'} />} />
          <InfoItem label="组件版本" value={<Badge tone="blue">v{component.version}</Badge>} />
          <InfoItem
            label="组件图标"
            value={
              <span className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded border border-line text-ink-500">
                  <ComponentIcon icon={component.icon} className="h-3 w-3" />
                </span>
                <span className="font-mono text-[11px] text-ink-500">{component.icon}</span>
              </span>
            }
          />
          <InfoItem label="更新时间" value={<span className="text-[12px] text-ink-600">{component.updatedAt}</span>} />
          <InfoItem label="配置属性 / 样式项" value={<span className="text-[12px] text-ink-600">{component.props.length} 个属性 · {component.styleMappings.length} 个样式项</span>} />
        </div>
        <div className="border-t border-[#F0F2F5] px-5 py-4">
          <p className="text-[11px] text-ink-400">组件描述</p>
          <p className="mt-1 text-[12.5px] leading-6 text-ink-700">{component.description}</p>
        </div>
      </div>

      <div className="rounded-lg border border-line bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-ink-800">版本记录</h3>
          <Badge tone="blue">当前 v{component.version}</Badge>
        </div>
        <div className="mt-4 space-y-0">
          {[...component.versionHistory].reverse().map((record, index) => (
            <VersionTimelineItem
              key={record.version}
              record={record}
              last={index === component.versionHistory.length - 1}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-red-100 bg-red-50/40 px-5 py-3.5">
        <div>
          <p className="text-[12.5px] font-medium text-ink-800">删除组件</p>
          <p className="mt-0.5 text-[11px] text-ink-500">标准组件删除后，引用该组件的页面实例将无法渲染，需谨慎操作。</p>
        </div>
        <Button size="sm" variant="secondary" icon={<Lock className="h-3.5 w-3.5" />} onClick={onDelete}>
          删除组件
        </Button>
      </div>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-[92px] shrink-0 pt-0.5 text-[11.5px] text-ink-400">{label}</span>
      <span className="min-w-0 text-[12.5px] text-ink-800">{value}</span>
    </div>
  )
}

function VersionTimelineItem({ record, last }: { record: ComponentVersionRecord; last: boolean }) {
  return (
    <div className="relative flex gap-3 pb-4">
      {!last && <span className="absolute left-[5px] top-3.5 h-full w-px bg-[#E8EDF4]" />}
      <span className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-white bg-brand-500 shadow-[0_0_0_1px_#BFDBFE]" />
      <div className="min-w-0 flex-1 rounded-md border border-[#EDF0F4] bg-[#FBFCFE] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] font-medium text-ink-800">v{record.version}</span>
          <span className="text-[10.5px] text-ink-400">{record.date}</span>
          <Badge tone="gray" size="sm">
            {record.note}
          </Badge>
        </div>
        <ul className="mt-1.5 space-y-0.5">
          {record.changes.map((change) => (
            <li key={change} className="flex items-start gap-1.5 text-[11.5px] text-ink-500">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
              {change}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function ComponentInfoModal({
  open,
  mode,
  initial,
  existing,
  onClose,
  onSubmit,
}: {
  open: boolean
  mode: 'create' | 'edit'
  initial?: ComponentDef
  existing: ComponentDef[]
  onClose: () => void
  onSubmit: (data: Omit<ComponentDef, 'id' | 'props' | 'styleMappings' | 'events' | 'slots' | 'versionHistory' | 'updatedAt'>) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [type, setType] = React.useState<ComponentTypeKey>('basic')
  const [description, setDescription] = React.useState('')
  const [icon, setIcon] = React.useState('button')
  const [status, setStatus] = React.useState<'enabled' | 'disabled'>('enabled')
  const [version, setVersion] = React.useState('1.0.0')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (mode === 'edit' && initial) {
      setName(initial.name)
      setCode(initial.code)
      setType(initial.type)
      setDescription(initial.description)
      setIcon(initial.icon)
      setStatus(initial.status)
      setVersion(initial.version)
    } else {
      setName('')
      setCode('')
      setType('basic')
      setDescription('')
      setIcon('button')
      setStatus('enabled')
      setVersion('1.0.0')
    }
  }, [open, mode, initial])

  const submit = () => {
    if (!name.trim()) return setError('请输入组件名称')
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(code.trim())) return setError('组件编码需以字母开头，仅可包含字母和数字，如 DateRange')
    const duplicated = existing.some(
      (item) => item.code.toLowerCase() === code.trim().toLowerCase() && item.id !== initial?.id,
    )
    if (duplicated) return setError('组件编码已存在，请更换编码')
    if (!description.trim()) return setError('请输入组件描述，说明组件的使用场景')
    setError('')
    onSubmit({
      name: name.trim(),
      code: code.trim(),
      type,
      description: description.trim(),
      icon,
      status,
      version,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '新建标准组件' : '编辑组件信息'}
      description="组件编码创建后应保持稳定，页面实例与样式映射均依赖该编码。"
      width="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit}>
            {mode === 'create' ? '创建组件' : '保存修改'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="组件名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 日期范围选择" />
          </Field>
          <Field label="组件编码" required hint="以字母开头，驼峰命名">
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 DateRange" className="font-mono" />
          </Field>
          <Field label="组件类型" required>
            <Select
              value={type}
              onChange={(e) => setType(e.target.value as ComponentTypeKey)}
              options={(Object.keys(COMPONENT_TYPE_LABEL) as ComponentTypeKey[]).map((key) => ({
                label: COMPONENT_TYPE_LABEL[key],
                value: key,
              }))}
            />
          </Field>
          <Field label="组件图标">
            <Select value={icon} onChange={(e) => setIcon(e.target.value)} options={ICON_OPTIONS} />
          </Field>
          <Field label="组件状态">
            <div className="flex h-9 items-center gap-2">
              <Switch checked={status === 'enabled'} onChange={(checked) => setStatus(checked ? 'enabled' : 'disabled')} />
              <span className="text-[12px] text-ink-600">{status === 'enabled' ? '启用' : '停用'}</span>
            </div>
          </Field>
          <Field label="组件版本" hint={mode === 'edit' ? '版本由组件升级流程维护' : '新建组件默认 1.0.0'}>
            <Input value={version} onChange={(e) => setVersion(e.target.value)} disabled={mode === 'edit'} className="font-mono" />
          </Field>
        </div>
        <Field label="组件描述" required hint="描述组件的能力边界与典型使用场景">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="例如：用于选择起止日期的范围选择组件，支持快捷日期与禁用日期配置。"
          />
        </Field>
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-100 bg-red-50 px-3 py-2 text-[11.5px] text-red-600">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}

function PropModal({
  open,
  initial,
  existing,
  onClose,
  onSubmit,
}: {
  open: boolean
  initial?: ComponentPropDef
  existing: ComponentPropDef[]
  onClose: () => void
  onSubmit: (data: Omit<ComponentPropDef, 'id'>) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [dataType, setDataType] = React.useState<DataType>('String')
  const [defaultValue, setDefaultValue] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [required, setRequired] = React.useState(false)
  const [optionsText, setOptionsText] = React.useState('')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (initial) {
      setName(initial.name)
      setCode(initial.code)
      setDataType(initial.dataType)
      setDefaultValue(initial.defaultValue)
      setDescription(initial.description || '')
      setRequired(!!initial.required)
      setOptionsText(formatOptions(initial.options))
    } else {
      setName('')
      setCode('')
      setDataType('String')
      setDefaultValue('')
      setDescription('')
      setRequired(false)
      setOptionsText('')
    }
  }, [open, initial])

  const submit = () => {
    if (!name.trim()) return setError('请输入属性名称')
    if (!/^[a-z][A-Za-z0-9]*$/.test(code.trim())) return setError('属性编码需以小写字母开头的驼峰命名，如 maxLength')
    if (existing.some((item) => item.code === code.trim() && item.id !== initial?.id)) return setError('属性编码已存在')
    const options = dataType === 'Enum' ? parseOptions(optionsText) : undefined
    if (dataType === 'Enum' && (!options || options.length === 0)) return setError('枚举类型需至少配置一个可选值')
    setError('')
    onSubmit({
      name: name.trim(),
      code: code.trim(),
      dataType,
      defaultValue,
      description: description.trim(),
      required,
      options,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '编辑配置属性' : '添加配置属性'}
      description="配置属性用于页面设计器的「属性」面板动态渲染。"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit}>
            保存
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="属性名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 最大长度" />
          </Field>
          <Field label="属性编码" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 maxLength" className="font-mono" />
          </Field>
          <Field label="数据类型" required>
            <Select
              value={dataType}
              onChange={(e) => setDataType(e.target.value as DataType)}
              options={DATA_TYPES.map((item) => ({ label: item, value: item }))}
            />
          </Field>
          <Field label="默认值">
            {dataType === 'Boolean' ? (
              <div className="flex h-9 items-center gap-2">
                <Switch checked={defaultValue === 'true'} onChange={(checked) => setDefaultValue(String(checked))} />
                <span className="text-[12px] text-ink-500">{defaultValue === 'true' ? 'true' : 'false'}</span>
              </div>
            ) : (
              <Input value={defaultValue} onChange={(e) => setDefaultValue(e.target.value)} placeholder="未填写则为空" />
            )}
          </Field>
        </div>
        {dataType === 'Enum' && (
          <Field label="可选值" required hint="每行一个，格式：显示名称=值，例如 主按钮=primary">
            <Textarea value={optionsText} onChange={(e) => setOptionsText(e.target.value)} placeholder={'主按钮=primary\n次按钮=default'} />
          </Field>
        )}
        <Field label="属性说明">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="简要说明该属性的作用" />
        </Field>
        <div className="flex items-center gap-2">
          <Switch checked={required} onChange={setRequired} />
          <span className="text-[12px] text-ink-600">页面设计时必填</span>
        </div>
        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Modal>
  )
}

function MappingModal({
  open,
  component,
  mappingId,
  specs,
  onClose,
  onSubmit,
}: {
  open: boolean
  component: ComponentDef
  mappingId?: string
  specs: StyleSpec[]
  onClose: () => void
  onSubmit: (mapping: Omit<import('@/types').ComponentStyleMapping, 'id'>, editingId?: string) => void
}) {
  const editing = component.styleMappings.find((item) => item.id === mappingId)
  const mappedSpecIds = component.styleMappings.map((item) => item.styleSpecId)
  const availableSpecs = specs.filter((spec) => spec.enabled && (editing ? spec.id === editing.styleSpecId : !mappedSpecIds.includes(spec.id)))
  const [specId, setSpecId] = React.useState('')
  const [defaultValue, setDefaultValue] = React.useState('')
  const [required, setRequired] = React.useState(true)
  const [constraint, setConstraint] = React.useState('')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (editing) {
      setSpecId(editing.styleSpecId)
      setDefaultValue(editing.defaultValue)
      setRequired(editing.required)
      setConstraint(editing.constraint || '')
    } else if (availableSpecs[0]) {
      setSpecId(availableSpecs[0].id)
      setDefaultValue(availableSpecs[0].defaultValue)
      setRequired(true)
      setConstraint('')
    } else {
      setSpecId('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mappingId])

  const spec = specs.find((item) => item.id === specId)

  const submit = () => {
    if (!spec) return setError('请选择要映射的样式规范')
    if (!defaultValue.trim()) return setError('请设置样式默认值')
    setError('')
    onSubmit(
      {
        styleSpecId: spec.id,
        defaultValue,
        required,
        constraint: constraint.trim(),
      },
      editing?.id,
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? '配置样式映射' : '添加样式项'}
      description={editing ? '修改默认值仅影响未在页面中显式配置该样式的组件实例。' : '从已有样式规范中选择，组件管理不重复创建样式规范。'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit} disabled={!spec}>
            保存映射
          </Button>
        </>
      }
    >
      {!editing && availableSpecs.length === 0 ? (
        <EmptyState
          title="样式规范已全部映射"
          description="当前组件的样式项已覆盖所有启用的样式规范，可先在「样式规范」中新建。"
        />
      ) : (
        <div className="space-y-4">
          <Field label="样式规范" required hint="样式项的类型、单位与取值由样式规范统一定义">
            <Select
              value={specId}
              onChange={(e) => {
                setSpecId(e.target.value)
                const nextSpec = specs.find((item) => item.id === e.target.value)
                if (nextSpec) setDefaultValue(nextSpec.defaultValue)
              }}
              disabled={!!editing}
              options={availableSpecs.map((item) => ({
                label: `${item.name}（${item.code}） · ${item.category}`,
                value: item.id,
              }))}
              placeholder="请选择样式规范"
            />
          </Field>

          {spec && (
            <>
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-[#F7F9FC] px-3 py-2 text-[11px] text-ink-500">
                <Badge tone="gray">{spec.category}</Badge>
                <Badge tone="blue">{spec.dataType}</Badge>
                <span>单位：{spec.units.length > 0 ? spec.units.join(' / ') : '无'}</span>
                <span>规范默认：{spec.defaultValue}</span>
              </div>
              <Field label="组件默认值" required hint="页面未显式设置时，以此值作为组件默认样式">
                <SpecValueInput spec={spec} value={defaultValue} onChange={setDefaultValue} />
              </Field>
            </>
          )}

          <Field label="取值约束" hint="可选，如 >= 0 或 1px ~ 8px">
            <Input value={constraint} onChange={(e) => setConstraint(e.target.value)} placeholder="如 >= 0" className="font-mono" />
          </Field>
          <div className="flex items-center gap-2">
            <Switch checked={required} onChange={setRequired} />
            <span className="text-[12px] text-ink-600">页面设计时必填配置</span>
          </div>
          {error && <p className="text-[11.5px] text-red-500">{error}</p>}
        </div>
      )}
    </Modal>
  )
}

function EventModal({
  open,
  initial,
  existing,
  onClose,
  onSubmit,
}: {
  open: boolean
  initial?: ComponentEventDef
  existing: ComponentEventDef[]
  onClose: () => void
  onSubmit: (data: Omit<ComponentEventDef, 'id'>) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    setName(initial?.name || '')
    setCode(initial?.code || '')
    setDescription(initial?.description || '')
  }, [open, initial])

  const submit = () => {
    if (!name.trim()) return setError('请输入事件名称')
    if (!/^[a-zA-Z][A-Za-z0-9]*$/.test(code.trim())) return setError('事件编码需为字母开头的驼峰命名')
    if (existing.some((item) => item.code === code.trim() && item.id !== initial?.id)) return setError('事件编码已存在')
    if (!description.trim()) return setError('请输入事件描述')
    setError('')
    onSubmit({ name: name.trim(), code: code.trim(), description: description.trim() })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '编辑事件' : '添加事件'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit}>
            保存
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="事件名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 值变化事件" />
          </Field>
          <Field label="事件编码" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 change" className="font-mono" />
          </Field>
        </div>
        <Field label="事件描述" required>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述事件触发时机" />
        </Field>
        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Modal>
  )
}

function SlotModal({
  open,
  initial,
  components,
  onClose,
  onSubmit,
}: {
  open: boolean
  initial?: ComponentSlotDef
  components: ComponentDef[]
  onClose: () => void
  onSubmit: (data: Omit<ComponentSlotDef, 'id'>) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [allowMultiple, setAllowMultiple] = React.useState(true)
  const [allowed, setAllowed] = React.useState<string[]>([])
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    setName(initial?.name || '')
    setCode(initial?.code || '')
    setDescription(initial?.description || '')
    setAllowMultiple(initial?.allowMultiple ?? true)
    setAllowed(initial?.allowedComponents || [])
  }, [open, initial])

  const toggleAllowed = (nameValue: string) => {
    setAllowed((list) => (list.includes(nameValue) ? list.filter((item) => item !== nameValue) : [...list, nameValue]))
  }

  const submit = () => {
    if (!name.trim()) return setError('请输入插槽名称')
    if (!/^[a-zA-Z][A-Za-z0-9]*$/.test(code.trim())) return setError('插槽编码需为字母开头的驼峰命名')
    if (!description.trim()) return setError('请输入插槽描述')
    if (allowed.length === 0) return setError('请至少选择一种允许的组件')
    setError('')
    onSubmit({
      name: name.trim(),
      code: code.trim(),
      description: description.trim(),
      allowMultiple,
      allowedComponents: allowed,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '配置插槽' : '添加插槽'}
      description="插槽约束将在页面设计器拖拽组件时生效。"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit}>
            保存
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="插槽名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 默认插槽" />
          </Field>
          <Field label="插槽编码" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 default" className="font-mono" />
          </Field>
        </div>
        <Field label="插槽描述" required>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述插槽位置与用途" />
        </Field>
        <div className="flex items-center gap-2">
          <Switch checked={allowMultiple} onChange={setAllowMultiple} />
          <span className="text-[12px] text-ink-600">允许放置多个组件</span>
        </div>
        <Field label="允许的组件类型" required hint="页面设计器将根据此约束校验拖拽行为">
          <div className="flex flex-wrap gap-1.5">
            {components.map((item) => {
              const active = allowed.includes(item.name)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleAllowed(item.name)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[11.5px] transition',
                    active
                      ? 'border-brand-200 bg-brand-50 text-brand-700'
                      : 'border-[#E3E8EF] bg-white text-ink-500 hover:border-brand-200',
                  )}
                >
                  {item.name}
                </button>
              )
            })}
          </div>
        </Field>
        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Modal>
  )
}
