import { useMemo, useState } from 'react';
import { ArrowUpRight, Box, Boxes, Gem, Layers, Link2, Network, Wrench, X } from 'lucide-react';
import { useApp } from '../store';
import type { RelationEdge } from '../selectors';
import { BEHAVIOR_TYPE_META, COLLAB_TYPE_META, OBJECT_KIND_META, RULE_TYPE_META } from '../types';
import { AggregateMembers, BehaviorLink } from './DetailPanel';
import { AggregateEditModal } from './overlays';
import { AssetPicker, AssetRefList } from './AssetLibrary';
import { RelationViewModal } from './RelationView';
import { Button, InfoRow, Section, StatusBadge, TypeTag, cx } from './ui';

type AggregateTab = 'basic' | 'structure' | 'relations';

export function AggregateDetail({ aggregateId, onClose }: { aggregateId: string; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState<AggregateTab>('basic');
  const [editOpen, setEditOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [relationOpen, setRelationOpen] = useState(false);

  const aggregate = state.aggregates.find((a) => a.id === aggregateId);

  const members = aggregate
    ? aggregate.memberIds
        .map((id) => state.objects.find((o) => o.id === id))
        .filter((o): o is NonNullable<typeof o> => Boolean(o))
    : [];
  const root = aggregate ? state.objects.find((o) => o.id === aggregate.rootId) : null;
  const entities = members.filter((m) => m.kind === 'entity');
  const valueObjects = members.filter((m) => m.kind === 'valueObject');
  const modelRefs = aggregate
    ? aggregate.assetRefs.filter((id) => state.library.find((asset) => asset.id === id)?.type === 'model')
    : [];
  const aggregateBehaviors = aggregate
    ? state.behaviors.filter((b) => aggregate.behaviors.includes(b.id) || b.owner === root?.name)
    : [];

  const status = members.every((m) => m.status === 'designed')
    ? ('designed' as const)
    : members.some((m) => m.status === 'designed' || m.status === 'designing')
      ? ('designing' as const)
      : ('pending' as const);

  const relations = useMemo<RelationEdge[]>(() => {
    if (!aggregate) return [];
    const edges: RelationEdge[] = [];
    if (root) {
      edges.push({
        key: `root-${root.id}`,
        name: root.name,
        meta: OBJECT_KIND_META[root.kind].label,
        relation: '聚合根',
        group: '结构',
        context: 'structure',
        targetId: root.id,
      });
    }
    members
      .filter((m) => m.id !== aggregate.rootId)
      .forEach((m) =>
        edges.push({
          key: `member-${m.id}`,
          name: m.name,
          meta: OBJECT_KIND_META[m.kind].label,
          relation: '内部对象',
          group: '结构',
          context: 'structure',
          targetId: m.id,
        }),
      );
    aggregateBehaviors.forEach((b) =>
      edges.push({
        key: `bh-${b.id}`,
        name: b.name,
        meta: BEHAVIOR_TYPE_META[b.type].label,
        relation: '聚合行为',
        group: '行为',
        context: 'behavior',
        targetId: b.id,
      }),
    );
    state.rules
      .filter((r) => members.some((m) => m.name === r.target))
      .forEach((r) =>
        edges.push({
          key: `rl-${r.id}`,
          name: r.name,
          meta: RULE_TYPE_META[r.type].label,
          relation: '规则约束',
          group: '规则',
          context: 'rule',
          targetId: r.id,
        }),
      );
    state.collabs
      .filter((c) => members.some((m) => m.name === c.target))
      .forEach((c) =>
        edges.push({
          key: `cl-${c.id}`,
          name: c.name,
          meta: COLLAB_TYPE_META[c.type].label,
          relation: '协作资产',
          group: '协作',
          context: 'collaboration',
          targetId: c.id,
        }),
      );
    aggregate.assetRefs.forEach((assetId) => {
      const asset = state.library.find((a) => a.id === assetId);
      if (asset) {
        edges.push({
          key: `asset-${assetId}`,
          name: asset.name,
          meta: asset.code,
          relation: '引用资产',
          group: '资产',
        });
      }
    });
    return edges;
  }, [aggregate, members, root, aggregateBehaviors, state.rules, state.collabs, state.library]);

  const grouped = useMemo(() => {
    const map = new Map<string, RelationEdge[]>();
    relations.forEach((rel) => {
      const list = map.get(rel.group) ?? [];
      list.push(rel);
      map.set(rel.group, list);
    });
    return Array.from(map.entries());
  }, [relations]);

  if (!aggregate) return null;

  const tabs: { key: AggregateTab; label: string }[] = [
    { key: 'basic', label: '基本信息' },
    { key: 'structure', label: '结构内容' },
    { key: 'relations', label: '关联关系' },
  ];

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      <div className="shrink-0 border-b border-line px-6 pb-3 pt-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]">
            <Layers size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold leading-6 text-ink">{aggregate.name}</h2>
              <TypeTag className="border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]">聚合</TypeTag>
              <StatusBadge status={status} />
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-sub">
              <Boxes size={12} className="text-[#4F46E5]" />
              聚合根：{root?.name ?? '未指定'} · {members.length} 个内部对象 · 一致性边界
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink"
            aria-label="关闭详情"
          >
            <X size={17} />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Button size="xs" variant="secondary" onClick={() => setEditOpen(true)}>
            <Wrench size={12} /> 维护聚合边界
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setRelationOpen(true)}>
            <Network size={12} /> 关系视图
          </Button>
          <span className="flex-1" />
          <span className="font-mono text-[10.5px] text-faint">{aggregate.id.toUpperCase()}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 border-b border-line px-4">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={cx(
              'relative px-4 py-2.5 text-[12.5px] transition-colors',
              tab === item.key ? 'font-medium text-brand' : 'text-sub hover:text-ink',
            )}
          >
            {item.label}
            {tab === item.key && <span className="absolute inset-x-3 -bottom-px h-[2px] rounded bg-brand" />}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-[#FCFDFE]">
        {tab === 'basic' && (
          <div className="grid grid-cols-1 xl:grid-cols-2">
            <Section title="基本信息">
              <InfoRow label="聚合名称">{aggregate.name}</InfoRow>
              <InfoRow label="聚合根">
                <button
                  className="inline-flex items-center gap-1 text-brand hover:underline"
                  onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: aggregate.rootId })}
                >
                  {root?.name ?? '未指定'}
                  <ArrowUpRight size={11} />
                </button>
              </InfoRow>
              <InfoRow label="内部对象">
                <span className="text-sub">
                  {members.length} 个 · 实体 {entities.length} · 值对象 {valueObjects.length}
                </span>
              </InfoRow>
              <InfoRow label="设计状态">
                <StatusBadge status={status} />
              </InfoRow>
              <InfoRow label="更新时间">{aggregate.updatedAt}</InfoRow>
              <InfoRow label="聚合说明">
                <span className="text-sub">{aggregate.description}</span>
              </InfoRow>
            </Section>

            <Section title="一致性边界" description="聚合内部强一致，跨聚合通过事件或领域服务最终一致。">
              <div className="rounded-md border border-line bg-[#FAFBFD] px-3 py-2.5 text-[12px] leading-relaxed text-sub">
                {aggregate.consistency}
              </div>
              <div className="mt-3">
                <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">聚合边界</div>
                <AggregateMembers aggregateId={aggregate.id} />
              </div>
            </Section>

            <Section title="聚合行为" className="xl:col-span-2">
              <div className="flex flex-wrap gap-1.5">
                {aggregateBehaviors.length === 0 && <span className="text-[11.5px] text-faint">暂无聚合行为</span>}
                {aggregateBehaviors.map((b) => (
                  <BehaviorLink key={b.id} behaviorId={b.id} />
                ))}
              </div>
            </Section>
          </div>
        )}

        {tab === 'structure' && (
          <>
            <div className="grid grid-cols-1 xl:grid-cols-2">
              <Section
                title="内部实体"
                action={<span className="text-[10.5px] text-faint">{entities.length} 个</span>}
                description="实体具有唯一标识，仅在聚合内部被聚合根访问。"
              >
                <div className="space-y-1">
                  {entities.map((entity) => (
                    <button
                      key={entity.id}
                      onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: entity.id })}
                      className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded border border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]">
                        <Box size={11} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{entity.name}</span>
                      <span className="text-[10px] text-faint">{entity.fields.length} 个字段</span>
                      <ArrowUpRight size={11} className="text-faint" />
                    </button>
                  ))}
                  {entities.length === 0 && <div className="text-[11.5px] text-faint">暂无内部实体</div>}
                </div>
              </Section>

              <Section
                title="内部值对象"
                className="border-t border-line-soft xl:border-l xl:border-t-0"
                action={<span className="text-[10.5px] text-faint">{valueObjects.length} 个</span>}
                description="值对象无唯一标识，按值整体替换。"
              >
                <div className="space-y-1">
                  {valueObjects.map((vo) => (
                    <button
                      key={vo.id}
                      onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: vo.id })}
                      className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded border border-[#DDD6FE] bg-[#F5F3FF] text-[#7C3AED]">
                        <Gem size={11} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{vo.name}</span>
                      <span className="text-[10px] text-faint">{vo.fields.length} 个字段</span>
                      <ArrowUpRight size={11} className="text-faint" />
                    </button>
                  ))}
                  {valueObjects.length === 0 && <div className="text-[11.5px] text-faint">暂无内部值对象</div>}
                </div>
              </Section>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2">
              <Section
                title="引用模型"
                action={
                  <Button size="xs" variant="ghost" onClick={() => setPickerOpen(true)}>
                    <Link2 size={11} /> 引用模型
                  </Button>
                }
                description="聚合可引用共享模型，模型更新同步到聚合定义。"
              >
                <AssetRefList
                  refs={modelRefs}
                  onRemove={(assetId) => {
                    dispatch({
                      type: 'set-refs',
                      target: 'aggregate',
                      id: aggregate.id,
                      refs: aggregate.assetRefs.filter((ref) => ref !== assetId),
                    });
                    notify('已移除模型引用', 'info');
                  }}
                />
              </Section>

              <Section
                title="聚合行为清单"
                className="border-t border-line-soft xl:border-l xl:border-t-0"
                action={<span className="text-[10.5px] text-faint">{aggregateBehaviors.length} 个</span>}
              >
                <div className="space-y-1">
                  {aggregateBehaviors.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => dispatch({ type: 'open-detail', context: 'behavior', id: b.id })}
                      className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]"
                    >
                      <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{b.name}</span>
                      <TypeTag className={BEHAVIOR_TYPE_META[b.type].className}>
                        {BEHAVIOR_TYPE_META[b.type].label}
                      </TypeTag>
                      <StatusBadge status={b.status} />
                    </button>
                  ))}
                  {aggregateBehaviors.length === 0 && <div className="text-[11.5px] text-faint">暂无聚合行为</div>}
                </div>
              </Section>
            </div>
          </>
        )}

        {tab === 'relations' && (
          <>
            <Section
              title="关系概览"
              action={
                <Button size="xs" variant="soft" onClick={() => setRelationOpen(true)}>
                  <Network size={12} /> 关系视图
                </Button>
              }
            >
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {grouped.map(([group, list]) => (
                  <div key={group} className="rounded-lg border border-line bg-white p-2.5">
                    <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                      {group}关系 · {list.length}
                    </div>
                    <div className="space-y-0.5">
                      {list.map((rel) => (
                        <div key={rel.key} className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-[#F8FAFC]">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] text-ink">{rel.name}</span>
                            <span className="block truncate text-[10px] text-faint">
                              {rel.relation} · {rel.meta}
                            </span>
                          </span>
                          {rel.context && rel.targetId && (
                            <button
                              className="text-faint hover:text-brand"
                              onClick={() =>
                                dispatch({
                                  type: 'open-detail',
                                  context: rel.context!,
                                  id: rel.targetId!,
                                })
                              }
                              aria-label="定位"
                            >
                              <ArrowUpRight size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {grouped.length === 0 && (
                  <div className="rounded-md border border-dashed border-line px-2.5 py-2 text-[11px] text-faint">
                    暂无关联关系
                  </div>
                )}
              </div>
            </Section>

            <Section title="引用资产">
              <AssetRefList
                refs={aggregate.assetRefs}
                onRemove={(assetId) =>
                  dispatch({
                    type: 'set-refs',
                    target: 'aggregate',
                    id: aggregate.id,
                    refs: aggregate.assetRefs.filter((ref) => ref !== assetId),
                  })
                }
              />
            </Section>
          </>
        )}
      </div>

      <AggregateEditModal open={editOpen} onClose={() => setEditOpen(false)} aggregateId={aggregate.id} />

      <AssetPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="引用模型"
        types={['model']}
        selected={modelRefs}
        onConfirm={(ids) => {
          const otherRefs = aggregate.assetRefs.filter((id) => !modelRefs.includes(id));
          dispatch({ type: 'set-refs', target: 'aggregate', id: aggregate.id, refs: [...otherRefs, ...ids] });
          notify(`模型引用已更新（${ids.length} 项）`);
        }}
      />

      <RelationViewModal
        open={relationOpen}
        onClose={() => setRelationOpen(false)}
        name={aggregate.name}
        meta={`聚合 · ${members.length} 个内部对象`}
        relations={relations}
        onJump={(ctx, id) => dispatch({ type: 'open-detail', context: ctx, id })}
      />
    </div>
  );
}
