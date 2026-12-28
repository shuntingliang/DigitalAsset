import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store';
import type { ContextKey, Status } from '../types';
import {
  BEHAVIOR_TYPE_META,
  COLLAB_TYPE_META,
  CONTEXT_META,
  OBJECT_TYPE_META,
  RULE_MODE_META,
  RULE_TYPE_META,
} from '../types';
import { itemAccent, itemIcon } from './icons';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  MenuDivider,
  MenuItem,
  Popover,
  Select,
  StatusBadge,
  Tag,
  TextInput,
  cx,
} from './ui';
import { NewItemModal } from './modals';

const PAGE_SIZE = 7;

const typeOptions: Record<ContextKey, { value: string; label: string }[]> = {
  structure: [
    { value: 'aggregateRoot', label: '聚合根' },
    { value: 'entity', label: '实体' },
    { value: 'valueObject', label: '值对象' },
  ],
  behavior: [
    { value: 'script', label: '脚本' },
    { value: 'orchestration', label: '编排' },
  ],
  rule: [
    { value: 'validation', label: '校验规则' },
    { value: 'calculation', label: '计算规则' },
    { value: 'constraint', label: '约束规则' },
    { value: 'permission', label: '权限规则' },
  ],
  collaboration: [
    { value: 'api', label: 'API 协作' },
    { value: 'event', label: '事件协作' },
    { value: 'contextMap', label: '上下文映射' },
  ],
};

export function ObjectList() {
  const { state, dispatch, notify } = useApp();
  const context = state.context;
  const meta = CONTEXT_META[context];
  const [newOpen, setNewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [context, state.search, state.statusFilter, state.view, state.typeFilter]);

  const keyword = state.search.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(keyword);
  const statusOk = (status: Status) => state.statusFilter === 'all' || status === state.statusFilter;
  const typeOk = (type: string) =>
    state.typeFilter[context].length === 0 || state.typeFilter[context].includes(type);

  const contexts = state.contexts.filter(
    (c) => statusOk(c.status) && (!keyword || matches(c.name) || matches(c.definition) || matches(c.code)),
  );

  const objects = state.objects.filter(
    (o) => typeOk(o.type) && statusOk(o.status) && (!keyword || matches(o.name) || matches(o.desc)),
  );

  const behaviors = state.behaviors.filter(
    (b) => typeOk(b.type) && statusOk(b.status) && (!keyword || matches(b.name) || matches(b.logic)),
  );

  const rules = state.rules.filter(
    (r) =>
      typeOk(r.type) &&
      statusOk(r.status) &&
      (!keyword || matches(r.name) || matches(r.desc) || matches(r.target)),
  );

  const collabs = state.collabs.filter(
    (c) => typeOk(c.type) && statusOk(c.status) && (!keyword || matches(c.name) || matches(c.desc)),
  );

  const total = {
    structure: objects.length,
    behavior: behaviors.length,
    rule: rules.length,
    collaboration: collabs.length,
  }[context];
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, totalPages);

  const paged = <T,>(items: T[]) => items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const activeFilters = state.typeFilter[context].length + (state.statusFilter !== 'all' ? 1 : 0);

  const clearFilters = () => {
    dispatch({ type: 'clear-types', context });
    dispatch({ type: 'set-status', value: 'all' });
    dispatch({ type: 'set-search', value: '' });
  };

  const open = (id: string) => dispatch({ type: 'open-detail', context, id });

  const typeBadge = (key: string) => {
    if (context === 'structure') {
      const metaItem = OBJECT_TYPE_META[key as keyof typeof OBJECT_TYPE_META];
      return <Tag className={metaItem.className}>{metaItem.label}</Tag>;
    }
    if (context === 'behavior') {
      const metaItem = BEHAVIOR_TYPE_META[key as keyof typeof BEHAVIOR_TYPE_META];
      return <Tag className={metaItem.className}>{metaItem.label}</Tag>;
    }
    if (context === 'rule') {
      const metaItem = RULE_TYPE_META[key as keyof typeof RULE_TYPE_META];
      return <Tag className={metaItem.className}>{metaItem.label}</Tag>;
    }
    const metaItem = COLLAB_TYPE_META[key as keyof typeof COLLAB_TYPE_META];
    return <Tag className={metaItem.className}>{metaItem.label}</Tag>;
  };

  const currentAggregateGroups = useMemo(() => {
    return state.aggregates
      .map((aggregate) => ({
        aggregate,
        members: objects.filter((o) => o.aggregateId === aggregate.id),
      }))
      .filter((group) => group.members.length > 0);
  }, [state.aggregates, objects]);

  const renderObjectRow = (object: (typeof state.objects)[number]) => {
    const aggregate = state.aggregates.find((a) => a.id === object.aggregateId);
    return (
      <tr
        key={object.id}
        onClick={() => open(object.id)}
        className="group cursor-pointer border-t border-line-soft transition-colors hover:bg-[#F8FAFC]"
      >
        <td className="px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-md border', itemAccent('structure', object.type))}>
              {itemIcon('structure', object.type)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[12.5px] font-medium text-ink">{object.name}</div>
              <div className="truncate text-[10.5px] text-faint">{object.desc}</div>
            </div>
          </div>
        </td>
        <td className="px-3 py-2.5">{typeBadge(object.type)}</td>
        <td className="px-3 py-2.5 text-[11.5px] text-sub">
          {state.contexts.find((c) => c.id === object.contextId)?.name ?? '—'}
        </td>
        <td className="px-3 py-2.5 text-[11.5px] text-sub">{aggregate?.name ?? '—'}</td>
        <td className="px-3 py-2.5">
          <StatusBadge status={object.status} />
        </td>
        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[10.5px] text-faint">{object.updatedAt}</td>
        <td className="px-2 py-2.5">
          <div className="flex items-center justify-end gap-0.5">
            <button
              onClick={(event) => {
                event.stopPropagation();
                open(object.id);
              }}
              className="inline-flex h-6 items-center gap-1 rounded border border-line bg-white px-1.5 text-[10.5px] text-sub opacity-0 transition-opacity hover:text-brand group-hover:opacity-100"
            >
              <Eye size={11} /> 详情
            </button>
            <Popover
              align="right"
              width={176}
              trigger={
                <button
                  onClick={(event) => event.stopPropagation()}
                  className="flex h-6 w-6 items-center justify-center rounded text-faint hover:bg-[#F1F5F9] hover:text-ink"
                  aria-label="更多操作"
                >
                  <MoreHorizontal size={14} />
                </button>
              }
            >
              {(close) => (
                <div onClick={(event) => event.stopPropagation()}>
                  <MenuItem
                    icon={<Eye size={13} />}
                    onClick={() => {
                      close();
                      open(object.id);
                    }}
                  >
                    查看详情
                  </MenuItem>
                  {aggregate && (
                    <MenuItem
                      icon={<ArrowUpDown size={13} />}
                      onClick={() => {
                        close();
                        dispatch({ type: 'open-aggregate', id: aggregate.id });
                      }}
                    >
                      维护聚合边界
                    </MenuItem>
                  )}
                  <MenuDivider />
                  <MenuItem
                    icon={<Trash2 size={13} />}
                    danger
                    onClick={() => {
                      close();
                      setDeleteTarget({ id: object.id, name: object.name });
                    }}
                  >
                    删除对象
                  </MenuItem>
                </div>
              )}
            </Popover>
          </div>
        </td>
      </tr>
    );
  };

  const genericRow = (
    item: { id: string; name: string; desc?: string; status: Status; updatedAt: string },
    typeKey: string,
    middle: { label: string; value: string }[],
  ) => (
    <tr
      key={item.id}
      onClick={() => open(item.id)}
      className="group cursor-pointer border-t border-line-soft transition-colors hover:bg-[#F8FAFC]"
    >
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-md border', itemAccent(context, typeKey))}>
            {itemIcon(context, typeKey)}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-medium text-ink">{item.name}</div>
            <div className="truncate text-[10.5px] text-faint">{item.desc}</div>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5">{typeBadge(typeKey)}</td>
      {middle.map((cell) => (
        <td key={cell.label} className="px-3 py-2.5 text-[11.5px] text-sub">
          {cell.value}
        </td>
      ))}
      <td className="px-3 py-2.5">
        <StatusBadge status={item.status} />
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[10.5px] text-faint">{item.updatedAt}</td>
      <td className="px-2 py-2.5">
        <div className="flex items-center justify-end gap-0.5">
          <button
            onClick={(event) => {
              event.stopPropagation();
              open(item.id);
            }}
            className="inline-flex h-6 items-center gap-1 rounded border border-line bg-white px-1.5 text-[10.5px] text-sub opacity-0 transition-opacity hover:text-brand group-hover:opacity-100"
          >
            <Eye size={11} /> 详情
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              setDeleteTarget({ id: item.id, name: item.name });
            }}
            className="flex h-6 w-6 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-danger-soft hover:text-danger group-hover:opacity-100"
            aria-label="删除"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      <div className="shrink-0 border-b border-line bg-white px-4 pb-3 pt-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-semibold text-ink">{meta.title}</h1>
              <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{total}</Tag>
              {context === 'structure' && <Tag>{state.contexts.length} 个上下文</Tag>}
            </div>
            <p className="mt-0.5 text-[11.5px] text-sub">{meta.desc}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {context === 'structure' && (
              <div className="mr-1 inline-flex rounded-md border border-line bg-[#F8FAFC] p-0.5">
                <button
                  onClick={() => dispatch({ type: 'set-view', view: 'type' })}
                  className={cx(
                    'rounded px-2 py-1 text-[11px] transition-colors',
                    state.view === 'type' ? 'bg-white font-medium text-brand shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-sub',
                  )}
                >
                  按类型
                </button>
                <button
                  onClick={() => dispatch({ type: 'set-view', view: 'aggregate' })}
                  className={cx(
                    'rounded px-2 py-1 text-[11px] transition-colors',
                    state.view === 'aggregate' ? 'bg-white font-medium text-brand shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-sub',
                  )}
                >
                  按聚合
                </button>
              </div>
            )}
            <Button size="sm" variant="primary" onClick={() => setNewOpen(true)}>
              <Plus size={13} />
              {context === 'structure'
                ? '新建内容'
                : context === 'behavior'
                  ? '新建动作'
                  : context === 'rule'
                    ? '新建规则'
                    : '新建协作'}
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <div className="relative min-w-[180px] flex-1 md:max-w-[260px]">
            <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-faint" />
            <TextInput
              value={state.search}
              onChange={(event) => dispatch({ type: 'set-search', value: event.target.value })}
              placeholder="搜索名称、说明或关键字"
              className="!h-8 pl-7"
            />
            {state.search && (
              <button
                onClick={() => dispatch({ type: 'set-search', value: '' })}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink"
                aria-label="清空搜索"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {typeOptions[context].map((option) => {
              const checked = state.typeFilter[context].includes(option.value);
              return (
                <button
                  key={option.value}
                  onClick={() => dispatch({ type: 'toggle-type', context, value: option.value })}
                  className={cx(
                    'inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors',
                    checked
                      ? 'border-brand/30 bg-brand-soft text-brand'
                      : 'border-line bg-white text-sub hover:border-[#CBD5E1] hover:text-ink',
                  )}
                >
                  {option.label}
                  {checked && <X size={10} />}
                </button>
              );
            })}
          </div>

          <span className="flex-1" />

          <Select
            value={state.statusFilter}
            onChange={(event) => dispatch({ type: 'set-status', value: event.target.value as Status | 'all' })}
            className="!h-7 w-[106px] !text-[11px]"
          >
            <option value="all">全部状态</option>
            <option value="designed">已设计</option>
            <option value="designing">设计中</option>
            <option value="pending">待设计</option>
          </Select>

          <Select
            value={state.view === 'aggregate' ? 'aggregate' : 'default'}
            onChange={(event) => {
              const value = event.target.value;
              dispatch({ type: 'set-view', view: value === 'aggregate' ? 'aggregate' : 'type' });
            }}
            className="!h-7 w-[94px] !text-[11px]"
          >
            <option value="default">默认排序</option>
            <option value="aggregate">按聚合</option>
          </Select>

          {activeFilters > 0 && (
            <button onClick={clearFilters} className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline">
              <Filter size={11} /> 清除筛选
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {context === 'structure' && state.view === 'type' && contexts.length > 0 && (
          <section className="mb-3">
            <div className="mb-1.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-[11.5px] font-semibold text-ink">限界上下文</span>
                <Tag>{contexts.length}</Tag>
                <span className="text-[10.5px] text-faint">定义 · 内容清单 · 关联的聚合</span>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 xl:grid-cols-3">
              {contexts.map((item) => {
                const objectCount = state.objects.filter((o) => o.contextId === item.id).length;
                const aggregateCount = state.aggregates.filter((a) => a.contextId === item.id).length;
                return (
                  <button
                    key={item.id}
                    onClick={() => open(item.id)}
                    className="group rounded-lg border border-line bg-white p-3 text-left transition-all hover:border-brand/30 hover:shadow-card"
                  >
                    <div className="flex items-center gap-2">
                      <span className={cx('flex h-7 w-7 items-center justify-center rounded-md border', itemAccent('structure', 'context'))}>
                        {itemIcon('structure', 'context')}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink">{item.name}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Tag className="!border-[#C7D2FE] !bg-[#EEF2FF] !text-[#4338CA]">{item.subdomain}</Tag>
                      <span className="font-mono text-[9.5px] text-faint">{item.code}</span>
                      <span className="flex-1" />
                      <span className="text-[10px] text-faint">
                        {objectCount} 对象 · {aggregateCount} 聚合
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-sub">{item.definition}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {context === 'structure' && state.view === 'aggregate' ? (
          <div className="space-y-2">
            {currentAggregateGroups.length === 0 && (
              <EmptyState title="没有匹配的聚合" desc="调整筛选条件或清空搜索后重试" />
            )}
            {currentAggregateGroups.map(({ aggregate, members }) => (
              <div key={aggregate.id} className="rounded-lg border border-line bg-white">
                <button
                  onClick={() => dispatch({ type: 'open-aggregate', id: aggregate.id })}
                  className="flex w-full items-center gap-2 border-b border-line-soft bg-[#FBFCFE] px-3 py-2 text-left hover:bg-[#F5F8FC]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-brand/20 bg-brand-soft text-brand">
                    {itemIcon('structure', 'aggregateRoot')}
                  </span>
                  <span className="text-[12px] font-semibold text-ink">{aggregate.name}</span>
                  <Tag>聚合根 {state.objects.find((o) => o.id === aggregate.rootId)?.name ?? '—'}</Tag>
                  <span className="text-[10.5px] text-faint">{members.length} 个成员</span>
                  <span className="flex-1" />
                  <span className="text-[10.5px] text-brand">打开聚合详情</span>
                  <ChevronDown size={13} className="-rotate-90 text-faint" />
                </button>
                <table className="w-full border-collapse text-[12px]">
                  <tbody>{members.map(renderObjectRow)}</tbody>
                </table>
              </div>
            ))}
          </div>
        ) : (
          <section>
            {context === 'structure' && (
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="text-[11.5px] font-semibold text-ink">领域对象</span>
                <Tag>{objects.length}</Tag>
              </div>
            )}
            <div className="rounded-lg border border-line bg-white">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
                    <th className="px-3 py-2 font-medium">
                      {context === 'structure' ? '对象' : context === 'behavior' ? '聚合动作' : context === 'rule' ? '业务规则' : '协作资产'}
                    </th>
                    <th className="w-[92px] px-3 py-2 font-medium">
                      {context === 'structure' ? '类型' : context === 'behavior' ? '动作类型' : context === 'rule' ? '规则类型' : '协作类型'}
                    </th>
                    {context === 'structure' && (
                      <>
                        <th className="w-[124px] px-3 py-2 font-medium">所属上下文</th>
                        <th className="w-[132px] px-3 py-2 font-medium">所属聚合</th>
                      </>
                    )}
                    {context === 'behavior' && <th className="w-[136px] px-3 py-2 font-medium">所属聚合</th>}
                    {context === 'rule' && (
                      <>
                        <th className="w-[116px] px-3 py-2 font-medium">作用对象</th>
                        <th className="w-[92px] px-3 py-2 font-medium">模式</th>
                      </>
                    )}
                    {context === 'collaboration' && <th className="px-3 py-2 font-medium">上下文关系</th>}
                    <th className="w-[92px] px-3 py-2 font-medium">状态</th>
                    <th className="w-[86px] px-3 py-2 font-medium">更新时间</th>
                    <th className="w-[96px] px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {context === 'structure' && paged(objects).map(renderObjectRow)}
                  {context === 'behavior' &&
                    paged(behaviors).map((item) =>
                      genericRow(
                        { id: item.id, name: item.name, desc: item.logic, status: item.status, updatedAt: item.updatedAt },
                        item.type,
                        [
                          {
                            label: '聚合',
                            value: state.aggregates.find((a) => a.id === item.ownerId)?.name ?? '—',
                          },
                        ],
                      ),
                    )}
                  {context === 'rule' &&
                    paged(rules).map((item) =>
                      genericRow(
                        { id: item.id, name: item.name, desc: item.desc, status: item.status, updatedAt: item.updatedAt },
                        item.type,
                        [
                          { label: '对象', value: item.target },
                          { label: '模式', value: RULE_MODE_META[item.mode].label },
                        ],
                      ),
                    )}
                  {context === 'collaboration' &&
                    paged(collabs).map((item) =>
                      genericRow(
                        { id: item.id, name: item.name, desc: item.desc, status: item.status, updatedAt: item.updatedAt },
                        item.type,
                        [
                          {
                            label: '上下文',
                            value: `${state.contexts.find((c) => c.id === item.contextId)?.name ?? '—'} ↔ ${
                              state.contexts.find((c) => c.id === item.peerContextId)?.name ?? '—'
                            }`,
                          },
                        ],
                      ),
                    )}
                </tbody>
              </table>

              {total === 0 && (
                <EmptyState
                  icon={<Search size={15} />}
                  title="没有匹配的设计内容"
                  desc="调整筛选条件、清空搜索，或点击右上角新建一条设计内容"
                />
              )}
            </div>
          </section>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-white px-4 py-2">
        <span className="text-[10.5px] text-faint">
          共 {total} 条 · 点击任意行打开大尺寸详情弹窗 · 鼠标悬停可查看详情或删除
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={current === 1}
            className="flex h-6 w-6 items-center justify-center rounded border border-line text-sub disabled:opacity-40"
            aria-label="上一页"
          >
            <ChevronLeft size={12} />
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button
              key={pageNumber}
              onClick={() => setPage(pageNumber)}
              className={cx(
                'flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-[10.5px]',
                pageNumber === current
                  ? 'bg-brand text-white'
                  : 'border border-line bg-white text-sub hover:bg-[#F8FAFC]',
              )}
            >
              {pageNumber}
            </button>
          ))}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={current === totalPages}
            className="flex h-6 w-6 items-center justify-center rounded border border-line text-sub disabled:opacity-40"
            aria-label="下一页"
          >
            <ChevronRight size={12} />
          </button>
        </div>
      </div>

      <NewItemModal open={newOpen} onClose={() => setNewOpen(false)} context={context} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          dispatch({ type: 'delete-item', context, id: deleteTarget.id });
          notify(`已删除「${deleteTarget.name}」`, 'info');
        }}
        title="确认删除"
        desc={
          <>
            确定删除 <span className="font-medium text-ink">{deleteTarget?.name}</span> 吗？该操作仅影响当前会话的设计数据，无法撤销。
          </>
        }
      />
    </div>
  );
}
