import React from 'react'
import {
  Bell,
  Blocks,
  Building2,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Command,
  FileText,
  LayoutTemplate,
  LogOut,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Settings,
  UserRound,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_GROUPS, ROUTE_TITLES, type RouteKey } from '@/lib/routes'
import { useStore } from '@/store/useStore'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Popover } from '@/components/ui/Popover'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { Kbd } from '@/components/ui/EmptyState'

const WORKSPACES = ['企业应用工作空间', '客户运营工作空间', '数据中台工作空间']

interface SearchResult {
  category: string
  title: string
  subtitle: string
  route: RouteKey
  focusComponent?: string
  icon: React.ReactNode
}

export function AppShell({
  route,
  onNavigate,
  fullBleed,
  children,
}: {
  route: RouteKey
  onNavigate: (route: RouteKey) => void
  fullBleed?: boolean
  children: React.ReactNode
}) {
  const toast = useToast()
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('lc-sidebar-collapsed') === '1')
  const [workspace, setWorkspace] = React.useState(WORKSPACES[0])
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [aboutOpen, setAboutOpen] = React.useState(false)
  const [resetOpen, setResetOpen] = React.useState(false)
  const [notifications, setNotifications] = React.useState([
    { id: 1, title: '输入框组件发布 1.1.0 版本', time: '2 小时前', read: false, type: 'component' },
    { id: 2, title: '主题「企业品牌主题」已启用', time: '昨天 16:20', read: false, type: 'theme' },
    { id: 3, title: '用户管理页面生成 v1.2.0 设计快照', time: '3 天前', read: true, type: 'version' },
    { id: 4, title: '样式规范「阴影」被 2 个组件引用', time: '12-26 17:10', read: true, type: 'style' },
  ])
  const unread = notifications.filter((item) => !item.read).length
  const store = useStore()

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      localStorage.setItem('lc-sidebar-collapsed', value ? '0' : '1')
      return !value
    })
  }

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const allResults: SearchResult[] = React.useMemo(() => {
    const navResults: SearchResult[] = NAV_GROUPS.flatMap((group) =>
      group.items.map((item) => ({
        category: '导航',
        title: item.label,
        subtitle: `${group.code} · ${group.title}`,
        route: item.key,
        icon: <item.icon className="h-4 w-4" />,
      })),
    )
    const componentResults: SearchResult[] = store.components.map((item) => ({
      category: '组件',
      title: item.name,
      subtitle: `${item.code} · ${item.version}`,
      route: 'components',
      focusComponent: item.code,
      icon: <Blocks className="h-4 w-4" />,
    }))
    const styleResults: SearchResult[] = store.styleSpecs.map((item) => ({
      category: '样式规范',
      title: item.name,
      subtitle: `${item.code} · ${item.category}`,
      route: 'styles',
      icon: <Palette className="h-4 w-4" />,
    }))
    const pageResults: SearchResult[] = store.pages.map((item) => ({
      category: '页面',
      title: item.settings.name,
      subtitle: `${item.settings.code} · ${item.settings.pageType}`,
      route: 'pages',
      icon: <LayoutTemplate className="h-4 w-4" />,
    }))
    const formResults: SearchResult[] = store.forms.map((item) => ({
      category: '表单',
      title: item.name,
      subtitle: `${item.code} · ${item.entity}`,
      route: 'forms',
      icon: <FileText className="h-4 w-4" />,
    }))
    return [...navResults, ...componentResults, ...styleResults, ...pageResults, ...formResults]
  }, [store.components, store.styleSpecs, store.pages, store.forms])

  const handleSearchSelect = (result: SearchResult) => {
    if (result.focusComponent) sessionStorage.setItem('lc-focus-component', result.focusComponent)
    onNavigate(result.route)
    setSearchOpen(false)
  }

  const openResultRoute = (next: RouteKey) => {
    onNavigate(next)
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      {/* 顶部工具栏 */}
      <header className="z-[60] flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <Blocks className="h-[18px] w-[18px]" />
          </div>
          <div className="leading-none">
            <div className="text-[14px] font-semibold tracking-tight text-ink-900">低代码设计中心</div>
            <div className="mt-1 text-[8.5px] font-medium tracking-[0.14em] text-ink-400">LOW-CODE DESIGN CENTER</div>
          </div>
        </div>

        <div className="mx-1.5 h-6 w-px bg-line" />

        <Popover
          width={248}
          align="start"
          trigger={({ toggle, open }) => (
            <button
              onClick={toggle}
              className={cn(
                'flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] text-ink-600 transition hover:bg-[#F5F7FA]',
                open && 'bg-[#F5F7FA]',
              )}
            >
              <Building2 className="h-3.5 w-3.5 text-ink-400" />
              <span className="max-w-[150px] truncate">{workspace}</span>
              <ChevronDown className="h-3 w-3 text-ink-400" />
            </button>
          )}
        >
          {(close) => (
            <div>
              <p className="px-2 py-1.5 text-[10px] text-ink-400">切换工作空间</p>
              {WORKSPACES.map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setWorkspace(item)
                    close()
                    if (item !== workspace) toast.success('已切换工作空间', `当前空间：${item}`)
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
                >
                  <Building2 className="h-3.5 w-3.5 text-ink-400" />
                  <span className="flex-1 truncate">{item}</span>
                  {workspace === item && <Check className="h-3.5 w-3.5 text-brand-600" />}
                </button>
              ))}
            </div>
          )}
        </Popover>

        <div className="flex-1" />

        <button
          onClick={() => setSearchOpen(true)}
          className="flex h-8 w-[250px] items-center gap-2 rounded-md border border-[#E3E8EF] bg-[#F8FAFC] px-2.5 text-left text-[12px] text-ink-400 transition hover:border-[#CBD5E1] hover:bg-white"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="flex-1">搜索组件、页面、样式规范…</span>
          <span className="flex items-center gap-0.5">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <Badge tone="amber" dot className="ml-1">
          开发环境
        </Badge>

        <Popover
          width={320}
          trigger={({ toggle }) => (
            <button
              onClick={toggle}
              className="relative flex h-8 w-8 items-center justify-center rounded-md text-ink-500 transition hover:bg-[#F5F7FA] hover:text-ink-800"
              aria-label="消息通知"
            >
              <Bell className="h-[17px] w-[17px]" />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-medium text-white">
                  {unread}
                </span>
              )}
            </button>
          )}
        >
          {(close) => (
            <div>
              <div className="flex items-center justify-between px-2 py-1.5">
                <p className="text-[12px] font-semibold text-ink-800">消息通知</p>
                <button
                  className="flex items-center gap-1 text-[11px] text-brand-600 hover:text-brand-700"
                  onClick={() => {
                    setNotifications((list) => list.map((item) => ({ ...item, read: true })))
                    toast.success('已全部标为已读')
                  }}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  全部已读
                </button>
              </div>
              <div className="mt-1 space-y-0.5">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setNotifications((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)))
                      if (item.type === 'component') openResultRoute('components')
                      else if (item.type === 'theme') openResultRoute('themes')
                      else if (item.type === 'version') openResultRoute('versions')
                      else openResultRoute('styles')
                      close()
                    }}
                    className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left transition hover:bg-[#F7F9FC]"
                  >
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-600">
                      <Bell className="h-3 w-3" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] text-ink-700">{item.title}</span>
                      <span className="mt-0.5 block text-[10px] text-ink-400">{item.time}</span>
                    </span>
                    {!item.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Popover>

        <Popover
          width={240}
          trigger={({ toggle }) => (
            <button onClick={toggle} className="ml-0.5 flex items-center gap-2 rounded-md py-1 pl-1 pr-1.5 transition hover:bg-[#F5F7FA]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-[12px] font-medium text-white">
                林
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[12px] font-medium text-ink-800">林晚晴</span>
                <span className="block text-[10px] text-ink-400">产品设计</span>
              </span>
              <ChevronDown className="h-3 w-3 text-ink-400" />
            </button>
          )}
        >
          {(close) => (
            <div>
              <div className="flex items-center gap-2.5 px-2 py-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-[13px] font-medium text-white">
                  林
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-ink-800">林晚晴</p>
                  <p className="truncate text-[10px] text-ink-400">lin.wanqing@enterprise.com</p>
                </div>
              </div>
              <div className="my-1 h-px bg-[#EEF1F5]" />
              {[
                { icon: UserRound, label: '个人设置', action: () => toast.info('个人设置由账号中心提供（演示入口）') },
                { icon: Settings, label: '设计偏好', action: () => toast.info('设计偏好设置（演示入口）') },
                { icon: CircleHelp, label: '关于设计中心', action: () => setAboutOpen(true) },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    item.action()
                    close()
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
                >
                  <item.icon className="h-3.5 w-3.5 text-ink-400" />
                  {item.label}
                </button>
              ))}
              <div className="my-1 h-px bg-[#EEF1F5]" />
              <button
                onClick={() => {
                  setResetOpen(true)
                  close()
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-ink-400" />
                重置演示数据
              </button>
              <button
                onClick={() => {
                  toast.info('退出登录功能由统一认证中心管理（演示）')
                  close()
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-ink-700 hover:bg-[#F5F8FC]"
              >
                <LogOut className="h-3.5 w-3.5 text-ink-400" />
                退出登录
              </button>
            </div>
          )}
        </Popover>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* 侧边导航 */}
        <aside
          className={cn(
            'z-40 flex shrink-0 flex-col border-r border-line bg-white transition-[width] duration-200',
            collapsed ? 'w-[64px]' : 'w-[220px]',
          )}
        >
          <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
            {NAV_GROUPS.map((group) => (
              <div key={group.code} className="mb-1">
                {collapsed ? (
                  <div className="mx-auto my-2 h-px w-6 bg-[#EEF1F5]" />
                ) : (
                  <div className="px-2.5 pb-1.5 pt-3 text-[10px] font-medium tracking-wide text-ink-400">
                    {group.code} · {group.title}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = route === item.key
                    const Icon = item.icon
                    return (
                      <button
                        key={item.key}
                        onClick={() => onNavigate(item.key)}
                        title={collapsed ? item.label : item.description}
                        className={cn(
                          'group flex w-full items-center gap-2.5 rounded-md py-[7px] text-[13px] transition-colors',
                          collapsed ? 'justify-center px-0' : 'px-2.5',
                          active
                            ? 'bg-brand-50 font-medium text-brand-700'
                            : 'text-ink-600 hover:bg-[#F5F7FA] hover:text-ink-900',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-[16px] w-[16px] shrink-0',
                            active ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-600',
                          )}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && active && <span className="ml-auto h-1 w-1 rounded-full bg-brand-500" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-[#F0F2F5] p-2">
            {!collapsed && (
              <div className="mb-1 flex items-center justify-between px-1.5 py-1">
                <span className="text-[10px] text-ink-400">平台版本 v2.4.0</span>
                <span className="flex items-center gap-1 text-[10px] text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  服务正常
                </span>
              </div>
            )}
            <button
              onClick={toggleCollapsed}
              className={cn(
                'flex h-8 w-full items-center gap-2 rounded-md text-[12px] text-ink-500 transition hover:bg-[#F5F7FA] hover:text-ink-800',
                collapsed ? 'justify-center' : 'px-2',
              )}
              title={collapsed ? '展开导航' : '收起导航'}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              {!collapsed && <span>收起导航</span>}
            </button>
          </div>
        </aside>

        <main className={cn('min-w-0 flex-1 bg-canvas', fullBleed ? 'overflow-hidden' : 'overflow-y-auto')}>
          {fullBleed ? <div className="h-full">{children}</div> : children}
        </main>
      </div>

      {/* 全局搜索 */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        width="md"
        title="全局搜索"
        description="搜索导航、组件、样式规范、页面与表单，按 Enter 打开首个结果"
        bodyClassName="px-4 pb-4 pt-3"
      >
        <SearchPanel
          results={allResults}
          onSelect={handleSearchSelect}
          onClose={() => setSearchOpen(false)}
        />
      </Modal>

      <Modal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        width="sm"
        title="关于低代码设计中心"
        footer={<Button variant="primary" onClick={() => setAboutOpen(false)}>知道了</Button>}
      >
        <div className="space-y-3 text-[12px] leading-6 text-ink-600">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Blocks className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-ink-900">低代码设计中心</p>
              <p className="text-[11px] text-ink-400">组件规范与页面设计 · v2.4.0</p>
            </div>
          </div>
          <p>覆盖 SD-078 组件规范管理与 SD-009 页面与表单设计两个业务子域，实现从组件标准定义到页面实际设计的完整闭环。</p>
          <div className="rounded-md bg-[#F7F9FC] p-3 text-[11px] leading-5 text-ink-500">
            原型数据保存在浏览器本地（localStorage），刷新页面后设计状态仍会保留。可通过「重置演示数据」恢复初始内容。
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          store.resetAll()
          window.location.reload()
        }}
        title="重置演示数据"
        message="将清除本地保存的组件、样式规范、主题、页面与版本数据，并恢复为初始演示数据。此操作不可撤销。"
        confirmText="确认重置"
        danger
      />
    </div>
  )
}

function SearchPanel({
  results,
  onSelect,
  onClose,
}: {
  results: SearchResult[]
  onSelect: (result: SearchResult) => void
  onClose: () => void
}) {
  const [query, setQuery] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const filtered = React.useMemo(() => {
    const keyword = query.trim().toLowerCase()
    const list = keyword
      ? results.filter(
          (item) =>
            item.title.toLowerCase().includes(keyword) ||
            item.subtitle.toLowerCase().includes(keyword) ||
            item.category.includes(keyword),
        )
      : results.filter((item) => item.category === '导航')
    return list.slice(0, 10)
  }, [query, results])

  const grouped = React.useMemo(() => {
    const map = new Map<string, SearchResult[]>()
    filtered.forEach((item) => {
      map.set(item.category, [...(map.get(item.category) || []), item])
    })
    return Array.from(map.entries())
  }, [filtered])

  return (
    <div>
      <div className="flex h-10 items-center gap-2 rounded-md border border-[#D9DDE5] bg-white px-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
        <Search className="h-4 w-4 text-ink-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered[0]) {
              onSelect(filtered[0])
              onClose()
            }
            if (e.key === 'Escape') onClose()
          }}
          placeholder="输入组件名称、编码或页面名称…"
          className="h-full flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-400"
        />
        {query && (
          <button onClick={() => setQuery('')} className="rounded p-0.5 text-ink-400 hover:bg-gray-100">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-3 max-h-[360px] overflow-y-auto">
        {grouped.length === 0 ? (
          <div className="py-10 text-center text-[12px] text-ink-400">未找到与「{query}」相关的内容</div>
        ) : (
          grouped.map(([category, items]) => (
            <div key={category} className="mb-1">
              <div className="px-2 py-1 text-[10px] font-medium text-ink-400">{category}</div>
              {items.map((item) => (
                <button
                  key={`${category}-${item.title}-${item.subtitle}`}
                  onClick={() => onSelect(item)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition hover:bg-[#F5F8FC]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F1F4F8] text-ink-500">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium text-ink-800">{item.title}</span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-ink-400">{item.subtitle}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
