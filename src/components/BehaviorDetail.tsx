import { useState } from 'react';
import { Cog, Radio, Zap } from 'lucide-react';
import { useApp } from '../store';
import type { ListItem } from '../selectors';
import type { BehaviorType, DomainBehavior, Param, Status } from '../types';
import { BEHAVIOR_TYPE_META } from '../types';
import type { DetailTab } from './DetailPanel';
import { EditActions, ObjectSummaryRow, PanelShell, RelationsTab, useEditRequest } from './DetailPanel';
import { PropertyTable, type PropertyRow } from './PropertyTable';
import { InfoRow, Section, Select, StatusBadge, TextArea, TextInput, TypeTag } from './ui';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const toRows = (params: Param[]): PropertyRow[] =>
  params.map((p) => ({ id: p.id, name: p.name, dataType: p.type, required: p.required, description: p.description }));

const fromRows = (rows: PropertyRow[]): Param[] =>
  rows.map((r) => ({ id: r.id, name: r.name, type: r.dataType, required: r.required, description: r.description }));

const serviceOptions = ['库存预占服务', '支付服务', '物流服务'];

export function BehaviorDetail({ item, onClose }: { item: ListItem; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const behavior = state.behaviors.find((b) => b.id === item.id);
  const [tab, setTab] = useState<DetailTab>('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<DomainBehavior | null>(null);

  const startEdit = () => {
    if (!behavior) return;
    setDraft(structuredClone(behavior));
    setEditing(true);
  };
  useEditRequest('behavior', item.id, startEdit);
  if (!behavior) return null;

  const view = editing && draft ? draft : behavior;
  const ownerObject = state.objects.find((o) => o.name === behavior.owner);
  const patch = (next: Partial<DomainBehavior>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));

  const changeType = (type: BehaviorType) => {
    if (!draft) return;
    const nextOwner =
      type === 'service'
        ? serviceOptions.includes(draft.owner)
          ? draft.owner
          : serviceOptions[0]
        : state.objects.find((o) => o.name === draft.owner)?.name ?? state.objects[0]?.name ?? '';
    patch({ type, owner: nextOwner, ownerKind: type === 'service' ? 'service' : 'aggregate' });
  };

  const save = () => {
    if (!draft) return;
    dispatch({ type: 'update-behavior', behavior: { ...draft, updatedAt: nowStamp() } });
    setEditing(false);
    setDraft(null);
    notify(`已保存行为「${draft.name}」`);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(null);
    notify('已取消编辑，未保存修改', 'info');
  };

  return (
    <PanelShell
      context="behavior"
      id={behavior.id}
      name={view.name}
      meta={view.owner}
      typeKey={view.type}
      typeLabel={BEHAVIOR_TYPE_META[view.type].label}
      typeClass={BEHAVIOR_TYPE_META[view.type].className}
      status={view.status}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      headerActions={<EditActions editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel} />}
    >
      {tab === 'basic' && (
        <Section title="基本信息">
          {editing ? (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] text-sub">行为名称</label>
                <TextInput value={view.name} onChange={(e) => patch({ name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sub">行为类型</label>
                  <Select value={view.type} onChange={(e) => changeType(e.target.value as BehaviorType)}>
                    <option value="aggregate">聚合行为</option>
                    <option value="service">领域服务</option>
                    <option value="event">领域事件</option>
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
                <label className="mb-1 block text-[11.5px] text-sub">所属对象 / 服务</label>
                {view.type === 'service' ? (
                  <Select value={view.owner} onChange={(e) => patch({ owner: e.target.value })}>
                    {serviceOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Select value={view.owner} onChange={(e) => patch({ owner: e.target.value })}>
                    {state.objects.map((o) => (
                      <option key={o.id} value={o.name}>
                        {o.name}
                      </option>
                    ))}
                  </Select>
                )}
              </div>
              <div className="xl:col-span-2">
                <label className="mb-1 block text-[11.5px] text-sub">行为说明</label>
                <TextArea rows={2} value={view.description} onChange={(e) => patch({ description: e.target.value })} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-10 xl:grid-cols-2">
              <InfoRow label="行为名称">{behavior.name}</InfoRow>
              <InfoRow label="行为类型">
                <TypeTag className={BEHAVIOR_TYPE_META[behavior.type].className}>
                  {BEHAVIOR_TYPE_META[behavior.type].label}
                </TypeTag>
              </InfoRow>
              <InfoRow label={behavior.type === 'service' ? '所属服务' : '所属对象'}>
                <span className="inline-flex items-center gap-1">
                  {behavior.type === 'service' ? <Cog size={12} className="text-sub" /> : <Zap size={12} className="text-sub" />}
                  {behavior.owner}
                </span>
              </InfoRow>
              <InfoRow label="设计状态">
                <StatusBadge status={behavior.status} />
              </InfoRow>
              {ownerObject && (
                <InfoRow label="关联聚合">
                  <ObjectSummaryRow objectId={ownerObject.id} />
                </InfoRow>
              )}
              <InfoRow label="更新时间">{behavior.updatedAt}</InfoRow>
              <InfoRow label="状态变化">
                <span className="text-sub">{behavior.stateChange}</span>
              </InfoRow>
              <InfoRow label="行为说明">
                <span className="text-sub">{behavior.description}</span>
              </InfoRow>
            </div>
          )}
        </Section>
      )}

      {tab === 'structure' && (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2">
            <Section
              title="输入参数"
              action={<span className="text-[10.5px] text-faint">{view.inputs.length} 个参数</span>}
            >
              <PropertyTable
                rows={toRows(view.inputs)}
                editing={editing}
                onChange={(rows) => patch({ inputs: fromRows(rows) })}
                nameLabel="参数名称"
                addLabel="添加输入参数"
                maxPreview={4}
              />
            </Section>
            <Section
              title="输出结果"
              className="border-t border-line-soft xl:border-l xl:border-t-0"
              action={<span className="text-[10.5px] text-faint">{view.outputs.length} 个结果</span>}
            >
              <PropertyTable
                rows={toRows(view.outputs)}
                editing={editing}
                onChange={(rows) => patch({ outputs: fromRows(rows) })}
                nameLabel="结果名称"
                addLabel="添加输出结果"
                maxPreview={3}
              />
            </Section>
          </div>

          <Section title="状态变化">
            {editing ? (
              <TextInput value={view.stateChange} onChange={(e) => patch({ stateChange: e.target.value })} />
            ) : (
              <div className="inline-flex rounded-md border border-line bg-[#FAFBFD] px-2.5 py-2 font-mono text-[11.5px] text-ink">
                {behavior.stateChange}
              </div>
            )}
          </Section>

          <Section
            title="业务逻辑"
            action={
              behavior.type === 'event' ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] text-warn">
                  <Radio size={11} /> 领域事件
                </span>
              ) : null
            }
          >
            {editing ? (
              <TextArea
                rows={10}
                value={view.logic}
                onChange={(e) => patch({ logic: e.target.value })}
                className="font-mono text-[11.5px]"
              />
            ) : (
              <pre className="whitespace-pre-wrap rounded-md border border-line bg-[#FAFBFD] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-ink">
                {behavior.logic || '暂未定义业务逻辑'}
              </pre>
            )}
          </Section>

          <Section title="执行约束">
            <div className="grid grid-cols-1 gap-2 text-[11.5px] leading-relaxed text-sub xl:grid-cols-2">
              <div className="flex items-start gap-1.5 rounded-md border border-line px-2.5 py-2">
                <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                行为在聚合一致性边界内执行，跨聚合协作通过领域事件或领域服务完成。
              </div>
              <div className="flex items-start gap-1.5 rounded-md border border-line px-2.5 py-2">
                <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                状态变化需通过聚合根暴露的行为完成，禁止外部直接修改内部实体。
              </div>
            </div>
          </Section>
        </>
      )}

      {tab === 'relations' && (
        <RelationsTab context="behavior" id={behavior.id} assetRefs={behavior.assetRefs} name={behavior.name} />
      )}
    </PanelShell>
  );
}
