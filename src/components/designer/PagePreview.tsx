import React from 'react'
import { Monitor, Smartphone, Tablet, X, Eye } from 'lucide-react'
import type { ComponentDef, PageDef, StyleSpec, ThemeDef } from '@/types'
import { PageRenderer } from './DesignRenderer'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

const DEVICES = [
  { key: 'desktop', label: '桌面端', icon: <Monitor className="h-3.5 w-3.5" />, width: 1200 },
  { key: 'tablet', label: '平板', icon: <Tablet className="h-3.5 w-3.5" />, width: 768 },
  { key: 'mobile', label: '移动端', icon: <Smartphone className="h-3.5 w-3.5" />, width: 390 },
]

export function PagePreview({
  page,
  components,
  specs,
  themes,
  onClose,
}: {
  page: PageDef
  components: ComponentDef[]
  specs: Record<string, StyleSpec>
  themes: ThemeDef[]
  onClose: () => void
}) {
  const toast = useToast()
  const [device, setDevice] = React.useState('desktop')
  const current = DEVICES.find((item) => item.key === device)!

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-[#E9EDF3]">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-white px-4">
        <button onClick={onClose} className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-ink-500 hover:bg-[#F5F7FA]">
          <X className="h-4 w-4" />
          退出预览
        </button>
        <div className="h-5 w-px bg-line" />
        <div className="flex items-center gap-2">
          <Eye className="h-3.5 w-3.5 text-brand-500" />
          <span className="text-[12.5px] font-medium text-ink-800">{page.settings.name}</span>
          <Badge tone="blue">预览模式</Badge>
        </div>
        <div className="flex-1" />
        <Tabs
          items={DEVICES.map((item) => ({ key: item.key, label: item.label, icon: item.icon }))}
          value={device}
          onChange={setDevice}
          variant="segment"
          className="w-[260px]"
        />
        <div className="w-[90px] text-right text-[10.5px] text-ink-400">{current.width}px</div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div
          className="mx-auto overflow-hidden border border-[#D6DDE7] shadow-[0_12px_40px_rgba(16,24,40,0.16)]"
          style={{
            width: current.width,
            borderRadius: device === 'mobile' ? 24 : device === 'tablet' ? 12 : 4,
          }}
        >
          <PageRenderer
            page={page}
            components={components}
            specs={specs}
            themes={themes}
            surfaceWidth={current.width}
            mode="preview"
            onCanvasAction={(message) => toast.info('预览交互', message)}
          />
        </div>
        <p className="mx-auto mt-3 max-w-[720px] text-center text-[10.5px] text-ink-400">
          预览模式下的查询、选择、分页与按钮点击均可交互，数据为本地演示数据，不会提交至后端。
        </p>
      </div>
      <div className="flex h-11 shrink-0 items-center justify-end border-t border-line bg-white px-4">
        <Button variant="secondary" onClick={onClose}>
          关闭预览
        </Button>
      </div>
    </div>
  )
}
