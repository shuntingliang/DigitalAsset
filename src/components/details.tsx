import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Boxes, Check, CircleAlert, Database, Layers, MoreHorizontal, Network, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import {
  aggregateName,
  contextAggregates,
  contextName,
  contextObjects,
  objectContextId,
  objectName,
  useApp,
} from '../store';
import type { Aggregate, Behavior, BoundedContext, BusinessRule, CollabAsset, ContextKey, DataMapping, DomainObject, EngineDesign, RuleMode } from '../types';
import { BEHAVIOR_TYPE_META, COLLAB_TYPE_META, CONTEXT_META, OBJECT_TYPE_META, RULE_MODE_META, RULE_TYPE_META } from '../types';
import { itemAccent, itemIcon } from './icons';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  InfoRow,
  Modal,
  PanelModal,
  Section,
  Segmented,
  Select,
  StatusBadge,
  Tag,
  TextArea,
  TextInput,
  cx,
} from './ui';
import { ConditionTable, DataMappingTable, EngineDesigner, ScriptPanel, TestRecordTable } from './panels';

type Tab = { key: string; label: string };

function DetailShell({
  context,
  typeKey,
  title,
  meta,
  tag,
  status,
  tabs,
  active,
  onTab,
  actions,
  menu,
  onClose,
  children,
}: {
  context: ContextKey;
  typeKey: string;
  title: string;
  meta: string;
  tag?: React.ReactNode;
  status: 'designed' | 'designing' | 'pending';
  tabs: Tab[];
  active: string;
  onTab: (key: string) => void;
  actions?: React.ReactNode;
  menu?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      <div className="shrink-0 border-b border-line px-5 pb-3 pt-4">
        <div className="flex items-start gap-3">
          <span className={cx('mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border', itemAccent(context, typeKey))}>
            {itemIcon(context, typeKey)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[17px] font-semibold leading-6 text-ink">{title}</h2>
              {tag}
              <StatusBadge status={status} />
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-sub">
              <span>{CONTEXT_META[context].title}</span>
              <span className="text-[#CBD5E1]">·</span>
              <span className="truncate">{meta}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {actions}
            {menu && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-sub hover:bg-[#F1F5F9] hover:text-ink"
                  aria-label="更多操作"
                >
                  <MoreHorizontal size={16} />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                    <div className="pop-in absolute right-0 top-8 z-40 w-[188px] rounded-lg border border-line bg-white p-1 shadow-[0_12px_32px_rgba(15,23,42,0.16)]">
                      <div onClick={() => setMenuOpen(false)}>{menu}</div>
                    </div>
                  </>
                )}
              </div>
            )}
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink"
              aria-label="关闭详情"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 border-b border-line px-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTab(tab.key)}
            className={cx(
              'relative px-3.5 py-2.5 text-[12.5px] transition-colors',
              active === tab.key ? 'font-medium text-brand' : 'text-sub hover:text-ink',
            )}
          >
            {tab.label}
            {active === tab.key && <span className="absolute inset-x-3 -bottom-px h-[2px] rounded bg-brand" />}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-[#FCFDFE] px-5 py-4">{children}</div>
    </div>
  );
}

function EditActions({ editing, onEdit, onSave, onCancel }: { editing: boolean; onEdit: () => void; onSave: () => void; onCancel: () => void }) {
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

export function AssetRefs({ refs, onChange }: { refs: string[]; onChange: (refs: string[]) => void }) {
  const { state } = useApp();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(refs);
  const assets = state.library.filter((asset) => refs.includes(asset.id));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {assets.map((asset) => (
        <span key={asset.id} className="inline-flex items-center gap-1 rounded border border-line bg-white px-1.5 py-0.5 text-[11px] text-ink">
          <Database size={11} className="text-sub" />
          {asset.name}
          <span className="font-mono text-[9.5px] text-faint">{asset.version}</span>
          <button onClick={() => onChange(refs.filter((id) => id !== asset.id))} className="text-faint hover:text-danger" aria-label="移除引用">
            <X size={10} />
          </button>
        </span>
      ))}
      <button
        onClick={() => {
          setDraft(refs);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded border border-dashed border-[#CBD5E1] px-1.5 py-0.5 text-[11px] text-brand hover:border-brand/40 hover:bg-brand-soft/50"
      >
        <Plus size={11} /> 引用资产
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="引用领域资产"
        desc="引用后修改源资产会同步到当前对象，不会复制资产定义。"
        width={560}
        footer={
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-faint">已选 {draft.length} 项</span>
            <div className="flex gap-2">
              <Button onClick={() => setOpen(false)}>取消</Button>
              <Button
                variant="primary"
                onClick={() => {
                  onChange(draft);
                  setOpen(false);
                }}
              >
                确认引用
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-1.5">
          {state.library.map((asset) => {
            const checked = draft.includes(asset.id);
            return (
              <button
                key={asset.id}
                onClick={() => setDraft((prev) => (checked ? prev.filter((id) => id !== asset.id) : [...prev, asset.id]))}
                className={cx('flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors', checked ? 'border-brand/30 bg-brand-soft/50' : 'border-line hover:bg-[#F8FAFC]')}
              >
                <span className={cx('flex h-4 w-4 shrink-0 items-center justify-center rounded border', checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white')}>
                  {checked && <Check size={10} strokeWidth={3.5} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] text-ink">{asset.name}</span>
                  <span className="block truncate text-[10.5px] text-faint">{asset.desc}</span>
                </span>
                <span className="font-mono text-[10px] text-faint">{asset.version}</span>
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

/* ---------------------------------- 对象 ---------------------------------- */

function ObjectDetail({ object, onClose }: { object: DomainObject; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(object);
  const [confirm, setConfirm] = useState(false);
  const aggregate = state.aggregates.find((a) => a.id === object.aggregateId);
  const contextId = objectContextId(state, object);
  const behaviors = state.behaviors.filter((b) => b.aggregateId === object.aggregateId);
  const rules = state.rules.filter((r) => r.target === object.name);
  const collabs = state.collabs.filter((c) => c.target === object.name);

  return (
    <DetailShell
      context="structure"
      typeKey={object.type}
      title={object.name}
      meta={`${contextName(state, contextId)} · ${aggregate?.name ?? '未归属聚合'}`}
      tag={<Tag className={OBJECT_TYPE_META[object.type].className}>{OBJECT_TYPE_META[object.type].label}</Tag>}
      status={object.status}
      tabs={[
        { key: 'basic', label: '基本信息' },
        { key: 'fields', label: '字段与规则' },
        { key: 'relations', label: '关联关系' },
      ]}
      active={tab}
      onTab={setTab}
      actions={
        <EditActions
          editing={editing}
          onEdit={() => {
            setDraft(object);
            setEditing(true);
          }}
          onSave={() => {
            dispatch({ type: 'update-object', object: draft });
            setEditing(false);
            notify('对象属性已保存');
          }}
          onCancel={() => setEditing(false)}
        />
      }
      menu={
        <div>
          <button onClick={() => setTab('relations')} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-ink hover:bg-[#F5F7FA]">
            <Network size={13} className="text-sub" /> 查看关联关系
          </button>
          <div className="my-1 h-px bg-line-soft" />
          <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-danger hover:bg-danger-soft">
            <Trash2 size={13} /> 删除对象
          </button>
        </div>
      }
      onClose={onClose}
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Section title="对象定义">
            {editing ? (
              <div className="space-y-2.5">
                <Field label="对象名称">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="对象说明">
                  <TextArea rows={3} value={draft.desc} onChange={(e) => setDraft({ ...draft, desc: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="设计状态">
                    <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as DomainObject['status'] })}>
                      <option value="designed">已设计</option>
                      <option value="designing">设计中</option>
                      <option value="pending">待设计</option>
                    </Select>
                  </Field>
                  <Field label="所属聚合">
                    <Select value={draft.aggregateId} onChange={(e) => setDraft({ ...draft, aggregateId: e.target.value })}>
                      {state.aggregates.map((agg) => (
                        <option key={agg.id} value={agg.id}>
                          {agg.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>
            ) : (
              <>
                <p className="text-[12px] leading-relaxed text-sub">{object.desc}</p>
                <div className="mt-2.5 grid grid-cols-1 gap-x-4 md:grid-cols-2">
                  <InfoRow label="所属上下文">
                    <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: contextId })}>
                      {contextName(state, contextId)}
                    </button>
                  </InfoRow>
                  <InfoRow label="所属聚合">
                    <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-aggregate', id: object.aggregateId })}>
                      {aggregate?.name ?? '未归属'}
                    </button>
                  </InfoRow>
                  <InfoRow label="对象类型">{OBJECT_TYPE_META[object.type].label}</InfoRow>
                  <InfoRow label="更新时间">{object.updatedAt}</InfoRow>
                </div>
              </>
            )}
          </Section>
          <Section title="引用的领域资产" desc="引用不复制定义，源资产变更会同步">
            <AssetRefs
              refs={object.assetRefs}
              onChange={(refs) => {
                dispatch({ type: 'set-refs', target: 'object', id: object.id, refs });
                notify('资产引用已更新');
              }}
            />
          </Section>
          <Section title="聚合边界" className="xl:col-span-2">
            {aggregate ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-md border border-line bg-[#FBFCFE] p-2.5">
                  <div className="text-[10.5px] text-faint">聚合根</div>
                  <div className="mt-1 text-[12px] font-medium text-ink">{objectName(state, aggregate.rootId)}</div>
                </div>
                <div className="rounded-md border border-line bg-[#FBFCFE] p-2.5">
                  <div className="text-[10.5px] text-faint">一致性边界</div>
                  <div className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-sub">{aggregate.consistency}</div>
                </div>
                <div className="rounded-md border border-line bg-[#FBFCFE] p-2.5">
                  <div className="text-[10.5px] text-faint">聚合成员</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {aggregate.memberIds.map((id) => (
                      <Tag key={id}>{objectName(state, id)}</Tag>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[11.5px] text-faint">尚未归属聚合</p>
            )}
          </Section>
        </div>
      )}

      {tab === 'fields' && (
        <div className="space-y-3">
          <Section title="字段定义" desc={`${object.fields.length} 个字段`}>
            <div className="overflow-hidden rounded-md border border-line">
              <table className="w-full border-collapse text-[11.5px]">
                <thead>
                  <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
                    <th className="px-2.5 py-1.5 font-medium">字段名</th>
                    <th className="px-2.5 py-1.5 font-medium">类型</th>
                    <th className="px-2.5 py-1.5 font-medium">必填</th>
                    <th className="px-2.5 py-1.5 font-medium">说明</th>
                  </tr>
                </thead>
                <tbody>
                  {object.fields.map((field) => (
                    <tr key={field.name} className="border-t border-line-soft">
                      <td className="px-2.5 py-1.5 font-mono text-ink">{field.name}</td>
                      <td className="px-2.5 py-1.5 font-mono text-sub">{field.type}</td>
                      <td className="px-2.5 py-1.5 text-sub">{field.required ? '是' : '否'}</td>
                      <td className="px-2.5 py-1.5 text-sub">{field.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
          {object.valueRules && object.valueRules.length > 0 && (
            <Section title="值对象规则">
              <ul className="space-y-1">
                {object.valueRules.map((rule) => (
                  <li key={rule} className="flex items-start gap-1.5 text-[12px] text-sub">
                    <Check size={12} className="mt-0.5 shrink-0 text-success" />
                    {rule}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="相关业务规则">
            {rules.length === 0 ? (
              <p className="text-[11.5px] text-faint">暂未关联业务规则</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                {rules.map((rule) => (
                  <button key={rule.id} onClick={() => dispatch({ type: 'open-detail', context: 'rule', id: rule.id })} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]">
                    <span className="text-[10px] text-faint">规则</span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{rule.name}</span>
                    <Tag className={RULE_TYPE_META[rule.type].className}>{RULE_TYPE_META[rule.type].label}</Tag>
                    <ArrowUpRight size={11} className="text-faint" />
                  </button>
                ))}
              </div>
            )}
          </Section>
        </div>
      )}

      {tab === 'relations' && (
        <div className="space-y-3">
          <Section title="所属上下文">
            <button onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: contextId })} className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]">
              <Boxes size={14} className="text-[#4338CA]" />
              <span className="flex-1 text-[12px] text-ink">{contextName(state, contextId)}</span>
              <ArrowUpRight size={12} className="text-faint" />
            </button>
          </Section>
          <Section title="所在聚合">
            <button onClick={() => dispatch({ type: 'open-aggregate', id: object.aggregateId })} className="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]">
              <Layers size={14} className="text-brand" />
              <span className="flex-1 text-[12px] text-ink">{aggregate?.name ?? '未归属聚合'}</span>
              <ArrowUpRight size={12} className="text-faint" />
            </button>
          </Section>
          <Section title="聚合动作">
            {behaviors.length === 0 ? (
              <p className="text-[11.5px] text-faint">该聚合暂无动作</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                {behaviors.map((behavior) => (
                  <button key={behavior.id} onClick={() => dispatch({ type: 'open-detail', context: 'behavior', id: behavior.id })} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]">
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{behavior.name}</span>
                    <Tag className={BEHAVIOR_TYPE_META[behavior.type].className}>{BEHAVIOR_TYPE_META[behavior.type].label}</Tag>
                  </button>
                ))}
              </div>
            )}
          </Section>
          <Section title="协作契约">
            {collabs.length === 0 ? (
              <p className="text-[11.5px] text-faint">暂无协作契约</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                {collabs.map((collab) => (
                  <button key={collab.id} onClick={() => dispatch({ type: 'open-detail', context: 'collaboration', id: collab.id })} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]">
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{collab.name}</span>
                    <Tag className={COLLAB_TYPE_META[collab.type].className}>{COLLAB_TYPE_META[collab.type].label}</Tag>
                  </button>
                ))}
              </div>
            )}
          </Section>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', context: 'structure', id: object.id });
          notify(`已删除「${object.name}」`, 'info');
        }}
        title="删除领域对象"
        desc={<>确定删除 <span className="font-medium text-ink">{object.name}</span> 吗？该对象将从聚合「{aggregate?.name ?? '未归属'}」中移除。</>}
      />
    </DetailShell>
  );
}

/* --------------------------------- 上下文 --------------------------------- */

function ContextDetail({ context, onClose }: { context: BoundedContext; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState('definition');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(context);
  const [confirm, setConfirm] = useState(false);
  const aggregates = contextAggregates(state, context.id);
  const objects = contextObjects(state, context.id);

  return (
    <DetailShell
      context="structure"
      typeKey="context"
      title={context.name}
      meta={`限界上下文 · ${context.code}`}
      tag={<Tag className="border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA]">限界上下文</Tag>}
      status={context.status}
      tabs={[
        { key: 'definition', label: '定义' },
        { key: 'list', label: '列表' },
        { key: 'aggregates', label: '关联的聚合' },
      ]}
      active={tab}
      onTab={setTab}
      actions={
        <EditActions
          editing={editing}
          onEdit={() => {
            setDraft(context);
            setEditing(true);
          }}
          onSave={() => {
            dispatch({ type: 'update-context', context: draft });
            setEditing(false);
            notify('上下文定义已保存');
          }}
          onCancel={() => setEditing(false)}
        />
      }
      menu={
        <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-danger hover:bg-danger-soft">
          <Trash2 size={13} /> 删除上下文
        </button>
      }
      onClose={onClose}
    >
      {tab === 'definition' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <Section title="上下文定义" desc="描述职责边界与通用语言">
            {editing ? (
              <div className="space-y-2.5">
                <Field label="上下文名称">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="职责定义">
                  <TextArea rows={5} value={draft.definition} onChange={(e) => setDraft({ ...draft, definition: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="所属子域">
                    <TextInput value={draft.subdomain} onChange={(e) => setDraft({ ...draft, subdomain: e.target.value })} />
                  </Field>
                  <Field label="负责团队">
                    <TextInput value={draft.team} onChange={(e) => setDraft({ ...draft, team: e.target.value })} />
                  </Field>
                </div>
                <Field label="设计状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as BoundedContext['status'] })}>
                    <option value="designed">已设计</option>
                    <option value="designing">设计中</option>
                    <option value="pending">待设计</option>
                  </Select>
                </Field>
              </div>
            ) : (
              <p className="text-[12px] leading-[1.8] text-sub">{context.definition}</p>
            )}
          </Section>
          <div className="space-y-3">
            <Section title="上下文属性">
              <InfoRow label="英文编码">
                <span className="font-mono">{context.code}</span>
              </InfoRow>
              <InfoRow label="所属子域">{context.subdomain}</InfoRow>
              <InfoRow label="负责团队">{context.team}</InfoRow>
              <InfoRow label="内容规模">{objects.length} 对象 · {aggregates.length} 聚合</InfoRow>
              <InfoRow label="更新时间">{context.updatedAt}</InfoRow>
            </Section>
            <Section title="通用语言">
              <div className="flex flex-wrap gap-1.5">
                {context.language.length === 0 ? <span className="text-[11px] text-faint">暂未定义</span> : context.language.map((word) => <Tag key={word}>{word}</Tag>)}
              </div>
            </Section>
          </div>
          <Section title="上下文关系" desc="仅表达上下文边界之间的协作" className="xl:col-span-2">
            <div className="space-y-1.5">
              {context.relations.map((relation) => {
                const target = state.contexts.find((c) => c.id === relation.targetId);
                return (
                  <button
                    key={relation.targetId + relation.pattern}
                    onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: relation.targetId })}
                    className="flex w-full flex-wrap items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]"
                  >
                    <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{context.name}</Tag>
                    <ArrowRight size={11} className="text-faint" />
                    <span className="text-[11.5px] text-ink">{target?.name ?? relation.targetId}</span>
                    <Tag>{relation.type === 'upstream' ? '上游' : relation.type === 'downstream' ? '下游' : '合作'}</Tag>
                    <Tag className="!border-[#DDD6FE] !bg-[#F5F3FF] !text-[#6D28D9]">{relation.pattern}</Tag>
                    <span className="min-w-0 flex-1 truncate text-[10.5px] text-faint">{relation.desc}</span>
                  </button>
                );
              })}
              {context.relations.length === 0 && <p className="text-[11px] text-faint">暂未定义上下文关系</p>}
            </div>
          </Section>
        </div>
      )}

      {tab === 'list' && (
        <Section title="上下文内容列表" desc="该上下文内全部领域对象（由聚合归属推导）">
          <div className="overflow-hidden rounded-md border border-line">
            <table className="w-full border-collapse text-[11.5px]">
              <thead>
                <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
                  <th className="px-2.5 py-1.5 font-medium">对象名称</th>
                  <th className="px-2.5 py-1.5 font-medium">类型</th>
                  <th className="px-2.5 py-1.5 font-medium">所属聚合</th>
                  <th className="px-2.5 py-1.5 font-medium">状态</th>
                  <th className="w-8 px-2 py-1.5" />
                </tr>
              </thead>
              <tbody>
                {objects.map((object) => (
                  <tr key={object.id} onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: object.id })} className="cursor-pointer border-t border-line-soft hover:bg-[#F8FAFC]">
                    <td className="px-2.5 py-1.5 text-ink">{object.name}</td>
                    <td className="px-2.5 py-1.5">
                      <Tag className={OBJECT_TYPE_META[object.type].className}>{OBJECT_TYPE_META[object.type].label}</Tag>
                    </td>
                    <td className="px-2.5 py-1.5 text-sub">{aggregateName(state, object.aggregateId)}</td>
                    <td className="px-2.5 py-1.5"><StatusBadge status={object.status} /></td>
                    <td className="px-2 py-1.5 text-faint"><ArrowUpRight size={12} /></td>
                  </tr>
                ))}
                {objects.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-5 text-center text-[11px] text-faint">该上下文暂无领域对象</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {tab === 'aggregates' && (
        <div className="space-y-2">
          <div className="text-[11px] text-sub">共 {aggregates.length} 个聚合，对象归属通过聚合自动归入本上下文。</div>
          <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
            {aggregates.map((aggregate) => (
              <button key={aggregate.id} onClick={() => dispatch({ type: 'open-aggregate', id: aggregate.id })} className="rounded-lg border border-line bg-white p-3 text-left hover:border-brand/25 hover:bg-[#FBFDFF]">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-brand/20 bg-brand-soft text-brand">
                    <Layers size={14} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">{aggregate.name}</span>
                  <Tag>聚合根 {objectName(state, aggregate.rootId)}</Tag>
                </div>
                <div className="mt-1.5 text-[10.5px] text-faint">{aggregate.memberIds.length} 个成员 · {aggregate.behaviorIds.length} 个动作</div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-sub">{aggregate.description}</p>
              </button>
            ))}
            {aggregates.length === 0 && <div className="xl:col-span-2"><EmptyState icon={<Layers size={15} />} title="该上下文暂无聚合" /></div>}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', context: 'structure', id: context.id });
          notify(`已删除「${context.name}」`, 'info');
        }}
        title="删除限界上下文"
        desc={<>确定删除 <span className="font-medium text-ink">{context.name}</span> 吗？其下聚合与对象不会被删除。</>}
      />
    </DetailShell>
  );
}

/* --------------------------------- 聚合 ---------------------------------- */

function AggregateDetail({ aggregate, onClose }: { aggregate: Aggregate; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [tab, setTab] = useState('basic');
  const members = state.objects.filter((o) => aggregate.memberIds.includes(o.id));
  const behaviors = state.behaviors.filter((b) => aggregate.behaviorIds.includes(b.id));

  return (
    <DetailShell
      context="structure"
      typeKey="aggregateRoot"
      title={aggregate.name}
      meta={`${contextName(state, aggregate.contextId)} · 聚合根 ${objectName(state, aggregate.rootId)}`}
      tag={<Tag className="border-brand/25 bg-brand-soft text-brand">聚合</Tag>}
      status="designed"
      tabs={[
        { key: 'basic', label: '基本信息' },
        { key: 'members', label: '聚合成员' },
        { key: 'behaviors', label: '聚合动作' },
      ]}
      active={tab}
      onTab={setTab}
      onClose={onClose}
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <Section title="聚合说明">
            <p className="text-[12px] leading-relaxed text-sub">{aggregate.description}</p>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="rounded-md border border-line bg-[#FBFCFE] p-2.5">
                <div className="text-[10.5px] text-faint">聚合根</div>
                <button className="mt-1 text-[12px] font-medium text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: aggregate.rootId })}>
                  {objectName(state, aggregate.rootId)}
                </button>
              </div>
              <div className="rounded-md border border-line bg-[#FBFCFE] p-2.5">
                <div className="text-[10.5px] text-faint">所属上下文</div>
                <button className="mt-1 text-[12px] font-medium text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: aggregate.contextId })}>
                  {contextName(state, aggregate.contextId)}
                </button>
              </div>
            </div>
            <InfoRow label="更新时间">{aggregate.updatedAt}</InfoRow>
          </Section>
          <div className="space-y-3">
            <Section title="一致性边界">
              <p className="text-[12px] leading-relaxed text-sub">{aggregate.consistency}</p>
            </Section>
            <Section title="引用的领域资产">
              <AssetRefs refs={aggregate.assetRefs} onChange={(refs) => dispatch({ type: 'set-refs', target: 'aggregate', id: aggregate.id, refs })} />
            </Section>
          </div>
        </div>
      )}
      {tab === 'members' && (
        <Section title="聚合内对象" desc={`${members.length} 个对象`}>
          <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
            {members.map((member) => (
              <button key={member.id} onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: member.id })} className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left hover:border-brand/25">
                <span className={cx('flex h-7 w-7 items-center justify-center rounded-md border', itemAccent('structure', member.type))}>{itemIcon('structure', member.type)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[12px] text-ink">{member.name}</span>
                    <Tag className={OBJECT_TYPE_META[member.type].className}>{OBJECT_TYPE_META[member.type].label}</Tag>
                    {aggregate.rootId === member.id && <Tag className="!text-brand">聚合根</Tag>}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-faint">{member.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}
      {tab === 'behaviors' && (
        <Section title="聚合动作" desc="行为建模中的所有动作都归属聚合">
          {behaviors.length === 0 ? (
            <EmptyState icon={<Play size={15} />} title="暂无聚合动作" desc="可在领域行为建模中创建脚本或编排动作" />
          ) : (
            <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
              {behaviors.map((behavior) => (
                <button key={behavior.id} onClick={() => dispatch({ type: 'open-detail', context: 'behavior', id: behavior.id })} className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left hover:border-brand/25">
                  <span className={cx('flex h-7 w-7 items-center justify-center rounded-md border', itemAccent('behavior', behavior.type))}>{itemIcon('behavior', behavior.type)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] text-ink">{behavior.name}</span>
                      <Tag className={BEHAVIOR_TYPE_META[behavior.type].className}>{BEHAVIOR_TYPE_META[behavior.type].label}</Tag>
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-faint">{behavior.trigger}</span>
                  </span>
                  <ArrowUpRight size={12} className="text-faint" />
                </button>
              ))}
            </div>
          )}
        </Section>
      )}
    </DetailShell>
  );
}

/* --------------------------------- 行为 ---------------------------------- */

function BehaviorDetail({ behavior, onClose }: { behavior: Behavior; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(behavior);
  const [confirm, setConfirm] = useState(false);
  const meta = BEHAVIOR_TYPE_META[behavior.type];

  const switchType = (type: Behavior['type']) => {
    if (type === behavior.type) return;
    const next: Behavior = { ...behavior, type };
    if (type === 'script' && !next.script) {
      next.script = `// ${behavior.name} · 聚合脚本\n// TODO: 补充聚合动作实现\ndef aggregate = repository.load(id)\nreturn aggregate`;
    }
    if (type === 'orchestration' && !next.orchestration) {
      next.orchestration = {
        name: `flow-${behavior.id}`,
        version: 'v1.0',
        kind: 'flow',
        nodes: [
          { id: 'n1', kind: 'start', title: '开始', desc: '接收动作入参', tag: '触发' },
          { id: 'n2', kind: 'end', title: '结束', desc: '返回动作结果', tag: '结束' },
        ],
        vars: [],
        outputs: [],
      };
    }
    dispatch({ type: 'update-behavior', behavior: next });
    notify(type === 'script' ? '已切换为脚本动作，可编辑聚合脚本' : '已切换为编排动作，使用规则引擎设计器');
  };

  return (
    <DetailShell
      context="behavior"
      typeKey={behavior.type}
      title={behavior.name}
      meta={`${aggregateName(state, behavior.aggregateId)} · ${behavior.trigger}`}
      tag={<Tag className={meta.className}>{meta.label}动作</Tag>}
      status={behavior.status}
      tabs={[
        { key: 'basic', label: '基本信息' },
        { key: 'design', label: '动作设计' },
      ]}
      active={tab}
      onTab={setTab}
      actions={
        <EditActions
          editing={editing}
          onEdit={() => {
            setDraft(behavior);
            setEditing(true);
          }}
          onSave={() => {
            dispatch({ type: 'update-behavior', behavior: draft });
            setEditing(false);
            notify('聚合动作已保存');
          }}
          onCancel={() => setEditing(false)}
        />
      }
      menu={
        <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-danger hover:bg-danger-soft">
          <Trash2 size={13} /> 删除动作
        </button>
      }
      onClose={onClose}
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Section title="动作定义" desc="领域行为即聚合动作，只归属聚合">
            {editing ? (
              <div className="space-y-2.5">
                <Field label="动作名称">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="动作类型">
                    <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as Behavior['type'] })}>
                      <option value="script">脚本</option>
                      <option value="orchestration">编排</option>
                    </Select>
                  </Field>
                  <Field label="所属聚合">
                    <Select value={draft.aggregateId} onChange={(e) => setDraft({ ...draft, aggregateId: e.target.value })}>
                      {state.aggregates.map((agg) => (
                        <option key={agg.id} value={agg.id}>
                          {agg.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="触发方式">
                  <TextInput value={draft.trigger} onChange={(e) => setDraft({ ...draft, trigger: e.target.value })} />
                </Field>
                <Field label="业务逻辑说明">
                  <TextArea rows={3} value={draft.logic} onChange={(e) => setDraft({ ...draft, logic: e.target.value })} />
                </Field>
                <Field label="设计状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Behavior['status'] })}>
                    <option value="designed">已设计</option>
                    <option value="designing">设计中</option>
                    <option value="pending">待设计</option>
                  </Select>
                </Field>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className={meta.className}>{meta.label}动作</Tag>
                  <Tag>{aggregateName(state, behavior.aggregateId)}</Tag>
                  <span className="text-[11px] text-faint">触发：{behavior.trigger}</span>
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-sub">{behavior.logic}</p>
                <div className="mt-2">
                  <InfoRow label="所属聚合">
                    <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-aggregate', id: behavior.aggregateId })}>
                      {aggregateName(state, behavior.aggregateId)}
                    </button>
                  </InfoRow>
                  <InfoRow label="动作形态">{meta.desc}</InfoRow>
                  <InfoRow label="更新时间">{behavior.updatedAt}</InfoRow>
                </div>
              </>
            )}
          </Section>
          <div className="space-y-3">
            <Section title="输入参数">
              {behavior.inputs.length === 0 ? <p className="text-[11px] text-faint">无输入参数</p> : behavior.inputs.map((param) => (
                <div key={param.name} className="flex items-start justify-between gap-2 border-b border-line-soft py-1.5 last:border-0">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-ink">{param.name}</div>
                    <div className="text-[10.5px] text-faint">{param.desc}</div>
                  </div>
                  <Tag className="font-mono">{param.type}</Tag>
                </div>
              ))}
            </Section>
            <Section title="输出结果">
              {behavior.outputs.map((param) => (
                <div key={param.name} className="flex items-start justify-between gap-2 border-b border-line-soft py-1.5 last:border-0">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-ink">{param.name}</div>
                    <div className="text-[10.5px] text-faint">{param.desc}</div>
                  </div>
                  <Tag className="font-mono">{param.type}</Tag>
                </div>
              ))}
            </Section>
            <Section title="状态变化">
              {behavior.stateChanges.length === 0 ? <p className="text-[11px] text-faint">该动作不改变聚合状态</p> : behavior.stateChanges.map((change) => (
                <div key={change.from + change.to} className="flex items-center gap-1.5 py-1 text-[11.5px]">
                  <Tag>{change.from}</Tag>
                  <ArrowRight size={11} className="text-faint" />
                  <Tag className="!text-brand">{change.to}</Tag>
                  <span className="ml-1 text-[10.5px] text-faint">{change.desc}</span>
                </div>
              ))}
            </Section>
          </div>
        </div>
      )}

      {tab === 'design' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold text-ink">动作设计</span>
              <span className="text-[11px] text-sub">
                {behavior.type === 'script' ? '脚本：直接编写聚合动作代码' : '编排：使用规则引擎设计器编排动作与分支'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Segmented
                value={behavior.type}
                options={[
                  { value: 'script', label: '脚本' },
                  { value: 'orchestration', label: '编排' },
                ]}
                onChange={switchType}
              />
              <Tag>{behavior.type === 'script' ? 'Groovy 脚本沙箱' : '规则引擎设计器'}</Tag>
            </div>
          </div>
          <p className="text-[10.5px] text-faint">切换脚本 / 编排不会丢失另一侧已配置的内容，可随时切回。</p>
          {behavior.type === 'script' ? (
            <ScriptPanel
              name={behavior.name}
              script={behavior.script ?? `// ${behavior.name}\ndef aggregate = repository.load(id)\nreturn aggregate`}
              onSave={(code) => {
                dispatch({ type: 'update-behavior', behavior: { ...behavior, script: code } });
                notify('脚本已保存');
              }}
            />
          ) : (
            <EngineDesigner
              design={behavior.orchestration ?? { name: `flow-${behavior.id}`, version: 'v1.0', kind: 'flow', nodes: [], vars: [], outputs: [] }}
              editable
              onChange={(design) => dispatch({ type: 'update-behavior', behavior: { ...behavior, orchestration: design } })}
            />
          )}
          <Section title="动作设计说明">
            <p className="text-[12px] leading-relaxed text-sub">{behavior.logic}</p>
          </Section>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', context: 'behavior', id: behavior.id });
          notify(`已删除「${behavior.name}」`, 'info');
        }}
        title="删除聚合动作"
        desc={<>确定删除 <span className="font-medium text-ink">{behavior.name}</span> 吗？该动作将从聚合「{aggregateName(state, behavior.aggregateId)}」中移除。</>}
      />
    </DetailShell>
  );
}

/* --------------------------------- 规则 ---------------------------------- */

function RuleDetail({ rule, onClose }: { rule: BusinessRule; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rule);
  const [confirm, setConfirm] = useState(false);
  const targetObject = state.objects.find((o) => o.name === rule.target);
  const targetAggregate = targetObject ? state.aggregates.find((a) => a.id === targetObject.aggregateId) : undefined;
  const targetBehaviors = targetAggregate ? state.behaviors.filter((b) => b.aggregateId === targetAggregate.id) : [];

  const defaultEngine: EngineDesign = {
    name: `ruleset-${rule.id}`,
    version: 'v0.1',
    kind: 'decision',
    decisions: [{ id: 'row-1', when: '待补充条件', then: '待补充动作', priority: 1 }],
    vars: [],
    outputs: ['决策结果'],
  };

  const switchMode = (mode: RuleMode) => {
    dispatch({
      type: 'update-rule',
      rule: {
        ...rule,
        mode,
        engine: mode === 'complex' ? rule.engine ?? defaultEngine : rule.engine,
      },
    });
    notify(mode === 'complex' ? '已切换为复杂模式：规则引擎设计器' : '已切换为简单模式：条件 + 表达式');
  };

  const runTests = () => {
    if (rule.mode === 'complex') {
      const time = new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
      dispatch({
        type: 'update-rule',
        rule: {
          ...rule,
          testRecords: [
            {
              time,
              name: '规则集回归',
              input: `${rule.engine?.decisions?.length ?? 0} 条决策行`,
              expected: '按优先级命中',
              actual: '按优先级命中',
              passed: true,
            },
            ...rule.testRecords,
          ],
        },
      });
      notify('已运行全部用例，测试记录已更新');
      return;
    }
    notify(rule.cases.every((c) => c.passed) ? '测试用例全部通过' : '存在未通过用例，请检查条件', rule.cases.every((c) => c.passed) ? 'success' : 'info');
  };

  return (
    <DetailShell
      context="rule"
      typeKey={rule.type}
      title={rule.name}
      meta={`${rule.target} · ${RULE_MODE_META[rule.mode].label}`}
      tag={<Tag className={RULE_TYPE_META[rule.type].className}>{RULE_TYPE_META[rule.type].label}</Tag>}
      status={rule.status}
      tabs={[
        { key: 'basic', label: '基本信息' },
        { key: 'design', label: '规则设计' },
        { key: 'relations', label: '关联关系' },
      ]}
      active={tab}
      onTab={setTab}
      actions={
        <EditActions
          editing={editing}
          onEdit={() => {
            setDraft(rule);
            setEditing(true);
          }}
          onSave={() => {
            dispatch({ type: 'update-rule', rule: draft });
            setEditing(false);
            notify('规则属性已保存');
          }}
          onCancel={() => setEditing(false)}
        />
      }
      menu={
        <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-danger hover:bg-danger-soft">
          <Trash2 size={13} /> 删除规则
        </button>
      }
      onClose={onClose}
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Section title="规则定义">
            {editing ? (
              <div className="space-y-2.5">
                <Field label="规则名称">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="规则说明">
                  <TextArea rows={3} value={draft.desc} onChange={(e) => setDraft({ ...draft, desc: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="规则类型">
                    <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as BusinessRule['type'] })}>
                      <option value="validation">校验规则</option>
                      <option value="calculation">计算规则</option>
                      <option value="constraint">约束规则</option>
                      <option value="permission">权限规则</option>
                    </Select>
                  </Field>
                  <Field label="作用对象">
                    <TextInput value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} />
                  </Field>
                </div>
                <Field label="设计状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as BusinessRule['status'] })}>
                    <option value="designed">已设计</option>
                    <option value="designing">设计中</option>
                    <option value="pending">待设计</option>
                  </Select>
                </Field>
              </div>
            ) : (
              <>
                <p className="text-[12px] leading-relaxed text-sub">{rule.desc}</p>
                <div className="mt-2">
                  <InfoRow label="作用对象">
                    {targetObject ? (
                      <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: targetObject.id })}>
                        {rule.target}
                      </button>
                    ) : (
                      rule.target
                    )}
                  </InfoRow>
                  <InfoRow label="规则模式">
                    <Tag className="!text-ink">{RULE_MODE_META[rule.mode].label}</Tag>
                    <span className="ml-1.5 text-[10.5px] text-faint">{RULE_MODE_META[rule.mode].desc}</span>
                  </InfoRow>
                  <InfoRow label="更新时间">{rule.updatedAt}</InfoRow>
                </div>
              </>
            )}
          </Section>
          <div className="space-y-3">
            <Section title="规则模式" desc="模式决定规则设计器形态">
              <Segmented
                value={rule.mode}
                options={[
                  { value: 'simple', label: '简单模式' },
                  { value: 'complex', label: '复杂模式' },
                ]}
                onChange={switchMode}
              />
              <p className="mt-2 text-[11px] leading-relaxed text-sub">{RULE_MODE_META[rule.mode].desc}</p>
            </Section>
            <Section title="引用的领域资产">
              <AssetRefs refs={rule.assetRefs} onChange={(refs) => dispatch({ type: 'set-refs', target: 'rule', id: rule.id, refs })} />
            </Section>
          </div>
        </div>
      )}

      {tab === 'design' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold text-ink">规则设计</span>
              <Tag className={RULE_TYPE_META[rule.type].className}>{RULE_TYPE_META[rule.type].label}</Tag>
            </div>
            <Segmented
              value={rule.mode}
              options={[
                { value: 'simple', label: '简单模式' },
                { value: 'complex', label: '复杂模式' },
              ]}
              onChange={switchMode}
            />
          </div>

          {rule.mode === 'simple' ? (
            <>
              <Section title="条件组" desc="满足全部条件时规则命中">
                <ConditionTable
                  conditions={rule.conditions}
                  onChange={(conditions) => dispatch({ type: 'update-rule', rule: { ...rule, conditions } })}
                />
              </Section>
              <Section title="规则表达式">
                <pre className="overflow-x-auto rounded-md bg-[#0B1220] px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-[#E2E8F0]">{rule.expression}</pre>
              </Section>
              <Section
                title="测试用例"
                desc={`${rule.cases.length} 条用例`}
                action={
                  <Button size="xs" variant="soft" onClick={runTests}>
                    <Play size={11} /> 运行测试
                  </Button>
                }
              >
                <div className="space-y-1.5">
                  {rule.cases.map((testCase) => (
                    <div key={testCase.name} className="rounded-md border border-line px-2.5 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11.5px] font-medium text-ink">{testCase.name}</span>
                        <Tag className={testCase.passed ? '!border-success/20 !bg-success-soft !text-success' : '!border-danger/20 !bg-danger-soft !text-danger'}>
                          {testCase.passed ? '通过' : '失败'}
                        </Tag>
                      </div>
                      <div className="mt-1 grid grid-cols-1 gap-1 text-[10.5px] text-sub md:grid-cols-3">
                        <span>输入：<span className="font-mono text-ink">{testCase.input}</span></span>
                        <span>期望：<span className="font-mono text-ink">{testCase.expected}</span></span>
                        <span>实际：<span className="font-mono text-ink">{testCase.actual}</span></span>
                      </div>
                    </div>
                  ))}
                  {rule.cases.length === 0 && <p className="text-[11px] text-faint">暂无测试用例</p>}
                </div>
              </Section>
            </>
          ) : (
            <>
              <EngineDesigner
                design={rule.engine ?? defaultEngine}
                editable
                onChange={(engine) => dispatch({ type: 'update-rule', rule: { ...rule, engine } })}
              />
              <Section
                title="测试记录"
                desc="复杂模式每次运行都会写入测试记录"
                action={
                  <Button size="xs" variant="soft" onClick={runTests}>
                    <Play size={11} /> 运行全部用例
                  </Button>
                }
              >
                <TestRecordTable records={rule.testRecords} />
              </Section>
            </>
          )}
        </div>
      )}

      {tab === 'relations' && (
        <div className="space-y-3">
          <Section title="作用对象与聚合">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {targetObject && (
                <button onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: targetObject.id })} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]">
                  <Boxes size={14} className="text-[#4338CA]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] text-ink">{targetObject.name}</span>
                    <span className="block text-[10px] text-faint">{contextName(state, objectContextId(state, targetObject))}</span>
                  </span>
                  <ArrowUpRight size={11} className="text-faint" />
                </button>
              )}
              {targetAggregate && (
                <button onClick={() => dispatch({ type: 'open-aggregate', id: targetAggregate.id })} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2 text-left hover:bg-[#F8FAFC]">
                  <Layers size={14} className="text-brand" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] text-ink">{targetAggregate.name}</span>
                    <span className="block text-[10px] text-faint">聚合</span>
                  </span>
                  <ArrowUpRight size={11} className="text-faint" />
                </button>
              )}
            </div>
          </Section>
          {targetBehaviors.length > 0 && (
            <Section title="校验的聚合动作">
              <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
                {targetBehaviors.map((behavior) => (
                  <button key={behavior.id} onClick={() => dispatch({ type: 'open-detail', context: 'behavior', id: behavior.id })} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:bg-[#F8FAFC]">
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{behavior.name}</span>
                    <Tag className={BEHAVIOR_TYPE_META[behavior.type].className}>{BEHAVIOR_TYPE_META[behavior.type].label}</Tag>
                  </button>
                ))}
              </div>
            </Section>
          )}
          <Section title="引用资产">
            <AssetRefs refs={rule.assetRefs} onChange={(refs) => dispatch({ type: 'set-refs', target: 'rule', id: rule.id, refs })} />
          </Section>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', context: 'rule', id: rule.id });
          notify(`已删除「${rule.name}」`, 'info');
        }}
        title="删除业务规则"
        desc={<>确定删除 <span className="font-medium text-ink">{rule.name}</span> 吗？</>}
      />
    </DetailShell>
  );
}

/* --------------------------------- 协作 ---------------------------------- */

function CollabDetail({ collab, onClose }: { collab: CollabAsset; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const [tab, setTab] = useState('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(collab);
  const [mappings, setMappings] = useState<DataMapping[]>(collab.mappings);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const meta = COLLAB_TYPE_META[collab.type];
  const owner = state.contexts.find((c) => c.id === collab.contextId);
  const peer = state.contexts.find((c) => c.id === collab.peerContextId);

  return (
    <DetailShell
      context="collaboration"
      typeKey={collab.type}
      title={collab.name}
      meta={`${owner?.name ?? '—'} ↔ ${peer?.name ?? '—'}`}
      tag={<Tag className={meta.className}>{meta.label}</Tag>}
      status={collab.status}
      tabs={[
        { key: 'basic', label: '基本信息' },
        { key: 'design', label: '协作设计' },
        { key: 'relations', label: '关联关系' },
      ]}
      active={tab}
      onTab={setTab}
      actions={
        <EditActions
          editing={editing}
          onEdit={() => {
            setDraft(collab);
            setEditing(true);
          }}
          onSave={() => {
            dispatch({ type: 'update-collab', collab: draft });
            setEditing(false);
            notify('协作属性已保存');
          }}
          onCancel={() => setEditing(false)}
        />
      }
      menu={
        <button onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] text-danger hover:bg-danger-soft">
          <Trash2 size={13} /> 删除协作资产
        </button>
      }
      onClose={onClose}
    >
      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Section title="协作定义">
            {editing ? (
              <div className="space-y-2.5">
                <Field label="协作名称">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="协作说明">
                  <TextArea rows={3} value={draft.desc} onChange={(e) => setDraft({ ...draft, desc: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="协议 / 模式">
                    <TextInput value={draft.protocol ?? ''} onChange={(e) => setDraft({ ...draft, protocol: e.target.value })} />
                  </Field>
                  <Field label="设计状态">
                    <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as CollabAsset['status'] })}>
                      <option value="designed">已设计</option>
                      <option value="designing">设计中</option>
                      <option value="pending">待设计</option>
                    </Select>
                  </Field>
                </div>
              </div>
            ) : (
              <>
                <p className="text-[12px] leading-relaxed text-sub">{collab.desc}</p>
                <div className="mt-2">
                  <InfoRow label="所属上下文">
                    <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: collab.contextId })}>
                      {owner?.name ?? '—'}
                    </button>
                  </InfoRow>
                  <InfoRow label="对端上下文">
                    <button className="text-brand hover:underline" onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: collab.peerContextId })}>
                      {peer?.name ?? '—'}
                    </button>
                  </InfoRow>
                  <InfoRow label="协作对象">{collab.target}</InfoRow>
                  <InfoRow label="更新时间">{collab.updatedAt}</InfoRow>
                </div>
              </>
            )}
          </Section>
          <div className="space-y-3">
            <Section title="契约信息">
              <InfoRow label="协作形态">{meta.label}</InfoRow>
              <InfoRow label="协议 / 模式">{collab.protocol ?? '—'}</InfoRow>
              {collab.type === 'api' && (
                <>
                  <InfoRow label="请求方法"><Tag className="font-mono !text-ink">{collab.method}</Tag></InfoRow>
                  <InfoRow label="接口路径"><span className="font-mono text-[11.5px]">{collab.path}</span></InfoRow>
                </>
              )}
              {collab.type === 'event' && (
                <InfoRow label="事件名称"><span className="font-mono text-[11.5px]">{collab.eventName}</span></InfoRow>
              )}
            </Section>
            <Section title="引用的领域资产">
              <AssetRefs refs={collab.assetRefs} onChange={(refs) => dispatch({ type: 'set-refs', target: 'collab', id: collab.id, refs })} />
            </Section>
          </div>
        </div>
      )}

      {tab === 'design' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold text-ink">协作设计</span>
              <Tag className={meta.className}>{meta.label}</Tag>
              <span className="text-[11px] text-sub">{owner?.name ?? '—'} ↔ {peer?.name ?? '—'}</span>
            </div>
            {dirty && (
              <Button
                size="xs"
                variant="primary"
                onClick={() => {
                  dispatch({ type: 'update-collab', collab: { ...collab, mappings } });
                  setDirty(false);
                  notify('数据映射已保存');
                }}
              >
                保存映射
              </Button>
            )}
          </div>

          {(collab.type === 'api' || collab.type === 'event') && (
            <Section title={collab.type === 'api' ? '接口契约字段' : '事件契约字段'} desc={`${collab.fields.length} 个契约字段`}>
              <div className="overflow-hidden rounded-md border border-line">
                <table className="w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
                      <th className="px-2.5 py-1.5 font-medium">字段</th>
                      <th className="px-2.5 py-1.5 font-medium">类型</th>
                      <th className="px-2.5 py-1.5 font-medium">必填</th>
                      <th className="px-2.5 py-1.5 font-medium">说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collab.fields.map((field) => (
                      <tr key={field.name} className="border-t border-line-soft">
                        <td className="px-2.5 py-1.5 font-mono text-ink">{field.name}</td>
                        <td className="px-2.5 py-1.5 font-mono text-sub">{field.type}</td>
                        <td className="px-2.5 py-1.5 text-sub">{field.required ? '是' : '否'}</td>
                        <td className="px-2.5 py-1.5 text-sub">{field.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {collab.type === 'contextMap' && (
            <Section title="映射模式" desc="上下文映射表达的集成模式与职责归属">
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag className="!border-[#DDD6FE] !bg-[#F5F3FF] !text-[#6D28D9]">{collab.protocol}</Tag>
                {collab.contextRelations.map((relation) => (
                  <Tag key={relation.targetId}>{relation.pattern}</Tag>
                ))}
              </div>
            </Section>
          )}

          <Section title="数据映射" desc="定义外部交互的别名、内部字段与转换规则，保存后立即生效">
            <DataMappingTable
              mappings={mappings}
              onChange={(next) => {
                setMappings(next);
                setDirty(true);
              }}
            />
            <p className="mt-1.5 text-[10.5px] text-faint">外部别名用于接口文档与联调；内部字段保持领域模型命名，避免外部模型污染内部模型。</p>
          </Section>
        </div>
      )}

      {tab === 'relations' && (
        <div className="space-y-3">
          <Section title="上下文之间的协作关系" desc="以限界上下文为单位，而非聚合之间">
            <div className="space-y-2">
              {collab.contextRelations.map((relation) => {
                const target = state.contexts.find((c) => c.id === relation.targetId);
                return (
                  <div key={relation.targetId + relation.pattern} className="rounded-lg border border-line bg-white p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{owner?.name ?? '本上下文'}</Tag>
                      <ArrowRight size={12} className="text-faint" />
                      <button onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: relation.targetId })} className="rounded border border-line bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] text-ink hover:border-brand/30 hover:text-brand">
                        {target?.name ?? relation.targetId}
                      </button>
                      <Tag>{relation.type === 'upstream' ? '本上下文为上游' : relation.type === 'downstream' ? '本上下文为下游' : '合作关系'}</Tag>
                      <Tag className="!border-[#DDD6FE] !bg-[#F5F3FF] !text-[#6D28D9]">{relation.pattern}</Tag>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-sub">{relation.desc}</p>
                  </div>
                );
              })}
              {collab.contextRelations.length === 0 && <p className="text-[11px] text-faint">暂未定义上下文关系</p>}
            </div>
            <p className="mt-2 text-[10.5px] text-faint">关联关系描述的是限界上下文之间的协作边界，不落到聚合或对象层级。</p>
          </Section>
          <Section title="协作参与方">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: collab.contextId })} className="rounded-md border border-brand/25 bg-brand-soft px-2 py-1 text-[11.5px] text-brand">
                {owner?.name ?? '—'}（本上下文）
              </button>
              <ArrowRight size={12} className="text-faint" />
              <button onClick={() => dispatch({ type: 'open-detail', context: 'structure', id: collab.peerContextId })} className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px] text-ink hover:border-brand/25">
                {peer?.name ?? '—'}（对端上下文）
              </button>
            </div>
          </Section>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', context: 'collaboration', id: collab.id });
          notify(`已删除「${collab.name}」`, 'info');
        }}
        title="删除协作资产"
        desc={<>确定删除 <span className="font-medium text-ink">{collab.name}</span> 吗？</>}
      />
    </DetailShell>
  );
}

/* -------------------------------- 详情入口 -------------------------------- */

export function DetailModal() {
  const { state, dispatch } = useApp();
  const close = () => dispatch({ type: 'close-detail' });

  const content = useMemo(() => {
    if (state.aggregateId) {
      const aggregate = state.aggregates.find((a) => a.id === state.aggregateId);
      if (aggregate) return <AggregateDetail key={aggregate.id} aggregate={aggregate} onClose={close} />;
    }
    const id = state.selected[state.context];
    if (!id) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <EmptyState icon={<Plus size={16} />} title="未选择设计对象" desc="关闭后在清单中选择一条记录查看详情" />
          <Button size="sm" onClick={close}>关闭</Button>
        </div>
      );
    }
    if (state.context === 'structure') {
      const context = state.contexts.find((c) => c.id === id);
      if (context) return <ContextDetail key={context.id} context={context} onClose={close} />;
      const object = state.objects.find((o) => o.id === id);
      if (object) return <ObjectDetail key={object.id} object={object} onClose={close} />;
    }
    if (state.context === 'behavior') {
      const behavior = state.behaviors.find((b) => b.id === id);
      if (behavior) return <BehaviorDetail key={behavior.id} behavior={behavior} onClose={close} />;
    }
    if (state.context === 'rule') {
      const rule = state.rules.find((r) => r.id === id);
      if (rule) return <RuleDetail key={rule.id} rule={rule} onClose={close} />;
    }
    const collab = state.collabs.find((c) => c.id === id);
    if (collab) return <CollabDetail key={collab.id} collab={collab} onClose={close} />;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <EmptyState icon={<CircleAlert size={16} />} title="对象不存在" desc="可能已被删除，请重新选择" />
        <Button size="sm" onClick={close}>关闭</Button>
      </div>
    );
  }, [state]);

  return <PanelModal open={state.detailOpen} onClose={close}>{content}</PanelModal>;
}
