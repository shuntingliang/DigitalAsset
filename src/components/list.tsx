import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  ChevronRight,
  CircleDot,
  Filter,
  GitBranch,
  GitCompareArrows,
  Layers,
  Plus,
  Search,
  Trash2,
  Waypoints,
  X,
  Zap,
  Megaphone,
  Rocket,
  Pencil,
  Clock3,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { contextAggregates, contextName, contextObjects, objectContextId, useApp } from '../store';
import type { BusinessRule, CollabAsset, CollabKind, DomainObject, Status, TargetType } from '../types';
import { CARDINALITY_META, CONFLICT_META, PUBLISH_META, RELATION_TYPE_META, STATUS_META, uid } from '../types';
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PublishBadge,
  Section,
  Select,
  StatusBadge,
  Tag,
  TextInput,
  TextArea,
  cx,
} from './ui';
import { aggregateIcon, contextIcon, kindAccent, kindIcon, objectIcon } from './icons';
import { RelEditorModal } from './details';

const PAGE_META = {
  structure: { title: '领域结构建模', desc: '上下文 → 聚合 → 模型，维护模型关系、属性约束与版本变更' },
  behavior: { title: '领域行为建模', desc: '聚合动作支持脚本 / 编排双实现，状态转换独立建模并可被引用' },
  rule: { title: '业务规则设计', desc: '条件表达式模式与规则引擎模式互为替代实现，支持用例验证与冲突治理' },
  collab: { title: '领域协作与治理', desc: '领域服务 / 领域事件 / API / 业务流程，上下文映射以关系视图呈现' },
  version: { title: '版本与变更中心', desc: '统一创建版本、记录变更、差异对比与影响分析' },
};

export function PageHeader({ tab, actions }: { tab: keyof typeof PAGE_META; actions?: React.ReactNode }) {
  const meta = PAGE_META[tab];
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight text-ink">{meta.title}</h1>
        <p className="mt-1 text-[12px] text-faint">{meta.desc}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

export function SubTabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="flex items-center gap-1 border-b border-line">
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={cx(
            'relative inline-flex h-9 items-center gap-1.5 px-3 text-[12.5px] font-medium transition-colors',
            value === it.value ? 'text-brand' : 'text-faint hover:text-sub',
          )}
        >
          {it.label}
          {typeof it.count === 'number' && (
            <span className={cx('rounded px-1 text-[10.5px]', value === it.value ? 'bg-brand-soft text-brand' : 'bg-[#F1F5F9] text-faint')}>{it.count}</span>
          )}
          {value === it.value && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-brand" />}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder = '搜索名称 / 编码' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 w-[210px] rounded-lg border border-line bg-white pl-7 pr-2.5 text-[12px] text-ink outline-none placeholder:text-[#A6B4C8] focus:border-brand focus:ring-2 focus:ring-brand/10"
      />
      {value && (
        <button className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink" onClick={() => onChange('')}>
          <X size={12} />
        </button>
      )}
    </div>
  );
}

function TypeChips({ options, selected, onToggle, onClear }: { options: { value: string; label: string }[]; selected: string[]; onToggle: (v: string) => void; onClear: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <Filter size={12} className="text-faint" />
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onToggle(o.value)}
          className={cx(
            'rounded-md border px-2 py-1 text-[11px] transition-colors',
            selected.includes(o.value) ? 'border-[#D7E6FF] bg-brand-soft text-brand' : 'border-line bg-white text-sub hover:bg-[#FAFCFF]',
          )}
        >
          {o.label}
        </button>
      ))}
      {selected.length > 0 && (
        <button onClick={onClear} className="text-[11px] text-faint underline-offset-2 hover:text-ink hover:underline">
          清除
        </button>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Structure page
// ----------------------------------------------------------------------------
export function StructurePage() {
  const { state, dispatch } = useApp();
  const [relOpen, setRelOpen] = useState(false);
  const [editingRelation, setEditingRelation] = useState<string | null>(null);

  const filteredObjects = state.objects.filter((o) => {
    const ctxId = objectContextId(state, o);
    const matchSearch = !state.search || o.name.includes(state.search) || o.code.toLowerCase().includes(state.search.toLowerCase());
    const matchType = !state.typeFilter.length || state.typeFilter.includes(o.objectType);
    const matchStatus = state.statusFilter === 'all' || o.status === state.statusFilter;
    const matchModule = state.moduleFilter === 'all' || o.moduleId === state.moduleFilter;
    const matchCollection = state.collectionFilter === 'all' || o.collectionId === state.collectionFilter;
    const matchContext = true;
    return matchSearch && matchType && matchStatus && matchModule && matchCollection && matchContext && ctxId !== undefined;
  });

  const filteredRelations = state.relations.filter((r) => {
    const matchSearch =
      !state.search ||
      r.name.includes(state.search) ||
      (state.objects.find((o) => o.id === r.sourceObjectId)?.name ?? '').includes(state.search) ||
      (state.objects.find((o) => o.id === r.targetObjectId)?.name ?? '').includes(state.search);
    const matchStatus = state.statusFilter === 'all' || r.status === state.statusFilter;
    const matchType = !state.typeFilter.length || state.typeFilter.includes(r.cardinality);
    return matchSearch && matchStatus && matchType;
  });

  const filteredAggregates = state.aggregates.filter((a) => {
    const matchSearch = !state.search || a.name.includes(state.search) || a.code.toLowerCase().includes(state.search.toLowerCase());
    const matchStatus = state.statusFilter === 'all' || a.status === state.statusFilter;
    return matchSearch && matchStatus;
  });

  const filteredContexts = state.contexts.filter((c) => {
    const matchSearch = !state.search || c.name.includes(state.search) || c.code.toLowerCase().includes(state.search.toLowerCase());
    return matchSearch;
  });

  const actions =
    state.structTab === 'object' ? (
      <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind: 'object' })}>
        新增模型
      </Button>
    ) : state.structTab === 'relation' ? (
      <Button variant="primary" icon={<Plus size={14} />} onClick={() => setRelOpen(true)}>
        新增关系
      </Button>
    ) : state.structTab === 'aggregate' ? (
      <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind: 'aggregate' })}>
        新增聚合
      </Button>
    ) : (
      <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind: 'context' })}>
        新增上下文
      </Button>
    );

  return (
    <div className="space-y-4">
      <PageHeader tab="structure" actions={actions} />
      <SubTabs
        value={state.structTab}
        onChange={(v) => {
          dispatch({ type: 'set-struct-tab', tab: v });
          dispatch({ type: 'clear-types' });
        }}
        items={[
          { value: 'object', label: '领域对象', count: state.objects.length },
          { value: 'relation', label: '模型关系', count: state.relations.length },
          { value: 'aggregate', label: '聚合', count: state.aggregates.length },
          { value: 'context', label: '限界上下文', count: state.contexts.length },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
        <SearchBox value={state.search} onChange={(v) => dispatch({ type: 'set-search', value: v })} />
        {state.structTab === 'object' && (
          <>
            <TypeChips
              options={[
                { value: 'entity', label: '实体' },
                { value: 'value', label: '值对象' },
                { value: 'enum', label: '枚举' },
              ]}
              selected={state.typeFilter}
              onToggle={(v) => dispatch({ type: 'toggle-type', value: v })}
              onClear={() => dispatch({ type: 'clear-types' })}
            />
            <div className="ml-auto flex items-center gap-2">
              <span className="text-[11px] text-faint">功能模块</span>
              <Select value={state.moduleFilter} onChange={(e) => dispatch({ type: 'set-module', value: e.target.value })} className="w-[130px]">
                <option value="all">全部模块</option>
                {state.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
              <span className="text-[11px] text-faint">业务对象集合</span>
              <Select value={state.collectionFilter} onChange={(e) => dispatch({ type: 'set-collection', value: e.target.value })} className="w-[140px]">
                <option value="all">全部集合</option>
                {state.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
                <option value="all">全部状态</option>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
          </>
        )}
        {state.structTab === 'relation' && (
          <>
            <TypeChips
              options={[
                { value: 'one-to-one', label: '一对一' },
                { value: 'one-to-many', label: '一对多' },
                { value: 'many-to-many', label: '多对多' },
              ]}
              selected={state.typeFilter}
              onToggle={(v) => dispatch({ type: 'toggle-type', value: v })}
              onClear={() => dispatch({ type: 'clear-types' })}
            />
            <div className="ml-auto">
              <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
                <option value="all">全部状态</option>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
          </>
        )}
        {state.structTab === 'aggregate' && (
          <div className="ml-auto">
            <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
              <option value="all">全部状态</option>
              {Object.entries(STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {state.structTab === 'object' && (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="px-4 py-2.5 font-medium">领域对象</th>
                <th className="px-3 py-2.5 font-medium">类型</th>
                <th className="px-3 py-2.5 font-medium">归属上下文</th>
                <th className="px-3 py-2.5 font-medium">所属聚合</th>
                <th className="px-3 py-2.5 font-medium">业务来源</th>
                <th className="px-3 py-2.5 font-medium">字段 / 关系</th>
                <th className="px-3 py-2.5 font-medium">状态</th>
                <th className="px-3 py-2.5 font-medium">版本</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filteredObjects.map((o) => {
                const ctxId = objectContextId(state, o);
                const relCount = state.relations.filter((r) => r.sourceObjectId === o.id || r.targetObjectId === o.id).length;
                return (
                  <tr key={o.id} className="group cursor-pointer border-t border-[#EEF2F8] hover:bg-[#FAFCFF]" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'object', id: o.id } })}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D7E6FF] bg-brand-soft text-brand">{objectIcon(o.objectType)}</span>
                        <div>
                          <div className="font-medium text-ink">{o.name}</div>
                          <div className="text-[10.5px] text-faint">{o.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Tag tone={o.objectType === 'entity' ? 'brand' : 'neutral'}>{o.objectType === 'entity' ? '实体' : o.objectType === 'value' ? '值对象' : '枚举'}</Tag>
                    </td>
                    <td className="px-3 py-2.5 text-sub">{ctxId ? contextName(state, ctxId) : '未归属'}</td>
                    <td className="px-3 py-2.5 text-sub">
                      {state.aggregates.find((a) => a.id === o.aggregateId)?.name ?? '未归属'}
                      {state.aggregates.find((a) => a.id === o.aggregateId)?.rootObjectId === o.id && <Tag tone="brand" className="ml-1">根</Tag>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-[11px] text-sub">{state.modules.find((m) => m.id === o.moduleId)?.name}</div>
                      <div className="text-[10.5px] text-faint">{state.collections.find((c) => c.id === o.collectionId)?.name}</div>
                    </td>
                    <td className="px-3 py-2.5 text-sub">
                      {o.fields.length} 字段 · {relCount} 关系
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-faint">{o.version}</td>
                    <td className="px-2 py-2.5">
                      <ChevronRight size={14} className="text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filteredObjects.length && (
            <div className="p-4">
              <EmptyState title="没有匹配的领域对象" desc="调整筛选条件，或新增模型。" />
            </div>
          )}
          <div className="flex items-center justify-between border-t border-[#EEF2F8] px-4 py-2 text-[11px] text-faint">
            <span>共 {filteredObjects.length} 个对象 · {state.relations.length} 条关系</span>
            <span>归属链路：上下文 → 聚合 → 模型</span>
          </div>
        </div>
      )}

      {state.structTab === 'relation' && (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="px-4 py-2.5 font-medium">关系</th>
                <th className="px-3 py-2.5 font-medium">源对象</th>
                <th className="px-3 py-2.5 font-medium">目标对象</th>
                <th className="px-3 py-2.5 font-medium">关系类型</th>
                <th className="px-3 py-2.5 font-medium">基数</th>
                <th className="px-3 py-2.5 font-medium">关联字段</th>
                <th className="px-3 py-2.5 font-medium">状态</th>
                <th className="w-[80px] px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filteredRelations.map((r) => (
                <tr key={r.id} className="group border-t border-[#EEF2F8] hover:bg-[#FAFCFF]">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-ink">{r.name}</div>
                    <div className="text-[10.5px] text-faint">{r.code}</div>
                  </td>
                  <td className="px-3 py-2.5 text-sub">{state.objects.find((o) => o.id === r.sourceObjectId)?.name}</td>
                  <td className="px-3 py-2.5 text-sub">{state.objects.find((o) => o.id === r.targetObjectId)?.name}</td>
                  <td className="px-3 py-2.5">
                    <Tag>{RELATION_TYPE_META[r.relationType]}</Tag>
                  </td>
                  <td className="px-3 py-2.5">
                    <Tag tone="brand">{CARDINALITY_META[r.cardinality]}</Tag>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-sub">
                    {r.sourceField} → {r.targetField}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <IconButton label="编辑关系" className="h-6 w-6" onClick={() => setEditingRelation(r.id)}>
                        <Pencil size={11} />
                      </IconButton>
                      <IconButton
                        label="删除关系"
                        className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                        onClick={() => dispatch({ type: 'delete-item', targetType: 'model', id: r.id, name: r.name })}
                      >
                        <Trash2 size={11} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filteredRelations.length && (
            <div className="p-4">
              <EmptyState title="没有匹配的模型关系" desc="调整筛选条件，或新增关系。" />
            </div>
          )}
        </div>
      )}

      {state.structTab === 'aggregate' && (
        <div className="grid grid-cols-2 gap-3">
          {filteredAggregates.map((a) => {
            const ctx = state.contexts.find((c) => c.id === a.contextId);
            const memberCount = a.memberIds.length;
            const bhvCount = state.behaviors.filter((b) => b.aggregateId === a.id).length;
            const trCount = state.transitions.filter((t) => t.aggregateId === a.id).length;
            return (
              <button
                key={a.id}
                onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'aggregate', id: a.id } })}
                className="group rounded-xl border border-line bg-white p-3.5 text-left transition-colors hover:border-[#D7E6FF] hover:bg-[#FBFDFF]"
              >
                <div className="flex items-start gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDEFD8] bg-[#ECFDF3] text-[#15803D]">{aggregateIcon()}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink">{a.name}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-faint">
                      {ctx ? ctx.name : '未归属上下文'} · 聚合根 {state.objects.find((o) => o.id === a.rootObjectId)?.name ?? '—'}
                    </p>
                  </div>
                  {a.published ? <Tag tone="success">已发布</Tag> : <Tag>草稿</Tag>}
                </div>
                <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-sub">{a.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Tag>{memberCount} 成员</Tag>
                  <Tag>{bhvCount} 动作</Tag>
                  <Tag>{trCount} 状态转换</Tag>
                  <Tag>{a.version}</Tag>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {state.structTab === 'context' && (
        <div className="grid grid-cols-2 gap-3">
          {filteredContexts.map((c) => {
            const aggs = contextAggregates(state, c.id);
            const objs = contextObjects(state, c.id);
            return (
              <div key={c.id} className="rounded-xl border border-line bg-white p-4">
                <button className="w-full text-left" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: c.id } })}>
                  <div className="flex items-start gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDE2FF] bg-[#EEF2FF] text-[#4F46E5]">{contextIcon()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-ink">{c.name}</span>
                        <StatusBadge status={c.status} />
                        <Tag tone="brand">{c.type}</Tag>
                      </div>
                      <p className="mt-0.5 text-[11px] text-faint">
                        {c.owner} · {c.code}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-sub">{c.description}</p>
                </button>
                <div className="mt-2.5 flex items-center gap-2 border-t border-[#EEF2F8] pt-2.5">
                  <Tag>{aggs.length} 聚合</Tag>
                  <Tag>{objs.length} 对象</Tag>
                  <Tag>{c.relations.length} 关系</Tag>
                  <span className="flex-1" />
                  <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: c.id } })}>
                    打开
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RelEditorModal open={relOpen} onClose={() => setRelOpen(false)} />
      <RelEditorModal
        open={!!editingRelation}
        onClose={() => setEditingRelation(null)}
        editing={state.relations.find((r) => r.id === editingRelation)}
      />
    </div>
  );
}

// ----------------------------------------------------------------------------
// Behavior page
// ----------------------------------------------------------------------------
export function BehaviorPage() {
  const { state, dispatch } = useApp();
  const [trOpen, setTrOpen] = useState(false);

  const filteredBehaviors = state.behaviors.filter((b) => {
    const matchSearch = !state.search || b.name.includes(state.search) || b.code.toLowerCase().includes(state.search.toLowerCase());
    const matchType = !state.typeFilter.length || state.typeFilter.includes(b.type);
    const matchStatus = state.statusFilter === 'all' || b.status === state.statusFilter;
    return matchSearch && matchType && matchStatus;
  });

  const filteredTransitions = state.transitions.filter((t) => {
    const matchSearch = !state.search || t.name.includes(state.search) || t.code.toLowerCase().includes(state.search.toLowerCase());
    const matchStatus = state.statusFilter === 'all' || t.status === state.statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-4">
      <PageHeader
        tab="behavior"
        actions={
          state.behaviorTab === 'behavior' ? (
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind: 'behavior' })}>
              新增动作
            </Button>
          ) : (
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setTrOpen(true)}>
              新增状态转换
            </Button>
          )
        }
      />
      <SubTabs
        value={state.behaviorTab}
        onChange={(v) => {
          dispatch({ type: 'set-behavior-tab', tab: v });
          dispatch({ type: 'clear-types' });
        }}
        items={[
          { value: 'behavior', label: '聚合动作', count: state.behaviors.length },
          { value: 'transition', label: '状态转换', count: state.transitions.length },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
        <SearchBox value={state.search} onChange={(v) => dispatch({ type: 'set-search', value: v })} />
        {state.behaviorTab === 'behavior' && (
          <TypeChips
            options={[
              { value: 'script', label: '脚本实现' },
              { value: 'orchestration', label: '编排实现' },
            ]}
            selected={state.typeFilter}
            onToggle={(v) => dispatch({ type: 'toggle-type', value: v })}
            onClear={() => dispatch({ type: 'clear-types' })}
          />
        )}
        <div className="ml-auto">
          <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
            <option value="all">全部状态</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {state.behaviorTab === 'behavior' && (
        <div className="grid grid-cols-2 gap-3">
          {filteredBehaviors.map((b) => {
            const agg = state.aggregates.find((a) => a.id === b.aggregateId);
            return (
              <button
                key={b.id}
                onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'behavior', id: b.id } })}
                className="rounded-xl border border-line bg-white p-3.5 text-left transition-colors hover:border-[#D7E6FF] hover:bg-[#FBFDFF]"
              >
                <div className="flex items-start gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FDE3BF] bg-[#FFF7ED] text-[#B45309]">
                    <Zap size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink">{b.name}</span>
                      <PublishBadge status={b.status} />
                      <Tag tone="brand">{b.type === 'script' ? '脚本' : '编排'}</Tag>
                    </div>
                    <p className="mt-0.5 text-[11px] text-faint">
                      {agg ? `${contextName(state, agg.contextId)} / ${agg.name}` : '未归属聚合'} · {b.version}
                    </p>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-sub">{b.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Tag>{b.inputs.length} 入参</Tag>
                  <Tag>{b.outputs.length} 出参</Tag>
                  <Tag>{b.scripts.length} 脚本</Tag>
                  <Tag>{b.orchestration.nodes.length} 编排节点</Tag>
                  <Tag>{state.rules.filter((r) => r.behaviorIds.includes(b.id)).length} 引用规则</Tag>
                </div>
              </button>
            );
          })}
          {!filteredBehaviors.length && (
            <div className="col-span-2">
              <EmptyState title="没有匹配的聚合动作" desc="调整筛选条件，或新增动作。" />
            </div>
          )}
        </div>
      )}

      {state.behaviorTab === 'transition' && (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="px-4 py-2.5 font-medium">状态转换</th>
                <th className="px-3 py-2.5 font-medium">所属聚合</th>
                <th className="px-3 py-2.5 font-medium">状态链路</th>
                <th className="px-3 py-2.5 font-medium">触发行为</th>
                <th className="px-3 py-2.5 font-medium">状态</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filteredTransitions.map((t) => (
                <tr
                  key={t.id}
                  className="group cursor-pointer border-t border-[#EEF2F8] hover:bg-[#FAFCFF]"
                  onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'transition', id: t.id } })}
                >
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-ink">{t.name}</div>
                    <div className="text-[10.5px] text-faint">{t.code}</div>
                  </td>
                  <td className="px-3 py-2.5 text-sub">{state.aggregates.find((a) => a.id === t.aggregateId)?.name}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <Tag>{t.fromState}</Tag>
                      <ArrowRight size={12} className="text-faint" />
                      <Tag tone="brand">{t.toState}</Tag>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-sub">{t.behaviorIds.map((id) => state.behaviors.find((b) => b.id === id)?.name).join('、') || '未关联'}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-2 py-2.5">
                    <ChevronRight size={14} className="text-faint opacity-0 group-hover:opacity-100" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filteredTransitions.length && (
            <div className="p-4">
              <EmptyState title="没有匹配的状态转换" desc="状态转换独立于动作维护，可被动作引用。" />
            </div>
          )}
        </div>
      )}

      <TransitionCreateModal open={trOpen} onClose={() => setTrOpen(false)} />
    </div>
  );
}

function TransitionCreateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [aggId, setAggId] = useState(state.aggregates[0]?.id ?? '');
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [desc, setDesc] = useState('');
  const [behaviorIds, setBehaviorIds] = useState<string[]>([]);

  const aggBehaviors = state.behaviors.filter((b) => b.aggregateId === aggId);

  return (
    <Modal open={open} onClose={onClose} width={520}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5">
        <h3 className="text-[14px] font-semibold text-ink">新增状态转换</h3>
        <p className="mt-0.5 text-[11.5px] text-faint">独立维护原状态 → 目标状态，并关联触发行为</p>
      </div>
      <div className="grid grid-cols-2 gap-3 px-5 py-4">
        <Field label="转换名称" required>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="所属聚合">
          <Select value={aggId} onChange={(e) => { setAggId(e.target.value); setBehaviorIds([]); }}>
            {state.aggregates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="原状态" required>
          <TextInput value={from} placeholder="如 PENDING_PAY" onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="目标状态" required>
          <TextInput value={to} placeholder="如 CONFIRMED" onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label="触发行为" className="col-span-2">
          <div className="flex flex-wrap gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
            {aggBehaviors.map((b) => (
              <button
                key={b.id}
                onClick={() => setBehaviorIds((ids) => (ids.includes(b.id) ? ids.filter((x) => x !== b.id) : [...ids, b.id]))}
                className={cx(
                  'rounded-md border px-2 py-1 text-[11.5px]',
                  behaviorIds.includes(b.id) ? 'border-[#DBE8FF] bg-brand-soft text-brand' : 'border-line bg-white text-sub',
                )}
              >
                {b.name}
              </button>
            ))}
            {!aggBehaviors.length && <span className="text-[11.5px] text-faint">该聚合暂无动作</span>}
          </div>
        </Field>
        <Field label="说明" className="col-span-2">
          <TextArea value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button
          variant="primary"
          disabled={!name.trim() || !from.trim() || !to.trim()}
          onClick={() => {
            dispatch({
              type: 'add-transition',
              item: {
                id: uid('st'),
                name,
                code: `TR-${name.toUpperCase().replace(/\s+/g, '-')}`,
                aggregateId: aggId,
                fromState: from,
                toState: to,
                behaviorIds,
                description: desc,
                status: 'draft',
              },
            });
            dispatch({ type: 'toast', message: '状态转换已创建' });
            setName('');
            setFrom('');
            setTo('');
            setDesc('');
            setBehaviorIds([]);
            onClose();
          }}
        >
          创建
        </Button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Rule page
// ----------------------------------------------------------------------------
export function RulePage() {
  const { state, dispatch } = useApp();
  const [modeFilter, setModeFilter] = useState<'all' | 'expression' | 'engine'>('all');

  const filtered = state.rules.filter((r) => {
    const matchSearch = !state.search || r.name.includes(state.search) || r.code.toLowerCase().includes(state.search.toLowerCase());
    const matchStatus = state.statusFilter === 'all' || r.status === state.statusFilter;
    const matchMode = modeFilter === 'all' || r.mode === modeFilter;
    return matchSearch && matchStatus && matchMode;
  });

  return (
    <div className="space-y-4">
      <PageHeader
        tab="rule"
        actions={
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind: 'rule' })}>
            新增规则
          </Button>
        }
      />
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '规则总数', value: state.rules.length, tone: 'text-ink' },
          { label: '条件表达式模式', value: state.rules.filter((r) => r.mode === 'expression').length, tone: 'text-brand' },
          { label: '规则引擎模式', value: state.rules.filter((r) => r.mode === 'engine').length, tone: 'text-[#B45309]' },
          { label: '测试未通过', value: state.rules.reduce((n, r) => n + r.testCases.filter((c) => c.result === 'fail').length, 0), tone: 'text-danger' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-white px-3.5 py-3">
            <p className="text-[10.5px] uppercase tracking-wide text-faint">{s.label}</p>
            <p className={cx('mt-1 text-[20px] font-semibold', s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
        <SearchBox value={state.search} onChange={(v) => dispatch({ type: 'set-search', value: v })} />
        <TypeChips
          options={[
            { value: 'expression', label: '条件表达式模式' },
            { value: 'engine', label: '规则引擎模式' },
          ]}
          selected={modeFilter === 'all' ? [] : [modeFilter]}
          onToggle={(v) => setModeFilter((m) => (m === v ? 'all' : (v as typeof m)))}
          onClear={() => setModeFilter('all')}
        />
        <div className="ml-auto">
          <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
            <option value="all">全部状态</option>
            <option value="draft">草稿</option>
            <option value="published">已发布</option>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
              <th className="px-4 py-2.5 font-medium">规则</th>
              <th className="px-3 py-2.5 font-medium">模式</th>
              <th className="px-3 py-2.5 font-medium">优先级</th>
              <th className="px-3 py-2.5 font-medium">冲突策略</th>
              <th className="px-3 py-2.5 font-medium">关联对象 / 行为</th>
              <th className="px-3 py-2.5 font-medium">用例</th>
              <th className="px-3 py-2.5 font-medium">状态</th>
              <th className="px-3 py-2.5 font-medium">版本</th>
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                className="group cursor-pointer border-t border-[#EEF2F8] hover:bg-[#FAFCFF]"
                onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'rule', id: r.id } })}
              >
                <td className="px-4 py-2.5">
                  <div className="font-medium text-ink">{r.name}</div>
                  <div className="max-w-[240px] truncate text-[10.5px] text-faint">{r.code} · {contextName(state, r.contextId)}</div>
                </td>
                <td className="px-3 py-2.5">
                  <Tag tone={r.mode === 'engine' ? 'warning' : 'brand'}>{r.mode === 'engine' ? '规则引擎' : '条件表达式'}</Tag>
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-medium text-ink">{r.priority}</span>
                  <span className="ml-1 text-[10.5px] text-faint">{r.priorityLevel === 'high' ? '高' : r.priorityLevel === 'medium' ? '中' : '低'}</span>
                </td>
                <td className="px-3 py-2.5 text-sub">{CONFLICT_META[r.conflictPolicy]}</td>
                <td className="px-3 py-2.5 text-sub">
                  {r.targets.length} 对象 · {r.behaviorIds.length} 行为
                </td>
                <td className="px-3 py-2.5">
                  <span className="text-[11px] text-success">{r.testCases.filter((c) => c.result === 'pass').length}</span>
                  <span className="text-[11px] text-faint"> / {r.testCases.length}</span>
                  {r.testCases.some((c) => c.result === 'fail') && <Tag tone="danger" className="ml-1">失败</Tag>}
                </td>
                <td className="px-3 py-2.5">
                  <PublishBadge status={r.status} />
                </td>
                <td className="px-3 py-2.5 text-[11px] text-faint">{r.version}</td>
                <td className="px-2 py-2.5">
                  <ChevronRight size={14} className="text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <div className="p-4">
            <EmptyState title="没有匹配的规则" desc="调整筛选条件，或新增规则。" />
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Collab page
// ----------------------------------------------------------------------------
export function CollabPage() {
  const { state, dispatch } = useApp();
  const kind = state.collabTab;

  const filtered = state.collabs.filter((c) => {
    if (kind === 'relation') return false;
    if (c.kind !== kind) return false;
    const matchSearch = !state.search || c.name.includes(state.search) || c.code.toLowerCase().includes(state.search.toLowerCase());
    const matchStatus = state.statusFilter === 'all' || c.status === state.statusFilter;
    return matchSearch && matchStatus;
  });

  const relations = (() => {
    const seen = new Set<string>();
    return state.contexts
      .flatMap((c) => c.relations)
      .filter((r) => {
        if (!state.search) return true;
        return contextName(state, r.contextId).includes(state.search) || contextName(state, r.peerContextId).includes(state.search);
      })
      .filter((r) => {
        const key = [r.contextId, r.peerContextId].sort().join('|');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  })();

  const pairCount = new Set(state.contexts.flatMap((c) => c.relations).map((r) => [r.contextId, r.peerContextId].sort().join('|'))).size;
  const addLabel: Record<string, string> = { service: '新增领域服务', event: '新增领域事件', api: '新增 API', flow: '新增业务流程' };

  return (
    <div className="space-y-4">
      <PageHeader
        tab="collab"
        actions={
          kind !== 'relation' ? (
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => dispatch({ type: 'open-create', kind })}>
              {addLabel[kind]}
            </Button>
          ) : undefined
        }
      />
      <SubTabs
        value={state.collabTab}
        onChange={(v) => dispatch({ type: 'set-collab-tab', tab: v })}
        items={[
          { value: 'service', label: '领域服务', count: state.collabs.filter((c) => c.kind === 'service').length },
          { value: 'event', label: '领域事件', count: state.collabs.filter((c) => c.kind === 'event').length },
          { value: 'api', label: 'API', count: state.collabs.filter((c) => c.kind === 'api').length },
          { value: 'flow', label: '业务流程', count: state.collabs.filter((c) => c.kind === 'flow').length },
          { value: 'relation', label: '上下文关系', count: pairCount },
        ]}
      />

      {kind !== 'relation' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
          <SearchBox value={state.search} onChange={(v) => dispatch({ type: 'set-search', value: v })} />
          <div className="ml-auto">
            <Select value={state.statusFilter} onChange={(e) => dispatch({ type: 'set-status', value: e.target.value as 'all' | Status })} className="w-[104px]">
              <option value="all">全部状态</option>
              <option value="draft">草稿</option>
              <option value="published">已发布</option>
            </Select>
          </div>
        </div>
      )}

      {kind !== 'relation' && (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((c) => {
            const flowsCalling = state.collabs.filter((f) => f.kind === 'flow' && (f.steps ?? []).some((s) => s.refId === c.id));
            return (
              <button
                key={c.id}
                onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'collab', id: c.id } })}
                className="rounded-xl border border-line bg-white p-3.5 text-left transition-colors hover:border-[#D7E6FF] hover:bg-[#FBFDFF]"
              >
                <div className="flex items-start gap-2">
                  <span className={cx('flex h-8 w-8 items-center justify-center rounded-lg border', kindAccent(c.kind))}>{kindIcon(c.kind)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink">{c.name}</span>
                      <PublishBadge status={c.status} />
                      {c.method && <Tag tone="success">{c.method}</Tag>}
                    </div>
                    <p className="mt-0.5 text-[11px] text-faint">
                      {contextName(state, c.contextId)} · {c.code} · {c.version}
                    </p>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-sub">{c.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Tag>{c.inputs.length} 入参</Tag>
                  <Tag>{c.outputs.length} 出参</Tag>
                  <Tag>{c.mappings.length} 映射</Tag>
                  {c.kind === 'event' && <Tag tone="warning">{c.subscribers?.length ?? 0} 订阅方</Tag>}
                  {c.kind === 'flow' && <Tag tone="brand">{c.steps?.length ?? 0} 步骤</Tag>}
                  {c.kind === 'api' && <Tag tone="success">{flowsCalling.length} 流程挂接</Tag>}
                  {c.path && <Tag>{c.path}</Tag>}
                </div>
              </button>
            );
          })}
          {!filtered.length && (
            <div className="col-span-2">
              <EmptyState title="暂无协作资产" desc="创建领域服务、事件、API 或业务流程以定义跨上下文协作。" />
            </div>
          )}
        </div>
      )}

      {kind === 'relation' && (
        <div className="space-y-3">
          <Section title="上下文关系视图" desc="上下文映射不作为协作资产类型，而是上下文之间的关系属性">
            <div className="space-y-2">
              {relations.map((r) => (
                <div key={r.id} className="flex items-center gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
                  <button
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: r.contextId } })}
                    className="text-[12.5px] font-medium text-ink hover:text-brand"
                  >
                    {contextName(state, r.contextId)}
                  </button>
                  <ArrowRight size={12} className="text-faint" />
                  <button
                    onClick={() => dispatch({ type: 'open-detail', detail: { kind: 'context', id: r.peerContextId } })}
                    className="text-[12.5px] font-medium text-ink hover:text-brand"
                  >
                    {contextName(state, r.peerContextId)}
                  </button>
                  <Tag tone="brand">{r.type === 'upstream-downstream' ? '上下游' : r.type === 'partnership' ? '合作' : '共享内核'}</Tag>
                  <span className="flex-1 truncate text-[11px] text-faint">{r.description}</span>
                  <Tag>
                    {state.collabs.filter((c) => c.contextId === r.contextId && c.kind !== 'flow').length} 契约
                  </Tag>
                </div>
              ))}
              {!relations.length && <p className="py-4 text-center text-[11.5px] text-faint">暂无上下文关系</p>}
            </div>
          </Section>
          <Section title="协作资产构成" desc="领域服务 / 领域事件 / API / 业务流程 四类一等对象">
            <div className="grid grid-cols-4 gap-2">
              {(['service', 'event', 'api', 'flow'] as CollabKind[]).map((k) => (
                <div key={k} className="rounded-lg border border-line bg-white px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className={cx('flex h-6 w-6 items-center justify-center rounded border', kindAccent(k))}>{kindIcon(k)}</span>
                    <span className="text-[12px] font-medium text-ink">
                      {k === 'service' ? '领域服务' : k === 'event' ? '领域事件' : k === 'api' ? 'API' : '业务流程'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[18px] font-semibold text-ink">{state.collabs.filter((c) => c.kind === k).length}</p>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Version center
// ----------------------------------------------------------------------------
const TYPE_LABEL: Record<string, string> = {
  context: '限界上下文',
  aggregate: '聚合',
  object: '领域模型',
  model: '模型关系',
  behavior: '聚合动作',
  rule: '业务规则',
  service: '领域服务',
  event: '领域事件',
  api: 'API',
  flow: '业务流程',
};

interface TargetOption {
  type: TargetType;
  id: string;
  name: string;
  version: string;
}

export function VersionCenterPage() {
  const { state, dispatch, bump } = useApp();
  const [typeFilter, setTypeFilter] = useState<'all' | TargetType>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [diffId, setDiffId] = useState<string | null>(null);

  const targets: TargetOption[] = useMemo(() => {
    const list: TargetOption[] = [];
    state.contexts.forEach((c) => list.push({ type: 'context', id: c.id, name: c.name, version: 'v1.4.0' }));
    state.aggregates.forEach((a) => list.push({ type: 'aggregate', id: a.id, name: a.name, version: a.version }));
    state.objects.forEach((o) => list.push({ type: 'object', id: o.id, name: o.name, version: o.version }));
    state.behaviors.forEach((b) => list.push({ type: 'behavior', id: b.id, name: b.name, version: b.version }));
    state.rules.forEach((r) => list.push({ type: 'rule', id: r.id, name: r.name, version: r.version }));
    state.collabs.forEach((c) => list.push({ type: c.kind, id: c.id, name: c.name, version: c.version }));
    return list;
  }, [state.contexts, state.aggregates, state.objects, state.behaviors, state.rules, state.collabs]);

  const versions = state.versions.filter((v) => typeFilter === 'all' || v.targetType === typeFilter);
  const diff = state.versions.find((v) => v.id === diffId);

  const publishedCount =
    state.behaviors.filter((b) => b.status === 'published').length +
    state.rules.filter((r) => r.status === 'published').length +
    state.collabs.filter((c) => c.status === 'published').length;

  return (
    <div className="space-y-4">
      <PageHeader
        tab="version"
        actions={
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
            创建版本
          </Button>
        }
      />
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '版本记录', value: state.versions.length, icon: <GitCompareArrows size={14} /> },
          { label: '已发布资产', value: publishedCount, icon: <Rocket size={14} /> },
          { label: '变更记录', value: state.changes.length, icon: <Clock3 size={14} /> },
          { label: '待评审资产', value: state.aggregates.filter((a) => a.status === 'review').length + state.collabs.filter((c) => c.status === 'draft').length, icon: <ListChecks size={14} /> },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">{s.icon}</span>
            <div>
              <p className="text-[10.5px] uppercase tracking-wide text-faint">{s.label}</p>
              <p className="text-[18px] font-semibold text-ink">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_320px] gap-3">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
            <TypeChips
              options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))}
              selected={typeFilter === 'all' ? [] : [typeFilter]}
              onToggle={(v) => setTypeFilter((t) => (t === v ? 'all' : (v as TargetType)))}
              onClear={() => setTypeFilter('all')}
            />
            <span className="ml-auto text-[11px] text-faint">共 {versions.length} 个版本</span>
          </div>
          <div className="overflow-hidden rounded-xl border border-line bg-white">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                  <th className="px-4 py-2.5 font-medium">资产</th>
                  <th className="px-3 py-2.5 font-medium">类型</th>
                  <th className="px-3 py-2.5 font-medium">版本</th>
                  <th className="px-3 py-2.5 font-medium">变更说明</th>
                  <th className="px-3 py-2.5 font-medium">创建人 / 时间</th>
                  <th className="w-[120px] px-2 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id} className="border-t border-[#EEF2F8] hover:bg-[#FAFCFF]">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-ink">{v.targetName}</div>
                      <div className="text-[10.5px] text-faint">{v.diff.length} 项差异</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Tag>{TYPE_LABEL[v.targetType] ?? v.targetType}</Tag>
                    </td>
                    <td className="px-3 py-2.5">
                      <Tag tone="brand">{v.version}</Tag>
                    </td>
                    <td className="px-3 py-2.5 text-sub">
                      <div className="max-w-[220px] truncate">{v.note}</div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-faint">
                      {v.author}
                      <br />
                      {v.createdAt}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setDiffId(v.id)}>
                          差异
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => dispatch({ type: 'open-impact', targetType: v.targetType, targetId: v.targetId, targetName: v.targetName })}
                        >
                          影响
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!versions.length && (
              <div className="p-4">
                <EmptyState title="暂无版本记录" desc="点击右上角创建版本，或在资产详情中创建。" />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <Section title="变更记录" desc="资产修改自动写入" extra={<Tag>{state.changes.length}</Tag>}>
            <div className="max-h-[420px] space-y-1.5 overflow-auto">
              {state.changes.map((c) => (
                <div key={c.id} className="rounded-lg border border-[#EEF2F8] px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <Tag tone={c.action === '发布' ? 'success' : c.action === '删除' ? 'danger' : 'neutral'}>{c.action}</Tag>
                    <span className="truncate text-[11.5px] font-medium text-ink">{c.targetName}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-faint">{c.detail}</p>
                  <p className="mt-0.5 text-[10px] text-faint">{TYPE_LABEL[c.targetType]} · {c.at}</p>
                </div>
              ))}
              {!state.changes.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无变更</p>}
            </div>
          </Section>
          <Section title="发布流" desc="发布状态区分草稿 / 已发布">
            <div className="space-y-1.5">
              {[
                ...state.behaviors.map((b) => ({ id: b.id, name: b.name, type: 'behavior' as TargetType, status: b.status, version: b.version })),
                ...state.rules.map((r) => ({ id: r.id, name: r.name, type: 'rule' as TargetType, status: r.status, version: r.version })),
                ...state.collabs.map((c) => ({ id: c.id, name: c.name, type: c.kind as TargetType, status: c.status, version: c.version })),
              ]
                .slice(0, 8)
                .map((it) => (
                  <div key={`${it.type}-${it.id}`} className="flex items-center gap-1.5 rounded border border-[#EEF2F8] px-2 py-1.5">
                    <span className="truncate text-[11.5px] text-ink">{it.name}</span>
                    <span className="ml-auto text-[10px] text-faint">{it.version}</span>
                    <PublishBadge status={it.status} />
                  </div>
                ))}
            </div>
          </Section>
        </div>
      </div>

      <CreateVersionModal open={createOpen} onClose={() => setCreateOpen(false)} targets={targets} />

      <Modal open={!!diff} onClose={() => setDiffId(null)} width={680}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5">
          <h3 className="text-[14px] font-semibold text-ink">差异对比 · {diff?.targetName} {diff?.version}</h3>
          <p className="mt-0.5 text-[11.5px] text-faint">对比上一版本快照，展示关键属性变化</p>
        </div>
        <div className="max-h-[56vh] overflow-auto px-5 py-4">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="px-2 py-2 font-medium">属性</th>
                <th className="px-2 py-2 font-medium">变更前</th>
                <th className="px-2 py-2 font-medium">变更后</th>
              </tr>
            </thead>
            <tbody>
              {diff?.diff.map((d) => (
                <tr key={d.field} className="border-t border-[#EEF2F8]">
                  <td className="px-2 py-2 font-medium text-ink">{d.field}</td>
                  <td className="px-2 py-2 text-[11px] text-[#B91C1C]">{d.before}</td>
                  <td className="px-2 py-2 text-[11px] text-[#15803D]">{d.after}</td>
                </tr>
              ))}
              {diff && !diff.diff.length && (
                <tr>
                  <td colSpan={3} className="px-2 py-5 text-center text-[12px] text-faint">
                    首个版本快照，无差异
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t border-[#EEF2F8] px-5 py-3">
          <Button onClick={() => setDiffId(null)}>关闭</Button>
        </div>
      </Modal>
    </div>
  );
}

function CreateVersionModal({ open, onClose, targets }: { open: boolean; onClose: () => void; targets: TargetOption[] }) {
  const { state, dispatch, bump } = useApp();
  const [type, setType] = useState<TargetType>('object');
  const [targetId, setTargetId] = useState('');
  const [version, setVersion] = useState('v1.0.0');
  const [note, setNote] = useState('');

  const options = targets.filter((t) => t.type === type);
  const target = targets.find((t) => t.id === targetId);

  useEffect(() => {
    if (!open) return;
    const first = options[0];
    setTargetId(first?.id ?? '');
    setVersion(bump(first?.version ?? 'v1.0.0'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type]);

  return (
    <Modal open={open} onClose={onClose} width={500}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5">
        <h3 className="text-[14px] font-semibold text-ink">创建版本</h3>
        <p className="mt-0.5 text-[11.5px] text-faint">为任意资产生成版本快照，自动计算与上一版本的差异</p>
      </div>
      <div className="space-y-3 px-5 py-4">
        <Field label="资产类型">
          <Select value={type} onChange={(e) => setType(e.target.value as TargetType)}>
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="选择资产" required>
          <Select
            value={targetId}
            onChange={(e) => {
              setTargetId(e.target.value);
              const t = targets.find((x) => x.id === e.target.value);
              setVersion(bump(t?.version ?? 'v1.0.0'));
            }}
          >
            <option value="">请选择</option>
            {options.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}（{t.version}）
              </option>
            ))}
          </Select>
        </Field>
        <Field label="版本号" required>
          <TextInput value={version} onChange={(e) => setVersion(e.target.value)} />
        </Field>
        <Field label="变更说明">
          <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="描述本次版本变更内容" />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button
          variant="primary"
          disabled={!target}
          onClick={() => {
            if (!target) return;
            dispatch({
              type: 'create-version',
              targetType: target.type,
              targetId: target.id,
              targetName: target.name,
              version,
              note: note || '常规版本快照',
            });
            dispatch({ type: 'toast', message: `已创建 ${target.name} ${version}` });
            setNote('');
            onClose();
          }}
        >
          创建版本
        </Button>
      </div>
    </Modal>
  );
}
