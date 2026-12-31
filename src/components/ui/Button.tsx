import React from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'text' | 'soft'
type Size = 'xs' | 'sm' | 'md' | 'lg'

const variantClass: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-white border border-brand-600 hover:bg-brand-700 hover:border-brand-700 shadow-sm disabled:bg-brand-300 disabled:border-brand-300',
  secondary:
    'bg-white text-ink-700 border border-[#D9DDE5] hover:bg-[#F8FAFC] hover:border-[#C7CDD6] shadow-sm',
  ghost: 'text-ink-600 border border-transparent hover:bg-[#F1F4F8] hover:text-ink-800',
  danger: 'bg-red-600 text-white border border-red-600 hover:bg-red-700 shadow-sm',
  text: 'text-brand-600 border border-transparent hover:bg-brand-50 px-2',
  soft: 'bg-brand-50 text-brand-700 border border-brand-100 hover:bg-brand-100',
}

const sizeClass: Record<Size, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1',
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-[13px] gap-1.5',
  lg: 'h-10 px-4 text-sm gap-2',
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: React.ReactNode
  iconRight?: React.ReactNode
  block?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, iconRight, block, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors select-none disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap',
        variantClass[variant],
        sizeClass[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
      {iconRight}
    </button>
  )
})

export function IconButton({
  className,
  active,
  size = 'md',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; size?: 'sm' | 'md' }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-[#F1F4F8] hover:text-ink-800 disabled:opacity-40 disabled:hover:bg-transparent',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        active && 'bg-brand-50 text-brand-600 hover:bg-brand-50 hover:text-brand-600',
        className,
      )}
      {...rest}
    />
  )
}
