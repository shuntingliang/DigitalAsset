import React from 'react'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  FileText,
  GripVertical,
  Info,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type {
  ComponentDef,
  DesignNode,
  FormDef,
  FormField,
  StyleSpec,
  ThemeDef,
  ValidationRule,
} from '@/types'
import { COMPONENT_TYPE_LABEL } from '@/types'
import { useStore } from '@/store/useStore'
import { cn, clone, numericValue, unitOf, withUnit, formatDateTime, uid } from '@/lib/utils'
import { getThemeVar, resolveComponentStyles } from '@/lib/design'
import { clearDesignGuard, setDesignGuard } from '@/lib/designGuard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Switch, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Tabs } from '@/components/ui/Tabs'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { ColorField } from '@/components/ui/ColorField'
import { ComponentIcon } from '@/components/designer/ComponentIcon'

const FORM_COMPONENTS = ['Input', 'Select', 'Radio', 'DatePicker']

const DATA_TYPE_BY_COMPONENT: Record<string, FormField['dataType']> = {
  Input: 'String',
  Select: 'Reference',
  Radio: 'Enum',
  DatePicker: 'Date',
}

const DEPT_OPTIONS = [
  { label: '产品中心', value: 'product' },
  { label: '技术研发中心', value: 'rd' },
  { label: '市场运营部', value: 'marketing' },
  { label: '财务部', value: 'finance' },
  { label: '人力资源部', value: 'hr' },
  { label: '客户成功部', value: 'cs' },
]

export function FormDesignPage() {
  const store = useStore()
  const toast = useToast()
  const source = store.forms[0]
  const [form, setForm] = React.useState<FormDef>(() => clone(source))
  const [savedJson, setSavedJson] = React.useState(() => JSON.stringify(source))
  const [selectedFieldId, setSelectedFieldId] = React.useState<string | null>(source.fields[0]?.id || null)
  const [rightTab, setRightTab] = React.useState('field')
  const [paletteQuery, setPaletteQuery] = React.useState('')
  const [dragFieldId, setDragFieldId] = React.useState<string | null>(null)
  const [dragOverId, setDragOverId] = React.useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [deleteField, setDeleteField] = React.useState<FormField | null>(null)
  const [settingsOpen, setSettingsOpen] = React.useState(false)

  const components = store.components
  const themes = store.themes
  const theme = themes.find((item) => item.id === form.themeId)
  const specs = React.useMemo(
    () => Object.fromEntries(store.styleSpecs.map((spec) => [spec.id, spec])) as Record<string, StyleSpec>,
    [store.styleSpecs],
  )
  const selectedField = form.fields.find((field) => field.id === selectedFieldId) || null
  const selectedComponent = selectedField ? components.find((item) => item.code === selectedField.componentCode) : undefined
  const dirty = JSON.stringify(form) !== savedJson

  const saveForm = () => {
    if (!form.name.trim()) {
      toast.error('保存失败', '表单名称不能为空')
      return
    }
    const next = { ...form, updatedAt: formatDateTime() }
    setForm(next)
    store.updateForm(form.id, next)
    setSavedJson(JSON.stringify(next))
    toast.success('表单已保存', `「${next.name}」的字段与校验规则已保存`)
  }
  const saveRef = React.useRef(saveForm)
  saveRef.current = saveForm

  React.useEffect(() => {
    setDesignGuard(dirty, () => saveRef.current(), form.name)
    return () => clearDesignGuard()
  }, [dirty, form.name])

  const patch = (next: Partial<FormDef>) => setForm((current) => ({ ...current, ...next }))

  const patchField = (fieldId: string, next: Partial<FormField>) => {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field) => (field.id === fieldId ? { ...field, ...next } : field)),
    }))
  }

  const addField = (componentCode = 'Input') => {
    const def = components.find((item) => item.code === componentCode)
    if (!def) return
    const count = form.fields.length + 1
    const componentDefs: FormField['props'] = {}
    def.props.forEach((prop) => {
      if (prop.dataType === 'Boolean') componentDefs[prop.code] = prop.defaultValue === 'true'
      else if (prop.dataType === 'Number') componentDefs[prop.code] = Number(prop.defaultValue)
      else componentDefs[prop.code] = prop.defaultValue
    })
    const field: FormField = {
      id: uid('field'),
      name: `新字段 ${count}`,
      code: `field${count}`,
      dataType: DATA_TYPE_BY_COMPONENT[componentCode] || 'String',
      componentCode,
      required: false,
      defaultValue: '',
      placeholder: componentCode === 'DatePicker' ? '请选择日期' : '请输入内容',
      colSpan: 1,
      options: componentCode === 'Select' ? DEPT_OPTIONS : componentCode === 'Radio' ? [{ label: '选项一', value: 'option1' }, { label: '选项二', value: 'option2' }] : undefined,
      rules: [],
      styles: {},
      props: componentDefs,
    }
    patch({ fields: [...form.fields, field] })
    setSelectedFieldId(field.id)
    setRightTab('field')
    toast.success('字段已添加', `${field.name} · ${def.name}`)
  }

  const duplicateField = (field: FormField) => {
    const copy: FormField = {
      ...clone(field),
      id: uid('field'),
      name: `${field.name} 副本`,
      code: `${field.code}Copy`,
      rules: field.rules.map((rule) => ({ ...rule, id: uid('rule') })),
    }
    const index = form.fields.findIndex((item) => item.id === field.id)
    const fields = [...form.fields]
    fields.splice(index + 1, 0, copy)
    patch({ fields })
    setSelectedFieldId(copy.id)
    toast.success('字段已复制', copy.name)
  }

  const moveField = (fromId: string, toId: string) => {
    if (fromId === toId) return
    const fromIndex = form.fields.findIndex((item) => item.id === fromId)
    const toIndex = form.fields.findIndex((item) => item.id === toId)
    if (fromIndex < 0 || toIndex < 0) return
    const fields = [...form.fields]
    const [item] = fields.splice(fromIndex, 1)
    fields.splice(toIndex, 0, item)
    patch({ fields })
    setDragFieldId(null)
    setDragOverId(null)
  }

  const updateRule = (field: FormField, ruleId: string, next: Partial<ValidationRule>) => {
    patchField(field.id, {
      rules: field.rules.map((rule) => (rule.id === ruleId ? { ...rule, ...next } : rule)),
    })
  }

  const addRule = (field: FormField) => {
    const rule: ValidationRule = {
      id: uid('rule'),
      type: 'maxLength',
      value: '50',
      message: `${field.name}长度超出限制`,
    }
    patchField(field.id, { rules: [...field.rules, rule] })
  }

  const paletteItems = components
    .filter((item) => item.type === 'form' && item.status === 'enabled')
    .filter((item) => {
      const keyword = paletteQuery.trim().toLowerCase()
      return !keyword || item.name.toLowerCase().includes(keyword) || item.code.toLowerCase().includes(keyword)
    })

  const gridColumns = form.columns

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#EEF1F5]">
      {/* 顶部工具栏 */}
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-50 text-brand-600">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-ink-900">{form.name}</span>
              <Badge tone="blue">SD-009</Badge>
              <Badge tone="gray" dot>
                草稿
              </Badge>
              {dirty && <Badge tone="amber">未保存</Badge>}
            </div>
            <p className="mt-0.5 text-[10px] text-ink-400">
              <span className="font-mono">{form.code}</span> · 绑定实体 {form.entity}
            </p>
          </div>
        </div>
        <div className="flex-1" />
        <Button size="sm" variant="secondary" icon={<Info className="h-3.5 w-3.5" />} onClick={() => setSettingsOpen(true)}>
          表单设置
        </Button>
        <Button size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setPreviewOpen(true)}>
          预览
        </Button>
        <Button size="sm" variant="primary" icon={<Save className="h-3.5 w-3.5" />} onClick={saveForm}>
          保存
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* 左侧：字段与组件 */}
        <div className="flex w-[252px] shrink-0 flex-col border-r border-line bg-white">
          <div className="flex items-center justify-between border-b border-[#F0F2F5] px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[12px] font-semibold text-ink-800">表单字段</h2>
              <Badge tone="gray" size="sm">
                {form.fields.length}
              </Badge>
            </div>
            <Button size="xs" variant="secondary" icon={<Plus className="h-3 w-3" />} onClick={() => addField('Input')}>
              新增
            </Button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {form.fields.length === 0 ? (
              <p className="px-2 py-8 text-center text-[11px] text-ink-400">暂无字段，从下方选择组件添加</p>
            ) : (
              <div className="space-y-0.5">
                {form.fields.map((field) => {
                  const def = components.find((item) => item.code === field.componentCode)
                  const active = field.id === selectedFieldId
                  return (
                    <div
                      key={field.id}
                      draggable
                      onDragStart={() => setDragFieldId(field.id)}
                      onDragOver={(e) => {
                        e.preventDefault()
                        if (dragFieldId && dragFieldId !== field.id) setDragOverId(field.id)
                      }}
                      onDragLeave={() => setDragOverId((current) => (current === field.id ? null : current))}
                      onDrop={(e) => {
                        e.preventDefault()
                        if (dragFieldId) moveField(dragFieldId, field.id)
                      }}
                      onClick={() => {
                        setSelectedFieldId(field.id)
                        setRightTab('field')
                      }}
                      className={cn(
                        'group flex cursor-pointer items-center gap-1.5 rounded-md border px-1.5 py-1.5 transition',
                        active ? 'border-brand-100 bg-brand-50/70' : 'border-transparent hover:bg-[#F7F9FC]',
                        dragOverId === field.id && 'border-t-2 border-t-brand-500',
                      )}
                    >
                      <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-ink-300" />
                      <span className={cn('shrink-0', active ? 'text-brand-600' : 'text-ink-400')}>
                        <ComponentIcon icon={def?.icon || 'input'} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1">
                          <span className="truncate text-[11.5px] text-ink-800">{field.name}</span>
                          {field.required && <span className="text-[10px] text-red-400">*</span>}
                        </span>
                        <span className="block truncate font-mono text-[9px] text-ink-400">{field.code}</span>
                      </span>
                      <span className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            duplicateField(field)
                          }}
                          className="rounded p-0.5 text-ink-400 hover:bg-white hover:text-ink-700"
                          title="复制字段"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeleteField(field)
                          }}
                          className="rounded p-0.5 text-ink-400 hover:bg-red-50 hover:text-red-500"
                          title="删除字段"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="border-t border-[#F0F2F5]">
            <div className="flex items-center justify-between px-3 pb-1 pt-2">
              <div>
                <p className="text-[11px] font-semibold text-ink-700">组件选择</p>
                <p className="text-[9px] text-ink-400">UI 组件由 SD-078 提供</p>
              </div>
              <div className="relative w-[92px]">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-400" />
                <Input
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  placeholder="搜索"
                  className="h-6 pl-6 text-[10px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-2">
              {paletteItems.map((item) => (
                <button
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-form-component', item.code)
                    e.dataTransfer.effectAllowed = 'copy'
                  }}
                  onClick={() => addField(item.code)}
                  title={item.description}
                  className="flex flex-col items-center gap-1 rounded-md border border-[#EAEDF3] bg-white px-1 py-2 text-[10px] text-ink-600 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
                >
                  <ComponentIcon icon={item.icon} className="h-4 w-4" />
                  <span className="truncate">{item.name}</span>
                </button>
              ))}
            </div>
            <p className="px-3 pb-2 text-[9px] leading-4 text-ink-400">
              字段代表业务数据，组件代表视觉呈现，两者独立建模。
            </p>
          </div>
        </div>

        {/* 中央：表单预览 */}
        <div
          className="min-h-0 flex-1 overflow-y-auto canvas-grid p-6"
          onClick={() => setSelectedFieldId(null)}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('application/x-form-component')) e.preventDefault()
          }}
          onDrop={(e) => {
            const code = e.dataTransfer.getData('application/x-form-component')
            if (code) addField(code)
          }}
        >
          <div className="mx-auto max-w-[840px]">
            <div className="overflow-hidden rounded-lg border border-[#E6EBF2] bg-white shadow-[0_8px_28px_rgba(16,24,40,0.10)]">
              <div className="border-b border-[#F0F2F5] px-6 py-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-[17px] font-semibold text-ink-900">{form.name}</h2>
                  <Badge tone={form.labelPosition === 'top' ? 'gray' : 'blue'} size="sm">
                    {form.columns} 列栅格
                  </Badge>
                </div>
                <p className="mt-1 text-[11.5px] text-ink-500">{form.description}</p>
              </div>

              <div
                className="px-6 py-5"
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
                  gap: '16px 20px',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {form.fields.length === 0 && (
                  <div className="col-span-full rounded-md border border-dashed border-[#D5DDE8] py-12 text-center text-[12px] text-ink-400">
                    从左侧组件库添加字段，或拖拽组件到此处
                  </div>
                )}
                {form.fields.map((field) => {
                  const def = components.find((item) => item.code === field.componentCode)
                  const active = field.id === selectedFieldId
                  return (
                    <div
                      key={field.id}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedFieldId(field.id)
                        setRightTab('field')
                      }}
                      style={{ gridColumn: `span ${Math.min(field.colSpan || 1, gridColumns)}` }}
                      className={cn(
                        'relative cursor-pointer rounded-md p-1.5 transition',
                        active ? 'bg-brand-50/50 ring-2 ring-brand-500' : 'hover:ring-1 hover:ring-brand-200',
                      )}
                    >
                      {active && (
                        <span className="absolute -top-2.5 left-1 rounded bg-brand-600 px-1.5 py-px text-[9px] text-white">
                          {field.name}
                        </span>
                      )}
                      <FieldLabelText field={field} labelPosition={form.labelPosition} labelWidth={form.labelWidth} />
                      <div style={form.labelPosition === 'left' ? { flex: 1, minWidth: 0 } : undefined}>
                        <DesignFieldControl
                          field={field}
                          component={def}
                          theme={theme}
                          specs={specs}
                        />
                        {field.helpText && <p className="mt-1 text-[10px] text-ink-400">{field.helpText}</p>}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#F0F2F5] bg-[#FAFBFC] px-6 py-3.5">
                <Button size="sm" variant="secondary" onClick={(e) => e.stopPropagation()}>
                  取消
                </Button>
                <Button size="sm" variant="primary" onClick={(e) => e.stopPropagation()}>
                  提交
                </Button>
              </div>
            </div>
            <p className="mt-3 text-center text-[10px] text-ink-400">
              表单布局 {form.columns} 列 · 标签位置{form.labelPosition === 'top' ? '顶部' : '左侧'} · 共 {form.fields.length} 个字段
            </p>
          </div>
        </div>

        {/* 右侧：属性配置 */}
        <div className="flex w-[328px] shrink-0 flex-col border-l border-line bg-white">
          <div className="border-b border-[#F0F2F5] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E6EBF2] bg-[#F7F9FC] text-ink-500">
                {selectedField ? (
                  <ComponentIcon
                    icon={components.find((item) => item.code === selectedField.componentCode)?.icon || 'input'}
                    className="h-3.5 w-3.5"
                  />
                ) : (
                  <FileText className="h-3.5 w-3.5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-ink-900">
                  {selectedField ? selectedField.name : '表单设置'}
                </p>
                <p className="truncate text-[10px] text-ink-400">
                  {selectedField ? (
                    <>
                      {selectedField.dataType} · <span className="font-mono">{selectedField.code}</span>
                    </>
                  ) : (
                    '未选中字段时配置表单级属性'
                  )}
                </p>
              </div>
            </div>
            {selectedField && (
              <div className="mt-2.5">
                <Tabs
                  items={[
                    { key: 'field', label: '字段属性' },
                    { key: 'component', label: '组件配置' },
                    { key: 'style', label: '样式配置' },
                    { key: 'rules', label: '校验规则', count: selectedField.rules.length },
                  ]}
                  value={rightTab}
                  onChange={setRightTab}
                  variant="pills"
                  className="w-full"
                />
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
            {!selectedField ? (
              <FormSettings form={form} onChange={patch} />
            ) : rightTab === 'field' ? (
              <FieldPropsPanel form={form} field={selectedField} onChange={(next) => patchField(selectedField.id, next)} />
            ) : rightTab === 'component' ? (
              <FieldComponentPanel
                field={selectedField}
                components={components}
                onChange={(next) => patchField(selectedField.id, next)}
              />
            ) : rightTab === 'style' ? (
              <FieldStylePanel
                field={selectedField}
                component={selectedComponent}
                theme={theme}
                specs={specs}
                themeId={form.themeId}
                onChange={(styles) => patchField(selectedField.id, { styles })}
              />
            ) : (
              <FieldRulesPanel
                field={selectedField}
                onChange={(next) => patchField(selectedField.id, next)}
                onAddRule={() => addRule(selectedField)}
                onUpdateRule={(ruleId, next) => updateRule(selectedField, ruleId, next)}
              />
            )}
          </div>
        </div>
      </div>

      {/* 表单设置 */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="表单设置"
        description="配置表单基础信息与栅格布局，字段与组件在右侧面板单独维护。"
        footer={
          <Button variant="primary" onClick={() => setSettingsOpen(false)}>
            完成
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="表单名称" required>
              <Input value={form.name} onChange={(e) => patch({ name: e.target.value })} />
            </Field>
            <Field label="表单编码" required>
              <Input value={form.code} onChange={(e) => patch({ code: e.target.value })} className="font-mono text-[12px]" />
            </Field>
            <Field label="绑定实体">
              <Input value={form.entity} onChange={(e) => patch({ entity: e.target.value })} />
            </Field>
            <Field label="引用主题">
              <Select
                value={form.themeId}
                onChange={(e) => patch({ themeId: e.target.value })}
                options={themes.map((item) => ({ label: item.name, value: item.id }))}
              />
            </Field>
            <Field label="栅格列数">
              <Select
                value={String(form.columns)}
                onChange={(e) => {
                  const columns = Number(e.target.value)
                  patch({
                    columns,
                    fields: form.fields.map((field) => ({ ...field, colSpan: Math.min(field.colSpan, columns) })),
                  })
                }}
                options={[1, 2, 3, 4].map((value) => ({ label: `${value} 列`, value: String(value) }))}
              />
            </Field>
            <Field label="标签位置">
              <Select
                value={form.labelPosition}
                onChange={(e) => patch({ labelPosition: e.target.value as FormDef['labelPosition'] })}
                options={[
                  { label: '顶部', value: 'top' },
                  { label: '左侧', value: 'left' },
                ]}
              />
            </Field>
            <Field label="标签宽度" hint="仅左侧标签时生效">
              <Input
                type="number"
                value={form.labelWidth}
                onChange={(e) => patch({ labelWidth: Number(e.target.value) })}
                disabled={form.labelPosition !== 'left'}
              />
            </Field>
            <Field label="表单尺寸">
              <Select
                value={form.size}
                onChange={(e) => patch({ size: e.target.value as FormDef['size'] })}
                options={[
                  { label: '紧凑', value: 'small' },
                  { label: '默认', value: 'default' },
                  { label: '宽松', value: 'large' },
                ]}
              />
            </Field>
          </div>
          <Field label="表单说明">
            <Textarea value={form.description} onChange={(e) => patch({ description: e.target.value })} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteField}
        onClose={() => setDeleteField(null)}
        onConfirm={() => {
          if (!deleteField) return
          patch({ fields: form.fields.filter((field) => field.id !== deleteField.id) })
          if (selectedFieldId === deleteField.id) setSelectedFieldId(null)
          toast.success('字段已删除', deleteField.name)
          setDeleteField(null)
        }}
        title="删除表单字段"
        message={`确认删除字段「${deleteField?.name || ''}」？字段对应的业务数据映射与校验规则将一并移除。`}
        confirmText="确认删除"
        danger
      />

      {previewOpen && (
        <FormPreview
          form={form}
          components={components}
          specs={specs}
          themes={themes}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  )
}

function FieldLabelText({
  field,
  labelPosition,
  labelWidth,
}: {
  field: FormField
  labelPosition: FormDef['labelPosition']
  labelWidth: number
}) {
  const label = (
    <span className="flex items-center gap-0.5 text-[12px] font-medium text-[#374151]">
      {field.name}
      {field.required && <span className="text-red-500">*</span>}
    </span>
  )
  if (labelPosition === 'left') {
    return <div style={{ width: labelWidth }} className="flex shrink-0 items-start pt-2.5">{label}</div>
  }
  return <div className="mb-1.5">{label}</div>
}

function getFieldVisual(field: FormField, component: ComponentDef | undefined, theme: ThemeDef | undefined, specs: Record<string, StyleSpec>) {
  if (!component) return { css: {}, entries: [] as any[] }
  const fakeNode: DesignNode = {
    id: field.id,
    kind: 'component',
    componentCode: field.componentCode,
    name: field.name,
    props: { ...field.props, placeholder: field.placeholder },
    styles: field.styles,
    layout: {},
  }
  const resolved = resolveComponentStyles(component, fakeNode, theme, {}, specs)
  const css = resolved.css
  return {
    css,
    entries: resolved.entries,
    width: (css.width as string) || '100%',
    height: (css.height as string) || '38px',
    borderRadius: (css.borderRadius as string) || '6px',
    borderColor: (css.borderColor as string) || '#D9DDE5',
    backgroundColor: (css.backgroundColor as string) || '#FFFFFF',
    fontSize: (css.fontSize as string) || '13px',
    color: (css.color as string) || '#1F2937',
  }
}

function DesignFieldControl({
  field,
  component,
  theme,
  specs,
}: {
  field: FormField
  component?: ComponentDef
  theme?: ThemeDef
  specs: Record<string, StyleSpec>
}) {
  const visual = getFieldVisual(field, component, theme, specs)
  const placeholder = field.placeholder || '请输入'
  if (field.componentCode === 'Select') {
    return (
      <div
        className="flex items-center gap-2 px-3"
        style={{
          width: visual.width,
          height: visual.height,
          borderRadius: visual.borderRadius,
          border: `1px solid ${visual.borderColor}`,
          backgroundColor: visual.backgroundColor,
          fontSize: visual.fontSize,
          color: '#9CA3AF',
        }}
      >
        <span className="flex-1 truncate">{placeholder}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[#9CA3AF]" />
      </div>
    )
  }
  if (field.componentCode === 'DatePicker') {
    return (
      <div
        className="flex items-center gap-2 px-3"
        style={{
          width: visual.width,
          height: visual.height,
          borderRadius: visual.borderRadius,
          border: `1px solid ${visual.borderColor}`,
          backgroundColor: visual.backgroundColor,
          fontSize: visual.fontSize,
          color: '#9CA3AF',
        }}
      >
        <span className="flex-1 truncate">{placeholder}</span>
        <CalendarDays className="h-3.5 w-3.5 text-[#9CA3AF]" />
      </div>
    )
  }
  if (field.componentCode === 'Radio') {
    return (
      <div className="flex h-[38px] items-center gap-4" style={{ fontSize: visual.fontSize, color: visual.color }}>
        {(field.options || []).map((option, index) => (
          <span key={option.value} className="flex items-center gap-1.5">
            <span
              className={cn(
                'flex h-3.5 w-3.5 items-center justify-center rounded-full border',
                index === 0 ? 'border-brand-600' : 'border-[#C7CDD6]',
              )}
            >
              {index === 0 && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />}
            </span>
            {option.label}
          </span>
        ))}
      </div>
    )
  }
  return (
    <div
      className="flex items-center px-3"
      style={{
        width: visual.width,
        height: visual.height,
        borderRadius: visual.borderRadius,
        border: `1px solid ${visual.borderColor}`,
        backgroundColor: visual.backgroundColor,
        fontSize: visual.fontSize,
        color: field.defaultValue ? visual.color : '#9CA3AF',
      }}
    >
      <span className="truncate">{field.defaultValue || placeholder}</span>
    </div>
  )
}

function FormSettings({ form, onChange }: { form: FormDef; onChange: (next: Partial<FormDef>) => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-brand-100 bg-brand-50/50 px-3 py-2 text-[10.5px] leading-4 text-brand-800">
        表单级配置。字段代表业务数据，UI 组件仅负责呈现与交互，修改组件不会改变字段数据类型。
      </div>
      <Field label="表单名称">
        <Input value={form.name} onChange={(e) => onChange({ name: e.target.value })} size="sm" />
      </Field>
      <Field label="表单编码">
        <Input value={form.code} onChange={(e) => onChange({ code: e.target.value })} size="sm" className="font-mono text-[12px]" />
      </Field>
      <Field label="表单说明">
        <Textarea value={form.description} onChange={(e) => onChange({ description: e.target.value })} className="min-h-[64px] text-[12px]" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="栅格列数">
          <Select
            value={String(form.columns)}
            onChange={(e) => {
              const columns = Number(e.target.value)
              onChange({
                columns,
                fields: form.fields.map((field) => ({ ...field, colSpan: Math.min(field.colSpan, columns) })),
              })
            }}
            options={[1, 2, 3, 4].map((value) => ({ label: `${value} 列`, value: String(value) }))}
            size="sm"
          />
        </Field>
        <Field label="标签位置">
          <Select
            value={form.labelPosition}
            onChange={(e) => onChange({ labelPosition: e.target.value as FormDef['labelPosition'] })}
            options={[
              { label: '顶部', value: 'top' },
              { label: '左侧', value: 'left' },
            ]}
            size="sm"
          />
        </Field>
      </div>
      <div className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-2.5 text-[10.5px] leading-5 text-ink-500">
        字段数量：{form.fields.length} 个
        <br />
        必填字段：{form.fields.filter((field) => field.required).length} 个
        <br />
        校验规则：{form.fields.reduce((total, field) => total + field.rules.length, 0)} 条
      </div>
    </div>
  )
}

function FieldPropsPanel({ form, field, onChange }: { form: FormDef; field: FormField; onChange: (next: Partial<FormField>) => void }) {
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="字段名称" required>
          <Input value={field.name} onChange={(e) => onChange({ name: e.target.value })} size="sm" />
        </Field>
        <Field label="字段编码" required>
          <Input
            value={field.code}
            onChange={(e) => onChange({ code: e.target.value })}
            size="sm"
            className="font-mono text-[12px]"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="数据类型">
          <Select
            value={field.dataType}
            onChange={(e) => onChange({ dataType: e.target.value as FormField['dataType'] })}
            options={['String', 'Number', 'Boolean', 'Enum', 'Date', 'Reference'].map((item) => ({ label: item, value: item }))}
            size="sm"
          />
        </Field>
        <Field label="栅格占比">
          <Select
            value={String(field.colSpan)}
            onChange={(e) => onChange({ colSpan: Number(e.target.value) })}
            options={Array.from({ length: form.columns }).map((_, index) => ({
              label: `${index + 1} / ${form.columns}`,
              value: String(index + 1),
            }))}
            size="sm"
          />
        </Field>
      </div>
      <div className="flex items-center justify-between rounded-md border border-[#EDF0F4] px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-medium text-ink-700">必填字段</p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">提交表单时校验非空</p>
        </div>
        <Switch checked={field.required} onChange={(checked) => onChange({ required: checked })} />
      </div>
      <Field label="默认值">
        <Input value={field.defaultValue} onChange={(e) => onChange({ defaultValue: e.target.value })} size="sm" placeholder="未填写则为空" />
      </Field>
      <Field label="占位提示">
        <Input value={field.placeholder} onChange={(e) => onChange({ placeholder: e.target.value })} size="sm" />
      </Field>
      <Field label="说明文字">
        <Input value={field.helpText || ''} onChange={(e) => onChange({ helpText: e.target.value })} size="sm" placeholder="展示在字段下方" />
      </Field>
      {(field.componentCode === 'Select' || field.componentCode === 'Radio') && (
        <Field label="选项配置" hint="每行一个选项，格式：显示名称=值">
          <Textarea
            value={(field.options || []).map((item) => `${item.label}=${item.value}`).join('\n')}
            onChange={(e) =>
              onChange({
                options: e.target.value
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const [first, second] = line.split(/[=:：]/)
                    return { label: (second ? first : first).trim(), value: (second ?? first).trim() }
                  }),
              })
            }
            className="min-h-[84px] font-mono text-[11px]"
          />
        </Field>
      )}
      <div className="rounded-md bg-[#FAFBFC] px-3 py-2 text-[10px] leading-4 text-ink-400">
        字段与组件分离建模：字段描述业务数据（编码、类型、校验），组件描述视觉呈现（交互、样式）。
      </div>
    </div>
  )
}

function FieldComponentPanel({
  field,
  components,
  onChange,
}: {
  field: FormField
  components: ComponentDef[]
  onChange: (next: Partial<FormField>) => void
}) {
  const component = components.find((item) => item.code === field.componentCode)
  const excluded = ['placeholder', 'defaultValue']
  const changeComponent = (code: string) => {
    const def = components.find((item) => item.code === code)
    if (!def) return
    const props: Record<string, any> = {}
    def.props.forEach((prop) => {
      if (prop.dataType === 'Boolean') props[prop.code] = prop.defaultValue === 'true'
      else if (prop.dataType === 'Number') props[prop.code] = Number(prop.defaultValue)
      else props[prop.code] = prop.defaultValue
    })
    onChange({ componentCode: code, props, styles: {} })
  }
  return (
    <div className="space-y-3.5">
      <Field label="展示组件" required hint="组件负责视觉与交互，不改变字段的业务数据类型">
        <Select
          value={field.componentCode}
          onChange={(e) => changeComponent(e.target.value)}
          options={components
            .filter((item) => item.type === 'form' && item.status === 'enabled')
            .map((item) => ({ label: `${item.name} · ${item.code}`, value: item.code }))}
          size="sm"
        />
      </Field>
      {component && (
        <>
          <div className="flex items-center gap-2.5 rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E6EBF2] bg-white text-ink-500">
              <ComponentIcon icon={component.icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] font-medium text-ink-800">{component.name}</p>
              <p className="text-[9.5px] text-ink-400">
                {COMPONENT_TYPE_LABEL[component.type]} · v{component.version}
              </p>
            </div>
            <Badge tone="blue" size="sm">
              SD-078
            </Badge>
          </div>
          {component.props.filter((prop) => !excluded.includes(prop.code)).length > 0 ? (
            <div className="space-y-3">
              {component.props
                .filter((prop) => !excluded.includes(prop.code))
                .map((prop) => {
                  const raw =
                    field.props[prop.code] !== undefined
                      ? field.props[prop.code]
                      : prop.dataType === 'Boolean'
                        ? prop.defaultValue === 'true'
                        : prop.dataType === 'Number'
                          ? Number(prop.defaultValue)
                          : prop.defaultValue
                  return (
                    <Field key={prop.id} label={prop.name} hint={prop.description}>
                      {prop.dataType === 'Boolean' ? (
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!raw}
                            onChange={(checked) => onChange({ props: { ...field.props, [prop.code]: checked } })}
                          />
                          <span className="text-[11px] text-ink-500">{raw ? 'true' : 'false'}</span>
                        </div>
                      ) : prop.dataType === 'Enum' ? (
                        <Select
                          value={String(raw)}
                          onChange={(e) => onChange({ props: { ...field.props, [prop.code]: e.target.value } })}
                          options={(prop.options || []).map((item) => ({ label: item.label, value: item.value }))}
                          size="sm"
                        />
                      ) : prop.dataType === 'Number' ? (
                        <Input
                          type="number"
                          value={String(raw)}
                          onChange={(e) => onChange({ props: { ...field.props, [prop.code]: Number(e.target.value) } })}
                          size="sm"
                        />
                      ) : (
                        <Input
                          value={String(raw)}
                          onChange={(e) => onChange({ props: { ...field.props, [prop.code]: e.target.value } })}
                          size="sm"
                        />
                      )}
                    </Field>
                  )
                })}
            </div>
          ) : (
            <p className="rounded-md bg-[#FAFBFC] px-3 py-4 text-center text-[10.5px] text-ink-400">该组件没有额外配置项</p>
          )}
        </>
      )}
    </div>
  )
}

function FieldStylePanel({
  field,
  component,
  theme,
  specs,
  themeId,
  onChange,
}: {
  field: FormField
  component?: ComponentDef
  theme?: ThemeDef
  specs: Record<string, StyleSpec>
  themeId: string
  onChange: (styles: Record<string, string>) => void
}) {
  const fakeNode: DesignNode = {
    id: field.id,
    kind: 'component',
    componentCode: field.componentCode,
    name: field.name,
    props: field.props,
    styles: field.styles,
    layout: {},
  }
  const { entries } = component ? resolveComponentStyles(component, fakeNode, theme, {}, specs) : { entries: [] }
  const colorVars =
    theme?.variables
      .filter((item) => item.category === '颜色')
      .map((item) => ({ code: item.code, name: item.name, value: getThemeVar(theme, item.code, {})?.value || item.value })) || []

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-brand-100 bg-brand-50/50 px-2.5 py-2 text-[10px] leading-4 text-brand-800">
        样式项来自组件「{component?.name || field.componentCode}」的样式映射，仅作用于当前字段实例。
      </div>
      {entries.length === 0 ? (
        <p className="rounded-md bg-[#FAFBFC] px-3 py-6 text-center text-[10.5px] text-ink-400">该组件未配置样式映射</p>
      ) : (
        entries.map((entry) => {
          const spec = entry.spec
          const raw = field.styles[entry.mapping.id]
          const update = (value: string) => {
            const styles = { ...field.styles }
            if (!value) delete styles[entry.mapping.id]
            else styles[entry.mapping.id] = value
            onChange(styles)
          }
          return (
            <div key={entry.mapping.id} className="rounded-md border border-[#EDF0F4] px-2.5 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-ink-700">{spec.name}</span>
                <div className="flex items-center gap-1">
                  <span
                    className={cn(
                      'rounded px-1 py-0.5 text-[9px]',
                      entry.resolved.source === 'instance'
                        ? 'bg-brand-50 text-brand-600'
                        : entry.resolved.source === 'theme'
                          ? 'bg-violet-50 text-violet-600'
                          : 'bg-gray-100 text-ink-400',
                    )}
                  >
                    {entry.resolved.source === 'instance' ? '实例覆盖' : entry.resolved.source === 'theme' ? '主题' : '默认'}
                  </span>
                  {raw && (
                    <button
                      onClick={() => update('')}
                      className="rounded p-0.5 text-ink-300 hover:text-ink-600"
                      title="恢复默认"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-1.5">
                {spec.dataType === 'Color' ? (
                  <ColorField
                    value={raw || entry.resolved.value}
                    resolved={entry.resolved.value}
                    themeVars={colorVars}
                    onChange={update}
                    compact
                  />
                ) : spec.dataType === 'Number' ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      value={numericValue(entry.resolved.value)}
                      onChange={(e) => update(withUnit(e.target.value, unitOf(entry.resolved.value) || spec.units[0] || 'px'))}
                      size="sm"
                      className="flex-1 font-mono text-[12px]"
                    />
                    <span className="text-[10px] text-ink-400">{unitOf(entry.resolved.value) || spec.units[0] || ''}</span>
                  </div>
                ) : spec.dataType === 'Enum' || spec.dataType === 'Shadow' ? (
                  <Select
                    value={entry.resolved.value}
                    onChange={(e) => update(e.target.value)}
                    options={(spec.options || []).map((item) => ({ label: item.label, value: item.value }))}
                    size="sm"
                  />
                ) : (
                  <Input value={entry.resolved.value} onChange={(e) => update(e.target.value)} size="sm" />
                )}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

function FieldRulesPanel({
  field,
  onChange,
  onAddRule,
  onUpdateRule,
}: {
  field: FormField
  onChange: (next: Partial<FormField>) => void
  onAddRule: () => void
  onUpdateRule: (ruleId: string, next: Partial<ValidationRule>) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-md border border-[#EDF0F4] px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-medium text-ink-700">必填校验</p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">与字段属性中的必填开关同步</p>
        </div>
        <Switch checked={field.required} onChange={(checked) => onChange({ required: checked })} />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-[11.5px] font-medium text-ink-700">校验规则</p>
        <Button size="xs" variant="secondary" icon={<Plus className="h-3 w-3" />} onClick={onAddRule}>
          添加规则
        </Button>
      </div>

      {field.rules.length === 0 ? (
        <p className="rounded-md bg-[#FAFBFC] px-3 py-6 text-center text-[10.5px] text-ink-400">暂无额外校验规则</p>
      ) : (
        field.rules.map((rule) => (
          <div key={rule.id} className="rounded-md border border-[#EDF0F4] p-2.5">
            <div className="flex items-center gap-2">
              <Select
                value={rule.type}
                onChange={(e) => onUpdateRule(rule.id, { type: e.target.value as ValidationRule['type'] })}
                options={[
                  { label: '最小长度', value: 'minLength' },
                  { label: '最大长度', value: 'maxLength' },
                  { label: '正则表达式', value: 'pattern' },
                  { label: '最小值', value: 'min' },
                  { label: '最大值', value: 'max' },
                ]}
                size="sm"
                className="w-[112px]"
              />
              <Input
                value={rule.value}
                onChange={(e) => onUpdateRule(rule.id, { value: e.target.value })}
                size="sm"
                className="flex-1 font-mono text-[11px]"
              />
              <button
                onClick={() => onChange({ rules: field.rules.filter((item) => item.id !== rule.id) })}
                className="rounded p-1 text-ink-400 hover:bg-red-50 hover:text-red-500"
                title="删除规则"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <Input
              value={rule.message}
              onChange={(e) => onUpdateRule(rule.id, { message: e.target.value })}
              size="sm"
              placeholder="校验失败提示文案"
              className="mt-2 text-[11px]"
            />
          </div>
        ))
      )}
      <div className="rounded-md bg-[#FAFBFC] px-3 py-2 text-[10px] leading-4 text-ink-400">
        校验在表单提交时执行，预览模式可实时验证必填、长度、正则等规则。
      </div>
    </div>
  )
}

function validateField(field: FormField, value: string): string | null {
  if (field.required && (!value || value.trim() === '')) return `${field.name}不能为空`
  if (!value) return null
  for (const rule of field.rules) {
    if (rule.type === 'minLength' && value.length < Number(rule.value)) return rule.message
    if (rule.type === 'maxLength' && value.length > Number(rule.value)) return rule.message
    if (rule.type === 'pattern') {
      try {
        if (!new RegExp(rule.value).test(value)) return rule.message
      } catch {
        // 无效正则忽略
      }
    }
    if (rule.type === 'min' && Number(value) < Number(rule.value)) return rule.message
    if (rule.type === 'max' && Number(value) > Number(rule.value)) return rule.message
  }
  return null
}

function FormPreview({
  form,
  components,
  specs,
  themes,
  onClose,
}: {
  form: FormDef
  components: ComponentDef[]
  specs: Record<string, StyleSpec>
  themes: ThemeDef[]
  onClose: () => void
}) {
  const toast = useToast()
  const theme = themes.find((item) => item.id === form.themeId)
  const [values, setValues] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(form.fields.map((field) => [field.id, field.defaultValue || ''])),
  )
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitted, setSubmitted] = React.useState(false)

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const submit = () => {
    const nextErrors: Record<string, string> = {}
    form.fields.forEach((field) => {
      const error = validateField(field, values[field.id] || '')
      if (error) nextErrors[field.id] = error
    })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.error('表单校验未通过', `共有 ${Object.keys(nextErrors).length} 个字段需要修正`)
      return
    }
    setSubmitted(true)
    toast.success('表单校验通过', '已提交表单数据（演示，不会写入后端）')
  }

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-[#E9EDF3]">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-white px-4">
        <button onClick={onClose} className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-ink-500 hover:bg-[#F5F7FA]">
          <X className="h-4 w-4" />
          关闭预览
        </button>
        <div className="h-5 w-px bg-line" />
        <div className="flex items-center gap-2">
          <Eye className="h-3.5 w-3.5 text-brand-500" />
          <span className="text-[12.5px] font-medium text-ink-800">{form.name}</span>
          <Badge tone="blue">表单预览</Badge>
        </div>
        <div className="flex-1" />
        <span className="text-[10.5px] text-ink-400">主题：{theme?.name || '默认主题'}</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-[760px] overflow-hidden rounded-lg border border-[#E6EBF2] bg-white shadow-[0_12px_40px_rgba(16,24,40,0.14)]">
          <div className="border-b border-[#F0F2F5] px-6 py-5">
            <h2 className="text-[18px] font-semibold text-ink-900">{form.name}</h2>
            <p className="mt-1 text-[12px] text-ink-500">{form.description}</p>
          </div>

          {submitted && (
            <div className="mx-6 mt-4 flex items-center gap-2 rounded-md border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-[12px] text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              表单校验通过，已提交（演示数据）
            </div>
          )}

          <div
            className="px-6 py-5"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${form.columns}, minmax(0, 1fr))`,
              gap: '18px 20px',
            }}
          >
            {form.fields.map((field) => {
              const component = components.find((item) => item.code === field.componentCode)
              const visual = getFieldVisual(field, component, theme, specs)
              const error = errors[field.id]
              const inputStyle = {
                height: visual.height,
                borderRadius: visual.borderRadius,
                border: `1px solid ${error ? '#F87171' : visual.borderColor}`,
                backgroundColor: visual.backgroundColor,
                fontSize: visual.fontSize,
                color: visual.color,
                width: '100%',
              }
              return (
                <div key={field.id} style={{ gridColumn: `span ${Math.min(field.colSpan, form.columns)}` }}>
                  <div className={cn(form.labelPosition === 'left' ? 'flex items-start gap-3' : '')}>
                    <div style={form.labelPosition === 'left' ? { width: form.labelWidth, paddingTop: 9 } : undefined}>
                      <FieldLabelText field={field} labelPosition={form.labelPosition} labelWidth={form.labelWidth} />
                    </div>
                    <div className="min-w-0 flex-1">
                      {field.componentCode === 'Select' ? (
                        <div className="relative">
                          <select
                            value={values[field.id] || ''}
                            onChange={(e) => setValues((current) => ({ ...current, [field.id]: e.target.value }))}
                            style={inputStyle}
                            className="appearance-none px-3 pr-8 outline-none focus:ring-2 focus:ring-brand-500/15"
                          >
                            <option value="">{field.placeholder || '请选择'}</option>
                            {(field.options || []).map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
                        </div>
                      ) : field.componentCode === 'Radio' ? (
                        <div className="flex h-[38px] items-center gap-4">
                          {(field.options || []).map((option) => (
                            <label key={option.value} className="flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ink-700">
                              <input
                                type="radio"
                                name={field.code}
                                checked={values[field.id] === option.value}
                                onChange={() => setValues((current) => ({ ...current, [field.id]: option.value }))}
                                className="accent-brand-600"
                              />
                              {option.label}
                            </label>
                          ))}
                        </div>
                      ) : field.componentCode === 'DatePicker' ? (
                        <input
                          type="date"
                          value={values[field.id] || ''}
                          onChange={(e) => setValues((current) => ({ ...current, [field.id]: e.target.value }))}
                          style={inputStyle}
                          className="px-3 outline-none focus:ring-2 focus:ring-brand-500/15"
                        />
                      ) : (
                        <input
                          value={values[field.id] || ''}
                          onChange={(e) => setValues((current) => ({ ...current, [field.id]: e.target.value }))}
                          placeholder={field.placeholder}
                          style={inputStyle}
                          className="px-3 outline-none focus:ring-2 focus:ring-brand-500/15"
                        />
                      )}
                      {error ? (
                        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-red-500">
                          <AlertCircle className="h-3 w-3" />
                          {error}
                        </p>
                      ) : (
                        field.helpText && <p className="mt-1 text-[10px] text-ink-400">{field.helpText}</p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#F0F2F5] bg-[#FAFBFC] px-6 py-4">
            <Button
              variant="secondary"
              onClick={() => {
                setValues(Object.fromEntries(form.fields.map((field) => [field.id, field.defaultValue || ''])))
                setErrors({})
                setSubmitted(false)
              }}
            >
              重置
            </Button>
            <Button variant="primary" onClick={submit}>
              提交表单
            </Button>
          </div>
        </div>
        <p className="mt-3 text-center text-[10.5px] text-ink-400">
          预览使用当前表单字段与组件配置渲染，提交时执行必填与校验规则。
        </p>
      </div>
    </div>
  )
}
