import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Box,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  Cog,
  Eye,
  FileCode2,
  Filter,
  Gem,
  GitFork,
  LayoutList,
  Layers,
  ListChecks,
  MoreHorizontal,
  Network,
  Pencil,
  Plug,
  Plus,
  Radio,
  Scale,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../store';
import {
  buildRelations,
  contextFilterOptions,
  contextItems,
  filterList,
  type ListItem,
} from '../selectors';
import type { ContextKey, Status } from '../types';
import { CONTEXT_META, OBJECT_KIND_META, STATUS_META } from '../types';
import { RelationViewModal } from './RelationView';
import { AggregateEditModal, ConfirmDialog, NewItemModal } from './overlays';
import { Button, EmptyState, Popover, StatusBadge, TextInput, TypeTag, cx } from './ui';

const kindIcon = (context: ContextKey, typeKey: string) => {
  if (context === 'structure') {
    if (typeKey === 'aggregateRoot') return <Boxes size={15} />;
    if (typeKey === 'entity') return <Box size={15} />;
    return <Gem size={15} />;
  }
  if (context === 'behavior') {
    if (typeKey === 'service') return <Cog size={15} />;
    if (typeKey === 'event') return <Radio size={15} />;
    return <Zap size={15} />;
  }
  if (context === 'rule') {
    if (typeKey === 'ruleSet') return <ListChecks size={15} />;
    if (typeKey === 'constraint') return <ShieldAlert size={15} />;
    return <Scale size={15} />;
  }
  if (typeKey === 'contextRelation') return <GitFork size={15} />;
  if (typeKey === 'eventContract') return <FileCode2 size={15} />;
  if (typeKey === 'dataMapping') return <ArrowLeftRight size={15} />;
  return <Plug size={15} />;
};

const iconAccent = (context: ContextKey, typeKey: string) => {
  if (context === 'structure') return OBJECT_KIND_META[typeKey as keyof typeof OBJECT_KIND_META]?.className;
  if (context === 'behavior')
    return typeKey === 'service'
      ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
      : typeKey === 'event'
        ? 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  if (context === 'rule')
    return typeKey === 'ruleSet'
      ? 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]'
      : typeKey === 'constraint'
        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  if (typeKey === 'contextRelation') return 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]';
  if (typeKey === 'eventContract') return 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]';
  if (typeKey === 'dataMapping') return 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]';
  return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
};

const metaHeader: Record<ContextKey, string> = {
  structure: '所属聚合',
  behavior: '所属对象 / 服务',
  rule: '关联对象',
  collaboration: '关联对象 / 上下文',
};

const newLabel: Record<ContextKey, string> = {
  structure: '新建领域对象',
  behavior: '新建行为',
  rule: '新建规则',
  collaboration: '新建协作资产',
};

function pageNumbers(total: number, current: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(total - 4, current - 2));
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export function ObjectList() {
  const { state, dispatch, notify } = useApp();
  const context = state.context;
  const meta = CONTEXT_META[context];
  const allItems = contextItems(state, context);
  const filtered = filterList(allItems, state);
  const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
  const currentPage = Math.min(state.page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * state.pageSize, currentPage * state.pageSize);
  const selectedId = state.selected[context];

  const [newOpen, setNewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ListItem | null>(null);
  const [relationTarget, setRelationTarget] = useState<ListItem | null>(null);
  const [aggregateEdit, setAggregateEdit] = useState<string | null>(null);
  const [expandAll, setExpandAll] = useState(true);

  const activeTypeFilters = state.typeFilters[context];
  const typeOptions = contextFilterOptions(context);
  const hasFilters = activeTypeFilters.length > 0 || state.statusFilter !== 'all' || Boolean(state.search);

  const aggregateGroups = useMemo(() => {
    const filteredIds = new Set(filtered.map((i) => i.id));
    return state.aggregates
      .map((agg) => ({
        aggregate: agg,
        members: allItems.filter((item) => item.aggregateId === agg.id && filteredIds.has(item.id)),
      }))
      .filter((group) => group.members.length > 0 || !hasFilters);
  }, [state.aggregates, allItems, filtered, hasFilters]);

  const clearAllFilters = () => {
    dispatch({ type: 'clear-types', context });
    dispatch({ type: 'set-status', value: 'all' });
    dispatch({ type: 'set-search', value: '' });
  };

  const openItem = (item: ListItem, edit = false) => {
    dispatch({ type: 'open-detail', context, id: item.id });
    if (edit) dispatch({ type: 'request-edit', context, id: item.id });
  };

  const removeItem = (item: ListItem) => {
    if (context === 'structure') {
      const object = state.objects.find((o) => o.id === item.id);
      const aggregate = state.aggregates.find((a) => a.id === object?.aggregateId);
      if (aggregate && aggregate.rootId === item.id && aggregate.memberIds.length > 1) {
        notify('聚合根仍包含内部对象，请先在“维护聚合边界”中调整聚合根', 'info');
        return;
      }
    }
    if (context === 'structure') dispatch({ type: 'delete-object', id: item.id });
    if (context === 'behavior') dispatch({ type: 'delete-behavior', id: item.id });
    if (context === 'rule') dispatch({ type: 'delete-rule', id: item.id });
    if (context === 'collaboration') dispatch({ type: 'delete-collab', id: item.id });
    notify(`已删除「${item.name}」`, 'info');
  };

  const renderRow = (item: ListItem, compact = false) => {
    const active = selectedId === item.id;
    return (
      <div
        key={item.id}
        onClick={() => openItem(item)}
        className={cx(
          'group flex cursor-pointer items-center gap-2.5 border-b border-line-soft pl-4 pr-3 transition-colors',
          compact ? 'min-h-[54px] py-2 pl-12' : 'min-h-[64px] py-2.5',
          active
            ? 'bg-brand-soft/60 shadow-[inset_2px_0_0_#2563EB,inset_0_0_0_1px_rgba(37,99,235,0.16)]'
            : 'bg-white hover:bg-[#FAFBFD]',
        )}
      >
        <span
          className={cx(
            'flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-md border',
            iconAccent(context, item.typeKey),
          )}
        >
          {kindIcon(context, item.typeKey)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[13px] font-medium text-ink">{item.name}</span>
            <TypeTag className={item.typeClass}>{item.typeLabel}</TypeTag>
          </div>
          <div className="mt-0.5 truncate text-[11.5px] text-sub">{item.description}</div>
        </div>
        <div className="hidden w-[150px] shrink-0 truncate text-[11.5px] text-sub lg:block" title={item.metaLabel}>
          {item.metaLabel}
        </div>
        <div className="w-[70px] shrink-0">
          <StatusBadge status={item.status} />
        </div>
        <button
          onClick={(event) => {
            event.stopPropagation();
            openItem(item);
          }}
          className={cx(
            'hidden h-7 shrink-0 items-center gap-1 rounded-md border border-line px-2 text-[11.5px] text-sub transition-colors hover:border-brand/30 hover:text-brand sm:flex',
            active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          )}
          title="打开详情弹窗"
        >
          <Eye size={12} /> 详情
        </button>
        <div onClick={(event) => event.stopPropagation()} className="shrink-0">
          <Popover
            align="right"
            width={200}
            trigger={
              <button
                className={cx(
                  'flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-white hover:text-ink',
                  active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                )}
                aria-label="更多操作"
              >
                <MoreHorizontal size={15} />
              </button>
            }
          >
            {(close) => (
              <div>
                <div className="px-2 py-1 text-[10.5px] text-faint">
                  {item.typeLabel} · {STATUS_META[item.status].label}
                </div>
                <button
                  onClick={() => {
                    close();
                    openItem(item);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
                >
                  <Eye size={13} className="text-sub" /> 查看详情
                </button>
                <button
                  onClick={() => {
                    close();
                    openItem(item, true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
                >
                  <Pencil size={13} className="text-sub" /> 编辑属性
                </button>
                <button
                  onClick={() => {
                    close();
                    setRelationTarget(item);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
                >
                  <Network size={13} className="text-sub" /> 查看关系
                </button>
                {context === 'structure' && item.typeKey === 'aggregateRoot' && (
                  <button
                    onClick={() => {
                      close();
                      setAggregateEdit(item.aggregateId ?? null);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-ink hover:bg-[#F5F7FA]"
                  >
                    <Wrench size={13} className="text-sub" /> 维护聚合边界
                  </button>
                )}
                <div className="my-1 h-px bg-line-soft" />
                <button
                  onClick={() => {
                    close();
                    setDeleteTarget(item);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12.5px] text-danger hover:bg-danger-soft"
                >
                  <Trash2 size={13} /> 删除
                </button>
              </div>
            )}
          </Popover>
        </div>
      </div>
    );
  };

  const renderAggregateGroup = (agg: (typeof state.aggregates)[number], members: ListItem[]) => {
    const expanded = expandAll && state.expandedAggregates.includes(agg.id);
    const root = state.objects.find((o) => o.id === agg.rootId);
    const designed = members.filter((m) => m.status === 'designed').length;
    const aggregateActive = state.selectedAggregateId === agg.id && state.detailOpen;
    return (
      <div key={agg.id} className="border-b border-line">
        <div
          className={cx(
            'flex items-center gap-2 px-4 py-2.5',
            aggregateActive
              ? 'bg-brand-soft/60 shadow-[inset_2px_0_0_#2563EB,inset_0_0_0_1px_rgba(37,99,235,0.16)]'
              : 'bg-[#FAFBFD] hover:bg-[#F5F8FD]',
          )}
        >
          <button
            onClick={() => dispatch({ type: 'toggle-aggregate', id: agg.id })}
            className="flex h-5 w-5 items-center justify-center rounded text-sub hover:bg-[#EBF1F9]"
            aria-label={expanded ? '折叠聚合' : '展开聚合'}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]">
            <Layers size={13} />
          </span>
          <button
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
            onClick={() => dispatch({ type: 'select-aggregate', id: agg.id })}
            title="打开聚合详情"
          >
            <span className={cx('truncate text-[12.5px] font-semibold', aggregateActive ? 'text-brand' : 'text-ink')}>
              {agg.name}
            </span>
            <span className="hidden truncate text-[11px] text-faint md:block">聚合根：{root?.name ?? '未指定'}</span>
          </button>
          <span className="shrink-0 text-[10.5px] text-faint">
            {members.length} 个对象 · 已设计 {designed}
          </span>
          <Button variant="ghost" size="xs" className="shrink-0" onClick={() => setAggregateEdit(agg.id)}>
            <Wrench size={11} /> 维护
          </Button>
        </div>
        {expanded && <div>{members.map((item) => renderRow(item, true))}</div>}
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="shrink-0 border-b border-line px-5 pb-3 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-faint">
              <span>销售订单履约</span>
              <ChevronRight size={11} />
              <span className="text-sub">{meta.title}</span>
            </div>
            <h1 className="mt-1 text-[16px] font-semibold tracking-tight text-ink">
              {meta.title}
              <span className="mx-1.5 text-line">/</span>
              <span className="text-sub">{meta.listTitle}</span>
            </h1>
            <p className="mt-0.5 text-[12px] text-sub">{meta.subtitle}</p>
          </div>
          <Button variant="primary" size="md" onClick={() => setNewOpen(true)} className="shrink-0">
            <Plus size={14} />
            {newLabel[context]}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {context === 'structure' && (
            <div className="flex h-8 items-center rounded-md border border-line bg-[#F8FAFC] p-0.5">
              <button
                onClick={() => dispatch({ type: 'set-view', view: 'type' })}
                className={cx(
                  'flex h-[26px] items-center gap-1 rounded px-2 text-[12px] transition-colors',
                  state.view === 'type' ? 'bg-white font-medium text-ink shadow-card' : 'text-sub hover:text-ink',
                )}
              >
                <LayoutList size={12} /> 按对象类型
              </button>
              <button
                onClick={() => dispatch({ type: 'set-view', view: 'aggregate' })}
                className={cx(
                  'flex h-[26px] items-center gap-1 rounded px-2 text-[12px] transition-colors',
                  state.view === 'aggregate' ? 'bg-white font-medium text-ink shadow-card' : 'text-sub hover:text-ink',
                )}
              >
                <Layers size={12} /> 按聚合
              </button>
            </div>
          )}

          <Popover
            width={192}
            trigger={
              <button
                className={cx(
                  'flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] transition-colors',
                  activeTypeFilters.length
                    ? 'border-brand/30 bg-brand-soft text-brand'
                    : 'border-line bg-white text-ink hover:bg-[#F8FAFC]',
                )}
              >
                <Filter size={13} />
                {context === 'structure' && state.view === 'aggregate' ? '对象类型' : '类型筛选'}
                {activeTypeFilters.length > 0 && (
                  <span className="rounded bg-white px-1 text-[10px] text-brand">{activeTypeFilters.length}</span>
                )}
                <ChevronDown size={12} className="text-sub" />
              </button>
            }
          >
            <div className="p-1">
              <div className="px-2 pb-1 pt-1 text-[10.5px] uppercase tracking-wider text-faint">按类型筛选</div>
              {typeOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => dispatch({ type: 'toggle-type', context, value: option.value })}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span
                    className={cx(
                      'pointer-events-none flex h-[15px] w-[15px] items-center justify-center rounded-[4px] border',
                      activeTypeFilters.includes(option.value)
                        ? 'border-brand bg-brand text-white'
                        : 'border-[#CBD5E1] bg-white',
                    )}
                  >
                    {activeTypeFilters.includes(option.value) && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="flex-1 text-[12px] text-ink">{option.label}</span>
                  <span className="text-[10.5px] text-faint">
                    {allItems.filter((i) => i.typeKey === option.value).length}
                  </span>
                </button>
              ))}
              {activeTypeFilters.length > 0 && (
                <>
                  <div className="my-1 h-px bg-line-soft" />
                  <button
                    onClick={() => dispatch({ type: 'clear-types', context })}
                    className="w-full rounded-md px-2 py-1.5 text-left text-[11.5px] text-sub hover:bg-[#F5F7FA]"
                  >
                    清除类型筛选
                  </button>
                </>
              )}
            </div>
          </Popover>

          <div className="relative min-w-[180px] flex-1 lg:max-w-[320px]">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <TextInput
              value={state.search}
              onChange={(e) => dispatch({ type: 'set-search', value: e.target.value })}
              placeholder={`搜索${context === 'structure' ? '对象' : context === 'behavior' ? '行为' : context === 'rule' ? '规则' : '协作资产'}名称、说明`}
              className="pl-8 pr-8"
            />
            {state.search && (
              <button
                onClick={() => dispatch({ type: 'set-search', value: '' })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
                aria-label="清空搜索"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <Popover
            align="right"
            width={236}
            trigger={
              <button
                className={cx(
                  'flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] transition-colors',
                  state.statusFilter !== 'all'
                    ? 'border-brand/30 bg-brand-soft text-brand'
                    : 'border-line bg-white text-ink hover:bg-[#F8FAFC]',
                )}
              >
                <SlidersHorizontal size={13} />
                高级筛选
              </button>
            }
          >
            <div className="p-1">
              <div className="px-2 pb-1 pt-1 text-[10.5px] uppercase tracking-wider text-faint">设计状态</div>
              {(['all', 'designed', 'designing', 'pending'] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => dispatch({ type: 'set-status', value: value as Status | 'all' })}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F7FA]"
                >
                  <span
                    className={cx(
                      'flex h-[14px] w-[14px] items-center justify-center rounded-full border',
                      state.statusFilter === value ? 'border-brand' : 'border-[#CBD5E1]',
                    )}
                  >
                    {state.statusFilter === value && <span className="h-[7px] w-[7px] rounded-full bg-brand" />}
                  </span>
                  <span className="flex-1 text-[12px] text-ink">
                    {value === 'all' ? '全部状态' : STATUS_META[value as Status].label}
                  </span>
                  <span className="text-[10.5px] text-faint">
                    {value === 'all' ? allItems.length : allItems.filter((i) => i.status === value).length}
                  </span>
                </button>
              ))}
            </div>
          </Popover>

          <Popover
            align="right"
            width={176}
            trigger={
              <button className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-[12px] text-ink transition-colors hover:bg-[#F8FAFC]">
                <ArrowUpDown size={13} className="text-sub" />
                {state.sort === 'default' ? '默认排序' : state.sort === 'name' ? '名称排序' : '状态排序'}
              </button>
            }
          >
            {(close) => (
              <div>
                {[
                  { value: 'default', label: '默认排序' },
                  { value: 'name', label: '名称 A → Z' },
                  { value: 'status', label: '设计状态' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      dispatch({ type: 'set-sort', value: option.value as typeof state.sort });
                      close();
                    }}
                    className={cx(
                      'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-[#F5F7FA]',
                      state.sort === option.value ? 'text-brand' : 'text-ink',
                    )}
                  >
                    {option.label}
                    {state.sort === option.value && <span className="text-[10px]">当前</span>}
                  </button>
                ))}
              </div>
            )}
          </Popover>
        </div>

        {hasFilters && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] text-faint">筛选：</span>
            {activeTypeFilters.map((value) => {
              const label = typeOptions.find((t) => t.value === value)?.label ?? value;
              return (
                <span
                  key={value}
                  className="inline-flex items-center gap-1 rounded border border-brand/20 bg-brand-soft px-1.5 py-0.5 text-[10.5px] text-brand"
                >
                  {label}
                  <button onClick={() => dispatch({ type: 'toggle-type', context, value })} aria-label={`移除${label}`}>
                    <X size={10} />
                  </button>
                </span>
              );
            })}
            {state.statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded border border-brand/20 bg-brand-soft px-1.5 py-0.5 text-[10.5px] text-brand">
                {STATUS_META[state.statusFilter].label}
                <button onClick={() => dispatch({ type: 'set-status', value: 'all' })} aria-label="移除状态筛选">
                  <X size={10} />
                </button>
              </span>
            )}
            {state.search && (
              <span className="inline-flex items-center gap-1 rounded border border-line bg-[#F8FAFC] px-1.5 py-0.5 text-[10.5px] text-sub">
                关键词：{state.search}
                <button onClick={() => dispatch({ type: 'set-search', value: '' })} aria-label="清空关键词">
                  <X size={10} />
                </button>
              </span>
            )}
            <button className="text-[10.5px] text-brand hover:underline" onClick={clearAllFilters}>
              清除全部
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-8 shrink-0 items-center gap-2.5 border-b border-line bg-[#FBFCFE] pl-4 pr-3 text-[10.5px] font-medium uppercase tracking-wider text-faint">
          <span className="w-[32px] shrink-0" />
          <span className="flex-1">名称与说明</span>
          <span className="hidden w-[150px] shrink-0 lg:block">{metaHeader[context]}</span>
          <span className="w-[70px] shrink-0">状态</span>
          <span className="hidden w-[52px] shrink-0 sm:block" />
          <span className="w-7 shrink-0" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 && (
            <EmptyState
              icon={<Search size={16} />}
              title="没有匹配的设计对象"
              desc="调整关键词、类型或状态筛选条件，或新建一个设计对象。"
              action={
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={clearAllFilters}>
                    清除筛选
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => setNewOpen(true)}>
                    <Plus size={13} /> {newLabel[context]}
                  </Button>
                </div>
              }
            />
          )}

          {filtered.length > 0 &&
            (context === 'structure' && state.view === 'aggregate'
              ? aggregateGroups.map((group) => renderAggregateGroup(group.aggregate, group.members))
              : pageItems.map((item) => renderRow(item)))}
        </div>
      </div>

      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-t border-line px-5">
        <div className="text-[11.5px] text-sub">
          共 <span className="font-medium text-ink">{filtered.length}</span> 个
          {context === 'structure' ? '领域对象' : '设计项'}
          {context === 'structure' && state.view === 'aggregate' && (
            <span className="text-faint"> · {aggregateGroups.length} 个聚合</span>
          )}
          <span className="ml-2 hidden text-faint sm:inline">· 点击任意行打开大尺寸详情弹窗</span>
        </div>

        {context === 'structure' && state.view === 'aggregate' ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const next = !expandAll;
                setExpandAll(next);
                state.aggregates.forEach((a) => {
                  const isExpanded = state.expandedAggregates.includes(a.id);
                  if (next && !isExpanded) dispatch({ type: 'toggle-aggregate', id: a.id });
                  if (!next && isExpanded) dispatch({ type: 'toggle-aggregate', id: a.id });
                });
              }}
              className="text-[11.5px] text-brand hover:underline"
            >
              {expandAll ? '收起全部聚合' : '展开全部聚合'}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <button
              onClick={() => dispatch({ type: 'set-page', page: Math.max(1, currentPage - 1) })}
              disabled={currentPage === 1}
              className="flex h-7 items-center gap-1 rounded-md border border-line px-2 text-[11.5px] text-sub transition-colors hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronRight size={12} className="rotate-180" /> 上一页
            </button>
            {pageNumbers(totalPages, currentPage).map((page) => (
              <button
                key={page}
                onClick={() => dispatch({ type: 'set-page', page })}
                className={cx(
                  'flex h-7 w-7 items-center justify-center rounded-md border text-[11.5px]',
                  page === currentPage
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-white text-sub hover:bg-[#F8FAFC]',
                )}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => dispatch({ type: 'set-page', page: Math.min(totalPages, currentPage + 1) })}
              disabled={currentPage === totalPages}
              className="flex h-7 items-center gap-1 rounded-md border border-line px-2 text-[11.5px] text-sub transition-colors hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              下一页 <ChevronRight size={12} />
            </button>
          </div>
        )}
      </div>

      <NewItemModal open={newOpen} onClose={() => setNewOpen(false)} context={context} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && removeItem(deleteTarget)}
        title={`删除${deleteTarget?.typeLabel ?? '设计项'}`}
        desc={
          <>
            确定删除 <span className="font-medium text-ink">{deleteTarget?.name}</span> 吗？该操作会同时解除其与其他设计项的关联。
            当前会话中的修改不可撤销。
          </>
        }
      />

      {aggregateEdit && (
        <AggregateEditModal
          open={Boolean(aggregateEdit)}
          onClose={() => setAggregateEdit(null)}
          aggregateId={aggregateEdit}
        />
      )}

      {relationTarget && (
        <RelationViewModal
          open={Boolean(relationTarget)}
          onClose={() => setRelationTarget(null)}
          name={relationTarget.name}
          meta={`${relationTarget.typeLabel} · ${relationTarget.metaLabel}`}
          relations={buildRelations(state, context, relationTarget.id)}
          onJump={(ctx, id) => dispatch({ type: 'open-detail', context: ctx, id })}
        />
      )}
    </div>
  );
}
