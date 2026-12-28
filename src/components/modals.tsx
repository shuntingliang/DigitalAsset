import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Database, Layers, Search } from 'lucide-react';
import { useApp } from '../store';
import type {
  AssetType,
  BehaviorType,
  CollabType,
  ContextKey,
  ObjectType,
  RuleMode,
  RuleType,
} from '../types';
import { ASSET_TYPE_META, BEHAVIOR_TYPE_META, CONTEXT_META, COLLAB_TYPE_META, RULE_MODE_META, RULE_TYPE_META } from '../types';
import { itemAccent, itemIcon } from './icons';
import {
  Button,
  EmptyState,
  Field,
  Modal,
  Tag,
  TextArea,
  TextInput,
  Select,
  cx,
} from './ui';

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
  const [kind, setKind] = useState<'context' | 'object'>('object');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [code, setCode] = useState('');
  const [objectType, setObjectType] = useState<ObjectType>('entity');
  const [aggregateId, setAggregateId] = useState(state.aggregates[0]?.id ?? '');
  const [behaviorType, setBehaviorType] = useState<BehaviorType>('script');
  const [ownerId, setOwnerId] = useState(state.aggregates[0]?.id ?? '');
  const [ruleType, setRuleType] = useState<RuleType>('validation');
  const [ruleMode, setRuleMode] = useState<RuleMode>('simple');
  const [target, setTarget] = useState(state.objects[0]?.name ?? '');
  const [collabType, setCollabType] = useState<CollabType>('api');
  const [ownerContext, setOwnerContext] = useState(state.contexts[0]?.id ?? '');
  const [peerContext, setPeerContext] = useState(state.contexts[1]?.id ?? state.contexts[0]?.id ?? '');

  useEffect(() => {
    if (!open) return;
    setKind('object');
    setName('');
    setDesc('');
    setCode('');
    setObjectType('entity');
    setAggregateId(state.aggregates[0]?.id ?? '');
    setBehaviorType('script');
    setOwnerId(state.aggregates[0]?.id ?? '');
    setRuleType('validation');
    setRuleMode('simple');
    setTarget(state.objects[0]?.name ?? '');
    setCollabType('api');
    setOwnerContext(state.contexts[0]?.id ?? '');
    setPeerContext(state.contexts[1]?.id ?? state.contexts[0]?.id ?? '');
  }, [open]);

  const title =
    context === 'structure'
      ? '新建设计内容'
      : context === 'behavior'
        ? '新建聚合动作'
        : context === 'rule'
          ? '新建业务规则'
          : '新建协作资产';

  const submit = () => {
    if (!name.trim()) {
      notify('请填写名称后再提交', 'info');
      return;
    }
    if (context === 'structure') {
      if (kind === 'context') {
        dispatch({ type: 'add-context', name: name.trim(), code: code.trim() || 'NEW-CONTEXT', desc: desc.trim() || '待补充上下文职责定义。' });
      } else {
        dispatch({
          type: 'add-object',
          name: name.trim(),
          objectType,
          aggregateId,
          desc: desc.trim() || '待补充对象说明。',
        });
      }
      notify(kind === 'context' ? '限界上下文已创建' : '领域对象已创建');
    }
    if (context === 'behavior') {
      dispatch({ type: 'add-behavior', name: name.trim(), behaviorType, ownerId, desc: desc.trim() || '待补充动作说明。' });
      notify('聚合动作已创建');
    }
    if (context === 'rule') {
      dispatch({ type: 'add-rule', name: name.trim(), ruleType, mode: ruleMode, target, desc: desc.trim() || '待补充规则说明。' });
      notify('业务规则已创建');
    }
    if (context === 'collaboration') {
      dispatch({
        type: 'add-collab',
        name: name.trim(),
        collabType,
        contextId: ownerContext,
        peerContextId: peerContext,
        desc: desc.trim() || '待补充协作说明。',
      });
      notify('协作资产已创建');
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      desc={CONTEXT_META[context].desc}
      width={560}
      footer={
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] text-faint">创建后自动打开详情弹窗</span>
          <div className="flex gap-2">
            <Button onClick={onClose}>取消</Button>
            <Button variant="primary" onClick={submit}>
              创建
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {context === 'structure' && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-sub">创建类型</span>
            <div className="inline-flex rounded-md border border-line bg-[#F8FAFC] p-0.5">
              <button
                onClick={() => setKind('object')}
                className={cx(
                  'rounded px-2.5 py-1 text-[11.5px]',
                  kind === 'object' ? 'bg-white font-medium text-brand shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-sub',
                )}
              >
                领域对象
              </button>
              <button
                onClick={() => setKind('context')}
                className={cx(
                  'rounded px-2.5 py-1 text-[11.5px]',
                  kind === 'context' ? 'bg-white font-medium text-brand shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-sub',
                )}
              >
                限界上下文
              </button>
            </div>
          </div>
        )}

        <Field label="名称">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：订单履约校验规则" autoFocus />
        </Field>

        {context === 'structure' && kind === 'context' && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="英文编码">
              <TextInput value={code} onChange={(e) => setCode(e.target.value)} placeholder="如 FULFILLMENT" />
            </Field>
            <Field label="所属子域">
              <TextInput value="核心域" disabled />
            </Field>
          </div>
        )}

        {context === 'structure' && kind === 'object' && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="对象类型">
              <Select value={objectType} onChange={(e) => setObjectType(e.target.value as ObjectType)}>
                <option value="aggregateRoot">聚合根</option>
                <option value="entity">实体</option>
                <option value="valueObject">值对象</option>
              </Select>
            </Field>
            <Field label="所属聚合">
              <Select value={aggregateId} onChange={(e) => setAggregateId(e.target.value)}>
                {state.aggregates.map((agg) => (
                  <option key={agg.id} value={agg.id}>
                    {agg.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {context === 'behavior' && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="动作类型">
              <Select value={behaviorType} onChange={(e) => setBehaviorType(e.target.value as BehaviorType)}>
                <option value="script">脚本</option>
                <option value="orchestration">编排</option>
              </Select>
            </Field>
            <Field label="所属聚合">
              <Select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                {state.aggregates.map((agg) => (
                  <option key={agg.id} value={agg.id}>
                    {agg.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {context === 'rule' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="规则类型">
                <Select value={ruleType} onChange={(e) => setRuleType(e.target.value as RuleType)}>
                  <option value="validation">校验规则</option>
                  <option value="calculation">计算规则</option>
                  <option value="constraint">约束规则</option>
                  <option value="permission">权限规则</option>
                </Select>
              </Field>
              <Field label="作用对象">
                <Select value={target} onChange={(e) => setTarget(e.target.value)}>
                  {state.objects.map((object) => (
                    <option key={object.id} value={object.name}>
                      {object.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="规则模式">
              <Select value={ruleMode} onChange={(e) => setRuleMode(e.target.value as RuleMode)}>
                <option value="simple">简单模式 · 条件 + 表达式</option>
                <option value="complex">复杂模式 · 规则引擎编排</option>
              </Select>
            </Field>
          </>
        )}

        {context === 'collaboration' && (
          <>
            <Field label="协作类型">
              <Select value={collabType} onChange={(e) => setCollabType(e.target.value as CollabType)}>
                <option value="api">API 协作</option>
                <option value="event">事件协作</option>
                <option value="contextMap">上下文映射</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="所属上下文">
                <Select value={ownerContext} onChange={(e) => setOwnerContext(e.target.value)}>
                  {state.contexts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="对端上下文">
                <Select value={peerContext} onChange={(e) => setPeerContext(e.target.value)}>
                  {state.contexts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </>
        )}

        <Field label="说明">
          <TextArea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="补充设计说明，便于团队协作" />
        </Field>
      </div>
    </Modal>
  );
}

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    if (open) setKeyword('');
  }, [open]);

  const results = useMemo(() => {
    const value = keyword.trim().toLowerCase();
    if (!value) return [] as { id: string; name: string; type: string; context: ContextKey; meta: string }[];
    const list: { id: string; name: string; type: string; context: ContextKey; meta: string }[] = [];
    state.contexts.forEach((c) => {
      if (`${c.name}${c.code}${c.definition}`.toLowerCase().includes(value)) {
        list.push({ id: c.id, name: c.name, type: '限界上下文', context: 'structure', meta: c.subdomain });
      }
    });
    state.objects.forEach((o) => {
      if (`${o.name}${o.desc}`.toLowerCase().includes(value)) {
        list.push({ id: o.id, name: o.name, type: '领域对象', context: 'structure', meta: o.desc });
      }
    });
    state.behaviors.forEach((b) => {
      if (`${b.name}${b.logic}`.toLowerCase().includes(value)) {
        list.push({
          id: b.id,
          name: b.name,
          type: BEHAVIOR_TYPE_META[b.type].label,
          context: 'behavior',
          meta: b.trigger,
        });
      }
    });
    state.rules.forEach((r) => {
      if (`${r.name}${r.desc}${r.target}`.toLowerCase().includes(value)) {
        list.push({
          id: r.id,
          name: r.name,
          type: RULE_TYPE_META[r.type].label,
          context: 'rule',
          meta: `${r.target} · ${RULE_MODE_META[r.mode].label}`,
        });
      }
    });
    state.collabs.forEach((c) => {
      if (`${c.name}${c.desc}`.toLowerCase().includes(value)) {
        list.push({
          id: c.id,
          name: c.name,
          type: COLLAB_TYPE_META[c.type].label,
          context: 'collaboration',
          meta: c.desc,
        });
      }
    });
    return list.slice(0, 10);
  }, [keyword, state]);

  const go = (context: ContextKey, id: string) => {
    dispatch({ type: 'open-detail', context, id });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="全局搜索"
      desc="搜索上下文、对象、聚合动作、业务规则与协作资产"
      width={620}
    >
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
        <TextInput
          autoFocus
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) go(results[0].context, results[0].id);
          }}
          placeholder="输入关键字，Enter 打开第一条结果"
          className="!h-9 pl-8"
        />
      </div>
      <div className="mt-2 max-h-[320px] overflow-y-auto">
        {keyword.trim() === '' ? (
          <div className="px-1 py-6 text-center text-[11.5px] text-faint">支持按名称、说明、作用对象搜索</div>
        ) : results.length === 0 ? (
          <EmptyState icon={<Search size={15} />} title="没有匹配结果" desc="尝试更简短的关键词" />
        ) : (
          results.map((result) => (
            <button
              key={`${result.context}-${result.id}`}
              onClick={() => go(result.context, result.id)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-[#F5F7FA]"
            >
              <span className={cx('flex h-6 w-6 items-center justify-center rounded border', itemAccent(result.context, 'context'))}>
                {itemIcon(result.context, result.context === 'structure' ? 'context' : result.context === 'behavior' ? 'script' : 'validation')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] text-ink">{result.name}</span>
                <span className="block truncate text-[10.5px] text-faint">{result.meta}</span>
              </span>
              <Tag>{result.type}</Tag>
              <ArrowUpRight size={11} className="text-faint" />
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}

export function AssetLibraryModal({
  open,
  onClose,
  initialType = 'model',
}: {
  open: boolean;
  onClose: () => void;
  initialType?: AssetType;
}) {
  const { state } = useApp();
  const [type, setType] = useState<AssetType>(initialType);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(initialType);
      setSelectedId(null);
    }
  }, [open, initialType]);

  const assets = state.library.filter((asset) => asset.type === type);
  const selected = assets.find((asset) => asset.id === selectedId) ?? assets[0];
  const references = useMemo(() => {
    if (!selected) return [] as string[];
    const refs: string[] = [];
    if (state.objects.some((o) => o.assetRefs.includes(selected.id))) refs.push(`领域对象 ${state.objects.filter((o) => o.assetRefs.includes(selected.id)).length} 处`);
    if (state.aggregates.some((a) => a.assetRefs.includes(selected.id))) refs.push('聚合设计 1 处');
    if (state.behaviors.some((b) => b.assetRefs.includes(selected.id))) refs.push('聚合动作 1 处');
    if (state.rules.some((r) => r.assetRefs.includes(selected.id))) refs.push('业务规则 1 处');
    if (state.collabs.some((c) => c.assetRefs.includes(selected.id))) refs.push('协作资产 1 处');
    return refs;
  }, [selected, state]);

  return (
    <Modal open={open} onClose={onClose} title="领域资产库" desc="引用复用，不复制定义；源资产变更会同步到引用方" width={880}>
      <div className="grid grid-cols-[156px_minmax(0,1fr)_minmax(0,1fr)] gap-3" style={{ minHeight: 380 }}>
        <div className="space-y-0.5 border-r border-line-soft pr-2">
          {(Object.keys(ASSET_TYPE_META) as AssetType[]).map((key) => (
            <button
              key={key}
              onClick={() => {
                setType(key);
                setSelectedId(null);
              }}
              className={cx(
                'flex w-full items-center gap-2 rounded-md px-2 py-[6px] text-left text-[12px] transition-colors',
                type === key ? 'bg-brand-soft font-medium text-brand' : 'text-ink hover:bg-[#F5F7FA]',
              )}
            >
              <Database size={13} className={type === key ? 'text-brand' : 'text-sub'} />
              <span className="flex-1 truncate">{ASSET_TYPE_META[key].label}</span>
              <span className="text-[10px] text-faint">{state.library.filter((a) => a.type === key).length}</span>
            </button>
          ))}
        </div>

        <div className="min-h-0 space-y-1 overflow-y-auto border-r border-line-soft pr-2">
          {assets.map((asset) => (
            <button
              key={asset.id}
              onClick={() => setSelectedId(asset.id)}
              className={cx(
                'w-full rounded-md border px-2 py-1.5 text-left transition-colors',
                selected?.id === asset.id ? 'border-brand/30 bg-brand-soft/40' : 'border-transparent hover:bg-[#F8FAFC]',
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{asset.name}</span>
                <span className="font-mono text-[9.5px] text-faint">{asset.version}</span>
              </div>
              <div className="mt-0.5 truncate text-[10.5px] text-faint">{asset.desc}</div>
            </button>
          ))}
          {assets.length === 0 && <div className="py-6 text-center text-[11px] text-faint">该类型暂无资产</div>}
        </div>

        <div className="min-w-0">
          {selected ? (
            <div>
              <div className="flex items-start gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-[#F8FAFC] text-sub">
                  <Layers size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-ink">{selected.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-faint">
                    {selected.owner} · {selected.updatedAt}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-sub">{selected.desc}</p>

              {selected.fields && selected.fields.length > 0 && (
                <div className="mt-2.5">
                  <div className="mb-1 text-[10.5px] font-medium text-sub">字段定义</div>
                  <div className="overflow-hidden rounded border border-line">
                    {selected.fields.map((field) => (
                      <div key={field.name} className="flex items-center gap-2 border-b border-line-soft px-2 py-1 last:border-0">
                        <span className="font-mono text-[10.5px] text-ink">{field.name}</span>
                        <span className="font-mono text-[10px] text-faint">{field.type}</span>
                        <span className="flex-1" />
                        <span className="text-[10px] text-faint">{field.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-2.5">
                <div className="mb-1 text-[10.5px] font-medium text-sub">被引用情况</div>
                <div className="flex flex-wrap gap-1">
                  {references.length === 0 ? (
                    <span className="text-[10.5px] text-faint">暂未被引用</span>
                  ) : (
                    references.map((ref) => <Tag key={ref}>{ref}</Tag>)
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-[11px] text-faint">选择左侧资产查看详情</div>
          )}
        </div>
      </div>
    </Modal>
  );
}
