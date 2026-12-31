import React from 'react'
import { AlertTriangle, Palette, Plus, Search, Trash2, Link2 } from 'lucide-react'
import type { EnumOption, StyleCategory, StyleDataType, StyleSpec } from '@/types'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Switch, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Drawer, ConfirmDialog, Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { SpecValueInput } from '@/components/common/SpecValueInput'
import { ManagementPage, PageHeader } from '@/components/layout/PageHeader'

const STYLE_CATEGORIES: StyleCategory[] = ['尺寸类', '字体类', '颜色类', '边框类', '背景类', '阴影类', '间距类', '布局类']
const STYLE_DATA_TYPES: StyleDataType[] = ['Number', 'Enum', 'Color', 'Shadow', 'String']
const UNIT_OPTIONS = ['px', '%', 'rem', 'vh', 'em', 'HEX']

const dataTypeTone: Record<string, 'blue' | 'amber' | 'purple' | 'gray' | 'cyan'> = {
  Number: 'blue',
  Enum: 'amber',
  Color: 'purple',
  Shadow: 'gray',
  String: 'cyan',
}

const categoryTone: Record<StyleCategory, 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'purple' | 'cyan'> = {
  尺寸类: 'blue',
  字体类: 'purple',
  颜色类: 'red',
  边框类: 'gray',
  背景类: 'cyan',
  阴影类: 'gray',
  间距类: 'green',
  布局类: 'amber',
}

const emptyDraft: Omit<StyleSpec, 'id' | 'updatedAt'> = {
  name: '',
  code: '',
  category: '尺寸类',
  dataType: 'Number',
  units: ['px'],
  defaultValue: '0px',
  min: 0,
  max: 100,
  options: [],
  description: '',
  enabled: true,
}

export function StyleSpecPage() {
  const store = useStore()
  const toast = useToast()
  const [query, setQuery] = React.useState('')
  const [category, setCategory] = React.useState<'全部' | StyleCategory>('全部')
  const [dataType, setDataType] = React.useState<'all' | StyleDataType>('all')
  const [drawer, setDrawer] = React.useState<{ open: boolean; spec?: StyleSpec }>({ open: false })
  const [confirm, setConfirm] = React.useState<{ spec: StyleSpec } | null>(null)
  const [blocked, setBlocked] = React.useState<{ spec: StyleSpec; refs: { componentName: string; componentCode: string }[] } | null>(null)

  const references = React.useMemo(() => {
    const map: Record<string, { componentName: string; componentCode: string }[]> = {}
    store.components.forEach((component) => {
      component.styleMappings.forEach((mapping) => {
        map[mapping.styleSpecId] = map[mapping.styleSpecId] || []
        map[mapping.styleSpecId].push({ componentName: component.name, componentCode: component.code })
      })
    })
    return map
  }, [store.components])

  const filtered = store.styleSpecs.filter((spec) => {
    const keyword = query.trim().toLowerCase()
    const matchKeyword =
      !keyword || spec.name.toLowerCase().includes(keyword) || spec.code.toLowerCase().includes(keyword)
    const matchCategory = category === '全部' || spec.category === category
    const matchType = dataType === 'all' || spec.dataType === dataType
    return matchKeyword && matchCategory && matchType
  })

  const categoryCounts = React.useMemo(() => {
    const map: Record<string, number> = { 全部: store.styleSpecs.length }
    store.styleSpecs.forEach((spec) => {
      map[spec.category] = (map[spec.category] || 0) + 1
    })
    return map
  }, [store.styleSpecs])

  const requestDelete = (spec: StyleSpec) => {
    const refs = references[spec.id] || []
    if (refs.length > 0) {
      setBlocked({ spec, refs })
      return
    }
    setConfirm({ spec })
  }

  return (
    <ManagementPage>
      <PageHeader
        title="样式规范"
        badge={<Badge tone="blue">SD-078</Badge>}
        description="统一管理平台所有视觉样式项，为组件和页面提供标准化的样式定义与取值约束。"
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setDrawer({ open: true })}>
            新建样式规范
          </Button>
        }
      />

      <div className="rounded-lg border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#F0F2F5] px-4 py-3">
          <div className="relative w-[240px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索样式名称或编码"
              className="h-8 pl-8 text-[12px]"
            />
          </div>
          <Select
            value={dataType}
            onChange={(e) => setDataType(e.target.value as 'all' | StyleDataType)}
            options={[
              { label: '全部数据类型', value: 'all' },
              ...STYLE_DATA_TYPES.map((type) => ({ label: type, value: type })),
            ]}
            className="w-[136px]"
            size="sm"
          />
          <div className="ml-auto flex items-center gap-2 text-[11px] text-ink-400">
            <Link2 className="h-3.5 w-3.5" />
            共 {filtered.length} 项样式规范
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-[#F0F2F5] px-4 py-2">
          {(['全部', ...STYLE_CATEGORIES] as const).map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={cn(
                'rounded px-2 py-1 text-[11.5px] transition-colors',
                category === item
                  ? 'bg-brand-50 font-medium text-brand-700'
                  : 'text-ink-500 hover:bg-[#F5F7FA] hover:text-ink-800',
              )}
            >
              {item}
              <span className="ml-1 text-[10px] text-ink-400">{categoryCounts[item] || 0}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="没有匹配的样式规范" description="尝试调整分类或搜索关键字。" />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th className="pl-5">样式名称</th>
                <th>编码</th>
                <th>分类</th>
                <th>数据类型</th>
                <th>单位</th>
                <th>默认值</th>
                <th>被引用</th>
                <th>状态</th>
                <th>更新时间</th>
                <th className="pr-5 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((spec) => {
                const refs = references[spec.id] || []
                return (
                  <tr
                    key={spec.id}
                    className="cursor-pointer"
                    onClick={() => setDrawer({ open: true, spec })}
                  >
                    <td className="pl-5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink-800">{spec.name}</span>
                      </div>
                    </td>
                    <td>
                      <code className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[11px] text-ink-500">
                        {spec.code}
                      </code>
                    </td>
                    <td>
                      <Badge tone={categoryTone[spec.category]}>{spec.category}</Badge>
                    </td>
                    <td>
                      <Badge tone={dataTypeTone[spec.dataType]}>{spec.dataType}</Badge>
                    </td>
                    <td className="text-[11.5px] text-ink-500">{spec.units.length ? spec.units.join(' / ') : '—'}</td>
                    <td>
                      <DefaultValue spec={spec} />
                    </td>
                    <td>
                      {refs.length > 0 ? (
                        <span
                          className="inline-flex cursor-help items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] text-brand-700"
                          title={refs.map((ref) => `${ref.componentName}（${ref.componentCode}）`).join('、')}
                        >
                          <Link2 className="h-3 w-3" />
                          {refs.length} 个组件
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-300">未引用</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Switch
                          size="sm"
                          checked={spec.enabled}
                          onChange={() => {
                            store.toggleStyleSpec(spec.id)
                            toast.success(spec.enabled ? '样式规范已停用' : '样式规范已启用', spec.name)
                          }}
                        />
                        <span className="text-[11px] text-ink-400">{spec.enabled ? '启用' : '停用'}</span>
                      </div>
                    </td>
                    <td className="text-[11.5px] text-ink-400">{spec.updatedAt}</td>
                    <td className="pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setDrawer({ open: true, spec })}
                          className="rounded px-2 py-1 text-[11.5px] text-brand-600 hover:bg-brand-50"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => requestDelete(spec)}
                          className="rounded px-2 py-1 text-[11.5px] text-red-500 hover:bg-red-50"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <StyleSpecDrawer
        open={drawer.open}
        spec={drawer.spec}
        existing={store.styleSpecs}
        references={drawer.spec ? references[drawer.spec.id] || [] : []}
        onClose={() => setDrawer({ open: false })}
        onDelete={requestDelete}
        onSubmit={(data) => {
          if (drawer.spec) {
            store.updateStyleSpec(drawer.spec.id, data)
            toast.success('样式规范已保存', data.name)
          } else {
            store.addStyleSpec(data)
            toast.success('样式规范已创建', `${data.name}（${data.code}）`)
          }
          setDrawer({ open: false })
        }}
      />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return
          const result = store.deleteStyleSpec(confirm.spec.id)
          if (result.ok) {
            toast.success('样式规范已删除', confirm.spec.name)
          } else {
            setBlocked({ spec: confirm.spec, refs: result.refs.map((ref) => ({ componentName: ref.componentName, componentCode: ref.componentCode })) })
          }
          setConfirm(null)
        }}
        title="删除样式规范"
        message={`确认删除「${confirm?.spec.name || ''}（${confirm?.spec.code || ''}）」？删除后该样式项将从组件样式映射中不可用。`}
        confirmText="确认删除"
        danger
      />

      <Modal
        open={!!blocked}
        onClose={() => setBlocked(null)}
        title="无法删除：样式项已被引用"
        width="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBlocked(null)}>
              知道了
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (blocked) {
                  store.toggleStyleSpec(blocked.spec.id)
                  toast.warning('已改为停用样式项', '启用中的组件映射将提示该样式项不可用')
                }
                setBlocked(null)
              }}
            >
              停用样式项
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] leading-6 text-ink-700">
              样式项「<span className="font-medium">{blocked?.spec.name}</span>」已被{' '}
              <span className="font-medium text-brand-600">{blocked?.refs.length}</span> 个组件的样式映射引用，不能直接删除。
            </p>
            <div className="mt-2 space-y-1 rounded-md border border-[#EEF1F5] bg-[#FAFBFC] p-2.5">
              {blocked?.refs.map((ref) => (
                <div key={`${ref.componentCode}-${ref.componentName}`} className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="text-ink-700">{ref.componentName}</span>
                  <code className="font-mono text-[10.5px] text-ink-400">{ref.componentCode}</code>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-5 text-ink-400">
              请先在「组件管理 - 样式映射」中移除对应映射，或将本样式项停用后保留已有引用。
            </p>
          </div>
        </div>
      </Modal>
    </ManagementPage>
  )
}

function DefaultValue({ spec }: { spec: StyleSpec }) {
  if (spec.dataType === 'Color') {
    return (
      <div className="flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded border border-black/5" style={{ backgroundColor: spec.defaultValue }} />
        <span className="font-mono text-[11px] text-ink-600">{spec.defaultValue}</span>
      </div>
    )
  }
  if (spec.dataType === 'Enum' || spec.dataType === 'Shadow') {
    return (
      <span className="text-[11.5px] text-ink-600">
        {spec.options?.find((item) => item.value === spec.defaultValue)?.label || spec.defaultValue}
      </span>
    )
  }
  return <span className="font-mono text-[11.5px] text-ink-600">{spec.defaultValue || '—'}</span>
}

function StyleSpecDrawer({
  open,
  spec,
  existing,
  references,
  onClose,
  onDelete,
  onSubmit,
}: {
  open: boolean
  spec?: StyleSpec
  existing: StyleSpec[]
  references: { componentName: string; componentCode: string }[]
  onClose: () => void
  onDelete: (spec: StyleSpec) => void
  onSubmit: (data: Omit<StyleSpec, 'id' | 'updatedAt'>) => void
}) {
  const [draft, setDraft] = React.useState<Omit<StyleSpec, 'id' | 'updatedAt'>>(emptyDraft)
  const [error, setError] = React.useState('')
  const isEditing = !!spec
  const referenced = references.length > 0

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (spec) {
      const { id, updatedAt, ...rest } = spec
      setDraft({ ...rest, options: rest.options ? [...rest.options] : [] })
    } else {
      setDraft({ ...emptyDraft, units: [...emptyDraft.units], options: [] })
    }
  }, [open, spec])

  const patch = (data: Partial<typeof draft>) => setDraft((value) => ({ ...value, ...data }))

  const changeDataType = (next: StyleDataType) => {
    if (next === draft.dataType) return
    if (next === 'Color') {
      patch({ dataType: next, units: ['HEX'], defaultValue: '#2563EB', options: [], min: undefined, max: undefined })
    } else if (next === 'Number') {
      patch({ dataType: next, units: ['px'], defaultValue: '0px', options: [], min: 0, max: 100 })
    } else if (next === 'Enum') {
      patch({
        dataType: next,
        units: [],
        defaultValue: 'option1',
        options: [
          { label: '选项一', value: 'option1' },
          { label: '选项二', value: 'option2' },
        ],
        min: undefined,
        max: undefined,
      })
    } else if (next === 'Shadow') {
      patch({
        dataType: next,
        units: [],
        defaultValue: 'none',
        options: [
          { label: '无阴影', value: 'none' },
          { label: '轻量阴影', value: 'light' },
          { label: '中等阴影', value: 'medium' },
        ],
        min: undefined,
        max: undefined,
      })
    } else {
      patch({ dataType: next, units: [], defaultValue: '', options: [], min: undefined, max: undefined })
    }
  }

  const toggleUnit = (unit: string) => {
    const units = draft.units.includes(unit) ? draft.units.filter((item) => item !== unit) : [...draft.units, unit]
    patch({ units })
  }

  const updateOption = (index: number, key: 'label' | 'value', value: string) => {
    const options = (draft.options || []).map((item, i) => (i === index ? { ...item, [key]: value } : item))
    patch({ options })
  }

  const submit = () => {
    if (!draft.name.trim()) return setError('请输入样式名称')
    if (!/^[a-z][A-Za-z0-9]*$/.test(draft.code.trim())) return setError('样式编码需为小写字母开头的驼峰命名，如 borderRadius')
    if (existing.some((item) => item.code === draft.code.trim() && item.id !== spec?.id)) return setError('样式编码已存在')
    if (draft.dataType === 'Number' && draft.units.length === 0) return setError('Number 类型需至少选择一个单位')
    if ((draft.dataType === 'Enum' || draft.dataType === 'Shadow') && (!draft.options || draft.options.length === 0))
      return setError('枚举类型需至少配置一个可选值')
    if (!draft.defaultValue.trim()) return setError('请设置默认值')
    if (draft.min !== undefined && draft.max !== undefined && draft.min > draft.max) return setError('最小值不能大于最大值')
    setError('')
    onSubmit({
      ...draft,
      name: draft.name.trim(),
      code: draft.code.trim(),
      description: draft.description?.trim(),
      units: draft.dataType === 'Number' ? draft.units : draft.dataType === 'Color' ? ['HEX'] : [],
    })
  }

  const previewSpec: StyleSpec = { ...draft, id: spec?.id || 'preview', updatedAt: '' }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={540}
      title={isEditing ? `样式规范详情` : '新建样式规范'}
      subtitle={
        isEditing ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <code className="font-mono text-[11px] text-ink-500">{spec?.code}</code>
            <Badge tone={categoryTone[draft.category]}>{draft.category}</Badge>
            <Badge tone={dataTypeTone[draft.dataType]}>{draft.dataType}</Badge>
            {referenced && <Badge tone="blue">被 {references.length} 个组件引用</Badge>}
          </span>
        ) : (
          '为组件与页面提供可复用的样式定义'
        )
      }
      footer={
        <>
          {isEditing && (
            <Button
              variant="ghost"
              className="mr-auto text-red-600 hover:bg-red-50"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => spec && onDelete(spec)}
            >
              删除
            </Button>
          )}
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
        {referenced && (
          <div className="rounded-md border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] leading-5 text-blue-700">
            该样式项已被 {references.length} 个组件引用：{references.map((ref) => ref.componentName).join('、')}。为保证已有映射稳定，数据类型与单位不可修改。
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="样式名称" required>
            <Input value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="如 圆角" />
          </Field>
          <Field label="样式编码" required hint="小写字母开头的驼峰命名">
            <Input value={draft.code} onChange={(e) => patch({ code: e.target.value })} placeholder="如 borderRadius" className="font-mono" />
          </Field>
          <Field label="样式分类" required>
            <Select
              value={draft.category}
              onChange={(e) => patch({ category: e.target.value as StyleCategory })}
              options={STYLE_CATEGORIES.map((item) => ({ label: item, value: item }))}
            />
          </Field>
          <Field label="数据类型" required hint={referenced ? '已被引用，暂不可修改' : undefined}>
            <Select
              value={draft.dataType}
              onChange={(e) => changeDataType(e.target.value as StyleDataType)}
              options={STYLE_DATA_TYPES.map((item) => ({ label: item, value: item }))}
              disabled={referenced}
            />
          </Field>
        </div>

        {draft.dataType === 'Number' && (
          <Field label="单位" required hint="可多选，页面配置时可在所选单位间切换">
            <div className="flex flex-wrap gap-1.5">
              {UNIT_OPTIONS.filter((unit) => unit !== 'HEX').map((unit) => {
                const active = draft.units.includes(unit)
                return (
                  <button
                    key={unit}
                    type="button"
                    disabled={referenced}
                    onClick={() => toggleUnit(unit)}
                    className={cn(
                      'rounded-md border px-2.5 py-1 font-mono text-[11.5px] transition',
                      active ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-[#E3E8EF] text-ink-500 hover:border-brand-200',
                      referenced && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    {unit}
                  </button>
                )
              })}
            </div>
          </Field>
        )}

        <Field label="默认值" required>
          <SpecValueInput
            spec={previewSpec}
            value={draft.defaultValue}
            onChange={(value) => patch({ defaultValue: value })}
          />
        </Field>

        {draft.dataType === 'Number' && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="最小值">
              <Input
                type="number"
                value={draft.min ?? ''}
                onChange={(e) => patch({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
                placeholder="不限制"
              />
            </Field>
            <Field label="最大值">
              <Input
                type="number"
                value={draft.max ?? ''}
                onChange={(e) => patch({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
                placeholder="不限制"
              />
            </Field>
          </div>
        )}

        {(draft.dataType === 'Enum' || draft.dataType === 'Shadow') && (
          <Field label="可选值" required hint="枚举值将作为下拉选项供组件映射和页面配置使用">
            <div className="space-y-2">
              {(draft.options || []).map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={option.label}
                    onChange={(e) => updateOption(index, 'label', e.target.value)}
                    placeholder="显示名称"
                    className="h-8 flex-1 text-[12px]"
                  />
                  <Input
                    value={option.value}
                    onChange={(e) => updateOption(index, 'value', e.target.value)}
                    placeholder="值"
                    className="h-8 w-[110px] font-mono text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => patch({ options: (draft.options || []).filter((_, i) => i !== index) })}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-ink-400 hover:bg-red-50 hover:text-red-500"
                    title="删除选项"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  patch({ options: [...(draft.options || []), { label: `选项${(draft.options?.length || 0) + 1}`, value: `option${(draft.options?.length || 0) + 1}` }] })
                }
              >
                添加选项
              </Button>
            </div>
          </Field>
        )}

        <Field label="样式描述">
          <Textarea
            value={draft.description || ''}
            onChange={(e) => patch({ description: e.target.value })}
            placeholder="描述样式项的作用与使用场景"
            className="min-h-[76px]"
          />
        </Field>

        <div className="flex items-center justify-between rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-2.5">
          <div>
            <p className="text-[12px] font-medium text-ink-700">启用样式规范</p>
            <p className="mt-0.5 text-[10.5px] text-ink-400">停用后，组件管理无法再新增该样式项映射</p>
          </div>
          <Switch checked={draft.enabled} onChange={(checked) => patch({ enabled: checked })} />
        </div>

        {isEditing && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md bg-[#FAFBFC] px-3 py-2.5 text-[11px]">
            <span className="text-ink-400">引用组件</span>
            <span className="text-ink-700">{references.length > 0 ? references.map((ref) => ref.componentName).join('、') : '暂无引用'}</span>
            <span className="text-ink-400">最近更新</span>
            <span className="text-ink-700">{spec?.updatedAt}</span>
            <span className="text-ink-400">取值约束</span>
            <span className="text-ink-700">
              {draft.dataType === 'Number'
                ? `${draft.min ?? '不限'} ~ ${draft.max ?? '不限'}`
                : draft.dataType === 'Enum'
                  ? `枚举 ${draft.options?.length || 0} 项`
                  : '无'}
            </span>
          </div>
        )}

        {error && <p className="text-[11.5px] text-red-500">{error}</p>}
      </div>
    </Drawer>
  )
}
