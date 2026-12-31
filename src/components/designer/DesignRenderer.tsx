import React from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react'
import type { ComponentDef, DesignNode, PageDef, StyleSpec, ThemeDef } from '@/types'
import { cn } from '@/lib/utils'
import { canContain, getThemeVar, resolveComponentStyles, SHADOW_MAP, type ResolvedEntry } from '@/lib/design'
import { demoUsers } from '@/data/pages'
import { ComponentIcon, NamedIcon } from './ComponentIcon'

export interface DesignerActions {
  select: (id: string | null) => void
  move: (id: string, dir: -1 | 1) => void
  duplicate: (id: string) => void
  remove: (id: string) => void
  dropNew: (targetId: string | null, position: 'inside' | 'after', componentCode: string) => void
  moveNode: (nodeId: string, targetId: string | null, position: 'inside' | 'before' | 'after') => void
}

interface RendererProps {
  page: PageDef
  components: ComponentDef[]
  specs: Record<string, StyleSpec>
  themes: ThemeDef[]
  surfaceWidth: number
  mode: 'design' | 'preview'
  selectedId?: string | null
  actions?: DesignerActions
  onCanvasAction?: (message: string) => void
}

interface NodeContextProps extends Omit<RendererProps, 'surfaceWidth'> {
  theme?: ThemeDef
  overrides: Record<string, string>
}

function getFormOptions(value: any): { label: string; value: string }[] {
  if (Array.isArray(value)) {
    return value.map((item) =>
      typeof item === 'string' ? { label: item, value: item } : { label: item.label ?? String(item.value), value: String(item.value) },
    )
  }
  return String(value || '')
    .split(',')
    .filter(Boolean)
    .map((item) => ({ label: item.trim(), value: item.trim() }))
}

function controlStyle(entryList: ResolvedEntry[], css: React.CSSProperties, code: string, fallback: string) {
  const entry = entryList.find((item) => item.spec.code === code)
  return (entry ? entry.resolved.value : fallback) as string
}

/** 根据组件映射生成输入框视觉外壳 */
function fieldVisual(css: React.CSSProperties, entries: ResolvedEntry[]) {
  const height = (css.height as string) || '40px'
  return {
    width: (css.width as string) || '100%',
    height,
    borderRadius: (css.borderRadius as string) || '6px',
    backgroundColor: (css.backgroundColor as string) || '#FFFFFF',
    borderColor: (css.borderColor as string) || '#D9DDE5',
    color: (css.color as string) || '#1F2937',
    fontSize: (css.fontSize as string) || '14px',
    fontWeight: (css.fontWeight as string) || '400',
    borderWidth: controlStyle(entries, css, 'borderWidth', '1px'),
    borderStyle: controlStyle(entries, css, 'borderStyle', 'solid'),
  }
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  if (!label) return null
  return (
    <div className="mb-1.5 flex items-center gap-0.5 text-[12px] font-medium text-[#4B5563]" style={{ lineHeight: '18px' }}>
      {label}
      {required && <span className="text-red-500">*</span>}
    </div>
  )
}

function EmptyContainer({ title }: { title: string }) {
  return (
    <div className="flex min-h-[88px] w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-[#C9D3E2] bg-[#FAFBFD] px-4 py-5 text-center">
      <Plus className="h-4 w-4 text-[#A9B6C8]" />
      <p className="text-[12px] text-[#8794A8]">{title}</p>
      <p className="text-[11px] text-[#AEB9C8]">从左侧组件库拖入组件</p>
    </div>
  )
}

function TableContent({
  node,
  css,
  mode,
  onAction,
}: {
  node: DesignNode
  css: React.CSSProperties
  mode: 'design' | 'preview'
  onAction?: (msg: string) => void
}) {
  const columns: { key: string; label: string; width?: string }[] =
    Array.isArray(node.props.columns) && node.props.columns.length > 0
      ? node.props.columns
      : [
          { key: 'name', label: '用户姓名' },
          { key: 'dept', label: '所属部门' },
          { key: 'mobile', label: '联系电话' },
          { key: 'status', label: '用户状态' },
          { key: 'createdAt', label: '创建时间' },
        ]
  const rows = mode === 'preview' ? demoUsers : demoUsers.slice(0, Number(node.props.pageSize) || 10)
  const pageSize = Number(node.props.pageSize) || 10
  const visibleRows = rows.slice(0, pageSize)

  return (
    <div
      className="overflow-hidden rounded-[8px] border border-[#EDF0F4] bg-white"
      style={{ width: (css.width as string) || '100%', backgroundColor: (css.backgroundColor as string) || '#FFFFFF' }}
    >
      <div className="flex items-center justify-between border-b border-[#F0F2F5] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-[#1F2937]">{node.props.title || '数据列表'}</span>
          <span className="rounded bg-[#F1F4F8] px-1.5 py-0.5 text-[10px] text-[#6B7280]">共 48 条</span>
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280]">
          <span className="inline-flex items-center gap-1 rounded border border-[#E5E9F0] px-2 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            数据已同步
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse" style={{ fontSize: (css.fontSize as string) || '13px' }}>
          <thead>
            <tr className="bg-[#F9FAFB]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="whitespace-nowrap border-b border-[#EEF1F5] px-5 py-2.5 text-left text-[12px] font-medium text-[#6B7280]"
                  style={{ width: col.width }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, index) => (
              <tr
                key={`${row.name}-${index}`}
                className={cn(
                  'border-b border-[#F2F4F7] last:border-b-0',
                  node.props.striped && index % 2 === 1 && 'bg-[#FAFBFC]',
                  'hover:bg-[#FAFBFD]',
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className="whitespace-nowrap px-5 py-[11px] text-[#1F2937]">
                    {col.key === 'status' ? (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px]',
                          row.status === '启用' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500',
                        )}
                      >
                        <span
                          className={cn('h-1.5 w-1.5 rounded-full', row.status === '启用' ? 'bg-emerald-500' : 'bg-gray-400')}
                        />
                        {row.status}
                      </span>
                    ) : col.key === 'actions' ? (
                      <span className="flex items-center gap-2 text-[12px]">
                        <span
                          className="cursor-pointer text-brand-600 hover:text-brand-700"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (mode === 'preview') onAction?.(`打开「${row.name}」的编辑面板（演示）`)
                          }}
                        >
                          编辑
                        </span>
                        <span className="h-3 w-px bg-[#E5E7EB]" />
                        <span
                          className="cursor-pointer text-[#6B7280] hover:text-[#374151]"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (mode === 'preview') onAction?.(`已提交「${row.name}」的停用申请（演示）`)
                          }}
                        >
                          {row.status === '启用' ? '停用' : '启用'}
                        </span>
                      </span>
                    ) : col.key === 'name' ? (
                      <span className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-[11px] font-medium text-brand-600">
                          {row.name.slice(0, 1)}
                        </span>
                        <span className="font-medium text-[#1F2937]">{row.name}</span>
                      </span>
                    ) : col.key === 'mobile' ? (
                      <span className="font-mono text-[12px] text-[#4B5563]">{row.mobile}</span>
                    ) : (
                      String((row as any)[col.key] ?? '')
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function PaginationContent({
  node,
  css,
  mode,
}: {
  node: DesignNode
  css: React.CSSProperties
  mode: 'design' | 'preview'
}) {
  const total = Number(node.props.total) || 48
  const pageSize = Number(node.props.pageSize) || 10
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const [current, setCurrent] = React.useState(1)
  return (
    <div
      className="flex w-full flex-wrap items-center justify-end gap-2"
      style={{ fontSize: (css.fontSize as string) || '13px', color: (css.color as string) || '#4B5563' }}
    >
      {node.props.showTotal !== false && (
        <span className="mr-2 text-[12px]" style={{ color: '#6B7280' }}>
          共 {total} 条
        </span>
      )}
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded border border-[#E1E6ED] bg-white text-[#9CA3AF]"
        onClick={(e) => {
          e.stopPropagation()
          if (mode === 'preview') setCurrent((c) => Math.max(1, c - 1))
        }}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      {Array.from({ length: Math.min(pages, 5) }).map((_, index) => {
        const page = index + 1
        const active = page === current
        return (
          <button
            key={page}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (mode === 'preview') setCurrent(page)
            }}
            className={cn(
              'h-7 min-w-7 rounded border px-2 text-[12px]',
              active ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#E1E6ED] bg-white text-[#4B5563]',
            )}
          >
            {page}
          </button>
        )
      })}
      <span className="px-1 text-[12px] text-[#9CA3AF]">···</span>
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded border border-[#E1E6ED] bg-white text-[#6B7280]"
        onClick={(e) => {
          e.stopPropagation()
          if (mode === 'preview') setCurrent((c) => Math.min(pages, c + 1))
        }}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
      <div className="ml-1 flex h-7 items-center gap-1 rounded border border-[#E1E6ED] bg-white px-2 text-[12px] text-[#4B5563]">
        {pageSize} 条/页
        <ChevronDown className="h-3 w-3 text-[#9CA3AF]" />
      </div>
    </div>
  )
}

function PreviewInput({
  style,
  placeholder,
  defaultValue,
}: {
  style: React.CSSProperties
  placeholder?: string
  defaultValue?: string
}) {
  const [value, setValue] = React.useState(defaultValue || '')
  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder={placeholder}
      style={{ ...style, borderWidth: style.borderWidth || 1, borderStyle: 'solid' }}
      className="px-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
    />
  )
}

function RadioGroup({
  node,
  css,
  mode,
}: {
  node: DesignNode
  css: React.CSSProperties
  mode: 'design' | 'preview'
}) {
  const options = getFormOptions(node.props.options || '男,女')
  const [value, setValue] = React.useState(String(node.props.defaultValue || options[0]?.value || ''))
  return (
    <div
      className="flex items-center"
      style={{
        gap: (css.gap as string) || '16px',
        flexDirection: node.props.direction === 'vertical' ? 'column' : 'row',
        fontSize: (css.fontSize as string) || '14px',
        color: (css.color as string) || '#1F2937',
      }}
    >
      {options.map((option) => (
        <label key={option.value} className="flex cursor-pointer items-center gap-1.5">
          <span
            className={cn(
              'flex h-[14px] w-[14px] items-center justify-center rounded-full border',
              value === option.value ? 'border-brand-600' : 'border-[#C7CDD6]',
            )}
            onClick={(e) => {
              e.stopPropagation()
              if (mode === 'preview') setValue(option.value)
            }}
          >
            {value === option.value && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />}
          </span>
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  )
}

function NodeContent({
  node,
  component,
  ctx,
}: {
  node: DesignNode
  component: ComponentDef
  ctx: NodeContextProps
}) {
  const { css, entries } = resolveComponentStyles(component, node, ctx.theme, ctx.overrides, ctx.specs)
  const isPreview = ctx.mode === 'preview'

  // 按钮变体：仅在未发生实例覆盖时按类型呈现
  if (component.code === 'Button') {
    const type = node.props.type || 'primary'
    const bgEntry = entries.find((e) => e.spec.code === 'backgroundColor')
    const textEntry = entries.find((e) => e.spec.code === 'textColor')
    const borderEntry = entries.find((e) => e.spec.code === 'borderColor')
    if (type === 'default') {
      if (bgEntry?.resolved.source === 'default') css.backgroundColor = '#FFFFFF'
      if (textEntry?.resolved.source === 'default') css.color = '#374151'
      if (borderEntry?.resolved.source === 'default') css.borderColor = '#D9DDE5'
    }
    if (type === 'text') {
      if (bgEntry?.resolved.source === 'default') css.backgroundColor = 'transparent'
      if (textEntry?.resolved.source === 'default') css.color = '#2563EB'
      if (borderEntry?.resolved.source === 'default') css.borderColor = 'transparent'
    }
  }

  // 区域透明变体
  if (component.code === 'Section' && node.props.variant === 'plain') {
    const bg = entries.find((e) => e.spec.code === 'backgroundColor')
    const shadow = entries.find((e) => e.spec.code === 'boxShadow')
    if (bg?.resolved.source === 'default') css.backgroundColor = 'transparent'
    if (shadow?.resolved.source === 'default') css.boxShadow = 'none'
  }

  switch (component.code) {
    case 'Input': {
      const visual = fieldVisual(css, entries)
      const label = node.props.label as string
      if (isPreview) {
        return (
          <div style={{ width: visual.width }}>
            <FieldLabel label={label} required={node.props.required} />
            <PreviewInput
              style={{
                width: '100%',
                height: visual.height,
                borderRadius: visual.borderRadius,
                backgroundColor: visual.backgroundColor,
                borderColor: visual.borderColor,
                color: visual.color,
                fontSize: visual.fontSize,
                fontWeight: visual.fontWeight,
                borderWidth: visual.borderWidth,
              }}
              placeholder={node.props.placeholder}
              defaultValue={node.props.defaultValue}
            />
          </div>
        )
      }
      return (
        <div style={{ width: visual.width }}>
          <FieldLabel label={label} required={node.props.required} />
          <div
            className="flex items-center gap-2 px-3"
            style={{
              height: visual.height,
              borderRadius: visual.borderRadius,
              backgroundColor: visual.backgroundColor,
              borderColor: visual.borderColor,
              borderWidth: visual.borderWidth,
              borderStyle: visual.borderStyle,
              fontSize: visual.fontSize,
              fontWeight: visual.fontWeight,
              color: visual.color,
            }}
          >
            <span className="min-w-0 flex-1 truncate" style={{ color: node.props.defaultValue ? visual.color : '#9CA3AF' }}>
              {node.props.defaultValue || node.props.placeholder || '请输入'}
            </span>
            {node.props.clearable && node.props.defaultValue && (
              <span className="text-[11px] text-[#B6BEC9]">✕</span>
            )}
          </div>
        </div>
      )
    }
    case 'Select': {
      const visual = fieldVisual(css, entries)
      const label = node.props.label as string
      const options = getFormOptions(node.props.options || ['选项一', '选项二'])
      if (isPreview) {
        return (
          <div style={{ width: visual.width }}>
            <FieldLabel label={label} required={node.props.required} />
            <div className="relative">
              <select
                className="w-full appearance-none px-3 pr-8 outline-none focus:border-brand-500"
                style={{
                  height: visual.height,
                  borderRadius: visual.borderRadius,
                  backgroundColor: visual.backgroundColor,
                  borderColor: visual.borderColor,
                  borderWidth: visual.borderWidth,
                  borderStyle: 'solid',
                  color: visual.color,
                  fontSize: visual.fontSize,
                }}
                defaultValue=""
              >
                <option value="">{node.props.placeholder || '请选择'}</option>
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
            </div>
          </div>
        )
      }
      return (
        <div style={{ width: visual.width }}>
          <FieldLabel label={label} required={node.props.required} />
          <div
            className="flex items-center gap-2 px-3"
            style={{
              height: visual.height,
              borderRadius: visual.borderRadius,
              backgroundColor: visual.backgroundColor,
              borderColor: visual.borderColor,
              borderWidth: visual.borderWidth,
              borderStyle: visual.borderStyle,
              fontSize: visual.fontSize,
              color: '#9CA3AF',
            }}
          >
            <span className="min-w-0 flex-1 truncate">{node.props.placeholder || '请选择'}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
          </div>
        </div>
      )
    }
    case 'DatePicker': {
      const visual = fieldVisual(css, entries)
      const label = node.props.label as string
      return (
        <div style={{ width: visual.width }}>
          <FieldLabel label={label} required={node.props.required} />
          {isPreview ? (
            <div className="relative">
              <input
                type="date"
                className="w-full px-3 pr-8 outline-none focus:border-brand-500"
                style={{
                  height: visual.height,
                  borderRadius: visual.borderRadius,
                  backgroundColor: visual.backgroundColor,
                  borderColor: visual.borderColor,
                  borderWidth: visual.borderWidth,
                  borderStyle: 'solid',
                  color: visual.color,
                  fontSize: visual.fontSize,
                }}
              />
              <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
            </div>
          ) : (
            <div
              className="flex items-center gap-2 px-3"
              style={{
                height: visual.height,
                borderRadius: visual.borderRadius,
                backgroundColor: visual.backgroundColor,
                borderColor: visual.borderColor,
                borderWidth: visual.borderWidth,
                borderStyle: visual.borderStyle,
                fontSize: visual.fontSize,
                color: '#9CA3AF',
              }}
            >
              <span className="min-w-0 flex-1 truncate">{node.props.placeholder || '请选择日期'}</span>
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
            </div>
          )}
        </div>
      )
    }
    case 'Radio':
      return (
        <div>
          <FieldLabel label={node.props.label as string} required={node.props.required} />
          <RadioGroup node={node} css={css} mode={ctx.mode} />
        </div>
      )
    case 'Button': {
      const width = (css.width as string) || '96px'
      const height = (css.height as string) || '40px'
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (isPreview) ctx.onCanvasAction?.(`已触发「${node.props.content || '按钮'}」点击事件`)
          }}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          style={{
            width,
            height,
            borderRadius: (css.borderRadius as string) || '6px',
            backgroundColor: (css.backgroundColor as string) || '#2563EB',
            color: (css.color as string) || '#FFFFFF',
            fontSize: (css.fontSize as string) || '14px',
            fontWeight: (css.fontWeight as string) || '500',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: (css.borderColor as string) || 'transparent',
            opacity: node.props.disabled ? 0.55 : 1,
          }}
        >
          <NamedIcon name={node.props.icon || ''} className="h-3.5 w-3.5" />
          {node.props.content || '按钮'}
        </button>
      )
    }
    case 'Text':
      return (
        <div
          style={{
            ...css,
            width: (css.width as string) || '100%',
            overflow: node.props.ellipsis ? 'hidden' : undefined,
            textOverflow: node.props.ellipsis ? 'ellipsis' : undefined,
            whiteSpace: node.props.ellipsis ? 'nowrap' : undefined,
          }}
        >
          {node.props.content || '文本内容'}
        </div>
      )
    case 'Table':
      return <TableContent node={node} css={css} mode={ctx.mode} onAction={ctx.onCanvasAction} />
    case 'Pagination':
      return <PaginationContent node={node} css={css} mode={ctx.mode} />
    case 'Card':
      return (
        <div
          className="bg-white"
          style={{
            ...css,
            width: (css.width as string) || '100%',
            border: node.props.bordered === false ? 'none' : '1px solid #EAEDF3',
            borderRadius: (css.borderRadius as string) || '8px',
            boxShadow: (css.boxShadow as string) || 'none',
          }}
        >
          {node.props.title && (
            <div className="mb-2 border-b border-[#F1F3F7] pb-2 text-[14px] font-semibold text-[#1F2937]">
              {node.props.title}
            </div>
          )}
          {node.children && node.children.length > 0 ? (
            <NodeList nodes={node.children} ctx={ctx} parent={node} />
          ) : (
            <EmptyContainer title="卡片内容为空" />
          )}
        </div>
      )
    case 'Grid': {
      const columns = Math.max(1, Number(node.props.columns) || 2)
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: (css.gap as string) || '16px',
            width: (css.width as string) || '100%',
          }}
        >
          {node.children && node.children.length > 0 ? (
            <NodeList nodes={node.children} ctx={ctx} parent={node} />
          ) : (
            <EmptyContainer title="栅格内容为空" />
          )}
        </div>
      )
    }
    case 'Image': {
      return (
        <div
          className="flex items-center justify-center overflow-hidden bg-[#F3F6FA]"
          style={{
            width: (css.width as string) || '320px',
            height: (css.height as string) || '200px',
            borderRadius: (css.borderRadius as string) || '8px',
          }}
        >
          {node.props.src ? (
            <img
              src={node.props.src}
              alt={node.props.alt || ''}
              className="h-full w-full"
              style={{ objectFit: (css.objectFit as 'cover' | 'contain' | 'fill') || 'cover' }}
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-[#A9B5C6]">
              <ImageIcon className="h-6 w-6" />
              <span className="text-[11px]">{node.props.alt || '图片占位'}</span>
            </div>
          )}
        </div>
      )
    }
    case 'Section':
      return null
    default: {
      const width = (css.width as string) || '100%'
      const height = (css.height as string) || '88px'
      return (
        <div style={{ width }}>
          {node.props.label && <FieldLabel label={String(node.props.label)} required={node.props.required} />}
          <div
            className="flex items-center justify-center gap-2"
            style={{
              ...css,
              width: '100%',
              minHeight: height,
              height,
              border: `1px ${(css.borderStyle as string) || 'solid'} ${(css.borderColor as string) || '#D9DDE5'}`,
              backgroundColor: (css.backgroundColor as string) || '#F8FAFC',
              color: (css.color as string) || '#6B7280',
              fontSize: (css.fontSize as string) || '13px',
            }}
          >
            <ComponentIcon icon={component.icon} className="h-4 w-4" />
            <span>{node.props.content || component.name}</span>
            <span className="rounded bg-white/70 px-1 py-0.5 text-[9px] text-[#9AA6B8]">自定义组件</span>
          </div>
        </div>
      )
    }
  }
}

function NodeToolbar({
  node,
  index,
  siblingCount,
  actions,
}: {
  node: DesignNode
  index: number
  siblingCount: number
  actions: DesignerActions
}) {
  return (
    <div
      className="absolute -top-[30px] right-0 z-40 flex items-center gap-0.5 rounded-md border border-[#DDE3EC] bg-white p-0.5 shadow-pop"
      onClick={(e) => e.stopPropagation()}
    >
      <span className="flex max-w-[150px] items-center gap-1 truncate px-1.5 text-[10px] text-[#6B7280]">
        <GripVertical className="h-3 w-3 text-[#B8C2D0]" />
        {node.name}
      </span>
      <button
        title="上移"
        disabled={index <= 0}
        onClick={() => actions.move(node.id, -1)}
        className="flex h-6 w-6 items-center justify-center rounded text-[#6B7280] hover:bg-[#F1F4F8] disabled:opacity-30"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        title="下移"
        disabled={index >= siblingCount - 1}
        onClick={() => actions.move(node.id, 1)}
        className="flex h-6 w-6 items-center justify-center rounded text-[#6B7280] hover:bg-[#F1F4F8] disabled:opacity-30"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        title="复制"
        onClick={() => actions.duplicate(node.id)}
        className="flex h-6 w-6 items-center justify-center rounded text-[#6B7280] hover:bg-[#F1F4F8]"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button
        title="删除"
        onClick={() => actions.remove(node.id)}
        className="flex h-6 w-6 items-center justify-center rounded text-[#D25C5C] hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

interface DropState {
  id: string | null
  position: 'inside' | 'before' | 'after'
}

function NodeView({
  node,
  ctx,
  parent,
  index,
  siblingCount,
}: {
  node: DesignNode
  ctx: NodeContextProps
  parent: DesignNode | null
  index: number
  siblingCount: number
}) {
  const resolvedCode = node.componentCode || (node.kind === 'section' ? 'Section' : '')
  const component = ctx.components.find((item) => item.code === resolvedCode)
  const isDesign = ctx.mode === 'design'
  const selected = isDesign && ctx.selectedId === node.id
  const [drop, setDrop] = React.useState<DropState | null>(null)
  const container = !!component && canContain(component)
  const { css } =
    component
      ? resolveComponentStyles(component, node, ctx.theme, ctx.overrides, ctx.specs)
      : { css: {} as React.CSSProperties }

  const layout = node.layout || {}
  const wrapperStyle: React.CSSProperties = {
    position: 'relative',
    order: layout.order ? Number(layout.order) : undefined,
    margin: layout.margin,
    alignSelf: layout.alignSelf as React.CSSProperties['alignSelf'],
    flexGrow: layout.grow ? Number(layout.grow) : undefined,
    gridColumn: layout.span && parent?.componentCode === 'Grid' ? `span ${layout.span}` : undefined,
    minWidth: 0,
  }

  if (container) {
    Object.assign(wrapperStyle, css)
    if (component?.code === 'Grid') {
      wrapperStyle.display = 'grid'
      wrapperStyle.gridTemplateColumns = `repeat(${Math.max(1, Number(node.props.columns) || 2)}, minmax(0, 1fr))`
      wrapperStyle.gap = (css.gap as string) || '16px'
      wrapperStyle.padding = (layout.padding as string) || '0px'
      wrapperStyle.width = parent?.componentCode === 'Grid' ? '100%' : (layout.width as string) || '100%'
    } else if (component?.code === 'Card') {
      wrapperStyle.display = 'block'
      wrapperStyle.padding = (layout.padding as string) || '16px'
      wrapperStyle.width = parent?.componentCode === 'Grid' ? '100%' : (layout.width as string) || '100%'
    } else {
      Object.assign(wrapperStyle, {
        display: 'flex',
        flexDirection: layout.direction === 'row' ? 'row' : 'column',
        gap: layout.gap || '12px',
        padding: layout.padding || '16px',
        alignItems: layout.alignItems || 'stretch',
        justifyContent: layout.justifyContent || 'flex-start',
        flexWrap: (layout.wrap as React.CSSProperties['flexWrap']) || 'nowrap',
        width: parent?.componentCode === 'Grid' ? '100%' : (layout.width as string) || '100%',
      })
    }
    // 区域透明变体
    if (component?.code === 'Section' && node.props.variant === 'plain') {
      const entries = resolveComponentStyles(component, node, ctx.theme, ctx.overrides, ctx.specs).entries
      const bg = entries.find((e) => e.spec.code === 'backgroundColor')
      const shadow = entries.find((e) => e.spec.code === 'boxShadow')
      if (bg?.resolved.source === 'default') wrapperStyle.backgroundColor = 'transparent'
      if (shadow?.resolved.source === 'default') wrapperStyle.boxShadow = 'none'
    }
  }

  const handleClick = (e: React.MouseEvent) => {
    if (!isDesign) return
    e.stopPropagation()
    ctx.actions?.select(node.id)
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (!isDesign) return
    const types = Array.from(e.dataTransfer.types)
    if (!types.includes('application/x-lowcode-node') && !types.includes('application/x-lowcode-component')) return
    e.preventDefault()
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    const position: DropState['position'] = container
      ? 'inside'
      : e.clientY - rect.top < rect.height / 2
        ? 'before'
        : 'after'
    setDrop({ id: node.id, position })
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isDesign) return
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setDrop(null)
  }

  const handleDrop = (e: React.DragEvent) => {
    if (!isDesign) return
    e.preventDefault()
    e.stopPropagation()
    const newCode = e.dataTransfer.getData('application/x-lowcode-component')
    const movingId = e.dataTransfer.getData('application/x-lowcode-node')
    const position = drop?.id === node.id ? drop.position : 'inside'
    if (movingId) {
      ctx.actions?.moveNode(movingId, node.id, position)
    } else if (newCode) {
      ctx.actions?.dropNew(node.id, position === 'inside' ? 'inside' : 'after', newCode)
    }
    setDrop(null)
  }

  return (
    <div
      className={cn(
        'design-node',
        isDesign && 'cursor-default',
        selected && 'node-selected',
        drop?.id === node.id && drop.position === 'inside' && 'drop-inside',
        drop?.id === node.id && drop.position === 'before' && 'drop-before',
        drop?.id === node.id && drop.position === 'after' && 'drop-after',
      )}
      style={wrapperStyle}
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-node-id={node.id}
    >
      {isDesign && (
        <>
          <div className="node-hover-ring" />
          {selected && (
            <>
              <div className="absolute -left-px -top-[18px] z-40 rounded-t bg-brand-600 px-1.5 py-[1px] text-[10px] leading-4 text-white">
                {node.name}
              </div>
              <NodeToolbar node={node} index={index} siblingCount={siblingCount} actions={ctx.actions as DesignerActions} />
            </>
          )}
        </>
      )}

      {container ? (
        component?.code === 'Grid' ? (
          node.children && node.children.length > 0 ? (
            <NodeList nodes={node.children} ctx={ctx} parent={node} />
          ) : (
            <EmptyContainer title={`「${node.name}」暂无内容`} />
          )
        ) : component?.code === 'Card' ? (
          <>
            {node.props.title && (
              <div className="mb-3 border-b border-[#F1F3F7] pb-2 text-[14px] font-semibold text-[#1F2937]">
                {node.props.title}
              </div>
            )}
            <div
              style={{
                display: 'flex',
                flexDirection: layout.direction === 'row' ? 'row' : 'column',
                gap: layout.gap || '12px',
                alignItems: layout.alignItems || 'stretch',
                justifyContent: layout.justifyContent || 'flex-start',
                flexWrap: (layout.wrap as React.CSSProperties['flexWrap']) || 'nowrap',
              }}
            >
              {node.children && node.children.length > 0 ? (
                <NodeList nodes={node.children} ctx={ctx} parent={node} />
              ) : (
                <EmptyContainer title={`「${node.name}」暂无内容`} />
              )}
            </div>
          </>
        ) : node.children && node.children.length > 0 ? (
          <NodeList nodes={node.children} ctx={ctx} parent={node} />
        ) : (
          <EmptyContainer title={`「${node.name}」暂无内容`} />
        )
      ) : component ? (
        <NodeContent node={node} component={component} ctx={ctx} />
      ) : (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-600">
          未知组件：{node.componentCode}
        </div>
      )}
    </div>
  )
}

function NodeList({ nodes, ctx, parent }: { nodes: DesignNode[]; ctx: NodeContextProps; parent: DesignNode | null }) {
  return (
    <>
      {nodes.map((node, index) => (
        <NodeView
          key={node.id}
          node={node}
          ctx={ctx}
          parent={parent}
          index={index}
          siblingCount={nodes.length}
        />
      ))}
    </>
  )
}

export function PageRenderer({
  page,
  components,
  specs,
  themes,
  surfaceWidth,
  mode,
  selectedId,
  actions,
  onCanvasAction,
}: RendererProps) {
  const theme = themes.find((item) => item.id === page.settings.themeId)
  const ctx: NodeContextProps = {
    page,
    components,
    specs,
    themes,
    theme,
    overrides: page.settings.themeOverrides || {},
    mode,
    selectedId,
    actions,
    onCanvasAction,
  }
  const [rootDrop, setRootDrop] = React.useState(false)
  const settings = page.settings
  const resolveColor = (value: string) => {
    if (!value || !value.startsWith('@')) return value
    return getThemeVar(theme, value.slice(1), settings.themeOverrides)?.value || value
  }

  const handleRootDragOver = (e: React.DragEvent) => {
    if (mode !== 'design') return
    const types = Array.from(e.dataTransfer.types)
    if (!types.includes('application/x-lowcode-node') && !types.includes('application/x-lowcode-component')) return
    e.preventDefault()
    setRootDrop(true)
  }

  const handleRootDrop = (e: React.DragEvent) => {
    if (mode !== 'design') return
    e.preventDefault()
    const newCode = e.dataTransfer.getData('application/x-lowcode-component')
    const movingId = e.dataTransfer.getData('application/x-lowcode-node')
    if (movingId) {
      actions?.moveNode(movingId, null, 'inside')
    } else if (newCode) {
      actions?.dropNew(null, 'inside', newCode)
    }
    setRootDrop(false)
  }

  return (
    <div
      className={cn('min-h-full', mode === 'preview' && 'preview-surface')}
      style={{
        width: surfaceWidth,
        minHeight: 640,
        backgroundColor: resolveColor(settings.backgroundColor),
        fontFamily: settings.fontFamily,
        fontSize: `${settings.baseFontSize}px`,
        color: resolveColor(settings.textColor),
      }}
      onClick={() => mode === 'design' && actions?.select(null)}
      onDragOver={handleRootDragOver}
      onDragLeave={() => setRootDrop(false)}
      onDrop={handleRootDrop}
    >
      <div
        style={{
          maxWidth: settings.contentWidth,
          margin: '0 auto',
          padding: settings.padding,
          display: 'flex',
          flexDirection: settings.direction === 'row' ? 'row' : 'column',
          gap: settings.gap,
          minHeight: 640,
        }}
      >
        {page.nodes.length > 0 ? (
          <NodeList nodes={page.nodes} ctx={ctx} parent={null} />
        ) : (
          <div
            className={cn(
              'flex min-h-[420px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#CBD5E1] bg-white/60',
              rootDrop && 'drop-inside',
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF2F9]">
              <Plus className="h-5 w-5 text-[#8FA0B5]" />
            </div>
            <p className="mt-3 text-[13px] font-medium text-ink-600">页面还没有内容</p>
            <p className="mt-1 text-[12px] text-ink-400">从左侧组件库拖入组件，或点击组件快速添加</p>
          </div>
        )}
      </div>
      {mode === 'design' && rootDrop && page.nodes.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-brand-500/10" />
      )}
    </div>
  )
}
