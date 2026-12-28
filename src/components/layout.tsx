import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Cloud,
  Database,
  FileCode2,
  Layers,
  Loader2,
  LogOut,
  Plug,
  Search,
  Settings2,
  Sparkles,
  UserRound,
  Workflow,
} from 'lucide-react';
import { useApp } from '../store';
import { businessOptions, businessScope, initialLifecycle, notifications as seedNotifications } from '../data';
import type { AssetType, ContextKey } from '../types';
import { ASSET_TYPE_META, CONTEXT_META } from '../types';
import { contextIcon, itemAccent, itemIcon } from './icons';
import { AssetLibraryModal, GlobalSearchModal } from './modals';
import {
  Drawer,
  IconButton,
  MenuDivider,
  MenuItem,
  MenuLabel,
  Popover,
  Tag,
  cx,
} from './ui';

const assetIcon: Record<AssetType, React.ReactNode> = {
  model: <Database size={13} />,
  aggregate: <Layers size={13} />,
  script: <FileCode2 size={13} />,
  ruleEngine: <Workflow size={13} />,
  api: <Plug size={13} />,
};

export function TopBar() {
  const { state, notify } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState(seedNotifications);
  const unread = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <header className="flex h-[54px] shrink-0 items-center justify-between gap-4 border-b border-line bg-white px-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-[26px] w-[26px] items-center justify-center rounded-[7px] bg-brand text-white shadow-[0_1px_2px_rgba(37,99,235,0.4)]">
            <Layers size={15} />
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13.5px] font-semibold tracking-tight text-ink">SD-01</span>
            <span className="text-[12.5px] text-sub">领域设计工作台</span>
          </div>
        </div>

        <span className="mx-1 h-4 w-px bg-line" />

        <Popover
          width={252}
          trigger={
            <button className="flex items-center gap-1.5 rounded-md border border-line bg-white px-2 py-1 text-[12.5px] text-ink transition-colors hover:border-brand/25 hover:bg-brand-soft/40">
              <span className="text-[10.5px] text-faint">业务</span>
              <span className="font-medium">{businessScope.name}</span>
              <ChevronDown size={13} className="text-sub" />
            </button>
          }
        >
          {(close) => (
            <div>
              <MenuLabel>切换业务设计范围</MenuLabel>
              {businessOptions.map((biz) => (
                <button
                  key={biz.id}
                  onClick={() => {
                    close();
                    if (biz.id !== 'sales-order') notify(`「${biz.name}」暂无设计数据，当前仍为销售订单履约`, 'info');
                  }}
                  className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span className="mt-[3px] flex h-4 w-4 items-center justify-center">
                    {biz.id === 'sales-order' && <Check size={13} className="text-brand" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] text-ink">{biz.name}</span>
                    <span className="block text-[10.5px] text-faint">{biz.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Popover>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Popover
          align="right"
          width={220}
          trigger={
            <button className="flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-[11.5px] text-sub transition-colors hover:bg-[#F8FAFC]">
              <span className="font-mono text-[11px] text-ink">{businessScope.version}</span>
              <ChevronDown size={12} />
            </button>
          }
        >
          {(close) => (
            <div>
              <MenuLabel>设计版本</MenuLabel>
              {[
                { v: 'V1.1.0', tag: '当前', active: true },
                { v: 'V1.0.0', tag: '归档', active: false },
                { v: 'V0.9.2', tag: '归档', active: false },
              ].map((item) => (
                <button
                  key={item.v}
                  onClick={() => {
                    close();
                    if (!item.active) notify(`${item.v} 为历史归档版本，仅支持查看`, 'info');
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span className="flex h-4 w-4 items-center justify-center">
                    {item.active && <Check size={13} className="text-brand" />}
                  </span>
                  <span className="flex-1 font-mono text-[12px] text-ink">{item.v}</span>
                  <Tag className={item.active ? '!border-brand/20 !bg-brand-soft !text-brand' : undefined}>{item.tag}</Tag>
                </button>
              ))}
              <MenuDivider />
              <MenuItem
                icon={<Sparkles size={14} />}
                onClick={() => {
                  close();
                  notify('已生成 V1.1.0 设计快照（原型演示）');
                }}
              >
                生成设计快照
              </MenuItem>
            </div>
          )}
        </Popover>

        <div className="mx-1 flex items-center gap-1.5 text-[11px] text-sub" title="所有修改会实时保存到当前会话">
          {state.saveState === 'saving' ? (
            <>
              <Loader2 size={12} className="animate-spin text-brand" />
              <span>保存中…</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={12} className="text-success" />
              <span>已自动保存</span>
              <span className="text-faint">· {state.lastSaved}</span>
            </>
          )}
        </div>

        <span className="mx-1 h-4 w-px bg-line" />

        <IconButton title="全局搜索 (⌘K)" onClick={() => setSearchOpen(true)}>
          <Search size={15} />
        </IconButton>

        <Popover
          align="right"
          width={330}
          trigger={
            <button className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink">
              <Bell size={15} />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-[13px] min-w-[13px] items-center justify-center rounded-full bg-danger px-[3px] text-[9px] font-medium text-white">
                  {unread}
                </span>
              )}
            </button>
          }
        >
          {() => (
            <div>
              <div className="flex items-center justify-between px-2 py-1.5">
                <span className="text-[12px] font-semibold text-ink">通知</span>
                <button
                  className="text-[11px] text-brand hover:underline"
                  onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))}
                >
                  全部已读
                </button>
              </div>
              <MenuDivider />
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="flex gap-2 rounded-md px-2 py-2 hover:bg-[#F7F9FC]">
                    <span className={cx('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.unread ? 'bg-brand' : 'bg-line')} />
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-ink">{n.title}</div>
                      <div className="mt-0.5 text-[11px] leading-relaxed text-sub">{n.desc}</div>
                      <div className="mt-0.5 text-[10.5px] text-faint">{n.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Popover>

        <Popover
          align="right"
          width={300}
          trigger={
            <button className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink">
              <CircleHelp size={15} />
            </button>
          }
        >
          {(close) => (
            <div>
              <MenuLabel>帮助与指南</MenuLabel>
              <MenuItem
                icon={<Cloud size={14} />}
                onClick={() => {
                  close();
                  notify('左侧选择上下文 → 中间清单 → 点击行打开大尺寸详情弹窗', 'info');
                }}
              >
                核心设计工作模式
              </MenuItem>
              <MenuItem
                icon={<Search size={14} />}
                onClick={() => {
                  close();
                  setSearchOpen(true);
                }}
                shortcut="⌘K"
              >
                全局搜索设计资产
              </MenuItem>
              <MenuItem
                icon={<Sparkles size={14} />}
                onClick={() => {
                  close();
                  notify('聚合动作分为脚本与编排两类，编排由规则引擎驱动', 'info');
                }}
              >
                行为建模说明
              </MenuItem>
              <MenuDivider />
              <MenuItem
                icon={<UserRound size={14} />}
                onClick={() => {
                  close();
                  notify('已复制设计平台支持群（原型演示）');
                }}
              >
                联系设计平台团队
              </MenuItem>
            </div>
          )}
        </Popover>

        <span className="mx-1 h-4 w-px bg-line" />

        <Popover
          align="right"
          width={206}
          trigger={
            <button className="flex items-center gap-1.5 rounded-md px-1 py-1 transition-colors hover:bg-[#F5F7FA]">
              <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#E0EAFF] text-[11px] font-semibold text-brand">
                林
              </span>
              <span className="hidden text-[12px] text-ink xl:block">林知远</span>
              <ChevronDown size={12} className="text-sub" />
            </button>
          }
        >
          {(close) => (
            <div>
              <div className="px-2 py-1.5">
                <div className="text-[12.5px] font-medium text-ink">林知远</div>
                <div className="text-[10.5px] text-faint">订单域 · 领域设计负责人</div>
              </div>
              <MenuDivider />
              <MenuItem
                icon={<Settings2 size={14} />}
                onClick={() => {
                  close();
                  notify('已打开设计偏好设置（原型演示）', 'info');
                }}
              >
                设计偏好设置
              </MenuItem>
              <MenuItem
                icon={<UserRound size={14} />}
                onClick={() => {
                  close();
                  notify('个人资料仅支持查看（原型演示）', 'info');
                }}
              >
                个人资料
              </MenuItem>
              <MenuDivider />
              <MenuItem
                icon={<LogOut size={14} />}
                danger
                onClick={() => {
                  close();
                  notify('原型环境无需登录，未执行退出', 'info');
                }}
              >
                退出登录
              </MenuItem>
            </div>
          )}
        </Popover>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

export function LeftSidebar() {
  const { state, dispatch, notify } = useApp();
  const [lifecycleStep, setLifecycleStep] = useState<string | null>(null);
  const [assetOpen, setAssetOpen] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('model');

  const counts: Record<ContextKey, number> = {
    structure: state.contexts.length + state.objects.length,
    behavior: state.behaviors.length,
    rule: state.rules.length,
    collaboration: state.collabs.length,
  };

  const step = initialLifecycle.find((s) => s.id === lifecycleStep);

  return (
    <aside className="flex w-[220px] shrink-0 flex-col overflow-y-auto border-r border-line bg-white">
      <div className="border-b border-line-soft px-3 py-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">业务范围</div>
        <Popover
          width={244}
          trigger={
            <button className="flex w-full items-start gap-2 rounded-lg border border-line bg-[#FAFBFD] px-2.5 py-2 text-left transition-colors hover:border-brand/25 hover:bg-brand-soft/40">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand text-white">
                <Layers size={14} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{businessScope.name}</span>
                <span className="mt-0.5 block truncate font-mono text-[10px] text-faint">{businessScope.code}</span>
              </span>
              <ChevronDown size={13} className="mt-1 shrink-0 text-sub" />
            </button>
          }
        >
          {(close) => (
            <div>
              <MenuLabel>切换业务设计范围</MenuLabel>
              {businessOptions.map((biz) => (
                <button
                  key={biz.id}
                  onClick={() => {
                    close();
                    if (biz.id !== 'sales-order') notify(`「${biz.name}」暂无设计数据，当前仍为销售订单履约`, 'info');
                  }}
                  className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span className="mt-[3px] flex h-4 w-4 items-center justify-center">
                    {biz.id === 'sales-order' && <Check size={13} className="text-brand" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] text-ink">{biz.name}</span>
                    <span className="block text-[10.5px] text-faint">{biz.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Popover>
      </div>

      <div className="border-b border-line-soft px-3 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">业务生命周期</span>
          <span className="text-[10px] text-faint">辅助导航</span>
        </div>
        <div className="relative">
          <div className="absolute bottom-3 left-[9px] top-3 w-px bg-line" aria-hidden />
          <div className="space-y-0.5">
            {initialLifecycle.map((item, index) => {
              const isCurrent = item.status === 'current';
              return (
                <button
                  key={item.id}
                  onClick={() => setLifecycleStep(item.id)}
                  className={cx(
                    'group relative flex w-full items-center gap-2.5 rounded-md py-[5px] pl-0.5 pr-1.5 text-left transition-colors',
                    isCurrent ? 'bg-brand-soft/70' : 'hover:bg-[#F7F9FC]',
                  )}
                >
                  <span
                    className={cx(
                      'relative z-10 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                      item.status === 'done' && 'border-success/25 bg-success-soft text-success',
                      isCurrent && 'border-brand bg-brand text-white',
                      item.status === 'todo' && 'border-line bg-white text-faint',
                    )}
                  >
                    {item.status === 'done' ? <Check size={10} strokeWidth={3} /> : index + 1}
                  </span>
                  <span
                    className={cx(
                      'min-w-0 flex-1 truncate text-[12px] leading-4',
                      isCurrent ? 'font-semibold text-brand' : item.status === 'todo' ? 'text-sub' : 'text-ink',
                    )}
                  >
                    {item.name}
                  </span>
                  <span
                    className={cx(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      item.status === 'done' && 'bg-success',
                      isCurrent && 'bg-brand',
                      item.status === 'todo' && 'bg-[#CBD5E1]',
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-b border-line-soft px-3 py-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">设计上下文</div>
        <div className="space-y-0.5">
          {(Object.keys(CONTEXT_META) as ContextKey[]).map((key) => {
            const active = state.context === key;
            return (
              <button
                key={key}
                onClick={() => dispatch({ type: 'switch-context', context: key })}
                className={cx(
                  'flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left transition-colors',
                  active ? 'bg-brand-soft font-medium text-brand' : 'text-ink hover:bg-[#F5F7FA]',
                )}
              >
                <span className={active ? 'text-brand' : 'text-sub'}>{contextIcon(key)}</span>
                <span className="flex-1 truncate text-[12.5px]">{CONTEXT_META[key].title}</span>
                <span className={cx('rounded px-1 py-px text-[10px]', active ? 'bg-white/70 text-brand' : 'text-faint')}>
                  {counts[key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">领域资产库</span>
          <button
            onClick={() => {
              setAssetType('model');
              setAssetOpen(true);
            }}
            className="rounded p-0.5 text-faint transition-colors hover:bg-[#F1F5F9] hover:text-ink"
            title="检索领域资产"
          >
            <Search size={12} />
          </button>
        </div>
        <div className="space-y-0.5">
          {(Object.keys(ASSET_TYPE_META) as AssetType[]).map((type) => (
            <button
              key={type}
              onClick={() => {
                setAssetType(type);
                setAssetOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-[6px] text-left text-ink transition-colors hover:bg-[#F5F7FA]"
              title={ASSET_TYPE_META[type].desc}
            >
              <span className="text-sub">{assetIcon[type]}</span>
              <span className="flex-1 truncate text-[12px]">{ASSET_TYPE_META[type].label}</span>
              <span className="text-[10.5px] text-faint">{state.library.filter((a) => a.type === type).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto border-t border-line-soft px-3 py-2.5">
        <div className="flex items-center justify-between text-[10.5px] text-faint">
          <span>订单域 · 履约上下文组</span>
          <span className="font-mono">{businessScope.version}</span>
        </div>
      </div>

      <Drawer open={Boolean(step)} onClose={() => setLifecycleStep(null)} title="业务生命周期">
        {step && (
          <div>
            <div className="flex items-center gap-2">
              <span
                className={cx(
                  'flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold',
                  step.status === 'done' && 'border-success/25 bg-success-soft text-success',
                  step.status === 'current' && 'border-brand bg-brand text-white',
                  step.status === 'todo' && 'border-line bg-white text-faint',
                )}
              >
                {step.status === 'done' ? <Check size={12} /> : step.name.slice(0, 1)}
              </span>
              <div>
                <div className="text-[13px] font-semibold text-ink">{step.name}</div>
                <div className="text-[10.5px] text-faint">{step.desc}</div>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-line bg-[#FBFCFE] p-3">
              <div className="text-[10.5px] font-medium text-sub">阶段说明</div>
              <p className="mt-1 text-[12px] leading-relaxed text-sub">{step.note}</p>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-sub">阶段状态</span>
                <Tag
                  className={
                    step.status === 'done'
                      ? '!border-success/20 !bg-success-soft !text-success'
                      : step.status === 'current'
                        ? '!border-brand/20 !bg-brand-soft !text-brand'
                        : undefined
                  }
                >
                  {step.status === 'done' ? '已梳理' : step.status === 'current' ? '当前阶段' : '未开始'}
                </Tag>
              </div>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 text-[10.5px] font-medium text-sub">该阶段可用的设计上下文</div>
              <div className="space-y-1">
                {(Object.keys(CONTEXT_META) as ContextKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      dispatch({ type: 'switch-context', context: key });
                      setLifecycleStep(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]"
                  >
                    <span className={cx('flex h-6 w-6 items-center justify-center rounded border', itemAccent('structure', 'context'))}>
                      {itemIcon('structure', 'context')}
                    </span>
                    <span className="flex-1 text-[11.5px] text-ink">{CONTEXT_META[key].title}</span>
                    <span className="text-[10px] text-faint">进入</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <AssetLibraryModal open={assetOpen} onClose={() => setAssetOpen(false)} initialType={assetType} />
    </aside>
  );
}
