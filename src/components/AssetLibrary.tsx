import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Boxes,
  Check,
  ExternalLink,
  FileCode2,
  Link2,
  Plug,
  Search,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { useApp } from '../store';
import type { AssetType, ContextKey } from '../types';
import { ASSET_TYPE_META, OBJECT_KIND_META } from '../types';
import { getAssetReferences } from '../selectors';
import { Button, EmptyState, Modal, TextInput, cx } from './ui';

const assetIcon: Record<AssetType, React.ReactNode> = {
  model: <Box size={15} />,
  aggregate: <Boxes size={15} />,
  script: <FileCode2 size={15} />,
  ruleEngine: <Workflow size={15} />,
  api: <Plug size={15} />,
};

const assetAccent: Record<AssetType, string> = {
  model: 'bg-[#EFF6FF] text-brand border-[#BFDBFE]',
  aggregate: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
  script: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  ruleEngine: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]',
  api: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
};

export function AssetTypeDot({ type }: { type: AssetType }) {
  return (
    <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-md border', assetAccent[type])}>
      {assetIcon[type]}
    </span>
  );
}

const currentTargetMap: Record<ContextKey, 'object' | 'behavior' | 'rule' | 'collaboration'> = {
  structure: 'object',
  behavior: 'behavior',
  rule: 'rule',
  collaboration: 'collaboration',
};

export function AssetLibraryModal({
  open,
  onClose,
  initialType,
  initialAssetId,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  initialType?: AssetType;
  initialAssetId?: string;
  onJump?: (context: ContextKey, id: string) => void;
}) {
  const { state, dispatch, notify } = useApp();
  const [type, setType] = useState<AssetType>(initialType ?? 'model');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const focused = initialAssetId ? state.library.find((a) => a.id === initialAssetId) : null;
    setType(focused?.type ?? initialType ?? 'model');
    setSearch('');
    setActiveId(focused?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialAssetId, initialType]);

  const currentId = state.selected[state.context];
  const targetType = currentTargetMap[state.context];
  const currentName = useMemo(() => {
    if (!currentId) return null;
    if (state.context === 'structure') return state.objects.find((o) => o.id === currentId)?.name;
    if (state.context === 'behavior') return state.behaviors.find((b) => b.id === currentId)?.name;
    if (state.context === 'rule') return state.rules.find((r) => r.id === currentId)?.name;
    return state.collabs.find((c) => c.id === currentId)?.name;
  }, [state, currentId]);

  const currentRefs: string[] = useMemo(() => {
    if (!currentId) return [];
    if (state.context === 'structure')
      return state.objects.find((o) => o.id === currentId)?.assetRefs ?? [];
    if (state.context === 'behavior')
      return state.behaviors.find((b) => b.id === currentId)?.assetRefs ?? [];
    if (state.context === 'rule') return state.rules.find((r) => r.id === currentId)?.assetRefs ?? [];
    return state.collabs.find((c) => c.id === currentId)?.assetRefs ?? [];
  }, [state, currentId]);

  const assets = state.library.filter((a) => a.type === type);
  const filtered = assets.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.code.toLowerCase().includes(q) ||
      a.domain.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
  const active = state.library.find((a) => a.id === activeId) ?? filtered[0] ?? null;
  const refs = active ? getAssetReferences(state, active.id) : [];
  const isReferenced = active ? currentRefs.includes(active.id) : false;

  const handleReference = () => {
    if (!active || !currentId) {
      notify('请先在中间清单中选择一个设计对象', 'info');
      return;
    }
    if (isReferenced) {
      dispatch({ type: 'set-refs', target: targetType, id: currentId, refs: currentRefs.filter((r) => r !== active.id) });
      notify(`已移除对「${active.name}」的引用`, 'info');
    } else {
      dispatch({ type: 'set-refs', target: targetType, id: currentId, refs: [...currentRefs, active.id] });
      notify(`已建立引用：${active.name} → ${currentName ?? '当前对象'}`);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="领域资产库"
      subtitle="跨业务复用的设计资产，通过引用建立关系，不复制定义"
      width={920}
      bodyClassName="p-0"
    >
      <div className="flex h-[560px] max-h-[calc(100vh-200px)]">
        <div className="flex w-[230px] shrink-0 flex-col border-r border-line">
          <div className="border-b border-line-soft p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">资产类型</div>
          </div>
          <div className="space-y-0.5 p-2">
            {(Object.keys(ASSET_TYPE_META) as AssetType[]).map((key) => {
              const count = state.library.filter((a) => a.type === key).length;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setType(key);
                    setActiveId(null);
                    setSearch('');
                  }}
                  className={cx(
                    'flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-[12.5px] transition-colors',
                    type === key ? 'bg-brand-soft font-medium text-brand' : 'text-ink hover:bg-[#F5F7FA]',
                  )}
                >
                  <span className={cx(type === key ? 'text-brand' : 'text-sub')}>{assetIcon[key]}</span>
                  <span className="flex-1 text-left">{ASSET_TYPE_META[key].label}</span>
                  <span className="text-[11px] text-faint">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-auto border-t border-line-soft px-3 py-3 text-[11px] leading-relaxed text-sub">
            资产被引用后，源资产更新会同步到所有引用方。
          </div>
        </div>

        <div className="flex w-[286px] shrink-0 flex-col border-r border-line">
          <div className="border-b border-line p-3">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索资产名称、编码"
                className="pl-8"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtered.length === 0 && (
              <EmptyState icon={<Sparkles size={16} />} title="未找到资产" desc="尝试更换关键词或资产类型" />
            )}
            {filtered.map((asset) => (
              <button
                key={asset.id}
                onClick={() => setActiveId(asset.id)}
                className={cx(
                  'mb-0.5 flex w-full items-start gap-2 rounded-md px-2 py-2 text-left transition-colors',
                  active?.id === asset.id ? 'bg-brand-soft' : 'hover:bg-[#F5F7FA]',
                )}
              >
                <AssetTypeDot type={asset.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-ink">{asset.name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-faint">
                    <span className="font-mono">{asset.code}</span>
                    <span>·</span>
                    <span>{asset.version}</span>
                  </div>
                </div>
                {currentRefs.includes(asset.id) && (
                  <span className="mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white">
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {active ? (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                <div className="flex items-start gap-3">
                  <AssetTypeDot type={active.type} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[15px] font-semibold text-ink">{active.name}</h3>
                      <span className="rounded border border-line bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10.5px] text-sub">
                        {active.version}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-sub">
                      <span className="font-mono">{active.code}</span>
                      <span className="text-line">|</span>
                      <span>{ASSET_TYPE_META[active.type].label}</span>
                      <span className="text-line">|</span>
                      <span>{active.domain}</span>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-[12.5px] leading-relaxed text-sub">{active.description}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {active.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-line bg-white px-1.5 py-0.5 text-[11px] text-sub"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {active.fields && active.fields.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-[12px] font-medium text-ink">字段定义</div>
                    <div className="overflow-hidden rounded-md border border-line">
                      <table className="w-full text-[11px]">
                        <thead>
                          <tr className="bg-[#FAFBFD] text-left text-[10px] uppercase tracking-wider text-faint">
                            <th className="px-2 py-1.5 font-medium">字段</th>
                            <th className="w-[70px] px-2 py-1.5 font-medium">类型</th>
                            <th className="px-2 py-1.5 font-medium">约束</th>
                          </tr>
                        </thead>
                        <tbody>
                          {active.fields.map((field) => (
                            <tr key={field.name} className="border-t border-line-soft">
                              <td className="px-2 py-[6px] text-ink">{field.name}</td>
                              <td className="px-2 py-[6px]">
                                <span className="rounded border border-line bg-[#F8FAFC] px-1 py-px font-mono text-[9.5px] text-sub">
                                  {field.type}
                                </span>
                              </td>
                              <td className="px-2 py-[6px] text-sub">{field.constraint}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-line bg-[#FAFBFD] p-3 text-[12px]">
                  <div>
                    <div className="text-[11px] text-faint">资产类型</div>
                    <div className="mt-0.5 text-ink">{ASSET_TYPE_META[active.type].label}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-faint">所属领域</div>
                    <div className="mt-0.5 text-ink">{active.domain}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-faint">最近更新</div>
                    <div className="mt-0.5 text-ink">{active.updatedAt}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-faint">引用次数</div>
                    <div className="mt-0.5 text-ink">{refs.length} 处</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-ink">
                    <Link2 size={13} className="text-sub" />
                    被以下设计对象引用
                  </div>
                  {refs.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12px] text-faint">
                      暂无引用，可在右侧对象详情中建立引用关系
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {refs.map((ref) => (
                        <button
                          key={`${ref.targetType}-${ref.targetId}`}
                          onClick={() => {
                            if (ref.targetType === 'aggregate') {
                              const agg = state.aggregates.find((a) => a.id === ref.targetId);
                              if (agg) {
                                onJump?.('structure', agg.rootId);
                                onClose();
                              }
                              return;
                            }
                            const contextMap: Record<string, ContextKey> = {
                              object: 'structure',
                              behavior: 'behavior',
                              rule: 'rule',
                              collaboration: 'collaboration',
                            };
                            const ctx = contextMap[ref.targetType];
                            if (ctx) onJump?.(ctx, ref.targetId);
                            onClose();
                          }}
                          className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:border-brand/30 hover:bg-brand-soft/40"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#F1F5F9] text-[10px] text-sub">
                            {ref.name.slice(0, 1)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] text-ink">{ref.name}</span>
                            <span className="block text-[10.5px] text-faint">{ref.typeLabel}</span>
                          </span>
                          <ExternalLink size={12} className="text-faint" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-lg border border-brand/15 bg-brand-soft/50 p-3 text-[11.5px] leading-relaxed text-sub">
                  引用说明：引用仅记录资产版本与关系，不复制字段定义。当前已选中
                  <span className="mx-1 font-medium text-ink">{currentName ?? '未选择对象'}</span>
                  ，可直接建立引用。
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
                <span className="text-[11.5px] text-faint">
                  {isReferenced ? '当前对象已引用该资产' : '建立引用后可在对象详情查看'}
                </span>
                <Button variant={isReferenced ? 'secondary' : 'primary'} size="sm" onClick={handleReference}>
                  <Link2 size={13} />
                  {isReferenced ? '移除引用' : '引用到当前对象'}
                </Button>
              </div>
            </>
          ) : (
            <EmptyState icon={<Box size={16} />} title="请选择资产" desc="从左侧资产类型与列表中查看资产详情" />
          )}
        </div>
      </div>
    </Modal>
  );
}

export function AssetPicker({
  open,
  onClose,
  title,
  types = ['model', 'script', 'ruleEngine', 'api', 'aggregate'],
  selected,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  types?: AssetType[];
  selected: string[];
  onConfirm: (ids: string[]) => void;
}) {
  const { state } = useApp();
  const [draft, setDraft] = useState<string[]>(selected);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<AssetType | 'all'>('all');

  useEffect(() => {
    if (!open) return;
    setDraft(selected);
    setSearch('');
    setTypeFilter('all');
    // 仅在弹窗打开时同步初始选择
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const assets = state.library.filter((a) => {
    if (!types.includes(a.type)) return false;
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q);
  });

  const toggle = (id: string) =>
    setDraft((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="从资产库选择已有资产，建立引用关系而非复制定义"
      width={560}
      bodyClassName="p-0"
      footer={
        <>
          <span className="mr-auto text-[11.5px] text-sub">已选择 {draft.length} 项资产</span>
          <Button size="sm" onClick={onClose}>
            取消
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              onConfirm(draft);
              onClose();
            }}
          >
            确认引用
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <TextInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索资产"
            className="pl-8"
            autoFocus
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as AssetType | 'all')}
          className="h-8 rounded-md border border-line bg-white px-2 text-[12px] text-ink"
        >
          <option value="all">全部类型</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {ASSET_TYPE_META[t].label}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-[380px] min-h-[220px] overflow-y-auto p-2">
        {assets.length === 0 && <EmptyState title="没有匹配的资产" desc="调整关键词或类型筛选后重试" />}
        {assets.map((asset) => (
          <button
            key={asset.id}
            onClick={() => toggle(asset.id)}
            className="flex w-full items-start gap-2.5 rounded-md px-2 py-2 text-left hover:bg-[#F5F7FA]"
          >
            <span
              className={cx(
                'mt-1 flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-[4px] border',
                draft.includes(asset.id)
                  ? 'border-brand bg-brand text-white'
                  : 'border-[#CBD5E1] bg-white',
              )}
            >
              {draft.includes(asset.id) && <Check size={11} strokeWidth={3} />}
            </span>
            <AssetTypeDot type={asset.type} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-[12.5px] font-medium text-ink">{asset.name}</span>
                <span className="rounded border border-line bg-[#F8FAFC] px-1 py-px font-mono text-[10px] text-sub">
                  {asset.version}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-sub">
                <span className="font-mono">{asset.code}</span> · {asset.domain} · {ASSET_TYPE_META[asset.type].label}
              </div>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function AssetRefList({
  refs,
  onRemove,
}: {
  refs: string[];
  onRemove?: (id: string) => void;
}) {
  const { state } = useApp();
  if (refs.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-line px-2.5 py-2 text-[11.5px] text-faint">
        暂未引用领域资产
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {refs.map((id) => {
        const asset = state.library.find((a) => a.id === id);
        if (!asset) return null;
        return (
          <div key={id} className="flex items-center gap-2 rounded-md border border-line bg-white px-2 py-1.5">
            <AssetTypeDot type={asset.type} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] text-ink">{asset.name}</div>
              <div className="truncate text-[10.5px] text-faint">
                {ASSET_TYPE_META[asset.type].label} · {asset.version}
              </div>
            </div>
            {onRemove && (
              <button
                onClick={() => onRemove(id)}
                className="text-[11px] text-faint transition-colors hover:text-danger"
              >
                移除
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ObjectTypePill({ kind }: { kind: string }) {
  const meta = OBJECT_KIND_META[kind as keyof typeof OBJECT_KIND_META];
  if (!meta) return null;
  return (
    <span className={cx('inline-flex items-center rounded border px-1.5 h-[20px] text-2xs font-medium', meta.className)}>
      {meta.label}
    </span>
  );
}
