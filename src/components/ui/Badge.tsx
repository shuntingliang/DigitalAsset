import React from 'react'
import { cn } from '@/lib/utils'

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'purple' | 'cyan' | 'teal'

const toneClass: Record<Tone, string> = {
  blue: 'bg-brand-50 text-brand-700 border-brand-100',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  red: 'bg-red-50 text-red-700 border-red-100',
  gray: 'bg-gray-100 text-ink-600 border-gray-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-100',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-100',
  teal: 'bg-teal-50 text-teal-700 border-teal-100',
}

const dotClass: Record<Tone, string> = {
  blue: 'bg-brand-500',
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  gray: 'bg-gray-400',
  purple: 'bg-violet-500',
  cyan: 'bg-cyan-500',
  teal: 'bg-teal-500',
}

export function Badge({
  tone = 'gray',
  dot,
  children,
  className,
  size = 'md',
}: {
  tone?: Tone
  dot?: boolean
  children: React.ReactNode
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded border font-medium',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-[22px] px-2 text-[11px] leading-none',
        toneClass[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotClass[tone])} />}
      {children}
    </span>
  )
}

export function StatusBadge({
  enabled,
  enabledText = '启用',
  disabledText = '停用',
}: {
  enabled: boolean
  enabledText?: string
  disabledText?: string
}) {
  return (
    <Badge tone={enabled ? 'green' : 'gray'} dot>
      {enabled ? enabledText : disabledText}
    </Badge>
  )
}
