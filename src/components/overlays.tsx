import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  CornerDownRight,
  Link2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store';
import { initialLifecycle, uid } from '../data';
import { contextItems, structureItems } from '../selectors';
import type { ContextKey, DomainObject, LibraryAsset, ObjectKind, Status } from '../types';
import { CONTEXT_META, OBJECT_KIND_META } from '../types';
import {
  Button,
  Checkbox,
  Drawer,
  EmptyState,
  Modal,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
  TypeTag,
  cx,
} from './ui';
import { AssetLibraryModal } from './AssetLibrary';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [query, setQuery] = useState('');
  const [assetFocus, setAssetFocus] = useState<LibraryAsset | null>(null);

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups: { context: ContextKey | 'asset'; label: string; items: ReturnType<typeof structureItems> }[] = [];
    (['structure', 'behavior', 'rule', 'collaboration'] as ContextKey[]).forEach((context) => {
      const items = contextItems(state, context).filter((item) => {
        if (!q) return false;
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.metaLabel.toLowerCase().includes(q)
        );
      });
      if (items.length) groups.push({ context, label: CONTEXT_META[context].title, items: items.slice(0, 4) });
    });
    const assets = state.library
      .filter((a) => q && (a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q)))
      .map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        status: 'designed' as Status,
        typeKey: a.type,
        typeLabel: '资产',
        typeClass: 'bg-[#F1F5F9] text-sub border-line',
        metaLabel: a.code,
        metaPrefix: '编码',
      }));
    if (assets.length) groups.push({ context: 'asset', label: '领域资产库', items: assets.slice(0, 3) });
    return groups;
  }, [query, state]);

  const jump = (context: ContextKey, id: string) => {
    dispatch({ type: 'switch-context', context });
    dispatch({ type: 'select', context, id });
    onClose();
  };

  const openAsset = (id: string) => {
    const asset = state.library.find((a) => a.id === id);
    if (!asset) return;
    setAssetFocus(asset);
    onClose();
  };

  const openFirstResult = () => {
    const group = results[0];
    const first = group?.items[0];
    if (!group || !first) return;
    if (group.context === 'asset') openAsset(first.id);
    else jump(group.context as ContextKey, first.id);
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="全局搜索" subtitle="搜索领域对象、行为、规则、协作资产与资产库" width={620} bodyClassName="p-0">
        <div className="border-b border-line px-4 py-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <TextInput
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') openFirstResult();
              }}
              placeholder="输入名称、说明或标识，例如：销售订单 / 库存预占 / MDL"
              className="h-9 pl-9 text-[13px]"
            />
          </div>
        </div>
        <div className="max-h-[420px] overflow-y-auto px-2 py-2">
          {!query && (
            <div className="px-3 py-8 text-center text-[12.5px] text-sub">
              输入关键词开始搜索，结果会按设计上下文分组展示。
            </div>
          )}
          {query && results.length === 0 && (
            <EmptyState icon={<Search size={16} />} title="没有匹配结果" desc="尝试更换关键词，或检查设计上下文中是否存在该资产。" />
          )}
          {results.map((group) => (
            <div key={group.context} className="mb-2 last:mb-0">
              <div className="px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={`${group.context}-${item.id}`}
                  onClick={() => {
                    if (group.context === 'asset') {
                      openAsset(item.id);
                      return;
                    }
                    jump(group.context as ContextKey, item.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left hover:bg-[#F5F7FA]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-[#F8FAFC] text-[11px] text-sub">
                    {item.name.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-medium text-ink">{item.name}</span>
                      <TypeTag className={item.typeClass}>{item.typeLabel}</TypeTag>
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-faint">
                      {item.metaPrefix}：{item.metaLabel}
                    </span>
                  </span>
                  <CornerDownRight size={13} className="text-faint" />
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-faint">
          <span className="flex items-center gap-1">
            <span className="rounded border border-line bg-[#F8FAFC] px-1">Enter</span> 打开首条
          </span>
          <span className="flex items-center gap-1">
            <span className="rounded border border-line bg-[#F8FAFC] px-1">Esc</span> 关闭
          </span>
        </div>
      </Modal>
      <AssetLibraryModal
        open={Boolean(assetFocus)}
        onClose={() => setAssetFocus(null)}
        initialType={assetFocus?.type}
        initialAssetId={assetFocus?.id}
        onJump={(context, id) => {
          dispatch({ type: 'switch-context', context });
          dispatch({ type: 'select', context, id });
        }}
      />
    </>
  );
}

export function LifecycleDrawer({
  open,
  onClose,
  stepId,
}: {
  open: boolean;
  onClose: () => void;
  stepId: string | null;
}) {
  const { state, dispatch } = useApp();
  const step = initialLifecycle.find((s) => s.id === stepId) ?? null;
  if (!step) return null;

  const groups = (['structure', 'behavior', 'rule', 'collaboration'] as ContextKey[])
    .map((context) => ({
      context,
      items: step.refs
        .filter((r) => r.context === context)
        .map((r) => contextItems(state, context).find((i) => i.id === r.id))
        .filter((i): i is NonNullable<typeof i> => Boolean(i)),
    }))
    .filter((g) => g.items.length > 0);

  const statusLabel = step.status === 'done' ? '已梳理' : step.status === 'current' ? '梳理中' : '未设计';

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={460}
      title={
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-[11px] font-semibold text-white">
            {step.name.slice(0, 1)}
          </span>
          {step.name}
        </span>
      }
      subtitle="业务生命周期 · 辅助定位该环节关联的设计资产"
    >
      <div className="border-b border-line-soft px-5 py-4">
        <div className="flex items-center gap-2">
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full border px-2 h-[22px] text-[11px] font-medium',
              step.status === 'done' && 'border-success/20 bg-success-soft text-success',
              step.status === 'current' && 'border-brand/20 bg-brand-soft text-brand',
              step.status === 'todo' && 'border-line bg-[#F1F5F9] text-sub',
            )}
          >
            <span
              className={cx(
                'h-1.5 w-1.5 rounded-full',
                step.status === 'done' ? 'bg-success' : step.status === 'current' ? 'bg-brand' : 'bg-faint',
              )}
            />
            {statusLabel}
          </span>
          <span className="text-[11.5px] text-sub">共关联 {step.refs.length} 项设计资产</span>
        </div>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-sub">{step.note}</p>
        <div className="mt-3 rounded-md border border-line bg-[#FAFBFD] px-3 py-2 text-[11.5px] leading-relaxed text-sub">
          业务生命周期仅用于辅助组织和定位领域设计，领域结构建模仍以聚合、实体、值对象清单为核心。
        </div>
      </div>
      <div className="px-3 py-2">
        {groups.map((group) => (
          <div key={group.context} className="mb-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                {CONTEXT_META[group.context].title}
              </span>
              <span className="text-[10.5px] text-faint">{group.items.length}</span>
            </div>
            {group.items.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  dispatch({ type: 'switch-context', context: group.context });
                  dispatch({ type: 'select', context: group.context, id: item.id });
                  onClose();
                }}
                className="mb-0.5 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-[#F5F7FA]"
              >
                <span className={cx('flex h-7 w-7 items-center justify-center rounded-md border', item.typeClass)}>
                  <Boxes size={13} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[12.5px] font-medium text-ink">{item.name}</span>
                    <TypeTag className={item.typeClass}>{item.typeLabel}</TypeTag>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-faint">
                    {item.metaPrefix}：{item.metaLabel}
                  </span>
                </span>
                <StatusBadge status={item.status} />
                <ArrowRight size={13} className="text-faint" />
              </button>
            ))}
          </div>
        ))}
      </div>
    </Drawer>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  desc,
  confirmLabel = '确认删除',
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  desc: React.ReactNode;
  confirmLabel?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      width={420}
      title={title}
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            取消
          </Button>
          <Button
            size="sm"
            variant="primary"
            className="border-danger bg-danger hover:border-danger hover:bg-[#B91C1C]"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertTriangle size={16} />
        </span>
        <div className="text-[12.5px] leading-relaxed text-sub">{desc}</div>
      </div>
    </Modal>
  );
}

export function NewItemModal({
  open,
  onClose,
  context,
}: {
  open: boolean;
  onClose: () => void;
  context: ContextKey;
}) {
  const { state, dispatch, notify } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Status>('pending');
  const [kind, setKind] = useState<ObjectKind>('entity');
  const [aggregateId, setAggregateId] = useState(state.aggregates[0]?.id ?? '');
  const [newAggName, setNewAggName] = useState('');
  const [bType, setBType] = useState('aggregate');
  const [owner, setOwner] = useState(state.objects[0]?.name ?? '');
  const [rType, setRType] = useState('business');
  const [target, setTarget] = useState(state.objects[0]?.name ?? '');
  const [cType, setCType] = useState('api');

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setStatus('pending');
    setKind('entity');
    setAggregateId(state.aggregates[0]?.id ?? '');
    setNewAggName('');
    setBType('aggregate');
    setOwner(state.objects[0]?.name ?? '');
    setRType('business');
    setTarget(state.objects[0]?.name ?? '');
    setCType('api');
  }, [open]);

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('请填写名称后再保存', 'info');
      return;
    }
    const stamp = nowStamp();
    if (context === 'structure') {
      const isRoot = kind === 'aggregateRoot';
      const object: DomainObject = {
        id: uid('obj'),
        name: trimmed,
        kind,
        aggregateId: isRoot ? '' : aggregateId,
        description: description.trim() || '待补充对象说明。',
        status,
        fields: [],
        behaviors: [],
        assetRefs: [],
        createdAt: stamp,
        updatedAt: stamp,
      };
      dispatch({
        type: 'add-object',
        object,
        newAggregateName: isRoot ? (newAggName.trim() || `${trimmed}聚合`) : undefined,
      });
      notify(`已创建领域对象「${trimmed}」`);
    } else if (context === 'behavior') {
      dispatch({
        type: 'add-behavior',
        behavior: {
          id: uid('b'),
          name: trimmed,
          type: bType as 'aggregate' | 'service' | 'event',
          owner,
          ownerKind: bType === 'service' ? 'service' : 'aggregate',
          status,
          description: description.trim() || '待补充行为说明。',
          inputs: [],
          outputs: [],
          stateChange: '待补充状态变化',
          logic: '',
          assetRefs: [],
          updatedAt: stamp,
        },
      });
      notify(`已创建领域行为「${trimmed}」`);
    } else if (context === 'rule') {
      dispatch({
        type: 'add-rule',
        rule: {
          id: uid('r'),
          name: trimmed,
          type: rType as 'business' | 'ruleSet' | 'constraint',
          target,
          status,
          description: description.trim() || '待补充规则说明。',
          condition: '待补充触发条件',
          expression: '',
          execution: rType === 'constraint' ? '约束条件（始终校验）' : '行为内校验',
          testResult: '未运行',
          testCases: [],
          assetRefs: [],
          updatedAt: stamp,
        },
      });
      notify(`已创建业务规则「${trimmed}」`);
    } else {
      dispatch({
        type: 'add-collab',
        collab: {
          id: uid('c'),
          name: trimmed,
          type: cType as 'api' | 'contextRelation' | 'eventContract' | 'dataMapping',
          target,
          status,
          description: description.trim() || '待补充协作资产说明。',
          method: cType === 'api' ? 'POST' : undefined,
          path: cType === 'api' ? '/api/' : undefined,
          requestParams: cType === 'api' ? [] : undefined,
          responseSample: cType === 'api' ? '{\n  "code": "0",\n  "data": {}\n}' : undefined,
          behaviorRef: '',
          assetRefs: [],
          updatedAt: stamp,
        },
      });
      notify(`已创建协作资产「${trimmed}」`);
    }
    onClose();
  };

  const titleMap: Record<ContextKey, string> = {
    structure: '新建领域对象',
    behavior: '新建领域行为',
    rule: '新建业务规则',
    collaboration: '新建协作资产',
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titleMap[context]}
      subtitle={CONTEXT_META[context].subtitle}
      width={520}
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" variant="primary" onClick={submit}>
            <CheckCircle2 size={13} />
            创建
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">
            名称 <span className="text-danger">*</span>
          </label>
          <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="请输入名称" />
        </div>

        {context === 'structure' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink">对象类型</label>
                <Select value={kind} onChange={(e) => setKind(e.target.value as ObjectKind)}>
                  <option value="aggregateRoot">聚合根</option>
                  <option value="entity">实体</option>
                  <option value="valueObject">值对象</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink">设计状态</label>
                <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                  <option value="pending">待设计</option>
                  <option value="designing">设计中</option>
                  <option value="designed">已设计</option>
                </Select>
              </div>
            </div>
            {kind === 'aggregateRoot' ? (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink">新聚合名称</label>
                <TextInput
                  value={newAggName}
                  onChange={(e) => setNewAggName(e.target.value)}
                  placeholder={name ? `${name}聚合` : '默认以对象名 + 聚合命名'}
                />
                <p className="mt-1 text-[11px] text-faint">创建聚合根时会自动创建同名聚合，并将其设为聚合根。</p>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink">所属聚合</label>
                <Select value={aggregateId} onChange={(e) => setAggregateId(e.target.value)}>
                  {state.aggregates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </>
        )}

        {context === 'behavior' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">行为类型</label>
              <Select value={bType} onChange={(e) => setBType(e.target.value)}>
                <option value="aggregate">聚合行为</option>
                <option value="service">领域服务</option>
                <option value="event">领域事件</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">所属对象 / 服务</label>
              {bType === 'service' ? (
                <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
                  {['库存预占服务', '支付服务', '物流服务'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              ) : (
                <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
                  {state.objects.map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.name}
                    </option>
                  ))}
                </Select>
              )}
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-ink">设计状态</label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                <option value="pending">待设计</option>
                <option value="designing">设计中</option>
                <option value="designed">已设计</option>
              </Select>
            </div>
          </div>
        )}

        {context === 'rule' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">规则类型</label>
              <Select value={rType} onChange={(e) => setRType(e.target.value)}>
                <option value="business">业务规则</option>
                <option value="ruleSet">规则集</option>
                <option value="constraint">约束条件</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">关联对象</label>
              <Select value={target} onChange={(e) => setTarget(e.target.value)}>
                {state.objects.map((o) => (
                  <option key={o.id} value={o.name}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-ink">设计状态</label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                <option value="pending">待设计</option>
                <option value="designing">设计中</option>
                <option value="designed">已设计</option>
              </Select>
            </div>
          </div>
        )}

        {context === 'collaboration' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">资产类型</label>
              <Select value={cType} onChange={(e) => setCType(e.target.value)}>
                <option value="api">API</option>
                <option value="contextRelation">上下文关系</option>
                <option value="eventContract">事件契约</option>
                <option value="dataMapping">数据映射</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-ink">关联对象 / 上下文</label>
              <Select value={target} onChange={(e) => setTarget(e.target.value)}>
                {state.objects.map((o) => (
                  <option key={o.id} value={o.name}>
                    {o.name}
                  </option>
                ))}
                {['订单上下文', '库存上下文', '支付上下文', '物流上下文'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-ink">设计状态</label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                <option value="pending">待设计</option>
                <option value="designing">设计中</option>
                <option value="designed">已设计</option>
              </Select>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">说明</label>
          <TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="简要说明该设计对象的职责与边界"
          />
        </div>
      </div>
    </Modal>
  );
}

export function AggregateEditModal({
  open,
  onClose,
  aggregateId,
}: {
  open: boolean;
  onClose: () => void;
  aggregateId: string | null;
}) {
  const { state, dispatch, notify } = useApp();
  const aggregate = state.aggregates.find((a) => a.id === aggregateId) ?? null;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [consistency, setConsistency] = useState('');
  const [rootId, setRootId] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !aggregate) return;
    setName(aggregate.name);
    setDescription(aggregate.description);
    setConsistency(aggregate.consistency);
    setRootId(aggregate.rootId);
    setMemberIds(aggregate.memberIds);
  }, [open, aggregateId]);

  if (!aggregate) return null;

  const members = memberIds
    .map((id) => state.objects.find((o) => o.id === id))
    .filter((o): o is DomainObject => Boolean(o));
  const available = state.objects.filter((o) => !memberIds.includes(o.id));

  const save = () => {
    if (!name.trim()) {
      notify('聚合名称不能为空', 'info');
      return;
    }
    if (memberIds.length === 0) {
      notify('聚合至少需要一个内部对象', 'info');
      return;
    }
    const nextRoot = memberIds.includes(rootId) ? rootId : memberIds[0];
    dispatch({
      type: 'update-aggregate',
      aggregate: {
        ...aggregate,
        name: name.trim(),
        description: description.trim(),
        consistency: consistency.trim(),
        rootId: nextRoot,
        memberIds,
        updatedAt: nowStamp(),
      },
    });
    notify('聚合边界已更新');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="聚合结构维护"
      subtitle="维护聚合根、内部实体、值对象与一致性边界"
      width={580}
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" variant="primary" onClick={save}>
            保存聚合
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">聚合名称</label>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">聚合说明</label>
          <TextArea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">一致性边界</label>
          <TextArea rows={2} value={consistency} onChange={(e) => setConsistency(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-ink">聚合根</label>
          <Select value={rootId} onChange={(e) => setRootId(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}（{OBJECT_KIND_META[m.kind].label}）
              </option>
            ))}
          </Select>
          <p className="mt-1 text-[11px] text-faint">聚合根只能是当前聚合内的对象，指定后其类型将保持原有定义。</p>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-[12px] font-medium text-ink">内部对象（{memberIds.length}）</label>
            <span className="text-[11px] text-faint">勾选移除，或在下方添加</span>
          </div>
          <div className="max-h-[188px] overflow-y-auto rounded-lg border border-line">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-2 border-b border-line-soft px-2.5 py-2 last:border-b-0"
              >
                <Checkbox
                  checked
                  onChange={() => {
                    const next = memberIds.filter((id) => id !== member.id);
                    setMemberIds(next);
                    if (rootId === member.id) setRootId(next[0] ?? '');
                  }}
                />
                <TypeTag className={OBJECT_KIND_META[member.kind].className}>
                  {OBJECT_KIND_META[member.kind].label}
                </TypeTag>
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">{member.name}</span>
                {rootId === member.id ? (
                  <span className="rounded border border-brand/20 bg-brand-soft px-1.5 py-0.5 text-[10.5px] text-brand">
                    聚合根
                  </span>
                ) : (
                  <button
                    onClick={() => setRootId(member.id)}
                    className="text-[11px] text-faint hover:text-brand"
                  >
                    设为聚合根
                  </button>
                )}
                <button
                  onClick={() => {
                    const next = memberIds.filter((id) => id !== member.id);
                    setMemberIds(next);
                    if (rootId === member.id) setRootId(next[0] ?? '');
                  }}
                  className="text-faint transition-colors hover:text-danger"
                  aria-label="移出聚合"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            {members.length === 0 && <div className="px-3 py-4 text-center text-[11.5px] text-faint">暂无内部对象</div>}
          </div>
        </div>

        {available.length > 0 && (
          <div>
            <label className="mb-1 block text-[12px] font-medium text-ink">添加内部对象</label>
            <div className="max-h-[132px] overflow-y-auto rounded-lg border border-dashed border-line">
              {available.map((object) => (
                <div key={object.id} className="flex items-center gap-2 px-2.5 py-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[#F1F5F9] text-[10px] text-sub">
                    <Link2 size={11} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{object.name}</span>
                  <span className="text-[10.5px] text-faint">
                    {object.aggregateId
                      ? state.aggregates.find((a) => a.id === object.aggregateId)?.name
                      : '未归属聚合'}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setMemberIds((prev) => [...prev, object.id]);
                      if (!rootId) setRootId(object.id);
                    }}
                  >
                    <Plus size={12} /> 添加
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
