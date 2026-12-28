import { useState } from 'react';
import { ArrowRight, Clock, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store';
import type { ListItem } from '../selectors';
import type { CollabAsset, CollabType, FieldMapping, Param, Status } from '../types';
import { COLLAB_TYPE_META } from '../types';
import { uid } from '../data';
import type { DetailTab } from './DetailPanel';
import { EditActions, PanelShell, RelationsTab, useEditRequest } from './DetailPanel';
import { PropertyTable, type PropertyRow } from './PropertyTable';
import { Button, InfoRow, Section, Select, StatusBadge, TextArea, TextInput, TypeTag } from './ui';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const toRows = (params: Param[]): PropertyRow[] =>
  params.map((p) => ({ id: p.id, name: p.name, dataType: p.type, required: p.required, description: p.description }));

const fromRows = (rows: PropertyRow[]): Param[] =>
  rows.map((r) => ({ id: r.id, name: r.name, type: r.dataType, required: r.required, description: r.description }));

const contextOptions = ['订单上下文', '库存上下文', '支付上下文', '物流上下文'];

function MappingTable({
  mappings,
  editing,
  onChange,
}: {
  mappings: FieldMapping[];
  editing: boolean;
  onChange: (rows: FieldMapping[]) => void;
}) {
  const update = (id: string, patch: Partial<FieldMapping>) =>
    onChange(mappings.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  if (!editing) {
    return (
      <div className="overflow-hidden rounded-md border border-line">
        {mappings.map((row) => (
          <div key={row.id} className="flex items-center gap-2 border-b border-line-soft px-3 py-2 last:border-b-0">
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{row.source}</span>
            <ArrowRight size={11} className="shrink-0 text-faint" />
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{row.target}</span>
            <span className="w-[110px] shrink-0 truncate text-right text-[10.5px] text-faint">{row.note}</span>
          </div>
        ))}
        {mappings.length === 0 && <div className="px-2.5 py-3 text-center text-[11px] text-faint">暂无字段映射</div>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {mappings.map((row) => (
        <div key={row.id} className="rounded-md border border-line bg-[#FCFDFE] p-2">
          <div className="flex items-center gap-1.5">
            <TextInput
              value={row.source}
              onChange={(e) => update(row.id, { source: e.target.value })}
              className="h-7 flex-1 font-mono text-[11px]"
              placeholder="源字段"
            />
            <ArrowRight size={12} className="shrink-0 text-faint" />
            <TextInput
              value={row.target}
              onChange={(e) => update(row.id, { target: e.target.value })}
              className="h-7 flex-1 font-mono text-[11px]"
              placeholder="目标字段"
            />
            <button
              onClick={() => onChange(mappings.filter((m) => m.id !== row.id))}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-faint hover:bg-danger-soft hover:text-danger"
              aria-label="删除映射"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <TextInput
            value={row.note}
            onChange={(e) => update(row.id, { note: e.target.value })}
            className="mt-1.5 h-7 text-[11px]"
            placeholder="映射说明"
          />
        </div>
      ))}
      <Button size="xs" onClick={() => onChange([...mappings, { id: uid('m'), source: '', target: '', note: '' }])}>
        <Plus size={12} /> 添加字段映射
      </Button>
    </div>
  );
}

export function CollabDetail({ item, onClose }: { item: ListItem; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const collab = state.collabs.find((c) => c.id === item.id);
  const [tab, setTab] = useState<DetailTab>('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CollabAsset | null>(null);

  const startEdit = () => {
    if (!collab) return;
    setDraft(structuredClone(collab));
    setEditing(true);
  };
  useEditRequest('collaboration', item.id, startEdit);
  if (!collab) return null;

  const view = editing && draft ? draft : collab;
  const patch = (next: Partial<CollabAsset>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));

  const save = () => {
    if (!draft) return;
    dispatch({ type: 'update-collab', collab: { ...draft, updatedAt: nowStamp() } });
    setEditing(false);
    setDraft(null);
    notify(`已保存协作资产「${draft.name}」`);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(null);
    notify('已取消编辑，未保存修改', 'info');
  };

  const typeMeta = COLLAB_TYPE_META[view.type];

  return (
    <PanelShell
      context="collaboration"
      id={collab.id}
      name={view.name}
      meta={view.target}
      typeKey={view.type}
      typeLabel={typeMeta.label}
      typeClass={typeMeta.className}
      status={view.status}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      headerActions={<EditActions editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel} />}
    >
      {tab === 'basic' && (
        <Section title="基本信息">
          <div className="space-y-2.5">
            {editing ? (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sub">资产名称</label>
                  <TextInput value={view.name} onChange={(e) => patch({ name: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">资产类型</label>
                    <Select value={view.type} onChange={(e) => patch({ type: e.target.value as CollabType })}>
                      <option value="api">API</option>
                      <option value="contextRelation">上下文关系</option>
                      <option value="eventContract">事件契约</option>
                      <option value="dataMapping">数据映射</option>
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
                  <label className="mb-1 block text-[11.5px] text-sub">关联对象 / 上下文</label>
                  <Select value={view.target} onChange={(e) => patch({ target: e.target.value })}>
                    {state.objects.map((o) => (
                      <option key={o.id} value={o.name}>
                        {o.name}
                      </option>
                    ))}
                    {contextOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="xl:col-span-2">
                  <label className="mb-1 block text-[11.5px] text-sub">说明</label>
                  <TextArea rows={2} value={view.description} onChange={(e) => patch({ description: e.target.value })} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-10 xl:grid-cols-2">
                <InfoRow label="资产名称">{collab.name}</InfoRow>
                <InfoRow label="资产类型">
                  <TypeTag className={typeMeta.className}>{typeMeta.label}</TypeTag>
                </InfoRow>
                <InfoRow label="关联对象">{collab.target}</InfoRow>
                <InfoRow label="设计状态">
                  <StatusBadge status={collab.status} />
                </InfoRow>
                {collab.type === 'api' && (
                  <InfoRow label="请求地址">
                    <span className="inline-flex items-center gap-1.5 rounded border border-line bg-[#FAFBFD] px-1.5 py-0.5 font-mono text-[10.5px]">
                      <span className="font-semibold text-[#0F766E]">{collab.method}</span>
                      <span className="text-ink">{collab.path}</span>
                    </span>
                  </InfoRow>
                )}
                {collab.type === 'eventContract' && (
                  <InfoRow label="事件主题">
                    <span className="font-mono text-[10.5px]">{collab.topic}</span>
                  </InfoRow>
                )}
                <InfoRow label="更新时间">{collab.updatedAt}</InfoRow>
                <InfoRow label="说明">
                  <span className="text-sub">{collab.description}</span>
                </InfoRow>
              </div>
            )}
          </div>
        </Section>
      )}

      {tab === 'structure' && (
        <>
          {view.type === 'api' && (
            <div className="grid grid-cols-1 xl:grid-cols-2">
              <div>
                <Section title="接口定义">
                  {editing ? (
                    <div className="flex gap-2">
                      <Select
                        value={view.method ?? 'POST'}
                        onChange={(e) => patch({ method: e.target.value })}
                        className="w-[100px] shrink-0"
                      >
                        {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </Select>
                      <TextInput
                        value={view.path ?? ''}
                        onChange={(e) => patch({ path: e.target.value })}
                        className="flex-1 font-mono text-[11.5px]"
                        placeholder="/api/resource"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-md border border-line bg-[#FAFBFD] px-2.5 py-2 font-mono text-[11px]">
                      <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803D]">
                        {collab.method}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ink">{collab.path}</span>
                    </div>
                  )}
                </Section>

                <Section
                  title="请求参数"
                  action={<span className="text-[10.5px] text-faint">{(view.requestParams ?? []).length} 个参数</span>}
                >
                  <PropertyTable
                    rows={toRows(view.requestParams ?? [])}
                    editing={editing}
                    onChange={(rows) => patch({ requestParams: fromRows(rows) })}
                    nameLabel="参数名称"
                    addLabel="添加请求参数"
                    maxPreview={4}
                  />
                </Section>
              </div>

              <div className="border-t border-line-soft xl:border-l xl:border-t-0">
                <Section title="响应结构">
                  {editing ? (
                    <TextArea
                      rows={9}
                      value={view.responseSample ?? ''}
                      onChange={(e) => patch({ responseSample: e.target.value })}
                      className="font-mono text-[11px]"
                    />
                  ) : (
                    <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-line bg-[#0F172A] px-3 py-2.5 font-mono text-[10.5px] leading-relaxed text-[#E2E8F0]">
                      {collab.responseSample || '// 暂未定义响应结构'}
                    </pre>
                  )}
                </Section>

                <Section title="关联领域行为">
                  {editing ? (
                    <Select value={view.behaviorRef ?? ''} onChange={(e) => patch({ behaviorRef: e.target.value })}>
                      <option value="">未关联</option>
                      {state.behaviors.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <div className="text-[12px]">
                      {state.behaviors.find((b) => b.id === collab.behaviorRef)?.name ?? (
                        <span className="text-faint">未关联领域行为</span>
                      )}
                    </div>
                  )}
                  <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
                    API 作为领域行为的对外适配层，仅做协议转换与鉴权，不承载领域逻辑。
                  </p>
                </Section>
              </div>
            </div>
          )}

          {view.type === 'contextRelation' && (
            <div className="grid grid-cols-1 xl:grid-cols-2">
              <Section title="上下文协作">
                <div className="space-y-2">
                  {editing ? (
                    <>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-sub">上游上下文</label>
                        <TextInput value={view.upstream ?? ''} onChange={(e) => patch({ upstream: e.target.value })} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-sub">下游上下文</label>
                        <TextInput value={view.downstream ?? ''} onChange={(e) => patch({ downstream: e.target.value })} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-sub">协作模式</label>
                        <TextArea
                          rows={3}
                          value={view.collaborationMode ?? ''}
                          onChange={(e) => patch({ collaborationMode: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 rounded-md border border-line bg-[#FAFBFD] px-3 py-2.5 text-[11.5px]">
                        <span className="min-w-0 flex-1 truncate text-ink">{collab.upstream}</span>
                        <ArrowRight size={13} className="text-brand" />
                        <span className="min-w-0 flex-1 truncate text-ink">{collab.downstream}</span>
                      </div>
                      <InfoRow label="协作模式">
                        <span className="text-sub">{collab.collaborationMode}</span>
                      </InfoRow>
                    </>
                  )}
                </div>
              </Section>
              <Section title="治理约束" className="border-t border-line-soft xl:border-l xl:border-t-0">
                <div className="space-y-1.5 text-[11px] leading-relaxed text-sub">
                  <div>· 上下游上下文通过防腐层（ACL）隔离内部领域模型。</div>
                  <div>· 同步调用需定义超时、重试与降级策略。</div>
                  <div>· 跨上下文数据一致性采用最终一致，通过事件契约保障。</div>
                </div>
              </Section>
            </div>
          )}

          {view.type === 'eventContract' && (
            <div className="grid grid-cols-1 xl:grid-cols-2">
              <Section title="事件契约定义">
                <div className="space-y-2">
                  {editing ? (
                    <>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-sub">事件主题</label>
                        <TextInput
                          value={view.topic ?? ''}
                          onChange={(e) => patch({ topic: e.target.value })}
                          className="font-mono text-[11.5px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11.5px] text-sub">发布方</label>
                          <TextInput value={view.publisher ?? ''} onChange={(e) => patch({ publisher: e.target.value })} />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px] text-sub">订阅方</label>
                          <TextInput value={view.subscriber ?? ''} onChange={(e) => patch({ subscriber: e.target.value })} />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-sub">关联领域事件</label>
                        <Select value={view.behaviorRef ?? ''} onChange={(e) => patch({ behaviorRef: e.target.value })}>
                          <option value="">未关联</option>
                          {state.behaviors.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </>
                  ) : (
                    <>
                      <InfoRow label="事件主题">
                        <span className="rounded border border-line bg-[#FAFBFD] px-1.5 py-0.5 font-mono text-[10.5px]">
                          {collab.topic}
                        </span>
                      </InfoRow>
                      <InfoRow label="发布方">{collab.publisher}</InfoRow>
                      <InfoRow label="订阅方">{collab.subscriber}</InfoRow>
                      <InfoRow label="关联事件">
                        {state.behaviors.find((b) => b.id === collab.behaviorRef)?.name ?? (
                          <span className="text-faint">未关联</span>
                        )}
                      </InfoRow>
                    </>
                  )}
                </div>
              </Section>
              <Section title="事件载荷" className="border-t border-line-soft xl:border-l xl:border-t-0">
                {editing ? (
                  <TextArea
                    rows={10}
                    value={view.payloadSample ?? ''}
                    onChange={(e) => patch({ payloadSample: e.target.value })}
                    className="font-mono text-[11px]"
                  />
                ) : (
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-line bg-[#0F172A] px-3 py-2.5 font-mono text-[10.5px] leading-relaxed text-[#E2E8F0]">
                    {collab.payloadSample || '// 暂未定义载荷'}
                  </pre>
                )}
              </Section>
            </div>
          )}

          {view.type === 'dataMapping' && (
            <>
              <Section title="映射范围">
                {editing ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-sub">源系统</label>
                      <TextInput value={view.sourceSystem ?? ''} onChange={(e) => patch({ sourceSystem: e.target.value })} />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-sub">目标系统</label>
                      <TextInput value={view.targetSystem ?? ''} onChange={(e) => patch({ targetSystem: e.target.value })} />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-x-10 xl:grid-cols-2">
                    <InfoRow label="源系统">{collab.sourceSystem}</InfoRow>
                    <InfoRow label="目标系统">{collab.targetSystem}</InfoRow>
                  </div>
                )}
              </Section>
              <Section
                title="字段映射"
                action={<span className="text-[10.5px] text-faint">{(view.mappings ?? []).length} 条映射</span>}
                description="数据映射定义上下游上下文字段之间的转换关系。"
              >
                <MappingTable mappings={view.mappings ?? []} editing={editing} onChange={(mappings) => patch({ mappings })} />
              </Section>
            </>
          )}

          <Section title="治理说明">
            <div className="flex items-start gap-2 rounded-md border border-line bg-[#FAFBFD] px-2.5 py-2 text-[11px] leading-relaxed text-sub">
              <Clock size={12} className="mt-0.5 shrink-0 text-faint" />
              协作资产更新需同步通知上下游负责人，并在版本快照中记录变更。
            </div>
          </Section>
        </>
      )}

      {tab === 'relations' && (
        <RelationsTab context="collaboration" id={collab.id} assetRefs={collab.assetRefs} name={collab.name} />
      )}
    </PanelShell>
  );
}
