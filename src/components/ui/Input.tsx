import React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export const inputBase =
  'w-full rounded-md border border-[#D9DDE5] bg-white text-[13px] text-ink-800 placeholder:text-ink-400 transition focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 disabled:bg-gray-50 disabled:text-ink-400'

export const Input = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & { size?: 'sm' | 'md' }
>(function Input({ className, size = 'md', ...rest }, ref) {
  return <input ref={ref} className={cn(inputBase, size === 'sm' ? 'h-8 px-2.5' : 'h-9 px-3', className)} {...rest} />
})

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return <textarea ref={ref} className={cn(inputBase, 'px-3 py-2 leading-5 resize-y min-h-[72px]', className)} {...rest} />
  },
)

export interface SelectOption {
  label: string
  value: string
}

export function Select({
  className,
  options,
  size = 'md',
  placeholder,
  ...rest
}: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  options: SelectOption[]
  size?: 'sm' | 'md'
  placeholder?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <select
        className={cn(
          inputBase,
          'appearance-none pr-8 cursor-pointer',
          size === 'sm' ? 'h-8 pl-2.5' : 'h-9 pl-3',
        )}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
    </div>
  )
}

export function Checkbox({
  label,
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: React.ReactNode }) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-[13px] text-ink-700 cursor-pointer select-none', className)}>
      <input
        type="checkbox"
        className="h-3.5 w-3.5 rounded border-[#CBD2DC] text-brand-600 accent-brand-600 cursor-pointer"
        {...rest}
      />
      {label}
    </label>
  )
}

export function Switch({
  checked,
  onChange,
  disabled,
  size = 'md',
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/25 disabled:opacity-50',
        size === 'sm' ? 'h-4 w-7' : 'h-[18px] w-8',
        checked ? 'bg-brand-600' : 'bg-[#D5DAE1]',
      )}
    >
      <span
        className={cn(
          'inline-block rounded-full bg-white shadow-sm transition-transform',
          size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5',
          checked ? (size === 'sm' ? 'translate-x-3.5' : 'translate-x-[15px]') : 'translate-x-[2px]',
        )}
      />
    </button>
  )
}

export function CheckboxCard({
  checked,
  onChange,
  title,
  description,
  icon,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  title: string
  description?: string
  icon?: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition',
        checked ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500/20' : 'border-line bg-white hover:border-brand-200',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
          checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#CBD2DC] bg-white',
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 6l2.5 2.5L10 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {icon && <span className="text-ink-500">{icon}</span>}
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink-800">{title}</span>
        {description && <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">{description}</span>}
      </span>
    </button>
  )
}
