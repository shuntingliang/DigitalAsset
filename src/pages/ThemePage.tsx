import React from 'react'
import {
  Check,
  Copy,
  History,
  Layers,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type { StyleSpec, ThemeDef, ThemeVarCategory, ThemeVariable } from '@/types'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Switch, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { SpecValueInput } from '@/components/common/SpecValueInput'
import { ManagementPage, PageHeader } from '@/components/layout/PageHeader'

const VAR_CATEGORIES: ThemeVarCategory[] = ['颜色', '字体', '间距', '圆角', '阴影']
const CATEGORY_TONE: Record<ThemeVarCategory, 'red' | 'purple' | 'green' | 'blue' | 'gray'> = {
  颜色: 'red',
  字体: 'purple',
  间距: 'green',
  圆角: 'blue',
  阴影: 'gray',
}

function getVar(theme: ThemeDef | undefined, code: string, fallback: string) {
  if (!theme) return fallback
  return theme.variables.find((item) => item.code === code)?.value || fallback
}

export function ThemePage() {
  const store = useStore()
  const toast = useToast()
  const [selectedId, setSelectedId] = React.useState(store.themes[0]?.id || '')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [variableModal, setVariableModal] = React.useState<{ open: boolean; variable?: ThemeVariable }>({ open: false })
  const [versionModal, setVersionModal] = React.useState(false)
  const [versionNote, setVersionNote] = React.useState('更新主题设计变量')
  const [confirm, setConfirm] = React.useState<null | { title: string; message: React.ReactNode; onConfirm: () => void; confirmText?: string; danger?: boolean }>(null)

  const theme = store.themes.find((item) => item.id === selectedId) || store.themes[0]
  const specsMap = Object.fromEntries(store.styleSpecs.map((spec) => [spec.code, spec]))
  const usedPages = store.pages.filter((page) => page.settings.themeId === theme?.id)

  if (!theme) return null

  const updateVariable = (variableId: string, value: string) => {
    store.updateThemeVariable(theme.id, variableId, { value })
  }

  const grouped = VAR_CATEGORIES.map((category) => ({
    category,
    variables: theme.variables.filter((item) => item.category === category),
  }))

  const handleDuplicate = () => {
    store.duplicateTheme(theme.id)
    toast.success('主题已复制', `已生成「${theme.name} 副本」，状态为停用`)
  }

  const toggleStatus = () => {
    const next = theme.status === 'enabled' ? 'disabled' : 'enabled'
    if (next === 'disabled') {
      setConfirm({
        title: '停用主题',
        message: `停用「${theme.name}」后，引用该主题的 ${usedPages.length} 个页面仍将保留主题引用，但新页面无法再选择该主题。`,
        confirmText: '确认停用',
        danger: true,
        onConfirm: () => {
          store.setThemeStatus(theme.id, 'disabled')
          toast.success('主题已停用', theme.name)
        },
      })
      return
    }
    store.setThemeStatus(theme.id, 'enabled')
    toast.success('主题已启用', theme.name)
  }

  return (
    <ManagementPage>
      <PageHeader
        title="主题管理"
        badge={<Badge tone="blue">SD-078</Badge>}
        description="管理平台统一视觉主题及设计变量，主题变量与样式规范关联，并在页面设计中逐层生效。"
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            新建主题
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {store.themes.map((item) => {
          const active = item.id === theme.id
          const primary = getVar(item, 'color-primary', '#2563EB')
          const bg = getVar(item, 'color-background', '#F5F7FA')
          const surface = getVar(item, 'color-surface', '#FFFFFF')
          const text = getVar(item, 'color-text', '#1F2937')
          return (
            <div
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className={cn(
                'group relative cursor-pointer overflow-hidden rounded-lg border bg-white transition-all',
                active ? 'border-brand-400 shadow-[0_0_0_1px_rgba(37,99,235,0.25)]' : 'border-line hover:border-[#C9D4E4]',
              )}
            >
              <div className="flex h-[66px] items-center gap-2 border-b border-[#F0F2F5] px-4" style={{ backgroundColor: bg }}>
                <span className="flex h-8 w-8 items-center justify-center rounded-md text-[13px] font-semibold text-white" style={{ backgroundColor: primary }}>
                  {item.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text, opacity: 0.8 }} />
                  <div className="mt-1.5 h-1.5 w-28 rounded-full" style={{ backgroundColor: text, opacity: 0.25 }} />
                </div>
                <div className="h-10 w-16 rounded-md border" style={{ backgroundColor: surface, borderColor: primary + '33' }}>
                  <div className="mx-2 mt-2 h-1.5 w-8 rounded-full" style={{ backgroundColor: primary }} />
                  <div className="mx-2 mt-1.5 h-1 w-10 rounded-full" style={{ backgroundColor: text, opacity: 0.15 }} />
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-[13px] font-semibold text-ink-900">{item.name}</h3>
                  <StatusBadge enabled={item.status === 'enabled'} />
                  {active && <Badge tone="blue" size="sm">当前编辑</Badge>}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10.5px] text-ink-400">
                  <code className="font-mono">{item.code}</code>
                  <span>·</span>
                  <span>v{item.version}</span>
                  <span>·</span>
                  <span>{item.variables.length} 个变量</span>
                </div>
                <p className="mt-1.5 line-clamp-1 text-[11px] text-ink-500">{item.description}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#F5F7FA] px-3 py-1.5">
                <div className="flex gap-0.5">
                  {['color-primary', 'color-background', 'color-text', 'color-border'].map((code) => (
                    <span
                      key={code}
                      className="h-3.5 w-3.5 rounded-sm border border-black/5"
                      style={{ backgroundColor: getVar(item, code, '#E5E7EB') }}
                      title={code}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <IconButton
                    size="sm"
                    title="复制主题"
                    onClick={() => {
                      store.duplicateTheme(item.id)
                      toast.success('主题已复制', `已生成「${item.name} 副本」，状态为停用`)
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </IconButton>
                  <button
                    onClick={() => {
                      const next = item.status === 'enabled' ? 'disabled' : 'enabled'
                      store.setThemeStatus(item.id, next)
                      toast.success(next === 'enabled' ? '主题已启用' : '主题已停用', item.name)
                    }}
                    className="rounded px-1.5 py-1 text-[10.5px] text-ink-500 hover:bg-[#F5F7FA]"
                  >
                    {item.status === 'enabled' ? '停用' : '启用'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_352px] items-start gap-4">
        <div className="space-y-4">
          {/* 基本信息 */}
          <div className="rounded-lg border border-line bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] px-5 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-[13px] font-semibold text-ink-800">主题基本信息</h3>
                <Badge tone="blue">v{theme.version}</Badge>
              </div>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="secondary" icon={<Copy className="h-3 w-3" />} onClick={handleDuplicate}>
                  复制主题
                </Button>
                <Button size="xs" variant="secondary" onClick={toggleStatus}>
                  {theme.status === 'enabled' ? '停用主题' : '启用主题'}
                </Button>
                <Button
                  size="xs"
                  variant="primary"
                  icon={<History className="h-3 w-3" />}
                  onClick={() => {
                    setVersionNote('更新主题设计变量')
                    setVersionModal(true)
                  }}
                >
                  发布新版本
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 px-5 py-4">
              <Field label="主题名称" required>
                <Input value={theme.name} onChange={(e) => store.updateTheme(theme.id, { name: e.target.value })} />
              </Field>
              <Field label="主题编码" required hint="用于页面与主题变量解析">
                <Input
                  value={theme.code}
                  onChange={(e) => store.updateTheme(theme.id, { code: e.target.value })}
                  className="font-mono text-[12px]"
                />
              </Field>
              <Field label="主题状态">
                <div className="flex h-9 items-center gap-2">
                  <Switch
                    checked={theme.status === 'enabled'}
                    onChange={(checked) => {
                      store.setThemeStatus(theme.id, checked ? 'enabled' : 'disabled')
                      toast.success(checked ? '主题已启用' : '主题已停用', theme.name)
                    }}
                  />
                  <span className="text-[12px] text-ink-500">{theme.status === 'enabled' ? '启用' : '停用'}</span>
                  <span className="ml-auto text-[11px] text-ink-400">被 {usedPages.length} 个页面引用</span>
                </div>
              </Field>
              <Field label="主题版本">
                <div className="flex h-9 items-center gap-2">
                  <Input value={`v${theme.version}`} disabled className="w-[100px] font-mono" />
                  <span className="text-[11px] text-ink-400">最近更新 {theme.updatedAt}</span>
                </div>
              </Field>
              <Field label="主题描述" className="col-span-2">
                <Textarea
                  value={theme.description}
                  onChange={(e) => store.updateTheme(theme.id, { description: e.target.value })}
                  className="min-h-[64px]"
                />
              </Field>
            </div>
          </div>

          {/* 设计变量 */}
          <div className="rounded-lg border border-line bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] px-5 py-3">
              <div>
                <h3 className="text-[13px] font-semibold text-ink-800">设计变量</h3>
                <p className="mt-0.5 text-[11px] text-ink-400">
                  变量关联样式规范，数据类型必须一致；修改后实时预览立即生效。
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setVariableModal({ open: true })}
              >
                新增变量
              </Button>
            </div>

            <div className="divide-y divide-[#F2F4F7]">
              {grouped.map((group) => (
                <div key={group.category} className="px-5 py-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <Badge tone={CATEGORY_TONE[group.category]}>{group.category}</Badge>
                    <span className="text-[10.5px] text-ink-400">{group.variables.length} 个变量</span>
                    <button
                      onClick={() => setVariableModal({ open: true, variable: undefined })}
                      className="ml-auto flex items-center gap-0.5 text-[10.5px] text-ink-400 hover:text-brand-600"
                      title="新增变量"
                    >
                      <Plus className="h-3 w-3" />
                      添加
                    </button>
                  </div>
                  {group.variables.length === 0 ? (
                    <p className="py-3 text-center text-[11px] text-ink-300">暂无{group.category}变量</p>
                  ) : (
                    <div>
                      {group.variables.map((variable) => {
                        const spec = specsMap[variable.styleSpecCode]
                        return (
                          <div
                            key={variable.id}
                            className="group flex items-center gap-3 rounded-md px-1 py-2 transition-colors hover:bg-[#FAFBFD]"
                          >
                            <div className="min-w-0 flex-1">
                              <button
                                className="flex items-center gap-1.5 text-left"
                                onClick={() => setVariableModal({ open: true, variable })}
                                title="编辑变量"
                              >
                                <span className="text-[12.5px] font-medium text-ink-800">{variable.name}</span>
                                <Pencil className="h-2.5 w-2.5 text-transparent transition group-hover:text-ink-400" />
                              </button>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                <code className="font-mono text-[10px] text-ink-400">{variable.code}</code>
                                <span className="text-[9px] text-ink-300">·</span>
                                <span className="text-[9.5px] text-ink-400">
                                  关联 {spec ? `${spec.name}（${spec.dataType}）` : variable.styleSpecCode || '未关联'}
                                </span>
                              </div>
                            </div>
                            <div className="w-[196px] shrink-0">
                              <SpecValueInput
                                spec={spec}
                                value={variable.value}
                                onChange={(value) => updateVariable(variable.id, value)}
                                compact
                              />
                            </div>
                            <button
                              onClick={() =>
                                setConfirm({
                                  title: '删除设计变量',
                                  message: `确认删除变量「${variable.name}」（${variable.code}）？引用该变量的页面样式将回退到上一优先级的取值。`,
                                  confirmText: '确认删除',
                                  danger: true,
                                  onConfirm: () => {
                                    const result = store.deleteThemeVariable(theme.id, variable.id)
                                    if (result.ok) toast.success('变量已删除', variable.name)
                                    else toast.error('无法删除变量', result.reason)
                                  },
                                })
                              }
                              className="rounded p-1 text-ink-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                              title="删除变量"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 border-t border-[#F0F2F5] bg-[#FAFBFC] px-5 py-2 text-[10.5px] text-ink-400">
              <Check className="h-3 w-3 text-emerald-500" />
              设计变量修改已自动保存到本地
            </div>
          </div>

          {/* 版本记录 */}
          <div className="rounded-lg border border-line bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] px-5 py-3">
              <h3 className="text-[13px] font-semibold text-ink-800">版本记录</h3>
              <span className="text-[10.5px] text-ink-400">共 {theme.history.length} 个版本</span>
            </div>
            <div className="divide-y divide-[#F5F7FA]">
              {[...theme.history].reverse().map((record) => {
                const isCurrent = record.version === theme.version
                return (
                  <div key={`${record.version}-${record.date}`} className="flex items-center gap-3 px-5 py-3">
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium',
                        isCurrent ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-[#E8EDF4] bg-[#FAFBFC] text-ink-500',
                      )}
                    >
                      v{record.version.split('.')[0]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-medium text-ink-800">v{record.version}</span>
                        {isCurrent && <Badge tone="green" size="sm">当前</Badge>}
                        <span className="text-[10.5px] text-ink-400">{record.date}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-500">{record.note}</p>
                    </div>
                    {!isCurrent && (
                      <Button
                        size="xs"
                        variant="ghost"
                        icon={<RotateCcw className="h-3 w-3" />}
                        onClick={() =>
                          setConfirm({
                            title: '恢复主题版本',
                            message: `确认将「${theme.name}」恢复至 v${record.version}？当前 ${theme.variables.length} 个设计变量将被该版本的变量值覆盖，并生成新的版本记录。`,
                            confirmText: '确认恢复',
                            onConfirm: () => {
                              store.restoreThemeVersion(theme.id, record.version)
                              toast.success('主题版本已恢复', `已恢复自 v${record.version}，并生成新的版本记录`)
                            },
                          })
                        }
                      >
                        恢复
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 右侧实时预览 */}
        <div className="sticky top-0 space-y-4">
          <div className="overflow-hidden rounded-lg border border-line bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] px-4 py-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-brand-500" />
                <h3 className="text-[13px] font-semibold text-ink-800">实时预览</h3>
              </div>
              <Badge tone="green" dot>
                实时
              </Badge>
            </div>
            <ThemePreview theme={theme} />
            <div className="border-t border-[#F0F2F5] px-4 py-2.5 text-[10.5px] leading-4 text-ink-400">
              预览使用当前主题变量渲染。页面可在主题基础上进行局部覆盖，优先级高于主题变量。
            </div>
          </div>

          <div className="rounded-lg border border-line bg-white p-4 shadow-card">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-ink-400" />
              <h3 className="text-[12.5px] font-semibold text-ink-800">变量约束说明</h3>
            </div>
            <ul className="mt-2.5 space-y-2 text-[11px] leading-5 text-ink-500">
              <li className="flex gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                主题变量必须关联样式规范，取值类型需与规范一致，避免页面解析冲突。
              </li>
              <li className="flex gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                样式解析顺序：组件实例级样式 → 页面级覆盖 → 主题变量 → 组件默认样式。
              </li>
              <li className="flex gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                变量被页面样式引用时不可删除，可先解除页面中的主题变量引用。
              </li>
            </ul>
          </div>
        </div>
      </div>

      <CreateThemeModal
        open={createOpen}
        themes={store.themes}
        onClose={() => setCreateOpen(false)}
        onSubmit={(data, baseId) => {
          const base = store.themes.find((item) => item.id === baseId)
          const created = store.addTheme({
            ...data,
            status: 'disabled',
            variables: base ? base.variables.map((item, index) => ({ ...item, id: `new-${index}-${Date.now()}` })) : [],
          } as any)
          setSelectedId(created.id)
          toast.success('主题已创建', '已复制基础主题的设计变量，状态为停用')
          setCreateOpen(false)
        }}
      />

      <VariableModal
        open={variableModal.open}
        theme={theme}
        initial={variableModal.variable}
        specs={store.styleSpecs}
        onClose={() => setVariableModal({ open: false })}
        onSubmit={(data) => {
          if (variableModal.variable) {
            store.updateThemeVariable(theme.id, variableModal.variable.id, data)
            toast.success('变量已更新', data.name)
          } else {
            store.addThemeVariable(theme.id, data)
            toast.success('变量已添加', `${data.name}（${data.code}）`)
          }
          setVariableModal({ open: false })
        }}
      />

      <Modal
        open={versionModal}
        onClose={() => setVersionModal(false)}
        width="sm"
        title="发布主题新版本"
        description="将当前设计变量保存为新的主题版本，可用于后续恢复。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setVersionModal(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                store.createThemeVersion(theme.id, versionNote.trim() || '更新设计变量')
                toast.success('主题新版本已发布', '版本记录已更新')
                setVersionModal(false)
              }}
            >
              发布版本
            </Button>
          </>
        }
      >
        <Field label="版本备注" required hint={`当前版本 v${theme.version}，发布后版本号将自动升级`}>
          <Textarea value={versionNote} onChange={(e) => setVersionNote(e.target.value)} placeholder="说明本次主题变更内容" />
        </Field>
      </Modal>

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

function ThemePreview({ theme }: { theme: ThemeDef }) {
  const primary = getVar(theme, 'color-primary', '#2563EB')
  const primaryHover = getVar(theme, 'color-primary-hover', primary)
  const background = getVar(theme, 'color-background', '#F5F7FA')
  const surface = getVar(theme, 'color-surface', '#FFFFFF')
  const text = getVar(theme, 'color-text', '#1F2937')
  const secondary = getVar(theme, 'color-text-secondary', '#6B7280')
  const border = getVar(theme, 'color-border', '#E5E7EB')
  const success = getVar(theme, 'color-success', '#16A34A')
  const warning = getVar(theme, 'color-warning', '#D97706')
  const danger = getVar(theme, 'color-danger', '#DC2626')
  const fontSizeBase = getVar(theme, 'font-size-base', '14px')
  const fontSizeSm = getVar(theme, 'font-size-sm', '12px')
  const fontSizeLg = getVar(theme, 'font-size-lg', '16px')
  const radius = getVar(theme, 'radius-base', '6px')
  const radiusCard = getVar(theme, 'radius-card', '8px')
  const shadow = getVar(theme, 'shadow-card', 'light')
  const shadowCss =
    shadow === 'medium'
      ? '0 8px 24px rgba(16,24,40,0.14)'
      : shadow === 'none'
        ? 'none'
        : '0 1px 3px rgba(16,24,40,0.10)'

  return (
    <div className="p-4" style={{ backgroundColor: background }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded" style={{ backgroundColor: primary }} />
          <span style={{ color: text, fontSize: fontSizeSm, fontWeight: 600 }}>企业应用</span>
        </div>
        <div className="flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: border }} />
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: border }} />
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: border }} />
        </div>
      </div>

      <div
        className="mt-3 p-3.5"
        style={{
          backgroundColor: surface,
          border: `1px solid ${border}`,
          borderRadius: parseInt(radiusCard) > 20 ? radiusCard : '8px',
          boxShadow: shadowCss,
        }}
      >
        <p style={{ color: text, fontSize: fontSizeLg, fontWeight: 600 }}>用户管理</p>
        <p className="mt-0.5" style={{ color: secondary, fontSize: fontSizeSm }}>
          共 48 位成员 · 12 个部门
        </p>

        <div className="mt-3 flex gap-1.5">
          <button
            className="px-2.5 py-1 font-medium text-white"
            style={{ backgroundColor: primary, borderRadius: radius, fontSize: fontSizeSm }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = primaryHover)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = primary)}
          >
            新增用户
          </button>
          <button
            className="px-2.5 py-1 font-medium"
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: radius,
              color: text,
              fontSize: fontSizeSm,
            }}
          >
            批量导入
          </button>
        </div>

        <div className="mt-3">
          <div
            className="flex h-[30px] items-center px-2.5"
            style={{ border: `1px solid ${border}`, borderRadius: radius, backgroundColor: surface }}
          >
            <span style={{ color: secondary, fontSize: fontSizeSm }}>请输入用户姓名</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { label: '启用', color: success },
            { label: '待审核', color: warning },
            { label: '已停用', color: danger },
          ].map((item) => (
            <span
              key={item.label}
              className="rounded px-1.5 py-0.5"
              style={{ color: item.color, backgroundColor: `${item.color}18`, fontSize: '10px' }}
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2 rounded p-3" style={{ backgroundColor: surface, border: `1px solid ${border}` }}>
        <p style={{ color: text, fontSize: '10.5px', fontWeight: 600 }}>间距与圆角</p>
        <div className="flex items-end gap-1">
          {['4px', '8px', '16px', '24px'].map((space) => (
            <div key={space} className="flex flex-col items-center gap-1">
              <span className="rounded-sm" style={{ width: space, height: space, backgroundColor: primary, opacity: 0.7 }} />
              <span style={{ color: secondary, fontSize: '8px' }}>{space}</span>
            </div>
          ))}
          <span
            className="ml-auto h-6 w-6 border"
            style={{ borderRadius: radius, borderColor: border, backgroundColor: background }}
          />
          <span className="h-6 w-6 border" style={{ borderRadius: radiusCard, borderColor: border, backgroundColor: background }} />
        </div>
      </div>
    </div>
  )
}

function CreateThemeModal({
  open,
  themes,
  onClose,
  onSubmit,
}: {
  open: boolean
  themes: ThemeDef[]
  onClose: () => void
  onSubmit: (data: { name: string; code: string; description: string; variables: ThemeVariable[] }, baseId: string) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [baseId, setBaseId] = React.useState(themes[0]?.id || '')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setName('')
    setCode('')
    setDescription('')
    setBaseId(themes[0]?.id || '')
    setError('')
  }, [open, themes])

  const submit = () => {
    if (!name.trim()) return setError('请输入主题名称')
    if (!/^[a-z][a-z0-9_]*$/.test(code.trim())) return setError('主题编码需为小写字母开头，可包含小写字母、数字与下划线')
    if (themes.some((item) => item.code === code.trim())) return setError('主题编码已存在')
    if (!baseId) return setError('请选择基础主题')
    setError('')
    onSubmit({ name: name.trim(), code: code.trim(), description: description.trim(), variables: [] }, baseId)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="新建主题"
      description="基于已有主题复制设计变量，创建后可继续调整。"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" onClick={submit}>
            创建主题
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="主题名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 金融行业主题" />
          </Field>
          <Field label="主题编码" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 theme_finance" className="font-mono text-[12px]" />
          </Field>
        </div>
        <Field label="基础主题" required hint="将复制该主题的全部设计变量">
          <Select
            value={baseId}
            onChange={(e) => setBaseId(e.target.value)}
            options={themes.map((item) => ({ label: `${item.name}（v${item.version}）`, value: item.id }))}
          />
        </Field>
        <Field label="主题描述">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="描述主题的适用场景" />
        </Field>
        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Modal>
  )
}

function VariableModal({
  open,
  theme,
  initial,
  specs,
  onClose,
  onSubmit,
}: {
  open: boolean
  theme: ThemeDef
  initial?: ThemeVariable
  specs: StyleSpec[]
  onClose: () => void
  onSubmit: (data: Omit<ThemeVariable, 'id'>) => void
}) {
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [category, setCategory] = React.useState<ThemeVarCategory>('颜色')
  const [specCode, setSpecCode] = React.useState('')
  const [value, setValue] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [error, setError] = React.useState('')

  const spec = specs.find((item) => item.code === specCode)

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (initial) {
      setName(initial.name)
      setCode(initial.code)
      setCategory(initial.category)
      setSpecCode(initial.styleSpecCode)
      setValue(initial.value)
      setDescription(initial.description || '')
    } else {
      setName('')
      setCode('')
      setCategory('颜色')
      const defaultSpec = specs.find((item) => item.dataType === 'Color')
      setSpecCode(defaultSpec?.code || '')
      setValue(defaultSpec?.defaultValue || '')
      setDescription('')
    }
  }, [open, initial, specs])

  const submit = () => {
    if (!name.trim()) return setError('请输入变量名称')
    if (!/^[a-z][a-z0-9-]*$/.test(code.trim())) return setError('变量编码需为小写字母开头，可包含小写字母、数字与连字符')
    if (theme.variables.some((item) => item.code === code.trim() && item.id !== initial?.id)) return setError('变量编码已存在')
    if (!spec) return setError('请选择关联的样式规范')
    if (!value.trim()) return setError('请设置变量值')
    if (spec.dataType === 'Color' && !/^#[0-9a-fA-F]{3,8}$/.test(value.trim())) return setError('颜色变量需使用十六进制色值')
    if (spec.dataType === 'Number' && !/\d/.test(value)) return setError('数值变量需包含有效数字')
    if ((spec.dataType === 'Enum' || spec.dataType === 'Shadow') && !(spec.options || []).some((item) => item.value === value))
      return setError('变量值不在样式规范的可选值范围内')
    setError('')
    onSubmit({
      name: name.trim(),
      code: code.trim(),
      category,
      styleSpecCode: spec.code,
      value,
      description: description.trim(),
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '编辑设计变量' : '新增设计变量'}
      description="变量需关联样式规范，其数据类型必须与规范一致。"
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
          <Field label="变量名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 品牌辅助色" />
          </Field>
          <Field label="变量编码" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 color-secondary" className="font-mono text-[12px]" />
          </Field>
          <Field label="变量分类" required>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as ThemeVarCategory)}
              options={VAR_CATEGORIES.map((item) => ({ label: item, value: item }))}
            />
          </Field>
          <Field label="关联样式规范" required hint="决定变量的数据类型与取值约束">
            <Select
              value={specCode}
              onChange={(e) => {
                setSpecCode(e.target.value)
                const nextSpec = specs.find((item) => item.code === e.target.value)
                if (nextSpec) setValue(nextSpec.defaultValue)
              }}
              options={specs.map((item) => ({ label: `${item.name} · ${item.dataType}`, value: item.code }))}
              placeholder="请选择样式规范"
            />
          </Field>
        </div>

        {spec && (
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-[#F7F9FC] px-3 py-2 text-[11px] text-ink-500">
            <Badge tone="gray">{spec.category}</Badge>
            <Badge tone="blue">{spec.dataType}</Badge>
            <span>单位：{spec.units.length ? spec.units.join(' / ') : '无'}</span>
            <span>规范默认：{spec.defaultValue}</span>
          </div>
        )}

        <Field label="变量值" required>
          <SpecValueInput spec={spec} value={value} onChange={setValue} />
        </Field>
        <Field label="变量说明">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="说明变量的使用位置" />
        </Field>
        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Modal>
  )
}
