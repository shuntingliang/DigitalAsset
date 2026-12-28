import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  GitBranch,
  Megaphone,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  X,
  Zap,
  ExternalLink,
  Layers,
  Radio,
  Waypoints,
  Sparkles,
} from 'lucide-react';
import {
  aggregateName,
  behaviorName,
  contextAggregates,
  contextName,
  contextObjects,
  objectContextId,
  objectName,
  useApp,
  analyzeImpact,
} from '../store';
import type {
  Aggregate,
  Behavior,
  BoundedContext,
  BusinessRule,
  CollabAsset,
  CollabKind,
  DomainObject,
  FieldType,
  FlowStep,
  ModelRelation,
  Param,
  RuleCondition,
  Status,
  StateTransition,
} from '../types';
import { CARDINALITY_META, CONFLICT_META, FIELD_TYPE_META, RELATION_TYPE_META, STATUS_META, uid } from '../types';
import {
  Button,
  Checkbox,
  ConfirmDialog,
  DetailTabs,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PanelModal,
  Popover,
  MenuItem,
  MenuLabel,
  MenuDivider,
  PublishBadge,
  Section,
  Select,
  StatusBadge,
  Tag,
  TextArea,
  TextInput,
  cx,
} from './ui';
import {
  ConditionTable,
  ConflictPanel,
  DataMappingTable,
  EngineDesigner,
  FieldTable,
  FlowStepEditor,
  ImpactPanel,
  ParamTable,
  ScriptPanel,
  TestCasePanel,
  VersionPanel,
} from './panels';
import { aggregateIcon, contextIcon, kindAccent, kindIcon, objectIcon } from './icons';

const STATUS_OPTIONS: Status[] = ['draft', 'review', 'published', 'deprecated'];

function nowStamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ----------------------------------------------------------------------------
// Shell
// ----------------------------------------------------------------------------
export function DetailShell({
  icon,
  accent,
  eyebrow,
  title,
  badges,
  description,
  tabs,
  tab,
  onTab,
  actions,
  onClose,
  children,
}: {
  icon: React.ReactNode;
  accent: string;
  eyebrow: string;
  title: string;
  badges: React.ReactNode;
  description?: string;
  tabs: { value: string; label: string; count?: number }[];
  tab: string;
  onTab: (v: string) => void;
  actions?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-line bg-white px-6 pt-4">
        <div className="flex items-start gap-3">
          <div className={cx('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', accent)}>{icon}</div>
          <div className="min-w-0 flex-1">
            <div className="text-[10.5px] font-medium uppercase tracking-wide text-faint">{eyebrow}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight text-ink">{title}</h2>
              {badges}
            </div>
            {description && <p className="mt-1 max-w-[760px] truncate text-[11.5px] text-faint">{description}</p>}
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <IconButton label="关闭" onClick={onClose}>
              <X size={16} />
            </IconButton>
          </div>
        </div>
        <div className="mt-2.5">
          <DetailTabs tabs={tabs as never} value={tab as never} onChange={onTab as never} />
        </div>
      </header>
      <div className="flex-1 overflow-auto bg-canvas px-6 py-4">{children}</div>
    </div>
  );
}

function SaveBar({ dirty, onSave, onReset, extra }: { dirty: boolean; onSave: () => void; onReset?: () => void; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2">
      {dirty && <Tag tone="warning">有未保存修改</Tag>}
      {extra}
      {onReset && (
        <Button size="sm" variant="ghost" onClick={onReset}>
          重置
        </Button>
      )}
      <Button size="sm" variant="primary" onClick={onSave} disabled={!dirty}>
        保存修改
      </Button>
    </div>
  );
}

function statusOptions(current: Status) {
  return STATUS_OPTIONS.map((s) => (
    <option key={s} value={s}>
      {STATUS_META[s].label}
      {s === current ? '（当前）' : ''}
    </option>
  ));
}

// ----------------------------------------------------------------------------
// Object detail
// ----------------------------------------------------------------------------
export function ObjectDetail({ objectId, onClose }: { objectId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const obj = state.objects.find((o) => o.id === objectId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<DomainObject | null>(obj ?? null);
  const [confirm, setConfirm] = useState(false);
  const [relOpen, setRelOpen] = useState(false);

  useEffect(() => setDraft(obj ?? null), [obj?.id]);

  if (!obj || !draft) return null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(obj);
  const contextId = objectContextId(state, obj);
  const objectRelations = state.relations.filter((r) => r.sourceObjectId === obj.id || r.targetObjectId === obj.id);
  const relatedRules = state.rules.filter((r) => r.targets.includes(obj.id));
  const agg = state.aggregates.find((a) => a.id === obj.aggregateId);

  const patch = (p: Partial<DomainObject>) => setDraft({ ...draft, ...p });
  const save = () => {
    const merged = { ...draft, fields: obj.fields };
    setDraft(merged);
    dispatch({ type: 'update-object', item: merged, change: '编辑模型基本信息与属性' });
    dispatch({ type: 'toast', message: '模型已保存，已写入变更记录' });
  };

  return (
    <>
      <DetailShell
        icon={objectIcon(obj.objectType)}
        accent="border-[#D7E6FF] bg-brand-soft text-brand"
        eyebrow={contextId ? `${contextName(state, contextId)} / ${aggregateName(state, obj.aggregateId)}` : '未归属聚合'}
        title={obj.name}
        badges={
          <>
            <StatusBadge status={obj.status} />
            <Tag tone="brand">{obj.objectType === 'entity' ? '实体' : obj.objectType === 'value' ? '值对象' : '枚举'}</Tag>
            <Tag>{obj.version}</Tag>
            {obj.published ? <Tag tone="success">已发布</Tag> : <Tag>草稿</Tag>}
          </>
        }
        description={obj.description}
        tabs={[
          { value: 'basic', label: '基本信息' },
          { value: 'fields', label: '模型属性', count: obj.fields.length },
          { value: 'relations', label: '模型关系', count: objectRelations.length },
          { value: 'related', label: '关联资产' },
          { value: 'version', label: '版本与变更' },
        ]}
        tab={tab}
        onTab={setTab}
        onClose={onClose}
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: 'object', targetId: obj.id, targetName: obj.name })}>
              影响分析
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Rocket size={13} />}
              onClick={() => {
                dispatch({ type: 'update-object', item: { ...obj, published: true, status: 'published' }, change: '发布模型版本' });
                dispatch({ type: 'toast', message: `${obj.name} 已发布` });
              }}
            >
              发布
            </Button>
          </>
        }
      >
        {tab === 'basic' && (
          <div className="space-y-3">
            <Section
              title="模型定义"
              desc="模型归属由聚合决定，聚合再归属限界上下文"
              extra={<SaveBar dirty={dirty} onSave={save} onReset={() => setDraft(obj)} />}
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="模型名称" required>
                  <TextInput value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
                </Field>
                <Field label="模型编码" required>
                  <TextInput value={draft.code} onChange={(e) => patch({ code: e.target.value })} />
                </Field>
                <Field label="模型类型">
                  <Select value={draft.objectType} onChange={(e) => patch({ objectType: e.target.value as DomainObject['objectType'] })}>
                    <option value="entity">实体</option>
                    <option value="value">值对象</option>
                    <option value="enum">枚举</option>
                  </Select>
                </Field>
                <Field label="所属聚合" hint="选择聚合后归属上下文自动确定">
                  <Select value={draft.aggregateId ?? ''} onChange={(e) => patch({ aggregateId: e.target.value || null })}>
                    <option value="">未归属</option>
                    {state.aggregates.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} · {contextName(state, a.contextId)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="业务模块">
                  <Select value={draft.moduleId} onChange={(e) => patch({ moduleId: e.target.value })}>
                    {state.modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="业务对象集合">
                  <Select value={draft.collectionId} onChange={(e) => patch({ collectionId: e.target.value })}>
                    {state.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="状态">
                  <Select value={draft.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                    {statusOptions(draft.status)}
                  </Select>
                </Field>
                <Field label="版本号">
                  <TextInput value={draft.version} onChange={(e) => patch({ version: e.target.value })} />
                </Field>
                <Field label="描述" className="col-span-2">
                  <TextArea value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
                </Field>
              </div>
            </Section>
            <Section title="归属链路" desc="结构建模的归属关系：上下文 → 聚合 → 模型">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <Tag tone="brand" className="px-2 py-1">
                  {contextId ? contextName(state, contextId) : '未归属上下文'}
                </Tag>
                <ChevronRight size={14} className="text-faint" />
                <Tag tone="brand" className="px-2 py-1">
                  {agg ? agg.name : '未归属聚合'}
                </Tag>
                <ChevronRight size={14} className="text-faint" />
                <Tag className="px-2 py-1">{obj.name}</Tag>
                {agg && (
                  <span className="ml-2 text-[11px] text-faint">
                    {agg.rootObjectId === obj.id ? '当前模型为聚合根' : `聚合根：${objectName(state, agg.rootObjectId)}`}
                  </span>
                )}
              </div>
            </Section>
            <Section title="危险操作" desc="删除模型会同时移除相关关系，并从聚合成员中移除">
              <Button variant="danger" size="sm" icon={<Trash2 size={13} />} onClick={() => setConfirm(true)}>
                删除模型
              </Button>
            </Section>
          </div>
        )}

        {tab === 'fields' && (
          <FieldTable
            fields={obj.fields}
            onChange={(fields, change) => dispatch({ type: 'update-object', item: { ...obj, fields }, change })}
          />
        )}

        {tab === 'relations' && (
          <div className="space-y-3">
            <Section
              title="模型关系"
              desc="定义对象之间的关联、基数与关联字段"
              extra={
                <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => setRelOpen(true)}>
                  新增关系
                </Button>
              }
            >
              <div className="space-y-2">
                {objectRelations.map((r) => {
                  const from = state.objects.find((o) => o.id === r.sourceObjectId);
                  const to = state.objects.find((o) => o.id === r.targetObjectId);
                  return (
                    <div key={r.id} className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Tag tone="brand">{CARDINALITY_META[r.cardinality]}</Tag>
                        <Tag>{RELATION_TYPE_META[r.relationType]}</Tag>
                        <span className="text-[12.5px] font-medium text-ink">{from?.name}</span>
                        <ArrowRight size={13} className="text-faint" />
                        <span className="text-[12.5px] font-medium text-ink">{to?.name}</span>
                        <span className="ml-auto text-[11px] text-faint">
                          关联字段：{r.sourceField} → {r.targetField}
                        </span>
                        <StatusBadge status={r.status} />
                        <IconButton
                          label="删除关系"
                          className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                          onClick={() => dispatch({ type: 'delete-item', targetType: 'model', id: r.id, name: r.name })}
                        >
                          <Trash2 size={12} />
                        </IconButton>
                      </div>
                      <p className="mt-1 text-[11px] text-faint">{r.description}</p>
                    </div>
                  );
                })}
                {!objectRelations.length && <p className="py-3 text-center text-[11.5px] text-faint">该模型暂无关系</p>}
              </div>
            </Section>
            <RelEditorModal open={relOpen} onClose={() => setRelOpen(false)} presetObjectId={obj.id} />
          </div>
        )}

        {tab === 'related' && (
          <div className="space-y-3">
            <Section title="引用该模型的业务规则" extra={<Tag>{relatedRules.length} 条</Tag>}>
              <div className="space-y-1.5">
                {relatedRules.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'rule', id: r.id } })}
                    className="flex w-full items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-left hover:border-[#D7E6FF] hover:bg-brand-soft/40"
                  >
                    <Megaphone size={12} className="text-brand" />
                    <span className="text-[12px] font-medium text-ink">{r.name}</span>
                    <span className="flex-1 truncate text-[11px] text-faint">{r.conditions.map((c) => `${c.field} ${c.operator} ${c.value}`).join('，')}</span>
                    <Tag tone={r.status === 'published' ? 'success' : 'neutral'}>{r.status === 'published' ? '已发布' : '草稿'}</Tag>
                  </button>
                ))}
                {!relatedRules.length && <p className="py-2 text-center text-[11.5px] text-faint">暂无规则引用</p>}
              </div>
            </Section>
            <Section title="依赖该模型的聚合动作" extra={<Tag>{agg ? state.behaviors.filter((b) => b.aggregateId === agg.id).length : 0} 个</Tag>}>
              <div className="space-y-1.5">
                {agg &&
                  state.behaviors
                    .filter((b) => b.aggregateId === agg.id)
                    .map((b) => (
                      <button
                        key={b.id}
                        onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'behavior', id: b.id } })}
                        className="flex w-full items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-left hover:border-[#D7E6FF] hover:bg-brand-soft/40"
                      >
                        <Zap size={12} className="text-brand" />
                        <span className="text-[12px] font-medium text-ink">{b.name}</span>
                        <span className="flex-1 text-[11px] text-faint">{b.type === 'script' ? '脚本实现' : '编排实现'}</span>
                        <PublishBadge status={b.status} />
                      </button>
                    ))}
              </div>
            </Section>
          </div>
        )}

        {tab === 'version' && <VersionPanel targetType="object" targetId={obj.id} targetName={obj.name} currentVersion={obj.version} />}
      </DetailShell>

      <ConfirmDialog
        open={confirm}
        title={`删除模型「${obj.name}」`}
        desc="删除后同时移除该模型参与的关系，并从聚合成员中剔除。"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', targetType: 'object', id: obj.id, name: obj.name });
          dispatch({ type: 'toast', message: '模型已删除', kind: 'warning' });
          setConfirm(false);
          onClose();
        }}
      />
    </>
  );
}

// ----------------------------------------------------------------------------
// Relation editor (shared)
// ----------------------------------------------------------------------------
export function RelEditorModal({
  open,
  onClose,
  presetObjectId,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  presetObjectId?: string;
  editing?: ModelRelation;
}) {
  const { state, dispatch } = useApp();
  const [draft, setDraft] = useState<ModelRelation>({
    id: '',
    name: '',
    code: '',
    sourceObjectId: presetObjectId ?? state.objects[0]?.id ?? '',
    targetObjectId: state.objects[1]?.id ?? '',
    relationType: 'association',
    cardinality: 'one-to-many',
    sourceField: '',
    targetField: '',
    description: '',
    status: 'draft',
  });

  useEffect(() => {
    if (!open) return;
    if (editing) setDraft(editing);
    else
      setDraft({
        id: uid('rel'),
        name: '',
        code: '',
        sourceObjectId: presetObjectId ?? state.objects[0]?.id ?? '',
        targetObjectId: state.objects[1]?.id ?? '',
        relationType: 'association',
        cardinality: 'one-to-many',
        sourceField: '',
        targetField: '',
        description: '',
        status: 'draft',
      });
  }, [open, editing, presetObjectId]);

  const save = () => {
    dispatch({ type: editing ? 'update-relation' : 'add-relation', item: draft } as never);
    dispatch({ type: 'toast', message: editing ? '关系已更新' : '关系已新增' });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} width={560}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5">
        <h3 className="text-[14px] font-semibold text-ink">{editing ? '编辑模型关系' : '新增模型关系'}</h3>
        <p className="mt-0.5 text-[11.5px] text-faint">定义关系类型、基数与关联字段</p>
      </div>
      <div className="grid grid-cols-2 gap-3 px-5 py-4">
        <Field label="关系名称" required>
          <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </Field>
        <Field label="关系编码">
          <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
        </Field>
        <Field label="源对象" required>
          <Select value={draft.sourceObjectId} onChange={(e) => setDraft({ ...draft, sourceObjectId: e.target.value })}>
            {state.objects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="目标对象" required>
          <Select value={draft.targetObjectId} onChange={(e) => setDraft({ ...draft, targetObjectId: e.target.value })}>
            {state.objects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="关系类型">
          <Select value={draft.relationType} onChange={(e) => setDraft({ ...draft, relationType: e.target.value as ModelRelation['relationType'] })}>
            <option value="association">关联</option>
            <option value="composition">组合</option>
            <option value="aggregation">聚合</option>
            <option value="reference">引用</option>
          </Select>
        </Field>
        <Field label="关系基数">
          <Select value={draft.cardinality} onChange={(e) => setDraft({ ...draft, cardinality: e.target.value as ModelRelation['cardinality'] })}>
            <option value="one-to-one">一对一</option>
            <option value="one-to-many">一对多</option>
            <option value="many-to-many">多对多</option>
          </Select>
        </Field>
        <Field label="状态">
          <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })}>
            {statusOptions(draft.status)}
          </Select>
        </Field>
        <Field label="源关联字段">
          <TextInput value={draft.sourceField} placeholder="如 orderId" onChange={(e) => setDraft({ ...draft, sourceField: e.target.value })} />
        </Field>
        <Field label="目标关联字段">
          <TextInput value={draft.targetField} placeholder="如 orderId" onChange={(e) => setDraft({ ...draft, targetField: e.target.value })} />
        </Field>
        <Field label="说明" className="col-span-2">
          <TextArea value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button variant="primary" disabled={!draft.name.trim() || draft.sourceObjectId === draft.targetObjectId} onClick={save}>
          保存关系
        </Button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Context detail
// ----------------------------------------------------------------------------
export function ContextDetail({ contextId, onClose }: { contextId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const ctx = state.contexts.find((c) => c.id === contextId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<BoundedContext | null>(ctx ?? null);
  const [addAggOpen, setAddAggOpen] = useState(false);
  const [addRelOpen, setAddRelOpen] = useState(false);
  const [aggToAdd, setAggToAdd] = useState('');

  useEffect(() => setDraft(ctx ?? null), [ctx?.id]);
  if (!ctx || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(ctx);
  const aggs = contextAggregates(state, ctx.id);
  const objs = contextObjects(state, ctx.id);
  const available = state.aggregates.filter((a) => a.contextId !== ctx.id);
  const relatedRules = state.rules.filter((r) => r.contextId === ctx.id);
  const relatedCollabs = state.collabs.filter((c) => c.contextId === ctx.id);

  const save = () => {
    const merged = { ...draft, relations: ctx.relations };
    setDraft(merged);
    dispatch({ type: 'update-context', item: merged, change: '编辑上下文定义' });
    dispatch({ type: 'toast', message: '上下文已保存' });
  };

  const relationPeerName = (id: string) => contextName(state, id);
  const contextRelations = (() => {
    const seen = new Set<string>();
    return state.contexts
      .flatMap((c) => c.relations)
      .filter((r) => r.contextId === ctx.id || r.peerContextId === ctx.id)
      .filter((r) => {
        const other = r.contextId === ctx.id ? r.peerContextId : r.contextId;
        if (seen.has(other)) return false;
        seen.add(other);
        return true;
      });
  })();

  return (
    <>
      <DetailShell
        icon={contextIcon()}
        accent="border-[#DDE2FF] bg-[#EEF2FF] text-[#4F46E5]"
        eyebrow="限界上下文"
        title={ctx.name}
        badges={
          <>
            <StatusBadge status={ctx.status} />
            <Tag tone="brand">{ctx.type}</Tag>
            <Tag>{aggs.length} 个聚合</Tag>
            <Tag>{objs.length} 个对象</Tag>
          </>
        }
        description={ctx.description}
        tabs={[
          { value: 'basic', label: '定义' },
          { value: 'objects', label: '列表', count: objs.length },
          { value: 'aggregates', label: '关联的聚合', count: aggs.length },
          { value: 'relations', label: '上下文关系', count: contextRelations.length },
          { value: 'version', label: '版本与变更' },
        ]}
        tab={tab}
        onTab={setTab}
        onClose={onClose}
        actions={
          <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: 'context', targetId: ctx.id, targetName: ctx.name })}>
            影响分析
          </Button>
        }
      >
        {tab === 'basic' && (
          <div className="space-y-3">
            <Section title="上下文定义" desc="确定边界、归属团队与上下文类型" extra={<SaveBar dirty={dirty} onSave={save} onReset={() => setDraft(ctx)} />}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="上下文名称" required>
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="编码">
                  <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
                </Field>
                <Field label="上下文类型">
                  <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
                    <option>核心域</option>
                    <option>支撑域</option>
                    <option>通用域</option>
                  </Select>
                </Field>
                <Field label="归属团队">
                  <TextInput value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })} />
                </Field>
                <Field label="状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })}>
                    {statusOptions(draft.status)}
                  </Select>
                </Field>
                <Field label="描述" className="col-span-2">
                  <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                </Field>
              </div>
            </Section>
            <Section title="边界摘要" desc="上下文边界由聚合集合与协作契约共同界定">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: '聚合数量', value: aggs.length },
                  { label: '领域对象', value: objs.length },
                  { label: '协作契约', value: relatedCollabs.length },
                  { label: '业务规则', value: relatedRules.length },
                  { label: '行为动作', value: state.behaviors.filter((b) => aggs.some((a) => a.id === b.aggregateId)).length },
                  { label: '上下文关系', value: contextRelations.length },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                    <p className="text-[10.5px] uppercase tracking-wide text-faint">{s.label}</p>
                    <p className="mt-0.5 text-[16px] font-semibold text-ink">{s.value}</p>
                  </div>
                ))}
              </div>
            </Section>
          </div>
        )}

        {tab === 'objects' && (
          <Section title="上下文内的领域对象" desc="对象通过所属聚合自动纳入上下文" extra={<Tag>{objs.length} 个</Tag>}>
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                    <th className="px-3 py-2 font-medium">对象</th>
                    <th className="px-2 py-2 font-medium">类型</th>
                    <th className="px-2 py-2 font-medium">所属聚合</th>
                    <th className="px-2 py-2 font-medium">字段</th>
                    <th className="px-2 py-2 font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {objs.map((o) => (
                    <tr
                      key={o.id}
                      className="cursor-pointer border-t border-[#EEF2F8] hover:bg-[#FAFCFF]"
                      onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'object', id: o.id } })}
                    >
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          {objectIcon(o.objectType)}
                          {o.name}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-sub">{o.objectType === 'entity' ? '实体' : o.objectType === 'value' ? '值对象' : '枚举'}</td>
                      <td className="px-2 py-2 text-sub">{aggregateName(state, o.aggregateId)}</td>
                      <td className="px-2 py-2 text-sub">{o.fields.length}</td>
                      <td className="px-2 py-2">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                  {!objs.length && (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-[11.5px] text-faint">
                        暂无对象，请先关联聚合
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {tab === 'aggregates' && (
          <div className="space-y-3">
            <Section
              title="关联的聚合"
              desc="直接在此添加或移除聚合所属上下文，无需跳转聚合详情"
              extra={
                <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => setAddAggOpen(true)} disabled={!available.length}>
                  添加聚合
                </Button>
              }
            >
              <div className="grid grid-cols-2 gap-2">
                {aggs.map((a) => (
                  <div key={a.id} className="rounded-lg border border-line bg-white px-3 py-2">
                    <div className="flex items-center gap-2">
                      {aggregateIcon()}
                      <span className="text-[12.5px] font-medium text-ink">{a.name}</span>
                      <StatusBadge status={a.status} />
                      <div className="ml-auto flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'aggregate', id: a.id } })}>
                          查看
                        </Button>
                        <IconButton
                          label="移除关联"
                          className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                          onClick={() => {
                            dispatch({
                              type: 'update-aggregate',
                              item: { ...a, contextId: '' },
                              change: `从上下文「${ctx.name}」移除`,
                            });
                            dispatch({ type: 'toast', message: '聚合已从当前上下文移除', kind: 'warning' });
                          }}
                        >
                          <X size={12} />
                        </IconButton>
                      </div>
                    </div>
                    <p className="mt-1 text-[11px] text-faint">
                      聚合根：{objectName(state, a.rootObjectId)} · 成员 {a.memberIds.length} 个
                    </p>
                  </div>
                ))}
                {!aggs.length && <p className="col-span-2 py-3 text-center text-[11.5px] text-faint">当前上下文暂无聚合</p>}
              </div>
            </Section>
            <Section title="可添加的聚合" desc="来自其他上下文或未归属的聚合">
              <div className="space-y-1.5">
                {available.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5">
                    <span className="text-[12px] font-medium text-ink">{a.name}</span>
                    <Tag>{a.contextId ? contextName(state, a.contextId) : '未归属'}</Tag>
                    <span className="flex-1" />
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => {
                        dispatch({ type: 'update-aggregate', item: { ...a, contextId: ctx.id }, change: `纳入上下文「${ctx.name}」` });
                        dispatch({ type: 'toast', message: `已将「${a.name}」关联到当前上下文` });
                      }}
                    >
                      关联
                    </Button>
                  </div>
                ))}
                {!available.length && <p className="py-2 text-center text-[11.5px] text-faint">无其他可关联聚合</p>}
              </div>
            </Section>
            <Modal open={addAggOpen} onClose={() => setAddAggOpen(false)} width={460}>
              <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">添加聚合到上下文</div>
              <div className="space-y-3 px-5 py-4">
                <Field label="选择聚合">
                  <Select value={aggToAdd} onChange={(e) => setAggToAdd(e.target.value)}>
                    <option value="">请选择</option>
                    {available.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}（{a.contextId ? contextName(state, a.contextId) : '未归属'}）
                      </option>
                    ))}
                  </Select>
                </Field>
                <p className="text-[11px] text-faint">添加后该聚合及其成员对象将纳入当前上下文边界。</p>
              </div>
              <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
                <Button variant="ghost" onClick={() => setAddAggOpen(false)}>
                  取消
                </Button>
                <Button
                  variant="primary"
                  disabled={!aggToAdd}
                  onClick={() => {
                    const a = state.aggregates.find((x) => x.id === aggToAdd);
                    if (a) dispatch({ type: 'update-aggregate', item: { ...a, contextId: ctx.id }, change: `纳入上下文「${ctx.name}」` });
                    dispatch({ type: 'toast', message: '聚合已关联到当前上下文' });
                    setAggToAdd('');
                    setAddAggOpen(false);
                  }}
                >
                  确认添加
                </Button>
              </div>
            </Modal>
          </div>
        )}

        {tab === 'relations' && (
          <div className="space-y-3">
            <Section
              title="上下文关系"
              desc="上下文映射作为关系视图维护，不是独立的协作资产类型"
              extra={
                <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => setAddRelOpen(true)}>
                  新增关系
                </Button>
              }
            >
              <div className="space-y-2">
                {contextRelations.map((r) => {
                  const other = r.contextId === ctx.id ? r.peerContextId : r.contextId;
                  return (
                    <div key={r.id} className="flex items-start gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                      <Tag tone="brand">{r.type === 'upstream-downstream' ? '上下游' : r.type === 'partnership' ? '合作' : '共享内核'}</Tag>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-ink">
                          {ctx.name} <ArrowRight size={11} className="inline text-faint" /> {relationPeerName(other)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-faint">{r.description || '—'}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: other } })}>
                        查看上下文
                      </Button>
                    </div>
                  );
                })}
                {!contextRelations.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无上下文关系</p>}
              </div>
            </Section>
            <AddContextRelationModal open={addRelOpen} onClose={() => setAddRelOpen(false)} contextId={ctx.id} />
          </div>
        )}

        {tab === 'version' && <VersionPanel targetType="context" targetId={ctx.id} targetName={ctx.name} currentVersion="v1.4.0" />}
      </DetailShell>
    </>
  );
}

function AddContextRelationModal({ open, onClose, contextId }: { open: boolean; onClose: () => void; contextId: string }) {
  const { state, dispatch } = useApp();
  const [peer, setPeer] = useState('');
  const [type, setType] = useState<'upstream-downstream' | 'partnership' | 'shared-kernel'>('upstream-downstream');
  const [desc, setDesc] = useState('');
  const ctx = state.contexts.find((c) => c.id === contextId);

  return (
    <Modal open={open} onClose={onClose} width={460}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">新增上下文关系</div>
      <div className="space-y-3 px-5 py-4">
        <Field label="对端上下文" required>
          <Select value={peer} onChange={(e) => setPeer(e.target.value)}>
            <option value="">请选择</option>
            {state.contexts
              .filter((c) => c.id !== contextId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="关系类型">
          <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="upstream-downstream">上下游</option>
            <option value="partnership">合作</option>
            <option value="shared-kernel">共享内核</option>
          </Select>
        </Field>
        <Field label="说明">
          <TextArea value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button
          variant="primary"
          disabled={!peer || !ctx}
          onClick={() => {
            if (!ctx) return;
            const peerCtx = state.contexts.find((c) => c.id === peer);
            const rel = { id: uid('crel'), contextId: ctx.id, peerContextId: peer, type, description: desc };
            dispatch({
              type: 'update-context',
              item: { ...ctx, relations: [...ctx.relations, rel] },
              change: `新增与「${peerCtx?.name}」的上下文关系`,
            });
            if (peerCtx) {
              dispatch({
                type: 'update-context',
                item: {
                  ...peerCtx,
                  relations: [...peerCtx.relations, { id: uid('crel'), contextId: peer, peerContextId: ctx.id, type, description: desc }],
                },
                change: `新增与「${ctx.name}」的上下文关系`,
              });
            }
            dispatch({ type: 'toast', message: '上下文关系已新增' });
            setPeer('');
            setDesc('');
            onClose();
          }}
        >
          保存关系
        </Button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Aggregate detail
// ----------------------------------------------------------------------------
export function AggregateDetail({ aggregateId, onClose }: { aggregateId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const agg = state.aggregates.find((a) => a.id === aggregateId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<Aggregate | null>(agg ?? null);
  const [memberToAdd, setMemberToAdd] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => setDraft(agg ?? null), [agg?.id]);
  if (!agg || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(agg);
  const members = agg.memberIds.map((id) => state.objects.find((o) => o.id === id)).filter(Boolean) as DomainObject[];
  const behaviors = state.behaviors.filter((b) => b.aggregateId === agg.id);
  const transitions = state.transitions.filter((t) => t.aggregateId === agg.id);
  const available = state.objects.filter((o) => !agg.memberIds.includes(o.id));

  const patch = (p: Partial<Aggregate>) => setDraft({ ...draft, ...p });
  const save = () => {
    const members = agg.memberIds;
    const merged: Aggregate = {
      ...draft,
      memberIds: members,
      rootObjectId: members.includes(draft.rootObjectId) ? draft.rootObjectId : agg.rootObjectId,
    };
    setDraft(merged);
    dispatch({ type: 'update-aggregate', item: merged, change: '编辑聚合配置' });
    dispatch({ type: 'toast', message: '聚合已保存' });
  };

  return (
    <>
      <DetailShell
        icon={aggregateIcon()}
        accent="border-[#CDEFD8] bg-[#ECFDF3] text-[#15803D]"
        eyebrow={contextName(state, agg.contextId)}
        title={agg.name}
        badges={
          <>
            <StatusBadge status={agg.status} />
            <Tag>{agg.memberIds.length} 个成员</Tag>
            <Tag>{behaviors.length} 个动作</Tag>
            <Tag>{agg.version}</Tag>
          </>
        }
        description={agg.description}
        tabs={[
          { value: 'basic', label: '基本信息' },
          { value: 'members', label: '聚合成员', count: members.length },
          { value: 'behaviors', label: '聚合动作', count: behaviors.length },
          { value: 'transitions', label: '状态转换', count: transitions.length },
          { value: 'version', label: '版本与变更' },
        ]}
        tab={tab}
        onTab={setTab}
        onClose={onClose}
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: 'aggregate', targetId: agg.id, targetName: agg.name })}>
              影响分析
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Rocket size={13} />}
              onClick={() => {
                dispatch({ type: 'update-aggregate', item: { ...agg, published: true, status: 'published' }, change: '发布聚合版本' });
                dispatch({ type: 'toast', message: `${agg.name} 已发布` });
              }}
            >
              发布
            </Button>
          </>
        }
      >
        {tab === 'basic' && (
          <div className="space-y-3">
            <Section title="聚合定义" desc="设置上下文归属、聚合根与一致性边界" extra={<SaveBar dirty={dirty} onSave={save} onReset={() => setDraft(agg)} />}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="聚合名称" required>
                  <TextInput value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
                </Field>
                <Field label="聚合编码">
                  <TextInput value={draft.code} onChange={(e) => patch({ code: e.target.value })} />
                </Field>
                <Field label="所属上下文" required>
                  <Select value={draft.contextId} onChange={(e) => patch({ contextId: e.target.value })}>
                    <option value="">未归属</option>
                    {state.contexts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="聚合根" required>
                  <Select value={draft.rootObjectId} onChange={(e) => patch({ rootObjectId: e.target.value })}>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="状态">
                  <Select value={draft.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                    {statusOptions(draft.status)}
                  </Select>
                </Field>
                <Field label="版本号">
                  <TextInput value={draft.version} onChange={(e) => patch({ version: e.target.value })} />
                </Field>
                <Field label="一致性边界" className="col-span-2" hint="描述聚合内需要强一致的范围">
                  <TextArea value={draft.boundary} onChange={(e) => patch({ boundary: e.target.value })} />
                </Field>
                <Field label="描述" className="col-span-2">
                  <TextArea value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
                </Field>
              </div>
            </Section>
            <Section title="危险操作" desc="删除聚合后成员对象将变为未归属">
              <Button variant="danger" size="sm" icon={<Trash2 size={13} />} onClick={() => setConfirm(true)}>
                删除聚合
              </Button>
            </Section>
          </div>
        )}

        {tab === 'members' && (
          <Section
            title="聚合成员"
            desc="设置聚合根、增删成员并维护一致性边界"
            extra={
              <div className="flex items-center gap-1.5">
                <Select value={draft.rootObjectId} onChange={(e) => patch({ rootObjectId: e.target.value })} className="w-[180px]">
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      根：{m.name}
                    </option>
                  ))}
                </Select>
                <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => setAddOpen(true)} disabled={!available.length}>
                  添加成员
                </Button>
              </div>
            }
          >
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                  {objectIcon(m.objectType)}
                  <span className="text-[12.5px] font-medium text-ink">{m.name}</span>
                  {agg.rootObjectId === m.id ? <Tag tone="brand">聚合根</Tag> : <Tag>成员</Tag>}
                  <Tag>{m.objectType === 'entity' ? '实体' : m.objectType === 'value' ? '值对象' : '枚举'}</Tag>
                  <span className="flex-1 text-[11px] text-faint">{m.fields.length} 个字段</span>
                  {agg.rootObjectId !== m.id && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'update-aggregate', item: { ...agg, rootObjectId: m.id }, change: `将聚合根设置为「${m.name}」` })}>
                        设为聚合根
                      </Button>
                      <IconButton
                        label="移出聚合"
                        className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                        onClick={() => {
                          dispatch({
                            type: 'update-aggregate',
                            item: { ...agg, memberIds: agg.memberIds.filter((id) => id !== m.id) },
                            change: `移出成员「${m.name}」`,
                          });
                          dispatch({
                            type: 'update-object',
                            item: { ...m, aggregateId: null },
                            change: `从聚合「${agg.name}」移出`,
                          });
                        }}
                      >
                        <X size={12} />
                      </IconButton>
                    </>
                  )}
                </div>
              ))}
              {!members.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无成员</p>}
            </div>
            <div className="mt-3 rounded-lg border border-[#FDE3BF] bg-[#FFF9F0] px-3 py-2 text-[11.5px] text-[#92400E]">
              <span className="font-medium">一致性边界：</span>
              {draft.boundary || '尚未定义'}
            </div>
            <Modal open={addOpen} onClose={() => setAddOpen(false)} width={460}>
              <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">添加聚合成员</div>
              <div className="space-y-3 px-5 py-4">
                <Field label="选择领域对象">
                  <Select value={memberToAdd} onChange={(e) => setMemberToAdd(e.target.value)}>
                    <option value="">请选择</option>
                    {available.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}（{aggregateName(state, o.aggregateId)}）
                      </option>
                    ))}
                  </Select>
                </Field>
                <p className="text-[11px] text-faint">添加后对象将归属当前聚合；若原属其他聚合，会自动迁移。</p>
              </div>
              <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
                <Button variant="ghost" onClick={() => setAddOpen(false)}>
                  取消
                </Button>
                <Button
                  variant="primary"
                  disabled={!memberToAdd}
                  onClick={() => {
                    const obj = state.objects.find((o) => o.id === memberToAdd);
                    if (obj) {
                      dispatch({ type: 'update-aggregate', item: { ...agg, memberIds: [...agg.memberIds, obj.id] }, change: `新增成员「${obj.name}」` });
                      dispatch({ type: 'update-object', item: { ...obj, aggregateId: agg.id }, change: `归属聚合「${agg.name}」` });
                    }
                    dispatch({ type: 'toast', message: '成员已添加' });
                    setMemberToAdd('');
                    setAddOpen(false);
                  }}
                >
                  确认添加
                </Button>
              </div>
            </Modal>
          </Section>
        )}

        {tab === 'behaviors' && (
          <Section
            title="聚合动作"
            desc="聚合上的领域行为，可脚本或编排实现"
            extra={
              <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => dispatch({ type: 'open-create', kind: 'behavior' })}>
                新建动作
              </Button>
            }
          >
            <div className="space-y-2">
              {behaviors.map((b) => (
                <button
                  key={b.id}
                  onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'behavior', id: b.id } })}
                  className="flex w-full items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-left hover:border-[#D7E6FF] hover:bg-brand-soft/30"
                >
                  <Zap size={13} className="text-brand" />
                  <span className="text-[12.5px] font-medium text-ink">{b.name}</span>
                  <Tag tone="brand">{b.type === 'script' ? '脚本' : '编排'}</Tag>
                  <PublishBadge status={b.status} />
                  <span className="flex-1 text-[11px] text-faint">{b.description}</span>
                  <ChevronRight size={14} className="text-faint" />
                </button>
              ))}
              {!behaviors.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无聚合动作</p>}
            </div>
          </Section>
        )}

        {tab === 'transitions' && (
          <Section
            title="状态转换"
            desc="状态转换作为独立建模对象，可被聚合动作引用"
            extra={<Tag>{transitions.length} 条</Tag>}
          >
            <div className="space-y-2">
              {transitions.map((t) => (
                <button
                  key={t.id}
                  onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'transition', id: t.id } })}
                  className="flex w-full items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-left hover:border-[#D7E6FF] hover:bg-brand-soft/30"
                >
                  <Tag>{t.fromState}</Tag>
                  <ArrowRight size={12} className="text-faint" />
                  <Tag tone="brand">{t.toState}</Tag>
                  <span className="ml-1 text-[12.5px] font-medium text-ink">{t.name}</span>
                  <span className="flex-1 text-[11px] text-faint">触发动作：{t.behaviorIds.map((id) => behaviorName(state, id)).join('、') || '未关联'}</span>
                  <StatusBadge status={t.status} />
                </button>
              ))}
              {!transitions.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无状态转换</p>}
            </div>
          </Section>
        )}

        {tab === 'version' && <VersionPanel targetType="aggregate" targetId={agg.id} targetName={agg.name} currentVersion={agg.version} />}
      </DetailShell>

      <ConfirmDialog
        open={confirm}
        title={`删除聚合「${agg.name}」`}
        desc="聚合删除后其成员对象会变为未归属，相关动作仍保留但失去聚合引用。"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'delete-item', targetType: 'aggregate', id: agg.id, name: agg.name });
          dispatch({ type: 'toast', message: '聚合已删除', kind: 'warning' });
          setConfirm(false);
          onClose();
        }}
      />
    </>
  );
}

// ----------------------------------------------------------------------------
// Behavior detail
// ----------------------------------------------------------------------------
export function BehaviorDetail({ behaviorId, onClose }: { behaviorId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const behavior = state.behaviors.find((b) => b.id === behaviorId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<Behavior | null>(behavior ?? null);
  const [type, setType] = useState<'script' | 'orchestration'>(behavior?.type ?? 'script');

  useEffect(() => {
    setDraft(behavior ?? null);
    if (behavior) setType(behavior.type);
  }, [behavior?.id]);

  if (!behavior || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(behavior);
  const agg = state.aggregates.find((a) => a.id === behavior.aggregateId);
  const published = behavior.status === 'published';

  const saveBasic = () => {
    const merged: Behavior = {
      ...draft,
      inputs: behavior.inputs,
      outputs: behavior.outputs,
      scripts: behavior.scripts,
      orchestration: behavior.orchestration,
    };
    setDraft(merged);
    dispatch({ type: 'update-behavior', item: merged, change: '编辑行为基本信息与参数' });
    dispatch({ type: 'toast', message: '行为已保存' });
  };

  const runAggregateCheck = () => {
    const issues: string[] = [];
    if (!behavior.aggregateId) issues.push('未归属聚合');
    if (agg && agg.status === 'draft') issues.push('所属聚合仍为草稿状态');
    if (!behavior.inputs.length) issues.push('未定义输入参数');
    if (agg && !agg.published) issues.push('聚合尚未发布');
    if (issues.length) dispatch({ type: 'toast', message: `聚合检查：${issues[0]}`, kind: 'warning' });
    else dispatch({ type: 'toast', message: '聚合检查通过：归属有效、参数完整' });
  };

  return (
    <DetailShell
      icon={<Zap size={15} />}
      accent="border-[#FDE3BF] bg-[#FFF7ED] text-[#B45309]"
      eyebrow={`${contextName(state, agg?.contextId)} / ${aggregateName(state, behavior.aggregateId)}`}
      title={behavior.name}
      badges={
        <>
          <PublishBadge status={behavior.status} />
          <Tag tone="brand">{behavior.type === 'script' ? '脚本实现' : '编排实现'}</Tag>
          <Tag>{behavior.version}</Tag>
        </>
      }
      description={behavior.description}
      tabs={[
        { value: 'basic', label: '基本信息' },
        { value: 'design', label: '动作设计' },
        { value: 'version', label: '版本与变更' },
      ]}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      actions={
        <>
          <Button size="sm" variant="secondary" icon={<CheckCircle2 size={13} />} onClick={runAggregateCheck}>
            聚合检查
          </Button>
          <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: 'behavior', targetId: behavior.id, targetName: behavior.name })}>
            影响分析
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Rocket size={13} />}
            onClick={() => {
              dispatch({ type: 'publish', targetType: 'behavior', targetId: behavior.id, name: behavior.name, published: !published });
              dispatch({ type: 'toast', message: published ? '已撤回为草稿' : '动作已发布', kind: published ? 'warning' : 'success' });
            }}
          >
            {published ? '撤回草稿' : '发布版本'}
          </Button>
        </>
      }
    >
      {tab === 'basic' && (
        <div className="space-y-3">
          <Section title="基本信息" desc="动作必须归属聚合，发布前需通过聚合检查" extra={<SaveBar dirty={dirty} onSave={saveBasic} onReset={() => setDraft(behavior)} />}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="动作名称" required>
                <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </Field>
              <Field label="动作编码">
                <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
              </Field>
              <Field label="归属聚合" required>
                <Select value={draft.aggregateId} onChange={(e) => setDraft({ ...draft, aggregateId: e.target.value })}>
                  {state.aggregates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {contextName(state, a.contextId)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="发布状态">
                <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Behavior['status'] })}>
                  <option value="draft">草稿</option>
                  <option value="published">已发布</option>
                </Select>
              </Field>
              <Field label="版本号">
                <TextInput value={draft.version} onChange={(e) => setDraft({ ...draft, version: e.target.value })} />
              </Field>
              <Field label="实现方式" hint="脚本与编排可切换查看，内容互不覆盖">
                <Select
                  value={draft.type}
                  onChange={(e) => {
                    const t = e.target.value as Behavior['type'];
                    setDraft({ ...draft, type: t });
                    setType(t);
                  }}
                >
                  <option value="script">脚本</option>
                  <option value="orchestration">编排</option>
                </Select>
              </Field>
              <Field label="描述" className="col-span-2">
                <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </Field>
            </div>
          </Section>

          <div className="grid grid-cols-2 gap-3">
            <ParamTable
              title="输入参数"
              desc="动作执行所需入参"
              params={behavior.inputs}
              onChange={(inputs, change) => dispatch({ type: 'update-behavior', item: { ...behavior, inputs }, change })}
            />
            <ParamTable
              title="输出参数"
              desc="动作执行返回结果"
              params={behavior.outputs}
              onChange={(outputs, change) => dispatch({ type: 'update-behavior', item: { ...behavior, outputs }, change })}
            />
          </div>

          <Section title="聚合校验" desc="校验归属聚合、聚合发布状态与参数完整性">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <Tag tone={agg ? 'success' : 'danger'}>{agg ? `归属：${agg.name}` : '未归属聚合'}</Tag>
              <Tag tone={agg?.published ? 'success' : 'warning'}>{agg?.published ? '聚合已发布' : '聚合未发布'}</Tag>
              <Tag tone={behavior.inputs.length ? 'success' : 'warning'}>{behavior.inputs.length ? `输入参数 ${behavior.inputs.length} 个` : '缺少输入参数'}</Tag>
              <Tag tone={behavior.outputs.length ? 'success' : 'warning'}>{behavior.outputs.length ? `输出参数 ${behavior.outputs.length} 个` : '缺少输出参数'}</Tag>
              <Button size="sm" variant="secondary" onClick={runAggregateCheck} icon={<CheckCircle2 size={12} />}>
                执行检查
              </Button>
            </div>
          </Section>

          <Section title="状态转换引用" desc="该动作触发或参与的状态转换">
            <div className="space-y-1.5">
              {state.transitions
                .filter((t) => t.behaviorIds.includes(behavior.id))
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'transition', id: t.id } })}
                    className="flex w-full items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-left hover:border-[#D7E6FF]"
                  >
                    <Tag>{t.fromState}</Tag>
                    <ArrowRight size={11} className="text-faint" />
                    <Tag tone="brand">{t.toState}</Tag>
                    <span className="text-[12px] font-medium text-ink">{t.name}</span>
                    <span className="flex-1" />
                    <StatusBadge status={t.status} />
                  </button>
                ))}
              {!state.transitions.some((t) => t.behaviorIds.includes(behavior.id)) && <p className="py-2 text-center text-[11.5px] text-faint">暂无状态转换引用</p>}
            </div>
          </Section>
        </div>
      )}

      {tab === 'design' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-2.5">
            <div>
              <p className="text-[12.5px] font-semibold text-ink">实现方式</p>
              <p className="text-[11px] text-faint">脚本与编排两套配置同时保留，切换不会丢失内容</p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-[#F4F7FC] p-[3px]">
              <button
                onClick={() => {
                  setType('script');
                  setDraft({ ...draft, type: 'script' });
                  if (behavior.type !== 'script') dispatch({ type: 'update-behavior', item: { ...behavior, type: 'script' }, change: '切换为脚本实现' });
                }}
                className={cx('h-7 rounded-md px-3 text-[11.5px] font-medium', type === 'script' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
              >
                脚本
              </button>
              <button
                onClick={() => {
                  setType('orchestration');
                  setDraft({ ...draft, type: 'orchestration' });
                  if (behavior.type !== 'orchestration') dispatch({ type: 'update-behavior', item: { ...behavior, type: 'orchestration' }, change: '切换为编排实现' });
                }}
                className={cx('h-7 rounded-md px-3 text-[11.5px] font-medium', type === 'orchestration' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
              >
                编排
              </button>
            </div>
          </div>
          {type === 'script' ? (
            <ScriptPanel
              scripts={behavior.scripts}
              onToast={(msg, kind) => dispatch({ type: 'toast', message: msg, kind })}
              onChange={(scripts, change) => dispatch({ type: 'update-behavior', item: { ...behavior, scripts }, change })}
            />
          ) : (
            <EngineDesigner
              design={behavior.orchestration}
              title="行为执行流程编排"
              desc="聚合动作内部步骤：添加节点、调整顺序、配置调用目标与条件分支"
              onChange={(orchestration, change) => dispatch({ type: 'update-behavior', item: { ...behavior, orchestration }, change })}
            />
          )}
          <Section title="发布" desc="发布后动作进入已发布状态，供业务流程编排调用">
            <div className="flex items-center gap-2">
              <PublishBadge status={behavior.status} />
              <span className="text-[11.5px] text-faint">{behavior.version}</span>
              <span className="flex-1" />
              <Button
                size="sm"
                variant="primary"
                icon={<Rocket size={12} />}
                onClick={() => dispatch({ type: 'publish', targetType: 'behavior', targetId: behavior.id, name: behavior.name, published: true })}
              >
                发布当前版本
              </Button>
            </div>
          </Section>
        </div>
      )}

      {tab === 'version' && <VersionPanel targetType="behavior" targetId={behavior.id} targetName={behavior.name} currentVersion={behavior.version} />}
    </DetailShell>
  );
}

// ----------------------------------------------------------------------------
// Transition detail
// ----------------------------------------------------------------------------
export function TransitionDetail({ transitionId, onClose }: { transitionId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const tr = state.transitions.find((t) => t.id === transitionId);
  const [draft, setDraft] = useState<StateTransition | null>(tr ?? null);

  useEffect(() => setDraft(tr ?? null), [tr?.id]);
  if (!tr || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(tr);
  const agg = state.aggregates.find((a) => a.id === tr.aggregateId);
  const behaviors = state.behaviors.filter((b) => b.aggregateId === tr.aggregateId);

  return (
    <DetailShell
      icon={<GitBranch size={15} />}
      accent="border-[#DDE2FF] bg-[#EEF2FF] text-[#4F46E5]"
      eyebrow={`状态转换 · ${aggregateName(state, tr.aggregateId)}`}
      title={tr.name}
      badges={
        <>
          <StatusBadge status={tr.status} />
          <Tag>{tr.fromState}</Tag>
          <ArrowRight size={12} className="text-faint" />
          <Tag tone="brand">{tr.toState}</Tag>
        </>
      }
      description={tr.description}
      tabs={[
        { value: 'basic', label: '状态转换定义' },
        { value: 'version', label: '版本与变更' },
      ]}
      tab="basic"
      onTab={() => undefined}
      onClose={onClose}
      actions={
        <Button
          size="sm"
          variant="danger"
          icon={<Trash2 size={13} />}
          onClick={() => {
            dispatch({ type: 'delete-transition', id: tr.id, name: tr.name });
            dispatch({ type: 'toast', message: '状态转换已删除', kind: 'warning' });
            onClose();
          }}
        >
          删除
        </Button>
      }
    >
      <div className="space-y-3">
        <Section title="状态转换" desc="独立建模的原状态 → 目标状态，并关联触发行为" extra={<SaveBar dirty={dirty} onSave={() => {
          dispatch({ type: 'update-transition', item: draft });
          dispatch({ type: 'toast', message: '状态转换已保存' });
        }} onReset={() => setDraft(tr)} />}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="转换名称" required>
              <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <Field label="编码">
              <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
            </Field>
            <Field label="所属聚合">
              <Select value={draft.aggregateId} onChange={(e) => setDraft({ ...draft, aggregateId: e.target.value })}>
                {state.aggregates.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="状态">
              <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })}>
                {statusOptions(draft.status)}
              </Select>
            </Field>
            <Field label="原状态" required>
              <TextInput value={draft.fromState} onChange={(e) => setDraft({ ...draft, fromState: e.target.value })} />
            </Field>
            <Field label="目标状态" required>
              <TextInput value={draft.toState} onChange={(e) => setDraft({ ...draft, toState: e.target.value })} />
            </Field>
            <Field label="触发行为" className="col-span-2" hint="可多选，行为需属于同一聚合">
              <div className="flex flex-wrap gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                {behaviors.map((b) => (
                  <Checkbox
                    key={b.id}
                    checked={draft.behaviorIds.includes(b.id)}
                    onChange={(v) =>
                      setDraft({
                        ...draft,
                        behaviorIds: v ? [...draft.behaviorIds, b.id] : draft.behaviorIds.filter((id) => id !== b.id),
                      })
                    }
                    label={b.name}
                  />
                ))}
                {!behaviors.length && <span className="text-[11.5px] text-faint">该聚合暂无行为</span>}
              </div>
            </Field>
            <Field label="描述" className="col-span-2">
              <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </Field>
          </div>
        </Section>
        <Section title="状态链路预览" desc={`${contextName(state, agg?.contextId)} · ${aggregateName(state, tr.aggregateId)}`}>
          <div className="flex items-center gap-2">
            <Tag className="px-2 py-1">{tr.fromState}</Tag>
            <ArrowRight size={14} className="text-faint" />
            <Tag tone="brand" className="px-2 py-1">
              {tr.toState}
            </Tag>
            <span className="ml-2 text-[11px] text-faint">触发行为：{tr.behaviorIds.map((id) => behaviorName(state, id)).join('、') || '未关联'}</span>
          </div>
        </Section>
        <VersionPanel targetType="behavior" targetId={tr.id} targetName={tr.name} currentVersion="v1.0.0" />
      </div>
    </DetailShell>
  );
}

// ----------------------------------------------------------------------------
// Rule detail
// ----------------------------------------------------------------------------
export function RuleDetail({ ruleId, onClose }: { ruleId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const rule = state.rules.find((r) => r.id === ruleId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<BusinessRule | null>(rule ?? null);
  const [targetSearch, setTargetSearch] = useState('');
  const [convertConfirm, setConvertConfirm] = useState(false);

  useEffect(() => setDraft(rule ?? null), [rule?.id]);
  if (!rule || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(rule);
  const published = rule.status === 'published';

  const save = () => {
    const merged: BusinessRule = {
      ...draft,
      targets: rule.targets,
      behaviorIds: rule.behaviorIds,
      conditions: rule.conditions,
      expression: rule.expression,
      engine: rule.engine,
      testCases: rule.testCases,
      testRecords: rule.testRecords,
    };
    setDraft(merged);
    dispatch({ type: 'update-rule', item: merged, change: '编辑规则基本信息' });
    dispatch({ type: 'toast', message: '规则已保存' });
  };

  const convertToEngine = () => {
    const rows = rule.conditions.map((c, i) => ({
      id: uid('row'),
      condition: `${c.field} ${c.operator} ${c.value}`,
      result: i === 0 ? '通过' : '通过（组合条件）',
      priority: i + 1,
    }));
    const engine = {
      ...rule.engine,
      kind: 'decision' as const,
      decisions: rows.length ? rows : rule.engine.decisions,
      name: `${rule.name}决策表`,
    };
    dispatch({
      type: 'update-rule',
      item: { ...rule, mode: 'engine', engine },
      change: '一键转换为规则引擎，保留原条件为初始决策行',
    });
    setDraft({ ...draft, mode: 'engine', engine });
    dispatch({ type: 'toast', message: '已转换为规则引擎模式，原条件已保留为决策行' });
    setConvertConfirm(false);
  };

  const validateExpression = () => {
    const issues: string[] = [];
    if (!rule.expression.trim()) issues.push('表达式为空');
    if (!rule.conditions.length) issues.push('缺少条件');
    if (rule.conditions.some((c) => !c.field || !c.value)) issues.push('存在不完整的条件');
    if (issues.length) dispatch({ type: 'toast', message: `表达式校验失败：${issues[0]}`, kind: 'warning' });
    else dispatch({ type: 'toast', message: '表达式校验通过' });
  };

  const filteredObjects = state.objects.filter((o) => o.name.includes(targetSearch) || o.code.toLowerCase().includes(targetSearch.toLowerCase()));

  return (
    <>
      <DetailShell
        icon={<Megaphone size={15} />}
        accent="border-[#FAD4D4] bg-[#FEF2F2] text-[#B91C1C]"
        eyebrow={`${contextName(state, rule.contextId)} / 业务规则`}
        title={rule.name}
        badges={
          <>
            <PublishBadge status={rule.status} />
            <Tag tone="brand">{rule.mode === 'expression' ? '条件表达式模式' : '规则引擎模式'}</Tag>
            <Tag>{rule.priorityLevel === 'high' ? '高优先级' : rule.priorityLevel === 'medium' ? '中优先级' : '低优先级'}</Tag>
            <Tag>{rule.version}</Tag>
          </>
        }
        description={rule.description}
        tabs={[
          { value: 'basic', label: '基本信息' },
          { value: 'design', label: '规则设计' },
          { value: 'relation', label: '关联关系', count: rule.targets.length + rule.behaviorIds.length },
          { value: 'test', label: '测试用例', count: rule.testCases.length },
          { value: 'version', label: '版本与变更' },
        ]}
        tab={tab}
        onTab={setTab}
        onClose={onClose}
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: 'rule', targetId: rule.id, targetName: rule.name })}>
              影响分析
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Rocket size={13} />}
              onClick={() => dispatch({ type: 'publish', targetType: 'rule', targetId: rule.id, name: rule.name, published: !published })}
            >
              {published ? '撤回草稿' : '发布版本'}
            </Button>
          </>
        }
      >
        {tab === 'basic' && (
          <div className="space-y-3">
            <Section title="规则定义" desc="规则级优先级与冲突策略决定同对象规则的执行顺序" extra={<SaveBar dirty={dirty} onSave={save} onReset={() => setDraft(rule)} />}>
              <div className="grid grid-cols-3 gap-3">
                <Field label="规则名称" required className="col-span-2">
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="规则编码">
                  <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
                </Field>
                <Field label="所属上下文">
                  <Select value={draft.contextId} onChange={(e) => setDraft({ ...draft, contextId: e.target.value })}>
                    {state.contexts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="优先级值" hint="数值越小越先执行">
                  <TextInput type="number" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) })} />
                </Field>
                <Field label="优先级级别">
                  <Select value={draft.priorityLevel} onChange={(e) => setDraft({ ...draft, priorityLevel: e.target.value as BusinessRule['priorityLevel'] })}>
                    <option value="high">高</option>
                    <option value="medium">中</option>
                    <option value="low">低</option>
                  </Select>
                </Field>
                <Field label="冲突策略" className="col-span-2">
                  <Select value={draft.conflictPolicy} onChange={(e) => setDraft({ ...draft, conflictPolicy: e.target.value as BusinessRule['conflictPolicy'] })}>
                    {Object.entries(CONFLICT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="发布状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as BusinessRule['status'] })}>
                    <option value="draft">草稿</option>
                    <option value="published">已发布</option>
                  </Select>
                </Field>
                <Field label="版本号">
                  <TextInput value={draft.version} onChange={(e) => setDraft({ ...draft, version: e.target.value })} />
                </Field>
                <Field label="描述" className="col-span-3">
                  <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                </Field>
              </div>
            </Section>
            <ConflictPanel
              rule={rule}
              onToast={(msg, kind) => dispatch({ type: 'toast', message: msg, kind })}
              onRecord={() =>
                dispatch({
                  type: 'update-rule',
                  item: rule,
                  change: `冲突检测：${state.rules.filter((r) => r.id !== rule.id && r.targets.some((t) => rule.targets.includes(t))).length} 条同对象规则`,
                })
              }
            />
          </div>
        )}

        {tab === 'design' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 py-2.5">
              <div>
                <p className="text-[12.5px] font-semibold text-ink">规则实现模式</p>
                <p className="text-[11px] text-faint">
                  {draft.mode === 'expression'
                    ? '条件表达式模式：条件 + 表达式，适用于可读性强的简单规则'
                    : '规则引擎模式：决策表替代条件表达式，适用于复杂分支'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-[#F4F7FC] p-[3px]">
                  <button
                    onClick={() => {
                      setDraft({ ...draft, mode: 'expression' });
                      dispatch({ type: 'update-rule', item: { ...rule, mode: 'expression' }, change: '切换为条件表达式模式' });
                    }}
                    className={cx('h-7 rounded-md px-3 text-[11.5px] font-medium', draft.mode === 'expression' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
                  >
                    条件表达式模式
                  </button>
                  <button
                    onClick={() => setConvertConfirm(true)}
                    className={cx('h-7 rounded-md px-3 text-[11.5px] font-medium', draft.mode === 'engine' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
                  >
                    规则引擎模式
                  </button>
                </div>
                {draft.mode === 'expression' && (
                  <Button size="sm" variant="primary" icon={<Sparkles size={12} />} onClick={() => setConvertConfirm(true)}>
                    一键转换为规则引擎
                  </Button>
                )}
              </div>
            </div>

            {draft.mode === 'expression' ? (
              <>
                <ConditionTable
                  rule={rule}
                  onChange={(updater, change) => dispatch({ type: 'update-rule', item: updater(rule), change })}
                />
                <Section
                  title="规则表达式"
                  desc="表达式由条件字段与变量组合而成，可执行校验"
                  extra={
                    <Button size="sm" variant="secondary" icon={<CheckCircle2 size={12} />} onClick={validateExpression}>
                      校验表达式
                    </Button>
                  }
                >
                  <TextArea
                    className="font-mono text-[12px]"
                    value={rule.expression}
                    onChange={(e) => dispatch({ type: 'update-rule', item: { ...rule, expression: e.target.value }, change: '修改规则表达式' })}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rule.conditions.map((c) => (
                      <Tag key={c.id} tone="brand">
                        {c.field} {c.operator} {c.value}
                      </Tag>
                    ))}
                  </div>
                </Section>
              </>
            ) : (
              <>
                <EngineDesigner
                  design={rule.engine}
                  title="规则引擎 · 决策表"
                  desc="规则条件与表达式由决策表替代实现，原条件保留为初始决策行"
                  onChange={(engine, change) => dispatch({ type: 'update-rule', item: { ...rule, engine }, change })}
                />
                <Section title="实现说明" desc="规则引擎不是并列类型，而是条件表达式模式的替代实现">
                  <div className="flex items-start gap-2 rounded-lg border border-[#DBE8FF] bg-brand-soft/50 px-3 py-2 text-[11.5px] leading-5 text-[#1E40AF]">
                    <CircleAlert size={14} className="mt-0.5 shrink-0" />
                    当前规则使用规则引擎模式。切换回条件表达式模式不会删除决策表，两套配置均保留，可随时回退。
                  </div>
                </Section>
              </>
            )}
            <Section title="条件到决策行的映射" desc="转换后保留原始条件，便于追溯">
              <div className="flex flex-wrap gap-1.5">
                {rule.conditions.map((c) => (
                  <Tag key={c.id}>
                    {c.field} {c.operator} {c.value}
                  </Tag>
                ))}
                {!rule.conditions.length && <span className="text-[11.5px] text-faint">暂无原条件</span>}
              </div>
            </Section>
          </div>
        )}

        {tab === 'relation' && (
          <div className="space-y-3">
            <Section
              title="关联对象"
              desc="可多选规则作用的领域对象，保存后可在关系视图跳转"
              extra={
                <div className="flex items-center gap-2">
                  <TextInput placeholder="搜索对象" value={targetSearch} onChange={(e) => setTargetSearch(e.target.value)} className="w-[160px]" />
                  <Tag>{rule.targets.length} 已选</Tag>
                </div>
              }
            >
              <div className="grid grid-cols-2 gap-2">
                {filteredObjects.map((o) => {
                  const checked = rule.targets.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      onClick={() =>
                        dispatch({
                          type: 'update-rule',
                          item: { ...rule, targets: checked ? rule.targets.filter((id) => id !== o.id) : [...rule.targets, o.id] },
                          change: `${checked ? '取消' : '新增'}关联对象「${o.name}」`,
                        })
                      }
                      className={cx(
                        'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors',
                        checked ? 'border-[#D7E6FF] bg-brand-soft/60' : 'border-line bg-white hover:bg-[#FAFCFF]',
                      )}
                    >
                      <span
                        className={cx(
                          'flex h-[15px] w-[15px] items-center justify-center rounded border',
                          checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white',
                        )}
                      >
                        {checked && <CheckCircle2 size={11} />}
                      </span>
                      <span className="text-[12px] font-medium text-ink">{o.name}</span>
                      <Tag>{aggregateName(state, o.aggregateId)}</Tag>
                      <span className="flex-1" />
                      <StatusBadge status={o.status} />
                    </button>
                  );
                })}
              </div>
            </Section>
            <Section title="关联行为" desc="规则作为该行为的前置校验，可多选">
              <div className="grid grid-cols-2 gap-2">
                {state.behaviors.map((b) => {
                  const checked = rule.behaviorIds.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      onClick={() =>
                        dispatch({
                          type: 'update-rule',
                          item: { ...rule, behaviorIds: checked ? rule.behaviorIds.filter((id) => id !== b.id) : [...rule.behaviorIds, b.id] },
                          change: `${checked ? '取消' : '新增'}关联行为「${b.name}」`,
                        })
                      }
                      className={cx(
                        'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors',
                        checked ? 'border-[#D7E6FF] bg-brand-soft/60' : 'border-line bg-white hover:bg-[#FAFCFF]',
                      )}
                    >
                      <span
                        className={cx(
                          'flex h-[15px] w-[15px] items-center justify-center rounded border',
                          checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white',
                        )}
                      >
                        {checked && <CheckCircle2 size={11} />}
                      </span>
                      <span className="text-[12px] font-medium text-ink">{b.name}</span>
                      <Tag>{aggregateName(state, b.aggregateId)}</Tag>
                      <span className="flex-1" />
                      <PublishBadge status={b.status} />
                    </button>
                  );
                })}
              </div>
            </Section>
            <Section title="关系跳转" desc="从规则直接跳转到关联对象或行为">
              <div className="flex flex-wrap gap-1.5">
                {rule.targets.map((id) => (
                  <button
                    key={id}
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'object', id } })}
                    className="inline-flex items-center gap-1 rounded-md border border-[#DBE8FF] bg-brand-soft px-2 py-1 text-[11.5px] text-brand hover:bg-[#E6F0FF]"
                  >
                    {objectName(state, id)} <ExternalLink size={10} />
                  </button>
                ))}
                {rule.behaviorIds.map((id) => (
                  <button
                    key={id}
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'behavior', id } })}
                    className="inline-flex items-center gap-1 rounded-md border border-[#FDE3BF] bg-[#FFF7ED] px-2 py-1 text-[11.5px] text-[#B45309] hover:bg-[#FFF1DF]"
                  >
                    {behaviorName(state, id)} <ExternalLink size={10} />
                  </button>
                ))}
              </div>
            </Section>
          </div>
        )}

        {tab === 'test' && (
          <TestCasePanel
            rule={rule}
            onFix={() => setTab('design')}
            onToast={(msg, kind) => dispatch({ type: 'toast', message: msg, kind })}
            onChange={(updater, change) => dispatch({ type: 'update-rule', item: updater(rule), change })}
          />
        )}

        {tab === 'version' && <VersionPanel targetType="rule" targetId={rule.id} targetName={rule.name} currentVersion={rule.version} />}
      </DetailShell>

      <Modal open={convertConfirm} onClose={() => setConvertConfirm(false)} width={480}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5">
          <h3 className="text-[14px] font-semibold text-ink">转换为规则引擎模式</h3>
          <p className="mt-0.5 text-[11.5px] text-faint">规则引擎是条件表达式的替代实现，转换会保留原条件。</p>
        </div>
        <div className="px-5 py-4">
          <div className="rounded-lg border border-[#DBE8FF] bg-brand-soft/50 px-3 py-2.5 text-[11.5px] leading-5 text-[#1E40AF]">
            将当前 {rule.conditions.length} 条条件转换为初始决策行，原表达式与条件继续保留，可随时回退到条件表达式模式。
          </div>
          <div className="mt-3 space-y-1.5">
            {rule.conditions.map((c) => (
              <div key={c.id} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-[11.5px]">
                <Tag tone="brand">决策行</Tag>
                <span className="font-mono text-[11px] text-ink">
                  {c.field} {c.operator} {c.value}
                </span>
              </div>
            ))}
            {!rule.conditions.length && <p className="text-[12px] text-faint">当前无显式条件，将使用已有决策表</p>}
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setConvertConfirm(false)}>
            取消
          </Button>
          <Button variant="primary" onClick={convertToEngine} icon={<Sparkles size={13} />}>
            确认转换
          </Button>
        </div>
      </Modal>
    </>
  );
}

// ----------------------------------------------------------------------------
// Collab detail
// ----------------------------------------------------------------------------
const KIND_LABEL: Record<CollabKind, string> = {
  service: '领域服务',
  event: '领域事件',
  api: 'API',
  flow: '业务流程',
};

export function CollabDetail({ collabId, onClose }: { collabId: string; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const asset = state.collabs.find((c) => c.id === collabId);
  const [tab, setTab] = useState('basic');
  const [draft, setDraft] = useState<CollabAsset | null>(asset ?? null);
  const [subOpen, setSubOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subCtx, setSubCtx] = useState('');

  useEffect(() => {
    setDraft(asset ?? null);
    if (asset) setTab('basic');
  }, [asset?.id]);

  if (!asset || !draft) return null;

  const dirty = JSON.stringify(draft) !== JSON.stringify(asset);
  const published = asset.status === 'published';
  const flowsCalling = state.collabs.filter((c) => c.kind === 'flow' && (c.steps ?? []).some((s) => s.refId === asset.id));
  const relatedEvents = state.collabs.filter((c) => c.kind === 'event');

  const save = () => {
    const merged: CollabAsset = {
      ...draft,
      inputs: asset.inputs,
      outputs: asset.outputs,
      mappings: asset.mappings,
      subscribers: asset.subscribers,
      steps: asset.steps,
      triggerEventIds: asset.triggerEventIds,
      ruleIds: asset.ruleIds,
    };
    setDraft(merged);
    dispatch({ type: 'update-collab', item: merged, change: '编辑协作资产基本信息' });
    dispatch({ type: 'toast', message: '协作资产已保存' });
  };

  const tabs =
    asset.kind === 'flow'
      ? [
          { value: 'basic', label: '基本信息' },
          { value: 'steps', label: '流程编排', count: (asset.steps ?? []).length },
          { value: 'contract', label: '输入输出' },
          { value: 'trigger', label: '触发与规则' },
          { value: 'mapping', label: '数据映射' },
          { value: 'version', label: '版本与变更' },
        ]
      : asset.kind === 'event'
        ? [
            { value: 'basic', label: '基本信息' },
            { value: 'contract', label: '输入输出' },
            { value: 'mapping', label: '数据映射' },
            { value: 'subscribers', label: '订阅治理', count: (asset.subscribers ?? []).length },
            { value: 'version', label: '版本与变更' },
          ]
        : asset.kind === 'api'
          ? [
              { value: 'basic', label: '基本信息' },
              { value: 'contract', label: '输入输出' },
              { value: 'mapping', label: '数据映射' },
              { value: 'hook', label: '流程挂接', count: flowsCalling.length },
              { value: 'version', label: '版本与变更' },
            ]
          : [
              { value: 'basic', label: '基本信息' },
              { value: 'contract', label: '输入输出' },
              { value: 'mapping', label: '数据映射' },
              { value: 'version', label: '版本与变更' },
            ];

  return (
    <>
      <DetailShell
        icon={kindIcon(asset.kind)}
        accent={kindAccent(asset.kind)}
        eyebrow={`${KIND_LABEL[asset.kind]} · ${contextName(state, asset.contextId)}`}
        title={asset.name}
        badges={
          <>
            <PublishBadge status={asset.status} />
            <Tag>{asset.version}</Tag>
            {asset.method && <Tag tone="success">{asset.method}</Tag>}
          </>
        }
        description={asset.description}
        tabs={tabs}
        tab={tab}
        onTab={setTab}
        onClose={onClose}
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Waypoints size={13} />} onClick={() => dispatch({ type: 'open-impact', targetType: asset.kind, targetId: asset.id, targetName: asset.name })}>
              影响分析
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Rocket size={13} />}
              onClick={() => dispatch({ type: 'publish', targetType: asset.kind, targetId: asset.id, name: asset.name, published: !published })}
            >
              {published ? '撤回草稿' : '发布版本'}
            </Button>
          </>
        }
      >
        {tab === 'basic' && (
          <div className="space-y-3">
            <Section title={`${KIND_LABEL[asset.kind]}定义`} desc="协作资产统一归属上下文，上下文映射以关系视图呈现" extra={<SaveBar dirty={dirty} onSave={save} onReset={() => setDraft(asset)} />}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="名称" required>
                  <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="编码">
                  <TextInput value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
                </Field>
                <Field label="所属上下文" required>
                  <Select value={draft.contextId} onChange={(e) => setDraft({ ...draft, contextId: e.target.value })}>
                    {state.contexts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="状态">
                  <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as CollabAsset['status'] })}>
                    <option value="draft">草稿</option>
                    <option value="published">已发布</option>
                  </Select>
                </Field>
                {asset.kind === 'api' && (
                  <>
                    <Field label="请求方法">
                      <Select value={draft.method ?? 'POST'} onChange={(e) => setDraft({ ...draft, method: e.target.value })}>
                        <option>GET</option>
                        <option>POST</option>
                        <option>PUT</option>
                        <option>DELETE</option>
                      </Select>
                    </Field>
                    <Field label="接口路径">
                      <TextInput value={draft.path ?? ''} onChange={(e) => setDraft({ ...draft, path: e.target.value })} />
                    </Field>
                  </>
                )}
                <Field label="版本号">
                  <TextInput value={draft.version} onChange={(e) => setDraft({ ...draft, version: e.target.value })} />
                </Field>
                <Field label="描述" className="col-span-2">
                  <TextArea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                </Field>
              </div>
            </Section>
            <Section title="上下文关系视图" desc="协作契约与上下文的关系作为属性展示，不作为独立资产类型">
              <div className="flex flex-wrap items-center gap-2">
                <Tag tone="brand" className="px-2 py-1">
                  {contextName(state, asset.contextId)}
                </Tag>
                <ArrowRight size={12} className="text-faint" />
                <Tag className="px-2 py-1">{asset.name}</Tag>
                {asset.kind === 'event' && <Tag tone="warning">{asset.subscribers?.length ?? 0} 个订阅方</Tag>}
                {asset.kind === 'api' && <Tag tone="success">{flowsCalling.length} 个流程调用</Tag>}
              </div>
            </Section>
            <Section title="危险操作" desc="删除协作资产会同时移除流程中的调用引用">
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 size={13} />}
                onClick={() => {
                  dispatch({ type: 'delete-item', targetType: asset.kind, id: asset.id, name: asset.name });
                  dispatch({ type: 'toast', message: '协作资产已删除', kind: 'warning' });
                  onClose();
                }}
              >
                删除{KIND_LABEL[asset.kind]}
              </Button>
            </Section>
          </div>
        )}

        {tab === 'contract' && (
          <div className="grid grid-cols-2 gap-3">
            <ParamTable
              title="输入契约"
              desc="调用方需提供的入参结构"
              params={asset.inputs}
              onChange={(inputs, change) => dispatch({ type: 'update-collab', item: { ...asset, inputs }, change })}
            />
            <ParamTable
              title="输出契约"
              desc="返回给调用方的出参结构"
              params={asset.outputs}
              onChange={(outputs, change) => dispatch({ type: 'update-collab', item: { ...asset, outputs }, change })}
            />
          </div>
        )}

        {tab === 'mapping' && (
          <DataMappingTable
            mappings={asset.mappings}
            inputs={asset.inputs}
            outputs={asset.outputs}
            onChange={(mappings, change) => dispatch({ type: 'update-collab', item: { ...asset, mappings }, change })}
          />
        )}

        {tab === 'subscribers' && (
          <div className="space-y-3">
            <Section
              title="订阅与消费方治理"
              desc="领域事件 → 输入输出 → 数据映射 → 发布 / 订阅治理"
              extra={
                <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => setSubOpen(true)}>
                  新增订阅方
                </Button>
              }
            >
              <div className="space-y-2">
                {(asset.subscribers ?? []).map((s, idx) => (
                  <div key={`${s.contextId}-${idx}`} className="flex items-center gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                    <Radio size={13} className="text-[#C2410C]" />
                    <span className="text-[12.5px] font-medium text-ink">{s.name}</span>
                    <Tag>{contextName(state, s.contextId)}</Tag>
                    <span className="flex-1 text-[11px] text-faint">{s.note || '—'}</span>
                    <IconButton
                      label="移除订阅方"
                      className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                      onClick={() =>
                        dispatch({
                          type: 'update-collab',
                          item: { ...asset, subscribers: (asset.subscribers ?? []).filter((_, i) => i !== idx) },
                          change: `移除订阅方「${s.name}」`,
                        })
                      }
                    >
                      <X size={12} />
                    </IconButton>
                  </div>
                ))}
                {!(asset.subscribers ?? []).length && <p className="py-3 text-center text-[11.5px] text-faint">暂无订阅方</p>}
              </div>
            </Section>
            <Section title="发布链路" desc="事件定义 → 契约 → 映射 → 订阅方">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Tag tone="warning">事件定义</Tag>
                <ArrowRight size={11} className="text-faint" />
                <Tag>输入 {asset.inputs.length}</Tag>
                <ArrowRight size={11} className="text-faint" />
                <Tag>映射 {asset.mappings.length}</Tag>
                <ArrowRight size={11} className="text-faint" />
                <Tag tone="success">订阅方 {asset.subscribers?.length ?? 0}</Tag>
              </div>
            </Section>
          </div>
        )}

        {tab === 'hook' && (
          <div className="space-y-3">
            <Section title="所属业务流程与调用位置" desc="API 作为业务流程的入口或调用节点，详情可直接定位">
              <div className="space-y-2">
                {flowsCalling.map((flow) => {
                  const step = (flow.steps ?? []).find((s) => s.refId === asset.id);
                  return (
                    <div key={flow.id} className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                      <div className="flex items-center gap-2">
                        <RouteIcon />
                        <span className="text-[12.5px] font-medium text-ink">{flow.name}</span>
                        <Tag>{contextName(state, flow.contextId)}</Tag>
                        <Tag tone="brand">第 {step?.order ?? '—'} 步</Tag>
                        <span className="flex-1" />
                        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'collab', id: flow.id } })}>
                          查看流程
                        </Button>
                      </div>
                      <p className="mt-1 text-[11px] text-faint">调用位置：{step?.name ?? '—'} · 异常处理：{step?.onError ?? '—'}</p>
                    </div>
                  );
                })}
                {!flowsCalling.length && <p className="py-3 text-center text-[11.5px] text-faint">该 API 尚未挂接到业务流程</p>}
              </div>
            </Section>
            <Section title="接入方式" desc="API 作为业务流程入口或服务调用节点">
              <div className="flex flex-wrap items-center gap-2">
                <Tag tone="success">{asset.method ?? 'POST'}</Tag>
                <code className="rounded bg-[#0F172A] px-2 py-1 font-mono text-[11px] text-[#E2E8F0]">{asset.path ?? '/api/v1/...'}</code>
                <Tag>{contextName(state, asset.contextId)}</Tag>
              </div>
            </Section>
          </div>
        )}

        {tab === 'steps' && (
          <div className="space-y-3">
            <FlowStepEditor
              steps={asset.steps ?? []}
              flowId={asset.id}
              onToast={(msg, kind) => dispatch({ type: 'toast', message: msg, kind })}
              onChange={(steps, change) => dispatch({ type: 'update-collab', item: { ...asset, steps }, change })}
            />
            <Section title="流程发布" desc="执行校验通过后可发布流程版本，供 API 与服务协作调用">
              <div className="flex items-center gap-2">
                <PublishBadge status={asset.status} />
                <Tag>{asset.version}</Tag>
                <span className="text-[11px] text-faint">跨上下文流程：{new Set((asset.steps ?? []).map((s) => s.contextId)).size} 个参与上下文</span>
                <span className="flex-1" />
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Rocket size={12} />}
                  onClick={() => {
                    dispatch({ type: 'publish', targetType: 'flow', targetId: asset.id, name: asset.name, published: true });
                    dispatch({ type: 'toast', message: '流程版本已发布' });
                  }}
                >
                  发布流程
                </Button>
              </div>
            </Section>
          </div>
        )}

        {tab === 'trigger' && (
          <div className="space-y-3">
            <Section title="触发事件" desc="业务流程可由一个或多个领域事件触发">
              <div className="flex flex-wrap gap-2">
                {relatedEvents.map((e) => {
                  const checked = (asset.triggerEventIds ?? []).includes(e.id);
                  return (
                    <button
                      key={e.id}
                      onClick={() =>
                        dispatch({
                          type: 'update-collab',
                          item: {
                            ...asset,
                            triggerEventIds: checked ? (asset.triggerEventIds ?? []).filter((id) => id !== e.id) : [...(asset.triggerEventIds ?? []), e.id],
                          },
                          change: `${checked ? '取消' : '设置'}触发事件「${e.name}」`,
                        })
                      }
                      className={cx(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px]',
                        checked ? 'border-[#FDE3BF] bg-[#FFF7ED] text-[#B45309]' : 'border-line bg-white text-sub',
                      )}
                    >
                      <Radio size={11} />
                      {e.name}
                    </button>
                  );
                })}
              </div>
            </Section>
            <Section title="关联业务规则" desc="流程节点执行时可引用的规则">
              <div className="flex flex-wrap gap-2">
                {state.rules.map((r) => {
                  const checked = (asset.ruleIds ?? []).includes(r.id);
                  return (
                    <button
                      key={r.id}
                      onClick={() =>
                        dispatch({
                          type: 'update-collab',
                          item: {
                            ...asset,
                            ruleIds: checked ? (asset.ruleIds ?? []).filter((id) => id !== r.id) : [...(asset.ruleIds ?? []), r.id],
                          },
                          change: `${checked ? '取消' : '关联'}规则「${r.name}」`,
                        })
                      }
                      className={cx(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px]',
                        checked ? 'border-[#DBE8FF] bg-brand-soft text-brand' : 'border-line bg-white text-sub',
                      )}
                    >
                      <Megaphone size={11} />
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </Section>
          </div>
        )}

        {tab === 'version' && <VersionPanel targetType={asset.kind} targetId={asset.id} targetName={asset.name} currentVersion={asset.version} />}
      </DetailShell>

      <Modal open={subOpen} onClose={() => setSubOpen(false)} width={440}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">新增订阅方</div>
        <div className="space-y-3 px-5 py-4">
          <Field label="消费方名称" required>
            <TextInput value={subName} onChange={(e) => setSubName(e.target.value)} />
          </Field>
          <Field label="所属上下文" required>
            <Select value={subCtx} onChange={(e) => setSubCtx(e.target.value)}>
              <option value="">请选择</option>
              {state.contexts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setSubOpen(false)}>
            取消
          </Button>
          <Button
            variant="primary"
            disabled={!subName.trim() || !subCtx}
            onClick={() => {
              dispatch({
                type: 'update-collab',
                item: { ...asset, subscribers: [...(asset.subscribers ?? []), { contextId: subCtx, name: subName, note: '新增订阅方' }] },
                change: `新增订阅方「${subName}」`,
              });
              dispatch({ type: 'toast', message: '订阅方已添加' });
              setSubName('');
              setSubCtx('');
              setSubOpen(false);
            }}
          >
            添加
          </Button>
        </div>
      </Modal>
    </>
  );
}

function RouteIcon() {
  return <Waypoints size={13} className="text-brand" />;
}

// ----------------------------------------------------------------------------
// Impact / version center modals
// ----------------------------------------------------------------------------
export function TargetModals() {
  const { state, dispatch } = useApp();
  return (
    <>
      <PanelModal open={!!state.versionTarget} onClose={() => dispatch({ type: 'close-versions' })} width={820} height="min(86vh, 780px)">
        {state.versionTarget && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">版本与变更 · {state.versionTarget.targetName}</h3>
                <p className="text-[11.5px] text-faint">创建版本 / 变更记录 / 差异对比 / 影响分析</p>
              </div>
              <IconButton label="关闭" onClick={() => dispatch({ type: 'close-versions' })}>
                <X size={16} />
              </IconButton>
            </div>
            <div className="flex-1 overflow-auto bg-canvas px-5 py-4">
              <VersionPanel
                targetType={state.versionTarget.targetType}
                targetId={state.versionTarget.targetId}
                targetName={state.versionTarget.targetName}
                currentVersion={(() => {
                  const t = state.versionTarget;
                  const v = state.versions.find((x) => x.targetType === t.targetType && x.targetId === t.targetId)?.version;
                  return v ?? 'v1.0.0';
                })()}
              />
            </div>
          </div>
        )}
      </PanelModal>

      <PanelModal open={!!state.impactTarget} onClose={() => dispatch({ type: 'close-impact' })} width={760} height="min(84vh, 760px)">
        {state.impactTarget && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">影响分析</h3>
                <p className="text-[11.5px] text-faint">{state.impactTarget.targetName}</p>
              </div>
              <IconButton label="关闭" onClick={() => dispatch({ type: 'close-impact' })}>
                <X size={16} />
              </IconButton>
            </div>
            <div className="flex-1 overflow-auto bg-canvas px-5 py-4">
              <ImpactPanel targetType={state.impactTarget.targetType} targetId={state.impactTarget.targetId} targetName={state.impactTarget.targetName} />
            </div>
          </div>
        )}
      </PanelModal>
    </>
  );
}

// ----------------------------------------------------------------------------
// Dispatcher
// ----------------------------------------------------------------------------
export function DetailModal() {
  const { state, dispatch } = useApp();
  const close = () => dispatch({ type: 'close-detail' });
  if (!state.detail) return null;
  const { kind, id } = state.detail;

  return (
    <PanelModal open onClose={close} width={1180} height="min(90vh, 960px)">
      <div key={`${kind}-${id}`} className="h-full">
        {kind === 'object' && <ObjectDetail objectId={id} onClose={close} />}
        {kind === 'context' && <ContextDetail contextId={id} onClose={close} />}
        {kind === 'aggregate' && <AggregateDetail aggregateId={id} onClose={close} />}
        {kind === 'behavior' && <BehaviorDetail behaviorId={id} onClose={close} />}
        {kind === 'rule' && <RuleDetail ruleId={id} onClose={close} />}
        {kind === 'collab' && <CollabDetail collabId={id} onClose={close} />}
        {kind === 'transition' && <TransitionDetail transitionId={id} onClose={close} />}
      </div>
    </PanelModal>
  );
}
