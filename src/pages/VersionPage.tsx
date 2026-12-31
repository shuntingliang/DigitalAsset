import React from 'react'
import {
  ArrowLeftRight,
  Clock,
  Eye,
  FileText,
  GitCompare,
  History,
  LayoutTemplate,
  Plus,
  RotateCcw,
  Search,
  User,
} from 'lucide-react'
import type { DesignVersion, FormDef, PageDef, ThemeDef } from '@/types'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Modal, Drawer, ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { ManagementPage, PageHeader } from '@/components/layout/PageHeader'

const statusTone: Record<DesignVersion['status'], 'blue' | 'green' | 'gray'> = {
  当前: 'green',
  已发布: 'blue',
  历史: 'gray',
}

export function VersionPage() {
  const store = useStore()
  const toast = useToast()
  const [query, setQuery] = React.useState('')
  const [typeFilter, setTypeFilter] = React.useState<'all' | '页面' | '表单'>('all')
  const [statusFilter, setStatusFilter] = React.useState<'all' | DesignVersion['status']>('all')
  const [snapshot, setSnapshot] = React.useState<DesignVersion | null>(null)
  const [compareOpen, setCompareOpen] = React.useState(false)
  const [compareBase, setCompareBase] = React.useState<DesignVersion | null>(null)
  const [restoreTarget, setRestoreTarget] = React.useState<DesignVersion | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [createType, setCreateType] = React.useState<'页面' | '表单'>('页面')
  const [createResourceId, setCreateResourceId] = React.useState('')
  const [createNote, setCreateNote] = React.useState('')

  const versions = [...store.versions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const filtered = versions.filter((version) => {
    const keyword = query.trim().toLowerCase()
    const matchKeyword = !keyword || version.resourceName.toLowerCase().includes(keyword) || version.note.toLowerCase().includes(keyword)
    const matchType = typeFilter === 'all' || version.resourceType === typeFilter
    const matchStatus = statusFilter === 'all' || version.status === statusFilter
    return matchKeyword && matchType && matchStatus
  })

  const openCompare = (version: DesignVersion) => {
    setCompareBase(version)
    setCompareOpen(true)
  }

  const resources = createType === '页面' ? store.pages : store.forms

  const openCreate = () => {
    setCreateType('页面')
    setCreateResourceId(store.pages[0]?.id || '')
    setCreateNote('')
    setCreateOpen(true)
  }

  const submitCreate = () => {
    if (!createResourceId) {
      toast.error('请选择资源')
      return
    }
    if (!createNote.trim()) {
      toast.error('请填写版本备注')
      return
    }
    const record = store.createDesignVersion(createType, createResourceId, createNote.trim())
    if (record) {
      toast.success('设计版本已创建', `${record.resourceName} · v${record.version}`)
      setCreateOpen(false)
    }
  }

  return (
    <ManagementPage>
      <PageHeader
        title="设计版本"
        badge={<Badge tone="blue">SD-009</Badge>}
        description="管理页面与表单的设计成果快照，支持版本对比、历史恢复与版本备注。发布与部署由应用发布中心负责。"
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            创建版本快照
          </Button>
        }
      />

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '版本总数', value: versions.length, icon: History, tone: 'text-brand-600 bg-brand-50' },
          { label: '当前版本', value: versions.filter((item) => item.status === '当前').length, icon: Clock, tone: 'text-emerald-600 bg-emerald-50' },
          { label: '已发布版本', value: versions.filter((item) => item.status === '已发布').length, icon: GitCompare, tone: 'text-cyan-600 bg-cyan-50' },
          { label: '历史快照', value: versions.filter((item) => item.status === '历史').length, icon: FileText, tone: 'text-gray-500 bg-gray-100' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-card">
            <span className={cn('flex h-9 w-9 items-center justify-center rounded-md', item.tone)}>
              <item.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10.5px] text-ink-400">{item.label}</p>
              <p className="text-[18px] font-semibold leading-6 text-ink-900">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#F0F2F5] px-4 py-3">
          <div className="relative w-[240px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索资源名称或版本备注"
              className="h-8 pl-8 text-[12px]"
            />
          </div>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            options={[
              { label: '全部资源类型', value: 'all' },
              { label: '页面', value: '页面' },
              { label: '表单', value: '表单' },
            ]}
            className="w-[128px]"
            size="sm"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            options={[
              { label: '全部状态', value: 'all' },
              { label: '当前', value: '当前' },
              { label: '已发布', value: '已发布' },
              { label: '历史', value: '历史' },
            ]}
            className="w-[112px]"
            size="sm"
          />
          <span className="ml-auto text-[11px] text-ink-400">共 {filtered.length} 个版本记录</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="暂无版本记录" description="调整筛选条件，或为设计成果创建版本快照。" />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th className="pl-5">资源名称</th>
                <th>资源类型</th>
                <th>版本号</th>
                <th>版本状态</th>
                <th>创建人</th>
                <th>创建时间</th>
                <th>发布时间</th>
                <th>版本备注</th>
                <th className="pr-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((version) => (
                <tr key={version.id}>
                  <td className="pl-5">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded',
                          version.resourceType === '页面' ? 'bg-brand-50 text-brand-600' : 'bg-violet-50 text-violet-600',
                        )}
                      >
                        {version.resourceType === '页面' ? <LayoutTemplate className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                      </span>
                      <span className="font-medium text-ink-800">{version.resourceName}</span>
                    </div>
                  </td>
                  <td>
                    <Badge tone={version.resourceType === '页面' ? 'blue' : 'purple'}>{version.resourceType}</Badge>
                  </td>
                  <td>
                    <code className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[11px] text-ink-600">v{version.version}</code>
                  </td>
                  <td>
                    <Badge tone={statusTone[version.status]} dot>
                      {version.status}
                    </Badge>
                  </td>
                  <td className="text-[11.5px] text-ink-600">{version.creator}</td>
                  <td className="text-[11px] text-ink-400">{version.createdAt}</td>
                  <td className="text-[11px] text-ink-400">{version.publishedAt || '—'}</td>
                  <td className="max-w-[220px]">
                    <span className="line-clamp-1 text-[11.5px] text-ink-500" title={version.note}>
                      {version.note}
                    </span>
                  </td>
                  <td className="pr-5 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setSnapshot(version)}
                        className="inline-flex items-center gap-0.5 rounded px-1.5 py-1 text-[11px] text-ink-500 hover:bg-[#F5F7FA] hover:text-ink-800"
                      >
                        <Eye className="h-3 w-3" />
                        快照
                      </button>
                      <button
                        onClick={() => openCompare(version)}
                        className="inline-flex items-center gap-0.5 rounded px-1.5 py-1 text-[11px] text-brand-600 hover:bg-brand-50"
                      >
                        <GitCompare className="h-3 w-3" />
                        对比
                      </button>
                      {version.status !== '当前' && (
                        <button
                          onClick={() => setRestoreTarget(version)}
                          className="inline-flex items-center gap-0.5 rounded px-1.5 py-1 text-[11px] text-amber-600 hover:bg-amber-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          恢复
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Drawer
        open={!!snapshot}
        onClose={() => setSnapshot(null)}
        width={560}
        title={snapshot ? `${snapshot.resourceName} · v${snapshot.version}` : '设计快照'}
        subtitle={
          snapshot && (
            <span className="flex flex-wrap items-center gap-1.5">
              <Badge tone={snapshot.resourceType === '页面' ? 'blue' : 'purple'}>{snapshot.resourceType}</Badge>
              <Badge tone={statusTone[snapshot.status]} dot>
                {snapshot.status}
              </Badge>
              <span className="text-[10.5px] text-ink-400">{snapshot.createdAt}</span>
            </span>
          )
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setSnapshot(null)}>
              关闭
            </Button>
            {snapshot && snapshot.status !== '当前' && (
              <Button
                variant="primary"
                onClick={() => {
                  setRestoreTarget(snapshot)
                  setSnapshot(null)
                }}
              >
                恢复此版本
              </Button>
            )}
          </>
        }
      >
        {snapshot && <SnapshotDetail version={snapshot} themes={store.themes} />}
      </Drawer>

      {compareOpen && compareBase && (
        <VersionCompareModal
          base={compareBase}
          versions={versions.filter(
            (item) => item.resourceId === compareBase.resourceId && item.resourceType === compareBase.resourceType,
          )}
          themes={store.themes}
          onClose={() => setCompareOpen(false)}
        />
      )}

      <ConfirmDialog
        open={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={() => {
          if (!restoreTarget) return
          const record = store.restoreDesignVersion(restoreTarget.id)
          if (record) {
            toast.success('设计版本已恢复', `已恢复 v${restoreTarget.version} 并生成 v${record.version} 当前版本`)
          }
          setRestoreTarget(null)
        }}
        title="恢复历史版本"
        message={
          restoreTarget
            ? `确认将「${restoreTarget.resourceName}」恢复至 v${restoreTarget.version}？当前设计内容将被该快照覆盖，并自动生成新的当前版本记录。`
            : ''
        }
        details={
          restoreTarget && (
            <div className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
              版本备注：{restoreTarget.note}
              <br />
              创建时间：{restoreTarget.createdAt} · 创建人：{restoreTarget.creator}
            </div>
          )
        }
        confirmText="确认恢复"
        danger
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="创建版本快照"
        description="基于资源当前最新设计生成不可变快照，可用于后续对比与恢复。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={submitCreate}>
              创建快照
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="资源类型" required>
              <Select
                value={createType}
                onChange={(e) => {
                  const type = e.target.value as '页面' | '表单'
                  setCreateType(type)
                  setCreateResourceId((type === '页面' ? store.pages[0]?.id : store.forms[0]?.id) || '')
                }}
                options={[
                  { label: '页面', value: '页面' },
                  { label: '表单', value: '表单' },
                ]}
              />
            </Field>
            <Field label="资源" required>
              <Select
                value={createResourceId}
                onChange={(e) => setCreateResourceId(e.target.value)}
                options={resources.map((item) => ({
                  label: 'name' in item ? item.name : item.settings.name,
                  value: item.id,
                }))}
              />
            </Field>
          </div>
          <Field label="版本备注" required hint="说明本次设计变更，便于后续追踪与对比">
            <Textarea value={createNote} onChange={(e) => setCreateNote(e.target.value)} placeholder="如：优化查询区域布局并升级输入框组件版本" />
          </Field>
          <div className="rounded-md bg-[#F7F9FC] px-3 py-2 text-[10.5px] leading-4 text-ink-500">
            快照创建后版本状态为「当前」，同一资源的上一当前版本将自动转为「历史」。
          </div>
        </div>
      </Modal>
    </ManagementPage>
  )
}

function modePage(snapshot: DesignVersion): PageDef | null {
  return snapshot.resourceType === '页面' ? (snapshot.snapshot as PageDef) : null
}

function modeForm(snapshot: DesignVersion): FormDef | null {
  return snapshot.resourceType === '表单' ? (snapshot.snapshot as FormDef) : null
}

function SnapshotDetail({ version, themes }: { version: DesignVersion; themes: ThemeDef[] }) {
  const page = modePage(version)
  const form = modeForm(version)
  const theme = page ? themes.find((item) => item.id === page.settings.themeId) : undefined

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-3 text-[11px]">
        <Meta label="版本状态" value={version.status} />
        <Meta label="创建人" value={version.creator} />
        <Meta label="创建时间" value={version.createdAt} />
        <Meta label="发布时间" value={version.publishedAt || '未发布'} />
        <Meta label="版本备注" value={version.note} className="col-span-2" />
      </div>

      {page && (
        <>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '页面区域', value: page.nodes.length },
              { label: '组件实例', value: countPageNodes(page.nodes) },
              { label: '样式覆盖', value: countStyleOverrides(page.nodes) },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-[#EDF0F4] px-3 py-2">
                <p className="text-[9.5px] text-ink-400">{item.label}</p>
                <p className="mt-0.5 text-[14px] font-semibold text-ink-800">{item.value}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11.5px] font-semibold text-ink-700">页面结构</p>
            <div className="rounded-md border border-[#EDF0F4] p-2">
              <SnapshotTree nodes={page.nodes} depth={0} />
              {page.nodes.length === 0 && <p className="py-4 text-center text-[11px] text-ink-400">空白页面</p>}
            </div>
          </div>
          <div className="rounded-md border border-[#EDF0F4] px-3 py-2.5">
            <p className="text-[11px] font-semibold text-ink-700">页面配置</p>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10.5px]">
              <Meta label="主题" value={theme?.name || '未引用'} />
              <Meta label="页面类型" value={page.settings.pageType} />
              <Meta label="内容宽度" value={`${page.settings.contentWidth}px`} />
              <Meta label="区域间距" value={`${page.settings.gap}px`} />
              <Meta label="页面背景" value={page.settings.backgroundColor} />
              <Meta label="页面编码" value={page.settings.code} />
            </div>
          </div>
        </>
      )}

      {form && (
        <>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '字段数量', value: form.fields.length },
              { label: '必填字段', value: form.fields.filter((field) => field.required).length },
              { label: '校验规则', value: form.fields.reduce((total, field) => total + field.rules.length, 0) },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-[#EDF0F4] px-3 py-2">
                <p className="text-[9.5px] text-ink-400">{item.label}</p>
                <p className="mt-0.5 text-[14px] font-semibold text-ink-800">{item.value}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11.5px] font-semibold text-ink-700">字段结构</p>
            <div className="overflow-hidden rounded-md border border-[#EDF0F4]">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-[#FAFBFC] text-left text-[10px] text-ink-400">
                    <th className="px-3 py-2 font-medium">字段名称</th>
                    <th className="px-2 py-2 font-medium">编码</th>
                    <th className="px-2 py-2 font-medium">数据类型</th>
                    <th className="px-2 py-2 font-medium">组件</th>
                    <th className="px-2 py-2 font-medium">必填</th>
                  </tr>
                </thead>
                <tbody>
                  {form.fields.map((field) => (
                    <tr key={field.id} className="border-t border-[#F2F4F7]">
                      <td className="px-3 py-2 text-ink-700">{field.name}</td>
                      <td className="px-2 py-2 font-mono text-[10px] text-ink-500">{field.code}</td>
                      <td className="px-2 py-2 text-ink-500">{field.dataType}</td>
                      <td className="px-2 py-2 text-ink-500">{field.componentCode}</td>
                      <td className="px-2 py-2">{field.required ? <Badge tone="amber" size="sm">是</Badge> : '否'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Meta({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2', className)}>
      <span className="w-[62px] shrink-0 text-ink-400">{label}</span>
      <span className="min-w-0 flex-1 text-ink-700">{value}</span>
    </div>
  )
}

function countPageNodes(nodes: PageDef['nodes']): number {
  return nodes.reduce((total, node) => total + 1 + (node.children ? countPageNodes(node.children) : 0), 0)
}

function countStyleOverrides(nodes: PageDef['nodes']): number {
  return nodes.reduce(
    (total, node) =>
      total + Object.keys(node.styles || {}).length + (node.children ? countStyleOverrides(node.children) : 0),
    0,
  )
}

function SnapshotTree({ nodes, depth }: { nodes: PageDef['nodes']; depth: number }) {
  return (
    <div>
      {nodes.map((node) => (
        <div key={node.id}>
          <div
            className="flex items-center gap-1.5 rounded px-1 py-1 text-[11px] text-ink-600 hover:bg-[#FAFBFC]"
            style={{ paddingLeft: 4 + depth * 14 }}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', node.kind === 'section' ? 'bg-brand-400' : 'bg-ink-300')} />
            <span className="truncate">{node.name}</span>
            {node.componentCode && (
              <code className="rounded bg-[#F5F7FA] px-1 text-[9px] text-ink-400">{node.componentCode}</code>
            )}
            <span className="ml-auto text-[9px] text-ink-300">
              {Object.keys(node.styles || {}).length > 0 ? `${Object.keys(node.styles).length} 项样式` : ''}
            </span>
          </div>
          {node.children && <SnapshotTree nodes={node.children} depth={depth + 1} />}
        </div>
      ))}
    </div>
  )
}

interface DiffInfo {
  added: string[]
  removed: string[]
  changed: string[]
  meta: { label: string; before: string; after: string }[]
}

function buildPageMap(page: PageDef) {
  const map = new Map<string, string>()
  const walk = (nodes: PageDef['nodes'], prefix: string) => {
    nodes.forEach((node) => {
      const path = `${prefix} / ${node.name}`
      const meta = [
        node.componentCode || 'region',
        `${Object.keys(node.styles || {}).length} 项样式`,
        node.children ? `${node.children.length} 个子组件` : '叶子节点',
      ].join(' · ')
      map.set(path, meta)
      if (node.children) walk(node.children, path)
    })
  }
  walk(page.nodes, '页面')
  return map
}

function buildFormMap(form: FormDef) {
  const map = new Map<string, string>()
  form.fields.forEach((field) => {
    map.set(
      `字段 / ${field.code}`,
      [field.name, field.dataType, field.componentCode, field.required ? '必填' : '选填', `${field.rules.length} 条规则`].join(' · '),
    )
  })
  return map
}

function diffMaps(before: Map<string, string>, after: Map<string, string>): DiffInfo {
  const added = [...after.keys()].filter((key) => !before.has(key))
  const removed = [...before.keys()].filter((key) => !after.has(key))
  const changed = [...after.keys()].filter((key) => before.has(key) && before.get(key) !== after.get(key))
  return { added, removed, changed, meta: [] }
}

function VersionCompareModal({
  base,
  versions,
  onClose,
}: {
  base: DesignVersion
  versions: DesignVersion[]
  onClose: () => void
  themes: ThemeDef[]
}) {
  const current = versions.find((item) => item.status === '当前') || versions[0]
  const [leftId, setLeftId] = React.useState(base.id)
  const [rightId, setRightId] = React.useState(current?.id || base.id)
  const left = versions.find((item) => item.id === leftId) || base
  const right = versions.find((item) => item.id === rightId) || current

  const pageLeft = modePage(left)
  const pageRight = modePage(right)
  const formLeft = modeForm(left)
  const formRight = modeForm(right)

  const diff = React.useMemo<DiffInfo>(() => {
    if (pageLeft && pageRight) {
      const result = diffMaps(buildPageMap(pageLeft), buildPageMap(pageRight))
      const settingsMeta: DiffInfo['meta'] = []
      const before = pageLeft.settings
      const after = pageRight.settings
      const fields: { key: keyof typeof before; label: string }[] = [
        { key: 'name', label: '页面名称' },
        { key: 'pageType', label: '页面类型' },
        { key: 'contentWidth', label: '内容宽度' },
        { key: 'gap', label: '区域间距' },
        { key: 'backgroundColor', label: '页面背景' },
        { key: 'themeId', label: '引用主题' },
      ]
      fields.forEach((field) => {
        if (String(before[field.key]) !== String(after[field.key])) {
          settingsMeta.push({ label: field.label, before: String(before[field.key]), after: String(after[field.key]) })
        }
      })
      return { ...result, meta: settingsMeta }
    }
    if (formLeft && formRight) {
      const result = diffMaps(buildFormMap(formLeft), buildFormMap(formRight))
      const meta: DiffInfo['meta'] = []
      if (formLeft.columns !== formRight.columns) {
        meta.push({ label: '栅格列数', before: `${formLeft.columns} 列`, after: `${formRight.columns} 列` })
      }
      if (formLeft.labelPosition !== formRight.labelPosition) {
        meta.push({ label: '标签位置', before: formLeft.labelPosition, after: formRight.labelPosition })
      }
      return { ...result, meta }
    }
    return { added: [], removed: [], changed: [], meta: [] }
  }, [pageLeft, pageRight, formLeft, formRight])

  const totalChanges = diff.added.length + diff.removed.length + diff.changed.length + diff.meta.length

  return (
    <Modal
      open
      onClose={onClose}
      width="xl"
      title="设计版本对比"
      description={`对比对象：${base.resourceName}（${base.resourceType}）`}
      footer={
        <Button variant="primary" onClick={onClose}>
          完成
        </Button>
      }
    >
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Field label="基准版本">
            <Select
              value={leftId}
              onChange={(e) => setLeftId(e.target.value)}
              options={versions.map((item) => ({ label: `v${item.version} · ${item.status}`, value: item.id }))}
            />
          </Field>
        </div>
        <div className="mt-5 flex h-8 w-8 items-center justify-center rounded-full border border-[#E5EAF1] text-ink-400">
          <ArrowLeftRight className="h-3.5 w-3.5" />
        </div>
        <div className="flex-1">
          <Field label="对比版本">
            <Select
              value={rightId}
              onChange={(e) => setRightId(e.target.value)}
              options={versions.map((item) => ({ label: `v${item.version} · ${item.status}`, value: item.id }))}
            />
          </Field>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {[left, right].map((item, index) => (
          <div key={`${item.id}-${index}`} className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-ink-800">v{item.version}</span>
              <Badge tone={statusTone[item.status]} size="sm">
                {item.status}
              </Badge>
              <span className="ml-auto text-[10px] text-ink-400">
                <User className="mr-0.5 inline h-3 w-3" />
                {item.creator}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-ink-500">{item.note}</p>
            <p className="mt-1 text-[9.5px] text-ink-400">{item.createdAt}</p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-2">
          <h4 className="text-[12px] font-semibold text-ink-800">差异摘要</h4>
          <Badge tone={totalChanges > 0 ? 'amber' : 'green'}>{totalChanges > 0 ? `${totalChanges} 处变更` : '无差异'}</Badge>
        </div>
        {totalChanges === 0 ? (
          <div className="mt-3 rounded-md border border-emerald-100 bg-emerald-50/60 px-3 py-6 text-center text-[11.5px] text-emerald-700">
            两个版本在设计结构与配置上完全一致
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div className="space-y-3">
              {diff.meta.length > 0 && (
                <DiffGroup title="配置变更" tone="amber">
                  {diff.meta.map((item) => (
                    <div key={item.label} className="flex flex-wrap items-center gap-1.5 rounded border border-[#F2F4F7] bg-white px-2 py-1.5 text-[10.5px]">
                      <span className="text-ink-600">{item.label}</span>
                      <span className="rounded bg-red-50 px-1 text-red-500">{item.before}</span>
                      <span className="text-ink-300">→</span>
                      <span className="rounded bg-emerald-50 px-1 text-emerald-600">{item.after}</span>
                    </div>
                  ))}
                </DiffGroup>
              )}
              {diff.added.length > 0 && (
                <DiffGroup title={`新增（${diff.added.length}）`} tone="green">
                  {diff.added.map((path) => (
                    <DiffRow key={path} sign="+" tone="green" path={path} meta={buildAfterMeta(path, pageRight, formRight)} />
                  ))}
                </DiffGroup>
              )}
              {diff.removed.length > 0 && (
                <DiffGroup title={`移除（${diff.removed.length}）`} tone="red">
                  {diff.removed.map((path) => (
                    <DiffRow key={path} sign="-" tone="red" path={path} meta={buildBeforeMeta(path, pageLeft, formLeft)} />
                  ))}
                </DiffGroup>
              )}
            </div>
            <div>
              {diff.changed.length > 0 ? (
                <DiffGroup title={`配置调整（${diff.changed.length}）`} tone="blue">
                  {diff.changed.map((path) => (
                    <div key={path}>
                      <DiffRow
                        path={path}
                        sign="~"
                        tone="blue"
                        meta={`${buildBeforeMeta(path, pageLeft, formLeft)} → ${buildAfterMeta(path, pageRight, formRight)}`}
                      />
                    </div>
                  ))}
                </DiffGroup>
              ) : (
                <div className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-6 text-center text-[10.5px] text-ink-400">
                  没有节点配置调整
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-md bg-[#F7F9FC] px-3 py-2 text-[10px] leading-4 text-ink-400">
        版本对比仅反映设计快照的结构与配置差异，不包含运行态数据与发布状态。
      </div>
    </Modal>
  )
}

function buildAfterMeta(path: string, page: PageDef | null, form: FormDef | null) {
  if (page) return buildPageMap(page).get(path) || ''
  if (form) return buildFormMap(form).get(path) || ''
  return ''
}

function buildBeforeMeta(path: string, page: PageDef | null, form: FormDef | null) {
  if (page) return buildPageMap(page).get(path) || ''
  if (form) return buildFormMap(form).get(path) || ''
  return ''
}

function DiffGroup({ title, tone, children }: { title: string; tone: 'green' | 'red' | 'blue' | 'amber'; children: React.ReactNode }) {
  const toneClass = {
    green: 'text-emerald-700 border-emerald-100 bg-emerald-50/50',
    red: 'text-red-700 border-red-100 bg-red-50/50',
    blue: 'text-brand-700 border-brand-100 bg-brand-50/50',
    amber: 'text-amber-700 border-amber-100 bg-amber-50/50',
  }[tone]
  return (
    <div>
      <div className={cn('mb-1.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium', toneClass)}>{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  )
}

function DiffRow({ path, sign, tone, meta }: { path: string; sign: string; tone: 'green' | 'red' | 'blue'; meta: string }) {
  const signClass = {
    green: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-600',
    blue: 'bg-brand-100 text-brand-700',
  }[tone]
  return (
    <div className="rounded border border-[#F0F2F5] bg-white px-2 py-1.5">
      <div className="flex items-start gap-1.5">
        <span className={cn('mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded text-[10px] font-semibold', signClass)}>
          {sign}
        </span>
        <span className="min-w-0 flex-1 text-[10.5px] text-ink-700">{path}</span>
      </div>
      {meta && <p className="mt-0.5 pl-5 text-[9.5px] leading-4 text-ink-400">{meta}</p>}
    </div>
  )
}
