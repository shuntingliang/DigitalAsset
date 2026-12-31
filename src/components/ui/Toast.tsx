import React from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: number
  type: ToastType
  title: string
  description?: string
}

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500" />,
  error: <AlertCircle className="h-[18px] w-[18px] text-red-500" />,
  warning: <AlertTriangle className="h-[18px] w-[18px] text-amber-500" />,
  info: <Info className="h-[18px] w-[18px] text-brand-500" />,
}

interface ToastApi {
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  warning: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = React.createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([])
  const counter = React.useRef(0)

  const remove = React.useCallback((id: number) => {
    setItems((list) => list.filter((item) => item.id !== id))
  }, [])

  const push = React.useCallback(
    (type: ToastType, title: string, description?: string) => {
      counter.current += 1
      const id = counter.current
      setItems((list) => [...list.slice(-3), { id, type, title, description }])
      window.setTimeout(() => remove(id), 3200)
    },
    [remove],
  )

  const api = React.useMemo<ToastApi>(
    () => ({
      success: (title, description) => push('success', title, description),
      error: (title, description) => push('error', title, description),
      warning: (title, description) => push('warning', title, description),
      info: (title, description) => push('info', title, description),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[300] flex w-[360px] flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-[#E7EAF0] bg-white p-3 shadow-pop animate-toast-in"
          >
            <div className="mt-px shrink-0">{iconMap[item.type]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium leading-5 text-ink-800">{item.title}</p>
              {item.description && <p className="mt-0.5 text-[11px] leading-4 text-ink-500">{item.description}</p>}
            </div>
            <button
              onClick={() => remove(item.id)}
              className={cn('mt-0.5 rounded p-0.5 text-ink-300 transition hover:bg-gray-100 hover:text-ink-500')}
              aria-label="关闭提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
