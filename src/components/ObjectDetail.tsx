import { useState } from 'react';
import { ArrowUpRight, Boxes, Link2, Wrench } from 'lucide-react';
import { useApp } from '../store';
import type { ListItem } from '../selectors';
import type { DomainObject, ObjectKind, Status } from '../types';
import { DATA_TYPES } from '../types';
import type { DetailTab } from './DetailPanel';
import {
  AggregateMembers,
  BehaviorLink,
  EditActions,
  EntityRefSummary,
  ObjectSummaryRow,
  PanelShell,
  RelationsTab,
  useEditRequest,
} from './DetailPanel';
import { AggregateEditModal } from './overlays';
import { AssetPicker, AssetRefList } from './AssetLibrary';
import { PropertyTable } from './PropertyTable';
import { Button, InfoRow, Section, Select, StatusBadge, TextArea, TextInput, cx } from './ui';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function ObjectDetail({ item, onClose }: { item: ListItem; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const object = state.objects.find((o) => o.id === item.id);
  const [tab, setTab] = useState<DetailTab>('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<DomainObject | null>(null);
  const [aggregateOpen, setAggregateOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);

  const startEdit = () => {
    if (!object) return;
    setDraft(structuredClone(object));
    setEditing(true);
  };

  useEditRequest('structure', item.id, startEdit);

  if (!object) return null;

  const aggregate = state.aggregates.find((a) => a.id === object.aggregateId);
  const isRoot = aggregate?.rootId === object.id;
  const view = editing && draft ? draft : object;
  const modelRefs = object.assetRefs.filter((id) => state.library.find((a) => a.id === id)?.type === 'model');
  const usage = state.objects.filter(
    (o) =>
      o.id !== object.id &&
      (o.fields.some((field) => field.dataType === object.name) ||
        (object.aggregateId && o.aggregateId === object.aggregateId)),
  );

  const patch = (next: Partial<DomainObject>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));

  const save = () => {
    if (!draft) return;
    dispatch({ type: 'update-object', object: { ...draft, updatedAt: nowStamp() } });
    setEditing(false);
    setDraft(null);
    notify(`已保存「${draft.name}」的属性与结构`);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(null);
    notify('已取消编辑，未保存修改', 'info');
  };

  return (
    <PanelShell
      context="structure"
      id={object.id}
      name={view.name}
      meta={aggregate?.name ?? '未归属聚合'}
      typeKey={object.kind}
      typeLabel={item.typeLabel}
      typeClass={item.typeClass}
      status={view.status}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      headerActions={<EditActions editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel} />}
      menuExtra={(close) =>
        aggregate ? (
          <button
            onClick={() => {
              close();
              setAggregateOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
          >
            <Wrench size={13} className="text-sub" /> 维护聚合边界
          </button>
        ) : null
      }
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 xl:grid-cols-2">
          <Section title="基本信息">
            <div className="space-y-2.5">
              {editing ? (
                <>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">对象名称</label>
                    <TextInput value={view.name} onChange={(e) => patch({ name: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-sub">对象类型</label>
                      <Select
                        value={view.kind}
                        disabled={isRoot}
                        onChange={(e) => patch({ kind: e.target.value as ObjectKind })}
                      >
                        <option value="aggregateRoot">聚合根</option>
                        <option value="entity">实体</option>
                        <option value="valueObject">值对象</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-sub">设计状态</label>
                      <Select value={view.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                        <option value="designed">已设计</option>
                        <option value="designing">设计中</option>
                        <option value="pending">待设计</option>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">所属聚合</label>
                    <Select
                      value={view.aggregateId}
                      disabled={isRoot}
                      onChange={(e) => patch({ aggregateId: e.target.value })}
                    >
                      {state.aggregates.map((agg) => (
                        <option key={agg.id} value={agg.id}>
                          {agg.name}
                        </option>
                      ))}
                    </Select>
                    {isRoot && (
                      <p className="mt-1 text-[10.5px] text-faint">
                        聚合根通过「维护聚合边界」调整归属，不能直接迁移聚合。
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">对象说明</label>
                    <TextArea rows={3} value={view.description} onChange={(e) => patch({ description: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  <InfoRow label="对象名称">{object.name}</InfoRow>
                  <InfoRow label="对象类型">
                    <span className={cx('inline-flex rounded border px-1.5 py-px text-[11px]', item.typeClass)}>
                      {item.typeLabel}
                    </span>
                  </InfoRow>
                  <InfoRow label="所属聚合">
                    {aggregate ? (
                      <button
                        className="inline-flex items-center gap-1 text-brand hover:underline"
                        onClick={() => setAggregateOpen(true)}
                      >
                        {aggregate.name}
                        <ArrowUpRight size={11} />
                      </button>
                    ) : (
                      <span className="text-faint">未归属聚合</span>
                    )}
                  </InfoRow>
                  <InfoRow label="设计状态">
                    <StatusBadge status={object.status} />
                  </InfoRow>
                  <InfoRow label="创建时间">{object.createdAt}</InfoRow>
                  <InfoRow label="更新时间">{object.updatedAt}</InfoRow>
                  <InfoRow label="对象说明">
                    <span className="text-sub">{object.description}</span>
                  </InfoRow>
                </>
              )}
            </div>
          </Section>

          <div className="border-t border-line-soft xl:border-l xl:border-t-0">
            {aggregate ? (
              <Section
                title={isRoot ? '聚合边界' : '聚合归属'}
                action={
                  <Button size="xs" variant="ghost" onClick={() => setAggregateOpen(true)}>
                    <Wrench size={11} /> 维护
                  </Button>
                }
              >
                <div className="mb-2 flex items-center gap-1.5 text-[11.5px] text-sub">
                  <Boxes size={13} className="text-[#4F46E5]" />
                  <span className="font-medium text-ink">{aggregate.name}</span>
                  <span className="text-faint">· {aggregate.memberIds.length} 个对象</span>
                </div>
                <AggregateMembers aggregateId={aggregate.id} />
                <div className="mt-2 rounded-md border border-line bg-[#FAFBFD] px-2.5 py-2">
                  <div className="mb-0.5 text-[10.5px] font-medium uppercase tracking-wider text-faint">
                    一致性边界
                  </div>
                  <div className="text-[11.5px] leading-relaxed text-sub">{aggregate.consistency}</div>
                </div>
                {!isRoot && aggregate.rootId && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-sub">
                    <span className="text-faint">与聚合根的关系：</span>
                    <ObjectSummaryRow objectId={aggregate.rootId} />
                    <span className="text-faint">的内部{object.kind === 'entity' ? '实体' : '值对象'}</span>
                  </div>
                )}
              </Section>
            ) : (
              <Section title="聚合归属">
                <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11.5px] text-faint">
                  当前对象未归属任何聚合
                </div>
              </Section>
            )}

            {object.kind === 'valueObject' && (
              <Section title="值比较规则">
                {editing ? (
                  <TextArea
                    rows={4}
                    value={(view.valueRules ?? []).join('\n')}
                    onChange={(e) =>
                      patch({ valueRules: e.target.value.split('\n').filter((line) => line.trim().length > 0) })
                    }
                    placeholder="每行一条值比较规则"
                  />
                ) : (
                  <ul className="space-y-1">
                    {(object.valueRules ?? []).map((rule) => (
                      <li key={rule} className="flex gap-1.5 text-[11.5px] leading-relaxed text-sub">
                        <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[#7C3AED]" />
                        {rule}
                      </li>
                    ))}
                    {(object.valueRules ?? []).length === 0 && (
                      <li className="text-[11.5px] text-faint">暂未定义值比较规则</li>
                    )}
                  </ul>
                )}
              </Section>
            )}
          </div>

          <Section title="行为入口" className="xl:col-span-1" description="该对象承载的领域行为，点击可跳转行为建模。">
            <div className="flex flex-wrap gap-1.5">
              {object.behaviors.length === 0 && <span className="text-[11.5px] text-faint">暂无关联行为</span>}
              {object.behaviors.map((behaviorId) => (
                <BehaviorLink key={behaviorId} behaviorId={behaviorId} />
              ))}
            </div>
          </Section>

          <Section
            title="引用与约束摘要"
            className="border-t border-line-soft xl:col-span-1 xl:border-l"
          >
            <EntityRefSummary name={object.name} />
          </Section>
        </div>
      )}

      {tab === 'structure' && (
        <>
          <Section
            title="属性字段"
            action={<span className="text-[10.5px] text-faint">{view.fields.length} 个字段</span>}
            description="字段类型、必填与说明构成对象的结构定义。"
          >
            <PropertyTable
              rows={view.fields}
              editing={editing}
              onChange={(fields) => patch({ fields })}
              maxPreview={5}
              addLabel="添加属性"
            />
          </Section>

          <div className="grid grid-cols-1 xl:grid-cols-2">
            <Section
              title="引用模型"
              action={
                <Button size="xs" variant="ghost" onClick={() => setModelPickerOpen(true)}>
                  <Link2 size={11} /> 引用模型
                </Button>
              }
              description="引用共享内核或主数据模型，不复制字段定义。"
            >
              <AssetRefList
                refs={modelRefs}
                onRemove={(assetId) => {
                  dispatch({
                    type: 'set-refs',
                    target: 'object',
                    id: object.id,
                    refs: object.assetRefs.filter((ref) => ref !== assetId),
                  });
                  notify('已移除模型引用', 'info');
                }}
              />
            </Section>

            {aggregate ? (
              <Section
                title="聚合内部结构"
                className="border-t border-line-soft xl:border-l xl:border-t-0"
                action={
                  <Button size="xs" variant="ghost" onClick={() => setAggregateOpen(true)}>
                    <Wrench size={11} /> 维护
                  </Button>
                }
              >
                <AggregateMembers aggregateId={aggregate.id} />
                <div className="mt-2 text-[10.5px] leading-relaxed text-faint">
                  聚合根：{state.objects.find((o) => o.id === aggregate.rootId)?.name ?? '未指定'} ·
                  内部实体与值对象在同一事务边界内保持一致。
                </div>
              </Section>
            ) : (
              <Section title="聚合内部结构" className="border-t border-line-soft xl:border-l xl:border-t-0">
                <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11.5px] text-faint">
                  当前对象未归属聚合
                </div>
              </Section>
            )}
          </div>

          {object.kind === 'valueObject' && (
            <Section title="使用该值对象的对象" description="值对象被作为整体引用，修改时整体替换。">
              <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                {usage.map((o) => (
                  <div key={o.id} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{o.name}</span>
                    <span className="text-[10px] text-faint">
                      {o.aggregateId === object.aggregateId ? '同聚合内使用' : '跨聚合使用'}
                    </span>
                    <button
                      onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: o.id })}
                      className="text-faint hover:text-brand"
                      aria-label="查看对象"
                    >
                      <ArrowUpRight size={12} />
                    </button>
                  </div>
                ))}
                {usage.length === 0 && (
                  <div className="rounded-md border border-dashed border-line px-2.5 py-2 text-[11px] text-faint">
                    暂无对象使用该值对象
                  </div>
                )}
              </div>
            </Section>
          )}

          <Section title="字段类型说明">
            <div className="flex flex-wrap gap-1">
              {DATA_TYPES.map((type) => (
                <span
                  key={type}
                  className="rounded border border-line bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10.5px] text-sub"
                >
                  {type}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
              枚举类型字段需在说明中列出取值范围；值对象类型字段需在聚合边界内定义。
            </p>
          </Section>
        </>
      )}

      {tab === 'relations' && (
        <RelationsTab context="structure" id={object.id} assetRefs={object.assetRefs} name={object.name} />
      )}

      <AggregateEditModal
        open={aggregateOpen && Boolean(aggregate)}
        onClose={() => setAggregateOpen(false)}
        aggregateId={object.aggregateId}
      />

      <AssetPicker
        open={modelPickerOpen}
        onClose={() => setModelPickerOpen(false)}
        title="引用模型"
        types={['model']}
        selected={modelRefs}
        onConfirm={(ids) => {
          const otherRefs = object.assetRefs.filter((id) => !modelRefs.includes(id));
          dispatch({ type: 'set-refs', target: 'object', id: object.id, refs: [...otherRefs, ...ids] });
          notify(`模型引用已更新（${ids.length} 项）`);
        }}
      />
    </PanelShell>
  );
}
