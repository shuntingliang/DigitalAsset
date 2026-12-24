import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Cloud,
  Layers,
  Loader2,
  LogOut,
  Search,
  Settings2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useApp } from '../store';
import { businessOptions, businessScope, notifications as seedNotifications } from '../data';
import { GlobalSearchModal } from './overlays';
import { IconButton, MenuDivider, MenuItem, MenuLabel, Popover, cx } from './ui';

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
                    if (biz.id !== businessScope.id) {
                      notify(`「${biz.name}」暂无设计数据，当前仍为销售订单履约`, 'info');
                    }
                  }}
                  className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span className="mt-[3px] flex h-4 w-4 items-center justify-center">
                    {biz.id === businessScope.id && <Check size={13} className="text-brand" />}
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
              <span className="font-mono text-[11px] text-ink">V1.0.0</span>
              <ChevronDown size={12} />
            </button>
          }
        >
          {(close) => (
            <div>
              <MenuLabel>设计版本</MenuLabel>
              {[
                { v: 'V1.0.0', tag: '当前', active: true },
                { v: 'V0.9.2', tag: '归档', active: false },
                { v: 'V0.8.0', tag: '归档', active: false },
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
                  <span
                    className={cx(
                      'rounded border px-1 py-px text-[10px]',
                      item.active
                        ? 'border-brand/20 bg-brand-soft text-brand'
                        : 'border-line bg-[#F8FAFC] text-faint',
                    )}
                  >
                    {item.tag}
                  </span>
                </button>
              ))}
              <MenuDivider />
              <MenuItem
                icon={<Sparkles size={14} />}
                onClick={() => {
                  close();
                  notify('已生成 V1.0.0 设计快照（原型演示）');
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
            <div className="max-h-[280px] overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex gap-2 rounded-md px-2 py-2 hover:bg-[#F7F9FC]"
                >
                  <span
                    className={cx(
                      'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                      n.unread ? 'bg-brand' : 'bg-line',
                    )}
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-ink">{n.title}</div>
                    <div className="mt-0.5 text-[11px] leading-relaxed text-sub">{n.desc}</div>
                    <div className="mt-0.5 text-[10.5px] text-faint">{n.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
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
                  notify('核心工作模式：左侧上下文 → 中间清单 → 右侧详情', 'info');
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
                  notify('领域资产通过引用复用，修改源资产会同步所有引用方', 'info');
                }}
              >
                领域资产引用说明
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
              <MenuItem icon={<Settings2 size={14} />} onClick={() => { close(); notify('已打开设计偏好设置（原型演示）', 'info'); }}>
                设计偏好设置
              </MenuItem>
              <MenuItem icon={<UserRound size={14} />} onClick={() => { close(); notify('个人资料仅支持查看（原型演示）', 'info'); }}>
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
