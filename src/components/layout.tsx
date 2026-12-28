import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Command,
  GitCompareArrows,
  HelpCircle,
  Layers3,
  PanelLeftClose,
  Search,
  Sparkles,
  Check,
  Circle,
  Boxes,
  Workflow,
  ShieldCheck,
  Link2,
  ScrollText,
  Menu,
} from 'lucide-react';
import { contextAggregates, contextObjects, useApp } from '../store';
import type { AppTab } from '../store';
import { Button, Drawer, IconButton, Popover, Tag, cx } from './ui';
import { tabIcon } from './icons';

const NAV: { tab: AppTab; label: string; icon: React.ReactNode; hint: string }[] = [
  { tab: 'structure', label: '领域结构建模', icon: <Boxes size={15} />, hint: '上下文 / 聚合 / 模型' },
  { tab: 'behavior', label: '领域行为建模', icon: <Workflow size={15} />, hint: '动作 / 状态转换' },
  { tab: 'rule', label: '业务规则设计', icon: <ShieldCheck size={15} />, hint: '条件 / 决策 / 测试' },
  { tab: 'collab', label: '领域协作与治理', icon: <Link2 size={15} />, hint: '服务 / 事件 / API / 流程' },
  { tab: 'version', label: '版本与变更中心', icon: <ScrollText size={15} />, hint: '版本 / 差异 / 影响' },
];

export function Sidebar({ onOpenLifecycle }: { onOpenLifecycle: () => void }) {
  const { state, dispatch } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <aside className="flex w-[64px] shrink-0 flex-col items-center border-r border-line bg-white py-3">
        <IconButton label="展开侧边栏" onClick={() => setCollapsed(false)}>
          <Menu size={16} />
        </IconButton>
        <div className="mt-3 flex flex-col gap-1.5">
          {NAV.map((n) => (
            <button
              key={n.tab}
              title={n.label}
              onClick={() => dispatch({ type: 'set-tab', tab: n.tab })}
              className={cx(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                state.tab === n.tab ? 'bg-brand-soft text-brand' : 'text-faint hover:bg-[#F4F7FC]',
              )}
            >
              {n.icon}
            </button>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-line bg-white">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-sm">
          <Layers3 size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="text-[14px] font-semibold tracking-tight text-ink">SD-01</span>
            <Tag tone="brand">领域设计</Tag>
          </div>
          <p className="text-[10.5px] text-faint">Domain Design Workbench</p>
        </div>
        <IconButton label="收起侧边栏" className="h-7 w-7" onClick={() => setCollapsed(true)}>
          <PanelLeftClose size={14} />
        </IconButton>
      </div>

      <div className="mx-3 rounded-xl border border-[#DBE8FF] bg-gradient-to-b from-[#F5F9FF] to-white px-3 py-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-faint">业务范围</span>
          <ChevronRight size={12} className="text-faint" />
        </div>
        <p className="mt-1 text-[13px] font-semibold text-ink">{state.business.name}</p>
        <div className="mt-1 flex items-center gap-1.5">
          <Tag tone="brand">{state.business.version}</Tag>
          <span className="text-[10px] text-faint">{state.business.owner}</span>
        </div>
      </div>

      <nav className="mt-3 space-y-0.5 px-2.5">
        {NAV.map((n) => (
          <button
            key={n.tab}
            onClick={() => dispatch({ type: 'set-tab', tab: n.tab })}
            className={cx(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
              state.tab === n.tab ? 'bg-brand-soft text-brand' : 'text-sub hover:bg-[#F6F8FC]',
            )}
          >
            <span className={cx('flex h-6 w-6 items-center justify-center rounded-md', state.tab === n.tab ? 'bg-white/70' : 'bg-[#F4F7FC]')}>{n.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-medium leading-4">{n.label}</span>
              <span className={cx('block text-[10px] leading-3', state.tab === n.tab ? 'text-brand/60' : 'text-faint')}>{n.hint}</span>
            </span>
            {n.tab === 'version' && state.changes.length > 0 && <span className="rounded bg-[#F1F5F9] px-1 text-[10px] text-faint">{state.changes.length}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-4 flex min-h-0 flex-1 flex-col px-2.5">
        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-faint">限界上下文</span>
          <span className="text-[10px] text-faint">{state.contexts.length}</span>
        </div>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-auto pb-2">
          {state.contexts.map((c) => (
            <button
              key={c.id}
              onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: c.id } })}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#F6F8FC]"
            >
              <span className={cx('h-1.5 w-1.5 rounded-full', c.status === 'published' ? 'bg-success' : c.status === 'review' ? 'bg-warning' : 'bg-[#CBD5E1]')} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] text-ink">{c.name}</span>
                <span className="block text-[10px] text-faint">
                  {contextAggregates(state, c.id).length} 聚合 · {contextObjects(state, c.id).length} 对象
                </span>
              </span>
              <ChevronRight size={12} className="text-faint opacity-0 group-hover:opacity-100" />
            </button>
          ))}
        </div>

        <div className="mb-2 mt-1 rounded-xl border border-line bg-[#FBFCFE] p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-faint">业务资产来源</span>
            <Tag>{state.modules.length} 模块</Tag>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {state.modules.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  dispatch({ type: 'set-tab', tab: 'structure' });
                  dispatch({ type: 'set-struct-tab', tab: 'object' });
                  dispatch({ type: 'set-module', value: m.id });
                }}
                className={cx(
                  'rounded border px-1.5 py-0.5 text-[10.5px]',
                  state.moduleFilter === m.id ? 'border-[#D7E6FF] bg-brand-soft text-brand' : 'border-line bg-white text-sub',
                )}
              >
                {m.name}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {state.collections.slice(0, 3).map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  dispatch({ type: 'set-tab', tab: 'structure' });
                  dispatch({ type: 'set-struct-tab', tab: 'object' });
                  dispatch({ type: 'set-collection', value: c.id });
                }}
                className={cx(
                  'rounded border px-1.5 py-0.5 text-[10.5px]',
                  state.collectionFilter === c.id ? 'border-[#DBE8FF] bg-brand-soft text-brand' : 'border-line bg-white text-sub',
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button onClick={onOpenLifecycle} className="mx-2.5 mb-3 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-left hover:bg-[#FAFCFF]">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F7FC] text-brand">
          <Sparkles size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-medium text-ink">设计生命周期</p>
          <p className="truncate text-[10px] text-faint">领域建模进行中 · 1 项测试失败</p>
        </div>
        <ChevronRight size={13} className="text-faint" />
      </button>
    </aside>
  );
}

export function TopBar({ onSearch }: { onSearch: () => void }) {
  const { state, dispatch } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;

  return (
    <header className="flex h-[54px] shrink-0 items-center gap-3 border-b border-line bg-white px-5">
      <div className="flex items-center gap-1.5 text-[11.5px]">
        <span className="text-faint">业务范围</span>
        <ChevronRight size={12} className="text-faint" />
        <span className="font-medium text-ink">{state.business.name}</span>
        <Tag tone="brand">{state.business.version}</Tag>
      </div>

      <div className="ml-4 hidden items-center gap-1.5 text-[11px] text-faint md:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        {state.saveState === 'saving' ? '正在保存…' : `已自动保存 ${state.lastSaved}`}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={onSearch}
          className="flex h-8 w-[230px] items-center gap-2 rounded-lg border border-line bg-[#F8FAFD] px-2.5 text-[11.5px] text-faint hover:border-[#C8D4E6]"
        >
          <Search size={13} />
          <span className="flex-1 text-left">搜索模型 / 动作 / 规则 / 契约</span>
          <span className="inline-flex items-center gap-0.5 rounded border border-line bg-white px-1 py-[1px] text-[9.5px]">
            <Command size={9} />K
          </span>
        </button>

        <Popover
          width={300}
          trigger={({ toggle }) => (
            <Button variant="ghost" size="sm" onClick={toggle} icon={<GitCompareArrows size={13} />}>
              版本
              <ChevronDown size={11} />
            </Button>
          )}
        >
          {({ close }) => (
            <>
              <div className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-faint">最近版本</div>
              {state.versions.slice(0, 4).map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    dispatch({ type: 'open-impact', targetType: v.targetType, targetId: v.targetId, targetName: v.targetName });
                    close();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[#F4F7FC]"
                >
                  <Tag tone="brand">{v.version}</Tag>
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{v.targetName}</span>
                  <span className="text-[10px] text-faint">{v.createdAt.slice(5, 10)}</span>
                </button>
              ))}
              <div className="my-1 h-px bg-[#EEF2F8]" />
              <button
                onClick={() => {
                  dispatch({ type: 'set-tab', tab: 'version' });
                  close();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-brand hover:bg-brand-soft"
              >
                <ScrollText size={13} /> 进入版本与变更中心
              </button>
            </>
          )}
        </Popover>

        <div className="relative">
          <IconButton
            label="通知"
            onClick={() => {
              setNotifOpen((v) => !v);
              dispatch({ type: 'mark-read' });
            }}
          >
            <Bell size={15} />
            {unread > 0 && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-danger ring-2 ring-white" />}
          </IconButton>
          {notifOpen && (
            <div className="absolute right-0 top-10 z-50 w-[320px] anim-pop rounded-xl border border-line bg-white shadow-card">
              <div className="flex items-center justify-between border-b border-[#EEF2F8] px-3 py-2">
                <span className="text-[12px] font-semibold text-ink">通知</span>
                <button className="text-[10.5px] text-faint hover:text-ink" onClick={() => setNotifOpen(false)}>
                  收起
                </button>
              </div>
              <div className="max-h-[280px] overflow-auto p-2">
                {state.notifications.map((n) => (
                  <div key={n.id} className="flex gap-2 rounded-lg px-2 py-2 hover:bg-[#FAFCFF]">
                    <span
                      className={cx(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                        n.tone === 'warning' ? 'bg-[#FFF7ED] text-[#B45309]' : n.tone === 'success' ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-brand-soft text-brand',
                      )}
                    >
                      {n.tone === 'warning' ? <Circle size={8} /> : <Check size={11} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-medium text-ink">{n.title}</p>
                      <p className="mt-0.5 text-[11px] leading-4 text-faint">{n.detail}</p>
                      <p className="mt-0.5 text-[10px] text-faint">{n.at}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <IconButton label="帮助">
          <HelpCircle size={15} />
        </IconButton>
        <div className="ml-1 flex items-center gap-2 rounded-lg border border-line px-2 py-1">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-[10px] font-semibold text-white">张</span>
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-ink">张航</p>
            <p className="text-[9.5px] text-faint">领域架构师</p>
          </div>
        </div>
      </div>
    </header>
  );
}

export function LifecycleDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useApp();
  return (
    <Drawer open={open} onClose={onClose} title="设计生命周期" width={400}>
      <div className="space-y-3">
        <div className="rounded-xl border border-line bg-[#FBFCFE] px-3.5 py-3">
          <p className="text-[12px] font-semibold text-ink">{state.business.name}</p>
          <p className="mt-0.5 text-[11px] text-faint">
            {state.business.code} · {state.business.owner}
          </p>
        </div>
        <div className="space-y-0">
          {state.lifecycle.map((s, i) => (
            <div key={s.name} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cx(
                    'mt-1 flex h-5 w-5 items-center justify-center rounded-full border text-[9px]',
                    s.state === 'done'
                      ? 'border-[#CDEFD8] bg-[#ECFDF3] text-[#15803D]'
                      : s.state === 'active'
                        ? 'border-[#D7E6FF] bg-brand-soft text-brand'
                        : 'border-line bg-white text-faint',
                  )}
                >
                  {s.state === 'done' ? <Check size={10} /> : i + 1}
                </span>
                {i < state.lifecycle.length - 1 && <span className="my-0.5 h-full min-h-[24px] w-px bg-[#E3E9F2]" />}
              </div>
              <div className="pb-4">
                <p className="text-[12.5px] font-medium text-ink">{s.name}</p>
                <p className="mt-0.5 text-[11px] text-faint">{s.note}</p>
                {s.state === 'active' && <Tag tone="brand" className="mt-1">进行中</Tag>}
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-[#FDE3BF] bg-[#FFF9F0] px-3 py-2.5 text-[11.5px] leading-5 text-[#92400E]">
          发布评审要求：全部聚合已发布、规则测试通过、业务流程执行校验通过且无未处理冲突。
        </div>
      </div>
    </Drawer>
  );
}

export function PageTabsHint({ tab }: { tab: AppTab }) {
  const item = NAV.find((n) => n.tab === tab);
  if (!item) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-faint">
      {tabIcon(tab)} {item.label}
    </span>
  );
}
