import React from 'react'
import { Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon?: React.ReactNode
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-8' : 'py-14', className)}>
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F4F8] text-ink-300">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <p className="mt-3 text-[13px] font-medium text-ink-600">{title}</p>
      {description && <p className="mt-1 max-w-[280px] text-[12px] leading-5 text-ink-400">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
}: {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}) {
  const percent = ((value - min) / (max - min)) * 100
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-brand-600"
      style={{
        background: `linear-gradient(to right, #2563EB ${percent}%, #E5E7EB ${percent}%)`,
      }}
    />
  )
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-[#D9DDE5] bg-white px-1 font-sans text-[10px] text-ink-400">
      {children}
    </kbd>
  )
}
