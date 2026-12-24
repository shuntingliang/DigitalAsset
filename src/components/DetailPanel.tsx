import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Layers,
  MoreHorizontal,
  Network,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp, type RefTargetType } from '../store';
import { buildRelations, selectedItem } from '../selectors';
import type { ContextKey } from '../types';
import { OBJECT_KIND_META } from '../types';
import { entityAccent, entityIcon } from './icons';
import { AssetPicker, AssetRefList } from './AssetLibrary';
import { RelationViewModal } from './RelationView';
import { ConfirmDialog } from './overlays';
import { ObjectDetail } from './ObjectDetail';
import { AggregateDetail } from './AggregateDetail';
import { BehaviorDetail } from './BehaviorDetail';
import { RuleDetail } from './RuleDetail';
import { CollabDetail } from './CollabDetail';
import {
  Button,
  EmptyState,
  Popover,
  Section,
  StatusBadge,
  TypeTag,
  cx,
} from './ui';

export type DetailTab = 'basic' | 'structure' | 'relations';

export const assetTargetMap: Record<ContextKey, RefTargetType> = {
  structure: 'object',
  behavior: 'behavior',
  rule: 'rule',
  collaboration: 'collaboration',
};

export function useEditRequest(context: ContextKey, id: string, onEdit: () => void) {
  const { state } = useApp();
  const seen = useRef(0);
  useEffect(() => {
    const request = state.editRequest;
    if (!request || request.nonce === seen.current) return;
    seen.current = request.nonce;
    if (request.context === context && request.id === id && Date.now() - request.nonce < 2000) {
      onEdit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.editRequest]);
}

export function DetailHeaderMeta({
  context,
  typeKey,
  meta,
}: {
  context: ContextKey;
  typeKey: string;
  meta: string;
}) {
  return (
    <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-sub">
      <span className={cx('flex h-4 w-4 items-center justify-center rounded border', entityAccent(context, typeKey))}>
        {entityIcon(context, typeKey)}
      </span>
      <span className="truncate">{meta}</span>
    </div>
  );
}

export function PanelShell({
  context,
  id,
  name,
  meta,
  typeKey,
  typeLabel,
  typeClass,
  status,
  tab,
  onTab,
  headerActions,
  menuExtra,
  children,
}: {
  context: ContextKey;
  id: string;
  name: string;
  meta: string;
  typeKey: string;
  typeLabel: string;
  typeClass: string;
  status: 'designed' | 'designing' | 'pending';
  tab: DetailTab;
  onTab: (tab: DetailTab) => void;
  headerActions: React.ReactNode;
  menuExtra?: (close: () => void) => React.ReactNode;
  children: React.ReactNode;
}) {
  const { state, dispatch, notify } = useApp();
  const [relationOpen, setRelationOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const relations = useMemo(() => buildRelations(state, context, id), [state, context, id]);

  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'basic', label: '基本信息' },
    { key: 'structure', label: '结构内容' },
    { key: 'relations', label: '关联关系' },
  ];

  const del = () => {
    if (context === 'structure') {
      const object = state.objects.find((o) => o.id === id);
      const aggregate = state.aggregates.find((a) => a.id === object?.aggregateId);
      if (aggregate && aggregate.rootId === id && aggregate.memberIds.length > 1) {
        notify('聚合根仍包含内部对象，请先在“维护聚合边界”中调整聚合根', 'info');
        return;
      }
      dispatch({ type: 'delete-object', id });
    }
    if (context === 'behavior') dispatch({ type: 'delete-behavior', id });
    if (context === 'rule') dispatch({ type: 'delete-rule', id });
    if (context === 'collaboration') dispatch({ type: 'delete-collab', id });
    notify(`已删除「${name}」`, 'info');
  };

  return (
    <div className="flex w-[380px] shrink-0 flex-col border-l border-line bg-white">
      <div className="shrink-0 border-b border-line px-4 pb-2.5 pt-3.5">
        <div className="flex items-start gap-2.5">
          <span
            className={cx(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
              entityAccent(context, typeKey),
            )}
          >
            {entityIcon(context, typeKey)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-[14.5px] font-semibold leading-5 text-ink">{name}</h2>
              <TypeTag className={typeClass}>{typeLabel}</TypeTag>
            </div>
            <DetailHeaderMeta context={context} typeKey={typeKey} meta={meta} />
          </div>
          <StatusBadge status={status} className="mt-0.5 shrink-0" />
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <div className="flex flex-1 items-center gap-1.5">{headerActions}</div>
          <span className="font-mono text-[10px] text-faint">
            {context === 'structure' ? 'OBJ' : context === 'behavior' ? 'BH' : context === 'rule' ? 'RL' : 'CL'}-
            {id.split('-').slice(-1)[0].toUpperCase().padStart(3, '0')}
          </span>
          <Popover
            align="right"
            width={196}
            trigger={
              <button
                className="flex h-7 w-7 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink"
                aria-label="更多操作"
              >
                <MoreHorizontal size={15} />
              </button>
            }
          >
            {(close) => (
              <div>
                <button
                  onClick={() => {
                    close();
                    setRelationOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
                >
                  <Network size={13} className="text-sub" /> 查看关系视图
                </button>
                {menuExtra?.(close)}
                <div className="my-1 h-px bg-line-soft" />
                <button
                  onClick={() => {
                    close();
                    setConfirmOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-danger hover:bg-danger-soft"
                >
                  <Trash2 size={13} /> 删除
                </button>
              </div>
            )}
          </Popover>
        </div>
      </div>

      <div className="flex shrink-0 items-center border-b border-line px-2">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => onTab(item.key)}
            className={cx(
              'relative flex-1 py-2.5 text-center text-[12px] transition-colors',
              tab === item.key ? 'font-medium text-brand' : 'text-sub hover:text-ink',
            )}
          >
            {item.label}
            {tab === item.key && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded bg-brand" />}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

      <RelationViewModal
        open={relationOpen}
        onClose={() => setRelationOpen(false)}
        name={name}
        meta={`${typeLabel} · ${meta}`}
        relations={relations}
        onJump={(ctx, targetId) => {
          dispatch({ type: 'switch-context', context: ctx });
          dispatch({ type: 'select', context: ctx, id: targetId });
        }}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={del}
        title={`删除${typeLabel}`}
        desc={
          <>
            确定删除 <span className="font-medium text-ink">{name}</span> 吗？该操作仅影响当前会话中的设计数据，无法撤销。
          </>
        }
      />
    </div>
  );
}

export function EditActions({
  editing,
  onEdit,
  onSave,
  onCancel,
}: {
  editing: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  if (!editing) {
    return (
      <Button size="xs" variant="secondary" onClick={onEdit}>
        <Pencil size={12} /> 编辑属性
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <Button size="xs" variant="primary" onClick={onSave}>
        保存
      </Button>
      <Button size="xs" onClick={onCancel}>
        <X size={12} /> 取消
      </Button>
      <span className="text-[10.5px] text-faint">编辑中</span>
    </div>
  );
}

export function ObjectSummaryRow({ objectId }: { objectId: string }) {
  const { state, dispatch } = useApp();
  const object = state.objects.find((o) => o.id === objectId);
  if (!object) return <span className="text-faint">未归属聚合</span>;
  return (
    <button
      className="inline-flex items-center gap-1 text-brand hover:underline"
      onClick={() => {
        dispatch({ type: 'switch-context', context: 'structure' });
        dispatch({ type: 'select', context: 'structure', id: object.id });
      }}
    >
      {object.name}
      <ArrowUpRight size={11} />
    </button>
  );
}

export function RelationsTab({
  context,
  id,
  assetRefs,
  name,
}: {
  context: ContextKey;
  id: string;
  assetRefs: string[];
  name: string;
}) {
  const { state, dispatch, notify } = useApp();
  const [viewOpen, setViewOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const relations = useMemo(() => buildRelations(state, context, id), [state, context, id]);
  const grouped = useMemo(() => {
    const map = new Map<string, typeof relations>();
    relations.forEach((rel) => {
      const list = map.get(rel.group) ?? [];
      list.push(rel);
      map.set(rel.group, list);
    });
    return Array.from(map.entries());
  }, [relations]);

  return (
    <>
      <Section
        title="关系概览"
        action={
          <Button size="xs" variant="soft" onClick={() => setViewOpen(true)}>
            <Network size={12} /> 关系视图
          </Button>
        }
      >
        {grouped.length === 0 ? (
          <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11.5px] text-faint">
            暂无关联关系
          </div>
        ) : (
          <div className="space-y-2">
            {grouped.map(([group, list]) => (
              <div key={group}>
                <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                  {group}关系
                  <span className="font-normal">· {list.length}</span>
                </div>
                <div className="space-y-0.5">
                  {list.map((rel) => (
                    <div key={rel.key} className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-[#F8FAFC]">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#F1F5F9] text-[9px] text-sub">
                        {rel.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] text-ink">{rel.name}</span>
                        <span className="block truncate text-[10px] text-faint">
                          {rel.relation} · {rel.meta}
                        </span>
                      </span>
                      {rel.context && rel.targetId ? (
                        <button
                          className="text-faint hover:text-brand"
                          onClick={() => {
                            dispatch({ type: 'switch-context', context: rel.context as ContextKey });
                            dispatch({ type: 'select', context: rel.context as ContextKey, id: rel.targetId as string });
                          }}
                          aria-label="定位"
                        >
                          <ArrowUpRight size={12} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="引用资产"
        action={
          <Button size="xs" variant="ghost" onClick={() => setPickerOpen(true)}>
            <Plus size={12} /> 引用
          </Button>
        }
        description="引用不会复制资产定义；同一资产可被多个设计对象引用。"
      >
        <AssetRefList
          refs={assetRefs}
          onRemove={(assetId) => {
            dispatch({
              type: 'set-refs',
              target: assetTargetMap[context],
              id,
              refs: assetRefs.filter((ref) => ref !== assetId),
            });
            notify('已移除资产引用', 'info');
          }}
        />
        <div className="mt-2 flex items-center justify-between rounded-md bg-[#FAFBFD] px-2.5 py-1.5 text-[10.5px] text-faint">
          <span>共 {assetRefs.length} 项引用资产</span>
          <span>来源：领域资产库</span>
        </div>
      </Section>

      <AssetPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="引用领域资产"
        selected={assetRefs}
        onConfirm={(ids) => {
          dispatch({ type: 'set-refs', target: assetTargetMap[context], id, refs: ids });
          notify(`资产引用已更新（${ids.length} 项）`);
        }}
      />

      <RelationViewModal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        name={name}
        meta="关联关系"
        relations={relations}
        onJump={(ctx, targetId) => {
          dispatch({ type: 'switch-context', context: ctx });
          dispatch({ type: 'select', context: ctx, id: targetId });
        }}
      />
    </>
  );
}

export function AggregateMembers({ aggregateId }: { aggregateId: string }) {
  const { state, dispatch } = useApp();
  const aggregate = state.aggregates.find((a) => a.id === aggregateId);
  if (!aggregate) return null;
  return (
    <div className="space-y-1">
      {aggregate.memberIds.map((memberId) => {
        const member = state.objects.find((o) => o.id === memberId);
        if (!member) return null;
        const isRoot = aggregate.rootId === member.id;
        return (
          <button
            key={memberId}
            onClick={() => {
              dispatch({ type: 'switch-context', context: 'structure' });
              dispatch({ type: 'select', context: 'structure', id: memberId });
            }}
            className={cx(
              'flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors',
              isRoot ? 'border-brand/25 bg-brand-soft/40' : 'border-line bg-white hover:bg-[#F8FAFC]',
            )}
          >
            <span className={cx('flex h-5 w-5 items-center justify-center rounded border', OBJECT_KIND_META[member.kind].className)}>
              {entityIcon('structure', member.kind)}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{member.name}</span>
            {isRoot && (
              <span className="rounded bg-white px-1 py-px text-[10px] text-brand">聚合根</span>
            )}
            <span className="text-[10px] text-faint">{OBJECT_KIND_META[member.kind].label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function BehaviorLink({ behaviorId }: { behaviorId: string }) {
  const { state, dispatch } = useApp();
  const behavior = state.behaviors.find((b) => b.id === behaviorId);
  if (!behavior) return null;
  return (
    <button
      onClick={() => {
        dispatch({ type: 'switch-context', context: 'behavior' });
        dispatch({ type: 'select', context: 'behavior', id: behavior.id });
      }}
      className="inline-flex items-center gap-1 rounded border border-line bg-white px-1.5 py-0.5 text-[11px] text-ink hover:border-brand/30 hover:text-brand"
    >
      {behavior.name}
      <ArrowUpRight size={10} />
    </button>
  );
}

export function DetailPanel() {
  const { state } = useApp();
  const item = selectedItem(state);
  const aggregate = state.selectedAggregateId
    ? state.aggregates.find((a) => a.id === state.selectedAggregateId)
    : null;

  if (state.context === 'structure' && aggregate) {
    return <AggregateDetail key={aggregate.id} aggregateId={aggregate.id} />;
  }

  if (!item) {
    return (
      <aside className="flex w-[380px] shrink-0 flex-col border-l border-line bg-white">
        <EmptyState
          title="未选择设计对象"
          desc="在中间清单中选择一条记录，右侧将展示对应的属性、结构与关联关系。"
          icon={<Layers size={16} />}
        />
      </aside>
    );
  }

  const key = `${state.context}-${item.id}`;
  if (state.context === 'structure') return <ObjectDetail key={key} item={item} />;
  if (state.context === 'behavior') return <BehaviorDetail key={key} item={item} />;
  if (state.context === 'rule') return <RuleDetail key={key} item={item} />;
  return <CollabDetail key={key} item={item} />;
}

export function EntityRefSummary({ name }: { name: string }) {
  const { state, dispatch } = useApp();
  const rules = state.rules.filter((r) => r.target === name);
  const apis = state.collabs.filter((c) => c.target === name);
  const behaviors = state.behaviors.filter((b) => b.owner === name);
  return (
    <div className="space-y-1.5">
      {rules.map((rule) => (
        <button
          key={rule.id}
          onClick={() => {
            dispatch({ type: 'switch-context', context: 'rule' });
            dispatch({ type: 'select', context: 'rule', id: rule.id });
          }}
          className="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]"
        >
          <span className="text-[10px] text-faint">规则</span>
          <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{rule.name}</span>
          <ArrowUpRight size={11} className="text-faint" />
        </button>
      ))}
      {behaviors.map((behavior) => (
        <BehaviorLink key={behavior.id} behaviorId={behavior.id} />
      ))}
      {apis.map((api) => (
        <button
          key={api.id}
          onClick={() => {
            dispatch({ type: 'switch-context', context: 'collaboration' });
            dispatch({ type: 'select', context: 'collaboration', id: api.id });
          }}
          className="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]"
        >
          <span className="text-[10px] text-faint">协作</span>
          <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{api.name}</span>
          <ArrowUpRight size={11} className="text-faint" />
        </button>
      ))}
      {rules.length + behaviors.length + apis.length === 0 && (
        <div className="rounded-md border border-dashed border-line px-2.5 py-2 text-[11px] text-faint">
          暂无关联规则、行为或 API
        </div>
      )}
    </div>
  );
}
