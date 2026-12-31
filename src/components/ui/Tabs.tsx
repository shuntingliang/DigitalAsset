import React from 'react'
import { cn } from '@/lib/utils'

export interface TabItem {
  key: string
  label: string
  count?: number
  icon?: React.ReactNode
}

export function Tabs({
  items,
  value,
  onChange,
  variant = 'underline',
  className,
  full,
}: {
  items: TabItem[]
  value: string
  onChange: (key: string) => void
  variant?: 'underline' | 'pills' | 'segment'
  className?: string
  full?: boolean
}) {
  if (variant === 'pills') {
    return (
      <div className={cn('inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1', className)}>
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors',
              value === item.key ? 'bg-white text-ink-800 shadow-sm' : 'text-ink-500 hover:text-ink-700',
            )}
          >
            {item.icon}
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded px-1 text-[10px] leading-4',
                  value === item.key ? 'bg-brand-50 text-brand-600' : 'bg-white/70 text-ink-400',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>
    )
  }

  if (variant === 'segment') {
    return (
      <div className={cn('flex items-stretch rounded-md border border-[#D9DDE5] bg-white p-0.5', className)}>
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            title={item.label}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1 rounded px-2 h-7 text-[12px] transition-colors',
              value === item.key ? 'bg-[#EEF2F7] text-ink-800 font-medium' : 'text-ink-500 hover:text-ink-700',
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-5 border-b border-line', full && 'w-full', className)}>
      {items.map((item) => (
        <button
          key={item.key}
          onClick={() => onChange(item.key)}
          className={cn(
            'relative inline-flex items-center gap-1.5 pb-2.5 pt-1 text-[13px] font-medium transition-colors',
            value === item.key ? 'text-brand-600' : 'text-ink-500 hover:text-ink-800',
          )}
        >
          {item.icon}
          {item.label}
          {item.count !== undefined && (
            <span
              className={cn(
                'rounded px-1 text-[10px] leading-4',
                value === item.key ? 'bg-brand-50 text-brand-600' : 'bg-gray-100 text-ink-400',
              )}
            >
              {item.count}
            </span>
          )}
          {value === item.key && <span className="absolute -bottom-px left-0 right-0 h-0.5 rounded-full bg-brand-600" />}
        </button>
      ))}
    </div>
  )
}
