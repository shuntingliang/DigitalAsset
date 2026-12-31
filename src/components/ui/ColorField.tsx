import React from 'react'
import { Link2, Unlink } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from './Input'

export interface ThemeColorOption {
  code: string
  name: string
  value: string
}

export function ColorField({
  value,
  onChange,
  themeVars,
  resolved,
  compact,
}: {
  value: string
  onChange: (value: string) => void
  themeVars?: ThemeColorOption[]
  resolved?: string
  compact?: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const isRef = !!value && value.startsWith('@')
  const display = isRef ? resolved || '#2563EB' : value || '#FFFFFF'
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(display) ? display : '#FFFFFF'

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'relative shrink-0 overflow-hidden rounded-md border border-[#D9DDE5]',
            compact ? 'h-8 w-8' : 'h-9 w-9',
          )}
          style={{ backgroundColor: safeColor }}
        >
          <input
            type="color"
            value={safeColor}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="选择颜色"
          />
        </div>
        <Input
          value={isRef ? `@${value.slice(1)}` : value}
          size={compact ? 'sm' : 'md'}
          onChange={(e) => onChange(e.target.value.toUpperCase().startsWith('@') ? e.target.value : e.target.value.toUpperCase())}
          className={cn('font-mono text-[12px]', isRef && 'bg-brand-50/50 text-brand-700 font-medium')}
          placeholder="#2563EB"
        />
        {themeVars && themeVars.length > 0 && (
          <button
            type="button"
            title={isRef ? '取消主题变量引用' : '引用主题变量'}
            onClick={() => (isRef ? onChange(safeColor) : setOpen((v) => !v))}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition',
              isRef
                ? 'border-brand-200 bg-brand-50 text-brand-600'
                : 'border-[#D9DDE5] bg-white text-ink-400 hover:text-brand-600 hover:border-brand-200',
            )}
          >
            {isRef ? <Unlink className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
      {themeVars && open && !isRef && (
        <div className="mt-1.5 max-h-[164px] overflow-y-auto rounded-md border border-line bg-white p-1 shadow-card">
          <p className="px-2 py-1 text-[10px] text-ink-400">选择主题变量进行引用</p>
          {themeVars.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                onChange(`@${item.code}`)
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
            >
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/5" style={{ backgroundColor: item.value }} />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="shrink-0 font-mono text-[10px] text-ink-400">{item.code}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function ColorSwatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      className={cn('inline-block h-4 w-4 shrink-0 rounded border border-black/10', className)}
      style={{ backgroundColor: color }}
    />
  )
}
