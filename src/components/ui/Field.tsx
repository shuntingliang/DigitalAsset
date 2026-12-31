import React from 'react'
import { cn } from '@/lib/utils'

export function Field({
  label,
  required,
  hint,
  error,
  children,
  className,
  right,
}: {
  label?: React.ReactNode
  required?: boolean
  hint?: React.ReactNode
  error?: string
  children: React.ReactNode
  className?: string
  right?: React.ReactNode
}) {
  return (
    <div className={cn('min-w-0', className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="text-[12px] font-medium text-ink-600">
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
          {right}
        </div>
      )}
      {children}
      {error ? <p className="mt-1 text-[11px] text-red-500">{error}</p> : hint ? <p className="mt-1 field-hint">{hint}</p> : null}
    </div>
  )
}

export function FormGrid({ children, columns = 2, className }: { children: React.ReactNode; columns?: 1 | 2 | 3; className?: string }) {
  return (
    <div className={cn('grid gap-x-4 gap-y-4', columns === 1 ? 'grid-cols-1' : columns === 2 ? 'grid-cols-2' : 'grid-cols-3', className)}>
      {children}
    </div>
  )
}

export function FieldRow({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <div className="w-[76px] shrink-0 pt-1.5 text-[12px] text-ink-500">{label}</div>
      <div className="min-w-0 flex-1">
        {children}
        {hint && <p className="mt-1 text-[11px] text-ink-400">{hint}</p>}
      </div>
    </div>
  )
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-[#EDF0F4]', className)} />
}
