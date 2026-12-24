import { useState } from 'react';
import {
  Boxes,
  Check,
  ChevronDown,
  Database,
  FileCode2,
  GitFork,
  Layers,
  Plug,
  Search,
  ShieldCheck,
  Zap,
  Workflow,
} from 'lucide-react';
import { useApp } from '../store';
import { businessOptions, businessScope, initialLifecycle } from '../data';
import type { AssetType, ContextKey } from '../types';
import { ASSET_TYPE_META, CONTEXT_META } from '../types';
import { contextItems } from '../selectors';
import { AssetLibraryModal } from './AssetLibrary';
import { LifecycleDrawer } from './overlays';
import { Popover, cx } from './ui';

const contextIcon: Record<ContextKey, React.ReactNode> = {
  structure: <Boxes size={15} />,
  behavior: <Zap size={15} />,
  rule: <ShieldCheck size={15} />,
  collaboration: <GitFork size={15} />,
};

const assetIcon: Record<AssetType, React.ReactNode> = {
  model: <Database size={14} />,
  aggregate: <Layers size={14} />,
  script: <FileCode2 size={14} />,
  ruleEngine: <Workflow size={14} />,
  api: <Plug size={14} />,
};

const lifecycleDot = {
  done: 'bg-success',
  current: 'bg-brand',
  todo: 'bg-[#CBD5E1]',
};

const lifecycleText = {
  done: '已梳理',
  current: '进行中',
  todo: '未设计',
};

export function LeftSidebar() {
  const { state, dispatch, notify } = useApp();
  const [lifecycleStep, setLifecycleStep] = useState<string | null>(null);
  const [assetOpen, setAssetOpen] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('model');

  const openAssets = (type: AssetType) => {
    setAssetType(type);
    setAssetOpen(true);
  };

  return (
    <aside className="flex w-[220px] shrink-0 flex-col overflow-y-auto border-r border-line bg-white">
      <div className="border-b border-line-soft px-3 py-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">业务范围</div>
        <Popover
          width={244}
          contentClassName="p-1"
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
              <div className="px-2 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                切换业务设计范围
              </div>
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
                    {biz.id === businessScope.id ? <Check size={13} className="text-brand" /> : null}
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
          <div className="absolute left-[9px] top-3 bottom-3 w-px bg-line" aria-hidden />
          <div className="space-y-0.5">
            {initialLifecycle.map((step, index) => {
              const isCurrent = step.status === 'current';
              return (
                <button
                  key={step.id}
                  onClick={() => setLifecycleStep(step.id)}
                  className={cx(
                    'group relative flex w-full items-center gap-2.5 rounded-md py-[5px] pl-0.5 pr-1.5 text-left transition-colors',
                    isCurrent ? 'bg-brand-soft/70' : 'hover:bg-[#F7F9FC]',
                  )}
                >
                  <span
                    className={cx(
                      'relative z-10 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                      step.status === 'done' && 'border-success/25 bg-success-soft text-success',
                      isCurrent && 'border-brand bg-brand text-white',
                      step.status === 'todo' && 'border-line bg-white text-faint',
                    )}
                  >
                    {step.status === 'done' ? <Check size={10} strokeWidth={3} /> : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cx(
                        'block truncate text-[12px] leading-4',
                        isCurrent ? 'font-semibold text-brand' : step.status === 'todo' ? 'text-sub' : 'text-ink',
                      )}
                    >
                      {step.name}
                    </span>
                  </span>
                  <span
                    className={cx(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      lifecycleDot[step.status],
                    )}
                    title={lifecycleText[step.status]}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-3 px-0.5 text-[10px] text-faint">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> 已梳理
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" /> 当前
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#CBD5E1]" /> 未设计
          </span>
        </div>
      </div>

      <div className="border-b border-line-soft px-3 py-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">设计上下文</div>
        <div className="space-y-0.5">
          {(Object.keys(CONTEXT_META) as ContextKey[]).map((key) => {
            const active = state.context === key;
            const count = contextItems(state, key).length;
            return (
              <button
                key={key}
                onClick={() => dispatch({ type: 'switch-context', context: key })}
                className={cx(
                  'flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left transition-colors',
                  active
                    ? 'bg-brand-soft text-brand font-medium'
                    : 'text-ink hover:bg-[#F5F7FA]',
                )}
              >
                <span className={cx(active ? 'text-brand' : 'text-sub')}>{contextIcon[key]}</span>
                <span className="flex-1 truncate text-[12.5px]">{CONTEXT_META[key].title}</span>
                <span
                  className={cx(
                    'rounded px-1 py-px text-[10px]',
                    active ? 'bg-white/70 text-brand' : 'text-faint',
                  )}
                >
                  {count}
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
            onClick={() => openAssets('model')}
            className="rounded p-0.5 text-faint transition-colors hover:bg-[#F1F5F9] hover:text-ink"
            title="检索领域资产"
          >
            <Search size={12} />
          </button>
        </div>
        <div className="space-y-0.5">
          {(Object.keys(ASSET_TYPE_META) as AssetType[]).map((type) => {
            const count = state.library.filter((a) => a.type === type).length;
            return (
              <button
                key={type}
                onClick={() => openAssets(type)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-[6px] text-left text-ink transition-colors hover:bg-[#F5F7FA]"
                title={ASSET_TYPE_META[type].desc}
              >
                <span className="text-sub">{assetIcon[type]}</span>
                <span className="flex-1 truncate text-[12px]">{ASSET_TYPE_META[type].label}</span>
                <span className="text-[10.5px] text-faint">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-auto border-t border-line-soft px-3 py-2.5">
        <div className="flex items-center justify-between text-[10.5px] text-faint">
          <span>订单域 · 履约上下文组</span>
          <span className="font-mono">V1.0.0</span>
        </div>
      </div>

      <LifecycleDrawer open={Boolean(lifecycleStep)} onClose={() => setLifecycleStep(null)} stepId={lifecycleStep} />
      <AssetLibraryModal
        open={assetOpen}
        onClose={() => setAssetOpen(false)}
        initialType={assetType}
        onJump={(context, id) => {
          dispatch({ type: 'switch-context', context });
          dispatch({ type: 'select', context, id });
        }}
      />
    </aside>
  );
}
