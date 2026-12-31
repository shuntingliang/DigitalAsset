import React from 'react'
import { ArrowRight, FilePlus2, LayoutTemplate, Monitor, Plus, Search } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { cn, formatDateTime, uid } from '@/lib/utils'
import type { PageDef } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { ManagementPage, PageHeader } from '@/components/layout/PageHeader'
import { PageRenderer } from '@/components/designer/DesignRenderer'
import { PageDesigner } from '@/components/designer/PageDesigner'

export function PageDesignPage() {
  const store = useStore()
  const toast = useToast()
  const [view, setView] = React.useState<'list' | 'design'>('design')
  const [activePageId, setActivePageId] = React.useState(store.pages[0]?.id || '')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [pageType, setPageType] = React.useState('列表页')
  const [description, setDescription] = React.useState('')
  const [error, setError] = React.useState('')

  const activePage = store.pages.find((item) => item.id === activePageId) || store.pages[0]
  const specs = React.useMemo(
    () => Object.fromEntries(store.styleSpecs.map((spec) => [spec.id, spec])),
    [store.styleSpecs],
  )

  if (view === 'design' && activePage) {
    return (
      <PageDesigner
        key={activePage.id}
        pageId={activePage.id}
        onBack={() => setView('list')}
      />
    )
  }

  const resetForm = () => {
    setName('')
    setCode('')
    setPageType('列表页')
    setDescription('')
    setError('')
  }

  const createPage = () => {
    if (!name.trim()) return setError('请输入页面名称')
    if (!/^[a-z][a-z0-9_]*$/.test(code.trim())) return setError('页面编码需为小写字母开头，可包含小写字母、数字与下划线')
    if (store.pages.some((item) => item.settings.code === code.trim())) return setError('页面编码已存在')
    if (!description.trim()) return setError('请输入页面说明')
    const theme = store.themes.find((item) => item.status === 'enabled') || store.themes[0]
    const page: PageDef = {
      id: uid('page'),
      status: 'draft',
      createdAt: formatDateTime(),
      updatedAt: formatDateTime(),
      nodes: [],
      settings: {
        name: name.trim(),
        code: code.trim(),
        description: description.trim(),
        pageType,
        layoutMode: 'fluid',
        direction: 'column',
        contentWidth: 960,
        padding: 24,
        gap: 16,
        backgroundColor: '@color-background',
        fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
        baseFontSize: 14,
        textColor: '#1F2937',
        themeId: theme?.id || 'theme-default',
        themeOverrides: {},
      },
    }
    store.addPage(page)
    setCreateOpen(false)
    resetForm()
    setActivePageId(page.id)
    setView('design')
    toast.success('页面已创建', `「${page.settings.name}」已创建，可开始编排页面结构`)
  }

  const publishedCount = store.pages.filter((item) => item.status === 'published').length

  return (
    <ManagementPage>
      <PageHeader
        title="页面设计"
        badge={<Badge tone="blue">SD-009</Badge>}
        description="可视化编排页面结构、组件属性与样式，设计成果可保存为版本快照并提交发布。"
        actions={
          <>
            <Button
              variant="secondary"
              icon={<LayoutTemplate className="h-3.5 w-3.5" />}
              onClick={() => {
                if (!activePage) setActivePageId(store.pages[0]?.id || '')
                setView('design')
              }}
              disabled={store.pages.length === 0}
            >
              继续设计
            </Button>
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              新建页面
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: '页面总数', value: store.pages.length, suffix: '个' },
          { label: '已发布页面', value: publishedCount, suffix: '个' },
          { label: '设计版本', value: store.versions.filter((item) => item.resourceType === '页面').length, suffix: '个快照' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-line bg-white px-4 py-3 shadow-card">
            <p className="text-[11px] text-ink-400">{item.label}</p>
            <p className="mt-1 text-[20px] font-semibold leading-6 text-ink-900">
              {item.value}
              <span className="ml-1 text-[11px] font-normal text-ink-400">{item.suffix}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-ink-800">页面列表</h2>
          <Badge tone="gray">{store.pages.length}</Badge>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-400">
          <Search className="h-3.5 w-3.5" />
          点击页面卡片进入可视化设计器
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {store.pages.map((page) => {
          const theme = store.themes.find((item) => item.id === page.settings.themeId)
          const version = store.versions.find(
            (item) => item.resourceId === page.id && item.resourceType === '页面' && item.status === '当前',
          )
          return (
            <div
              key={page.id}
              className="group cursor-pointer overflow-hidden rounded-lg border border-line bg-white shadow-card transition hover:border-brand-300 hover:shadow-pop"
              onClick={() => {
                setActivePageId(page.id)
                setView('design')
              }}
            >
              <div className="relative h-[164px] overflow-hidden border-b border-[#EDF0F4] bg-[#EEF1F5] p-3">
                <div className="pointer-events-none absolute left-1/2 top-3 origin-top -translate-x-1/2 overflow-hidden rounded-[4px] border border-[#DDE3EC] shadow-md">
                  <div style={{ width: 960, zoom: 0.26 } as React.CSSProperties}>
                    {page.nodes.length > 0 ? (
                      <PageRenderer
                        page={page}
                        components={store.components}
                        specs={specs}
                        themes={store.themes}
                        surfaceWidth={960}
                        mode="preview"
                      />
                    ) : (
                      <div className="flex h-[520px] w-[960px] items-center justify-center bg-[#F5F7FA] text-[32px] text-[#9AA7B8]">
                        空白页面
                      </div>
                    )}
                  </div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/0 transition group-hover:bg-[#0F172A]/35">
                  <span className="flex translate-y-1 items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-[12px] font-medium text-brand-700 opacity-0 shadow-pop transition group-hover:translate-y-0 group-hover:opacity-100">
                    进入设计器
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-[13px] font-semibold text-ink-900">{page.settings.name}</h3>
                  <Badge tone={page.status === 'published' ? 'green' : 'gray'} dot>
                    {page.status === 'published' ? '已发布' : '草稿'}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-ink-400">
                  <span className="font-mono">{page.settings.code}</span>
                  <span>·</span>
                  <span>{page.settings.pageType}</span>
                  <span>·</span>
                  <span>v{version?.version || '1.0.0'}</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-[#F5F7FA] pt-2 text-[10.5px] text-ink-400">
                  <span className="flex items-center gap-1">
                    <Monitor className="h-3 w-3" />
                    {page.nodes.length} 个区域
                  </span>
                  <span>{theme?.name || '未引用主题'}</span>
                  <span>{page.updatedAt}</span>
                </div>
              </div>
            </div>
          )
        })}

        <button
          onClick={() => setCreateOpen(true)}
          className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#D7DFEA] bg-white/60 text-ink-400 transition hover:border-brand-300 hover:bg-brand-50/30 hover:text-brand-600"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F5FA]">
            <FilePlus2 className="h-5 w-5" />
          </span>
          <span className="text-[12.5px] font-medium">新建页面</span>
          <span className="text-[10.5px]">从空白画布开始设计</span>
        </button>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="新建页面"
        description="创建后进入可视化设计器，默认引用已启用主题。"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={createPage}>
              创建并设计
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="页面名称" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如 客户档案页面" />
            </Field>
            <Field label="页面编码" required>
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 customer_profile" className="font-mono text-[12px]" />
            </Field>
            <Field label="页面类型">
              <Select
                value={pageType}
                onChange={(e) => setPageType(e.target.value)}
                options={['列表页', '表单页', '详情页', '仪表盘', '自定义页面'].map((item) => ({ label: item, value: item }))}
              />
            </Field>
            <Field label="引用主题">
              <Input value={store.themes.find((item) => item.status === 'enabled')?.name || '默认主题'} disabled />
            </Field>
          </div>
          <Field label="页面说明" required>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="简述页面的业务目标与主要区域" />
          </Field>
          {error && <p className="text-[11.5px] text-red-500">{error}</p>}
        </div>
      </Modal>
    </ManagementPage>
  )
}
