import React from 'react'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  badge,
  actions,
  className,
}: {
  title: string
  description?: React.ReactNode
  badge?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-semibold tracking-tight text-ink-900">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1 text-[12px] leading-5 text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function ContentCard({
  children,
  className,
  noPadding,
}: {
  children: React.ReactNode
  className?: string
  noPadding?: boolean
}) {
  return (
    <div className={cn('rounded-lg border border-line bg-white shadow-card', !noPadding && 'p-5', className)}>
      {children}
    </div>
  )
}

export function ManagementPage({
  children,
  className,
  fixed,
}: {
  children: React.ReactNode
  className?: string
  fixed?: boolean
}) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-5',
        fixed ? 'h-full min-h-0' : 'min-h-full',
        className,
      )}
    >
      {children}
    </div>
  )
}
