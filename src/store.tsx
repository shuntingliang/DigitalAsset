import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';
import {
  aggregates as seedAggregates,
  behaviors as seedBehaviors,
  businessScope,
  changes as seedChanges,
  collabs as seedCollabs,
  collections as seedCollections,
  contexts as seedContexts,
  lifecycle,
  modules as seedModules,
  notifications as seedNotifications,
  objects as seedObjects,
  relations as seedRelations,
  rules as seedRules,
  transitions as seedTransitions,
  versions as seedVersions,
} from './data';
import type {
  Aggregate,
  Behavior,
  BoundedContext,
  BusinessRule,
  ChangeRecord,
  CollabAsset,
  DomainObject,
  ImpactGroup,
  ModelRelation,
  NotificationItem,
  PublishState,
  Status,
  StateTransition,
  TargetType,
  VersionRecord,
} from './types';
import { uid } from './types';

export type DetailKind = 'object' | 'context' | 'aggregate' | 'behavior' | 'rule' | 'collab' | 'transition';
export type AppTab = 'structure' | 'behavior' | 'rule' | 'collab' | 'version';
export type StructTab = 'object' | 'relation' | 'context' | 'aggregate';
export type CollabTab = 'service' | 'event' | 'api' | 'flow' | 'relation';

export interface DetailRef {
  kind: DetailKind;
  id: string;
}

export interface Toast {
  id: string;
  message: string;
  kind: 'success' | 'info' | 'warning';
}

export interface AppState {
  business: typeof businessScope;
  contexts: BoundedContext[];
  aggregates: Aggregate[];
  objects: DomainObject[];
  relations: ModelRelation[];
  transitions: StateTransition[];
  behaviors: Behavior[];
  rules: BusinessRule[];
  collabs: CollabAsset[];
  versions: VersionRecord[];
  changes: ChangeRecord[];
  notifications: NotificationItem[];
  modules: typeof seedModules;
  collections: typeof seedCollections;
  lifecycle: typeof lifecycle;
  tab: AppTab;
  structTab: StructTab;
  behaviorTab: 'behavior' | 'transition';
  collabTab: CollabTab;
  search: string;
  typeFilter: string[];
  statusFilter: 'all' | Status;
  moduleFilter: string;
  collectionFilter: string;
  detail: DetailRef | null;
  createOpen: boolean;
  createKind: string;
  versionTarget: { targetType: TargetType; targetId: string; targetName: string } | null;
  impactTarget: { targetType: TargetType; targetId: string; targetName: string } | null;
  saveState: 'saved' | 'saving';
  lastSaved: string;
  revision: number;
  toast: Toast | null;
}

export const initialState: AppState = {
  business: businessScope,
  contexts: seedContexts,
  aggregates: seedAggregates,
  objects: seedObjects,
  relations: seedRelations,
  transitions: seedTransitions,
  behaviors: seedBehaviors,
  rules: seedRules,
  collabs: seedCollabs,
  versions: seedVersions,
  changes: seedChanges,
  notifications: seedNotifications,
  modules: seedModules,
  collections: seedCollections,
  lifecycle,
  tab: 'structure',
  structTab: 'object',
  behaviorTab: 'behavior',
  collabTab: 'service',
  search: '',
  typeFilter: [],
  statusFilter: 'all',
  moduleFilter: 'all',
  collectionFilter: 'all',
  detail: null,
  createOpen: false,
  createKind: 'object',
  versionTarget: null,
  impactTarget: null,
  saveState: 'saved',
  lastSaved: '09:41',
  revision: 0,
  toast: null,
};

type Action =
  | { type: 'set-tab'; tab: AppTab }
  | { type: 'set-struct-tab'; tab: StructTab }
  | { type: 'set-behavior-tab'; tab: 'behavior' | 'transition' }
  | { type: 'set-collab-tab'; tab: CollabTab }
  | { type: 'set-search'; value: string }
  | { type: 'toggle-type'; value: string }
  | { type: 'clear-types' }
  | { type: 'set-status'; value: 'all' | Status }
  | { type: 'set-module'; value: string }
  | { type: 'set-collection'; value: string }
  | { type: 'open-detail'; detail: DetailRef }
  | { type: 'close-detail' }
  | { type: 'open-create'; kind?: string }
  | { type: 'close-create' }
  | { type: 'update-object'; item: DomainObject; change?: string }
  | { type: 'add-object'; item: DomainObject }
  | { type: 'update-context'; item: BoundedContext; change?: string }
  | { type: 'add-context'; item: BoundedContext }
  | { type: 'update-aggregate'; item: Aggregate; change?: string }
  | { type: 'add-aggregate'; item: Aggregate }
  | { type: 'update-relation'; item: ModelRelation; change?: string }
  | { type: 'add-relation'; item: ModelRelation }
  | { type: 'update-transition'; item: StateTransition; change?: string }
  | { type: 'add-transition'; item: StateTransition }
  | { type: 'update-behavior'; item: Behavior; change?: string }
  | { type: 'add-behavior'; item: Behavior }
  | { type: 'update-rule'; item: BusinessRule; change?: string }
  | { type: 'add-rule'; item: BusinessRule }
  | { type: 'update-collab'; item: CollabAsset; change?: string }
  | { type: 'add-collab'; item: CollabAsset }
  | { type: 'delete-item'; targetType: TargetType; id: string; name: string }
  | { type: 'delete-transition'; id: string; name: string }
  | { type: 'create-version'; targetType: TargetType; targetId: string; targetName: string; version: string; note: string }
  | { type: 'open-versions'; targetType: TargetType; targetId: string; targetName: string }
  | { type: 'close-versions' }
  | { type: 'open-impact'; targetType: TargetType; targetId: string; targetName: string }
  | { type: 'close-impact' }
  | { type: 'publish'; targetType: TargetType; targetId: string; name: string; published: boolean }
  | { type: 'toast'; message: string; kind?: Toast['kind'] }
  | { type: 'dismiss-toast' }
  | { type: 'mark-saving' }
  | { type: 'mark-saved' }
  | { type: 'mark-read' };

const now = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function recordChange(
  state: AppState,
  targetType: TargetType,
  targetId: string,
  targetName: string,
  action: string,
  detail: string,
): AppState {
  const rec: ChangeRecord = {
    id: uid('chg'),
    targetType,
    targetId,
    targetName,
    action,
    detail,
    at: now(),
  };
  return { ...state, changes: [rec, ...state.changes].slice(0, 80) };
}

function bumpVersion(v: string) {
  const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return 'v1.0.0';
  return `v${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
}

export function snapshotFor(state: AppState, targetType: TargetType, targetId: string): Record<string, unknown> | null {
  switch (targetType) {
    case 'object': {
      const o = state.objects.find((x) => x.id === targetId);
      return o
        ? {
            名称: o.name,
            编码: o.code,
            类型: o.objectType,
            聚合: state.aggregates.find((a) => a.id === o.aggregateId)?.name ?? '未归属',
            字段数量: o.fields.length,
            字段: o.fields.map((f) => `${f.name}:${f.type}`).join(', '),
            状态: o.status,
            版本: o.version,
          }
        : null;
    }
    case 'context': {
      const c = state.contexts.find((x) => x.id === targetId);
      return c
        ? {
            名称: c.name,
            编码: c.code,
            类型: c.type,
            描述: c.description,
            聚合: contextAggregates(state, c.id).map((a) => a.name).join('、'),
            对象数量: contextObjects(state, c.id).length,
            状态: c.status,
          }
        : null;
    }
    case 'aggregate': {
      const a = state.aggregates.find((x) => x.id === targetId);
      return a
        ? {
            名称: a.name,
            上下文: contextName(state, a.contextId),
            聚合根: objectName(state, a.rootObjectId),
            成员: a.memberIds.map((id) => objectName(state, id)).join('、'),
            一致性边界: a.boundary,
            版本: a.version,
          }
        : null;
    }
    case 'behavior': {
      const b = state.behaviors.find((x) => x.id === targetId);
      return b
        ? {
            名称: b.name,
            归属聚合: aggregateName(state, b.aggregateId),
            实现方式: b.type,
            发布状态: b.status,
            入参: b.inputs.map((p) => p.name).join(', '),
            出参: b.outputs.map((p) => p.name).join(', '),
            脚本数量: b.scripts.length,
            编排节点: b.orchestration.nodes.length,
            版本: b.version,
          }
        : null;
    }
    case 'rule': {
      const r = state.rules.find((x) => x.id === targetId);
      return r
        ? {
            名称: r.name,
            模式: r.mode,
            优先级: `${r.priority} / ${r.priorityLevel}`,
            冲突策略: r.conflictPolicy,
            关联对象: r.targets.map((id) => objectName(state, id)).join('、'),
            关联行为: r.behaviorIds.map((id) => behaviorName(state, id)).join('、'),
            条件: r.conditions.map((c) => `${c.field} ${c.operator} ${c.value}`).join(' && '),
            表达式: r.expression,
            用例数量: r.testCases.length,
            版本: r.version,
          }
        : null;
    }
    case 'service':
    case 'event':
    case 'api':
    case 'flow': {
      const c = state.collabs.find((x) => x.id === targetId);
      return c
        ? {
            名称: c.name,
            类型: c.kind,
            上下文: contextName(state, c.contextId),
            入参: c.inputs.map((p) => p.name).join(', '),
            出参: c.outputs.map((p) => p.name).join(', '),
            映射数量: c.mappings.length,
            订阅方: (c.subscribers ?? []).map((s) => s.name).join('、'),
            步骤: (c.steps ?? []).map((s) => `${s.order}.${s.name}`).join(' → '),
            状态: c.status,
            版本: c.version,
          }
        : null;
    }
    default:
      return null;
  }
}

function diffSnapshots(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  if (!before || !after) return [];
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  return keys
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .slice(0, 9)
    .map((k) => ({
      field: k,
      before: String(before[k] ?? '—'),
      after: String(after[k] ?? '—'),
    }));
}

function withChange(state: AppState, targetType: TargetType, id: string, name: string, change: string, action = '更新'): AppState {
  const next = { ...state, revision: state.revision + 1, saveState: 'saving' as const };
  return recordChange(next, targetType, id, name, action, change);
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'set-tab':
      return { ...state, tab: action.tab };
    case 'set-struct-tab':
      return { ...state, structTab: action.tab };
    case 'set-behavior-tab':
      return { ...state, behaviorTab: action.tab };
    case 'set-collab-tab':
      return { ...state, collabTab: action.tab };
    case 'set-search':
      return { ...state, search: action.value };
    case 'toggle-type':
      return {
        ...state,
        typeFilter: state.typeFilter.includes(action.value)
          ? state.typeFilter.filter((v) => v !== action.value)
          : [...state.typeFilter, action.value],
      };
    case 'clear-types':
      return { ...state, typeFilter: [] };
    case 'set-status':
      return { ...state, statusFilter: action.value };
    case 'set-module':
      return { ...state, moduleFilter: action.value };
    case 'set-collection':
      return { ...state, collectionFilter: action.value };
    case 'open-detail':
      return { ...state, detail: action.detail };
    case 'close-detail':
      return { ...state, detail: null };
    case 'open-create':
      return { ...state, createOpen: true, createKind: action.kind ?? 'object' };
    case 'close-create':
      return { ...state, createOpen: false };
    case 'update-object':
      return withChange(
        {
          ...state,
          objects: state.objects.map((o) => (o.id === action.item.id ? action.item : o)),
        },
        'object',
        action.item.id,
        action.item.name,
        action.change ?? '更新模型属性',
      );
    case 'add-object':
      return withChange(
        { ...state, objects: [...state.objects, action.item] },
        'object',
        action.item.id,
        action.item.name,
        '新增领域模型',
        '新增',
      );
    case 'update-context':
      return withChange(
        { ...state, contexts: state.contexts.map((c) => (c.id === action.item.id ? action.item : c)) },
        'context',
        action.item.id,
        action.item.name,
        action.change ?? '更新上下文定义',
      );
    case 'add-context':
      return withChange(
        { ...state, contexts: [...state.contexts, action.item] },
        'context',
        action.item.id,
        action.item.name,
        '新增限界上下文',
        '新增',
      );
    case 'update-aggregate':
      return withChange(
        { ...state, aggregates: state.aggregates.map((a) => (a.id === action.item.id ? action.item : a)) },
        'aggregate',
        action.item.id,
        action.item.name,
        action.change ?? '更新聚合配置',
      );
    case 'add-aggregate':
      return withChange(
        { ...state, aggregates: [...state.aggregates, action.item] },
        'aggregate',
        action.item.id,
        action.item.name,
        '新增聚合',
        '新增',
      );
    case 'update-relation':
      return withChange(
        { ...state, relations: state.relations.map((r) => (r.id === action.item.id ? action.item : r)) },
        'model',
        action.item.id,
        action.item.name,
        action.change ?? '更新模型关系',
      );
    case 'add-relation':
      return withChange(
        { ...state, relations: [...state.relations, action.item] },
        'model',
        action.item.id,
        action.item.name,
        '新增模型关系',
        '新增',
      );
    case 'update-transition':
      return withChange(
        { ...state, transitions: state.transitions.map((t) => (t.id === action.item.id ? action.item : t)) },
        'behavior',
        action.item.id,
        action.item.name,
        action.change ?? '更新状态转换',
      );
    case 'add-transition':
      return withChange(
        { ...state, transitions: [...state.transitions, action.item] },
        'behavior',
        action.item.id,
        action.item.name,
        '新增状态转换',
        '新增',
      );
    case 'update-behavior':
      return withChange(
        { ...state, behaviors: state.behaviors.map((b) => (b.id === action.item.id ? action.item : b)) },
        'behavior',
        action.item.id,
        action.item.name,
        action.change ?? '更新聚合动作',
      );
    case 'add-behavior':
      return withChange(
        { ...state, behaviors: [...state.behaviors, action.item] },
        'behavior',
        action.item.id,
        action.item.name,
        '新增聚合动作',
        '新增',
      );
    case 'update-rule':
      return withChange(
        { ...state, rules: state.rules.map((r) => (r.id === action.item.id ? action.item : r)) },
        'rule',
        action.item.id,
        action.item.name,
        action.change ?? '更新业务规则',
      );
    case 'add-rule':
      return withChange(
        { ...state, rules: [...state.rules, action.item] },
        'rule',
        action.item.id,
        action.item.name,
        '新增业务规则',
        '新增',
      );
    case 'update-collab':
      return withChange(
        { ...state, collabs: state.collabs.map((c) => (c.id === action.item.id ? action.item : c)) },
        action.item.kind,
        action.item.id,
        action.item.name,
        action.change ?? '更新协作资产',
      );
    case 'add-collab':
      return withChange(
        { ...state, collabs: [...state.collabs, action.item] },
        action.item.kind,
        action.item.id,
        action.item.name,
        '新增协作资产',
        '新增',
      );
    case 'delete-item': {
      const t = action.targetType;
      const base = { ...state, revision: state.revision + 1, saveState: 'saving' as const };
      let next = base;
      if (t === 'object') {
        next = {
          ...base,
          objects: state.objects.filter((o) => o.id !== action.id),
          relations: state.relations.filter((r) => r.sourceObjectId !== action.id && r.targetObjectId !== action.id),
          aggregates: state.aggregates.map((a) => {
            const members = a.memberIds.filter((id) => id !== action.id);
            return {
              ...a,
              rootObjectId: a.rootObjectId === action.id ? members[0] ?? a.rootObjectId : a.rootObjectId,
              memberIds: members,
            };
          }),
          rules: state.rules.map((r) => ({ ...r, targets: r.targets.filter((id) => id !== action.id) })),
        };
      } else if (t === 'aggregate') {
        next = {
          ...base,
          aggregates: state.aggregates.filter((a) => a.id !== action.id),
          objects: state.objects.map((o) => (o.aggregateId === action.id ? { ...o, aggregateId: null } : o)),
        };
      } else if (t === 'context') {
        next = {
          ...base,
          contexts: state.contexts
            .filter((c) => c.id !== action.id)
            .map((c) => ({
              ...c,
              relations: c.relations.filter((r) => r.contextId !== action.id && r.peerContextId !== action.id),
            })),
          aggregates: state.aggregates.map((a) => (a.contextId === action.id ? { ...a, contextId: '' } : a)),
        };
      } else if (t === 'behavior') {
        next = {
          ...base,
          behaviors: state.behaviors.filter((b) => b.id !== action.id),
          transitions: state.transitions.map((tr) => ({ ...tr, behaviorIds: tr.behaviorIds.filter((id) => id !== action.id) })),
          rules: state.rules.map((r) => ({ ...r, behaviorIds: r.behaviorIds.filter((id) => id !== action.id) })),
        };
      } else if (t === 'rule') {
        next = { ...base, rules: state.rules.filter((r) => r.id !== action.id) };
      } else if (t === 'model') {
        next = { ...base, relations: state.relations.filter((r) => r.id !== action.id) };
      } else {
        next = {
          ...base,
          collabs: state.collabs
            .filter((c) => c.id !== action.id)
            .map((c) => ({
              ...c,
              steps: (c.steps ?? []).filter((s) => s.refId !== action.id),
              triggerEventIds: (c.triggerEventIds ?? []).filter((id) => id !== action.id),
            })),
        };
      }
      return recordChange(next, t, action.id, action.name, '删除', '从工作台移除该资产');
    }
    case 'delete-transition': {
      const next = {
        ...state,
        transitions: state.transitions.filter((tr) => tr.id !== action.id),
        revision: state.revision + 1,
        saveState: 'saving' as const,
      };
      return recordChange(next, 'behavior', action.id, action.name, '删除', '删除状态转换');
    }
    case 'create-version': {
      const snapshot = snapshotFor(state, action.targetType, action.targetId);
      const prev = state.versions.find((v) => v.targetType === action.targetType && v.targetId === action.targetId);
      const prevSnapshot = prev ? (JSON.parse(prev.snapshot) as Record<string, unknown>) : null;
      const rec: VersionRecord = {
        id: uid('ver'),
        targetType: action.targetType,
        targetId: action.targetId,
        targetName: action.targetName,
        version: action.version,
        note: action.note,
        createdAt: now(),
        author: '当前用户',
        diff: diffSnapshots(prevSnapshot, snapshot),
        snapshot: JSON.stringify(snapshot ?? {}),
      };
      const next: AppState = {
        ...state,
        versions: [rec, ...state.versions],
        revision: state.revision + 1,
        saveState: 'saving' as const,
        objects: state.objects.map((o) => (action.targetType === 'object' && o.id === action.targetId ? { ...o, version: action.version } : o)),
        aggregates: state.aggregates.map((a) => (action.targetType === 'aggregate' && a.id === action.targetId ? { ...a, version: action.version } : a)),
        behaviors: state.behaviors.map((b) => (action.targetType === 'behavior' && b.id === action.targetId ? { ...b, version: action.version } : b)),
        rules: state.rules.map((r) => (action.targetType === 'rule' && r.id === action.targetId ? { ...r, version: action.version } : r)),
        collabs: state.collabs.map((c) => (c.id === action.targetId ? { ...c, version: action.version } : c)),
      };
      return recordChange(next, action.targetType, action.targetId, action.targetName, '创建版本', `${action.version} · ${action.note}`);
    }
    case 'open-versions':
      return {
        ...state,
        versionTarget: { targetType: action.targetType, targetId: action.targetId, targetName: action.targetName },
      };
    case 'close-versions':
      return { ...state, versionTarget: null };
    case 'open-impact':
      return {
        ...state,
        impactTarget: { targetType: action.targetType, targetId: action.targetId, targetName: action.targetName },
      };
    case 'close-impact':
      return { ...state, impactTarget: null };
    case 'publish': {
      const next = { ...state, revision: state.revision + 1, saveState: 'saving' as const };
      const published: PublishState = action.published ? 'published' : 'draft';
      if (action.targetType === 'behavior') {
        return withChange(
          {
            ...next,
            behaviors: state.behaviors.map((b) =>
              b.id === action.targetId ? { ...b, status: published, version: action.published ? b.version : b.version } : b,
            ),
          },
          'behavior',
          action.targetId,
          action.name,
          action.published ? '发布版本' : '撤回为草稿',
          action.published ? '发布' : '撤回',
        );
      }
      if (action.targetType === 'rule') {
        return withChange(
          {
            ...next,
            rules: state.rules.map((r) => (r.id === action.targetId ? { ...r, status: published } : r)),
          },
          'rule',
          action.targetId,
          action.name,
          action.published ? '发布版本' : '撤回为草稿',
          action.published ? '发布' : '撤回',
        );
      }
      return withChange(
        {
          ...next,
          collabs: state.collabs.map((c) => (c.id === action.targetId ? { ...c, status: published } : c)),
        },
        action.targetType,
        action.targetId,
        action.name,
        action.published ? '发布版本' : '撤回为草稿',
        action.published ? '发布' : '撤回',
      );
    }
    case 'toast':
      return { ...state, toast: { id: uid('toast'), message: action.message, kind: action.kind ?? 'success' } };
    case 'dismiss-toast':
      return { ...state, toast: null };
    case 'mark-saving':
      return { ...state, saveState: 'saving' };
    case 'mark-saved':
      return {
        ...state,
        saveState: 'saved',
        lastSaved: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      };
    case 'mark-read':
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };
    default:
      return state;
  }
}

// ---- derived helpers ----
export const contextName = (s: AppState, id: string | null | undefined) =>
  s.contexts.find((c) => c.id === id)?.name ?? '未归属';

export const objectName = (s: AppState, id: string | null | undefined) =>
  s.objects.find((o) => o.id === id)?.name ?? '未指定';

export const aggregateName = (s: AppState, id: string | null | undefined) =>
  s.aggregates.find((a) => a.id === id)?.name ?? '未归属';

export const behaviorName = (s: AppState, id: string | null | undefined) =>
  s.behaviors.find((b) => b.id === id)?.name ?? '未指定';

export const moduleName = (s: AppState, id: string | null | undefined) =>
  s.modules.find((m) => m.id === id)?.name ?? '未分组';

export const collectionName = (s: AppState, id: string | null | undefined) =>
  s.collections.find((c) => c.id === id)?.name ?? '未分组';

export const objectContextId = (s: AppState, obj: DomainObject): string | null =>
  s.aggregates.find((a) => a.id === obj.aggregateId)?.contextId ?? null;

export const contextAggregates = (s: AppState, contextId: string) => s.aggregates.filter((a) => a.contextId === contextId);

export const contextObjects = (s: AppState, contextId: string) => {
  const aggIds = new Set(contextAggregates(s, contextId).map((a) => a.id));
  return s.objects.filter((o) => o.aggregateId && aggIds.has(o.aggregateId));
};

export const behaviorsOfAggregate = (s: AppState, aggregateId: string) =>
  s.behaviors.filter((b) => b.aggregateId === aggregateId);

export const rulesOfObject = (s: AppState, objectId: string) =>
  s.rules.filter((r) => r.targets.includes(objectId) || r.behaviorIds.some((b) => s.behaviors.find((x) => x.id === b)?.aggregateId === s.objects.find((o) => o.id === objectId)?.aggregateId));

export const collabsOfKind = (s: AppState, kind: CollabAsset['kind']) => s.collabs.filter((c) => c.kind === kind);

export function analyzeImpact(s: AppState, targetType: TargetType, targetId: string): ImpactGroup[] {
  const groups: ImpactGroup[] = [];
  const push = (label: string, items: { id: string; name: string; note: string }[]) => {
    if (items.length) groups.push({ label, items });
  };

  if (targetType === 'object') {
    const obj = s.objects.find((o) => o.id === targetId);
    if (!obj) return groups;
    const agg = s.aggregates.find((a) => a.id === obj.aggregateId);
    push('所属聚合', agg ? [{ id: agg.id, name: agg.name, note: agg.rootObjectId === obj.id ? '该对象为聚合根' : '作为聚合成员' }] : []);
    push('模型关系', s.relations
      .filter((r) => r.sourceObjectId === obj.id || r.targetObjectId === obj.id)
      .map((r) => ({ id: r.id, name: r.name, note: `关联字段 ${r.sourceField} → ${r.targetField}` })));
    push('关联行为', s.behaviors
      .filter((b) => b.aggregateId === obj.aggregateId)
      .map((b) => ({ id: b.id, name: b.name, note: b.type === 'script' ? '脚本实现' : '编排实现' })));
    push('引用规则', s.rules
      .filter((r) => r.targets.includes(obj.id))
      .map((r) => ({ id: r.id, name: r.name, note: `${r.priorityLevel === 'high' ? '高' : r.priorityLevel === 'medium' ? '中' : '低'}优先级` })));
    push('协作契约', s.collabs
      .filter((c) => c.mappings.some((m) => obj.fields.some((f) => f.name === m.internalField)))
      .map((c) => ({ id: c.id, name: c.name, note: '数据映射引用该模型字段' })));
    return groups;
  }

  if (targetType === 'aggregate') {
    const agg = s.aggregates.find((a) => a.id === targetId);
    if (!agg) return groups;
    push('聚合成员', agg.memberIds.map((id) => ({ id, name: objectName(s, id), note: id === agg.rootObjectId ? '聚合根' : '聚合成员' })));
    push('聚合动作', behaviorsOfAggregate(s, agg.id).map((b) => ({ id: b.id, name: b.name, note: b.type })));
    push('状态转换', s.transitions.filter((t) => t.aggregateId === agg.id).map((t) => ({ id: t.id, name: t.name, note: `${t.fromState} → ${t.toState}` })));
    push('引用规则', s.rules.filter((r) => r.targets.some((id) => agg.memberIds.includes(id))).map((r) => ({ id: r.id, name: r.name, note: '规则校验该聚合对象' })));
    push('业务流程', s.collabs.filter((c) => c.kind === 'flow' && (c.steps ?? []).some((st) => behaviorsOfAggregate(s, agg.id).some((b) => b.id === st.refId))).map((c) => ({ id: c.id, name: c.name, note: '调用该聚合动作' })));
    return groups;
  }

  if (targetType === 'context') {
    const objs = contextObjects(s, targetId);
    push('上下文聚合', contextAggregates(s, targetId).map((a) => ({ id: a.id, name: a.name, note: `${a.memberIds.length} 个模型` })));
    push('领域对象', objs.map((o) => ({ id: o.id, name: o.name, note: o.objectType })));
    push('聚合动作', s.behaviors.filter((b) => contextAggregates(s, targetId).some((a) => a.id === b.aggregateId)).map((b) => ({ id: b.id, name: b.name, note: b.status === 'published' ? '已发布' : '草稿' })));
    push('业务规则', s.rules.filter((r) => r.contextId === targetId).map((r) => ({ id: r.id, name: r.name, note: r.mode === 'engine' ? '规则引擎模式' : '条件表达式模式' })));
    push('协作契约', s.collabs.filter((c) => c.contextId === targetId).map((c) => ({ id: c.id, name: c.name, note: c.kind })));
    return groups;
  }

  if (targetType === 'behavior') {
    const b = s.behaviors.find((x) => x.id === targetId);
    if (!b) return groups;
    push('所在聚合', [{ id: b.aggregateId, name: aggregateName(s, b.aggregateId), note: objectName(s, s.aggregates.find((a) => a.id === b.aggregateId)?.rootObjectId) + ' 为聚合根' }]);
    push('引用规则', s.rules.filter((r) => r.behaviorIds.includes(b.id)).map((r) => ({ id: r.id, name: r.name, note: '规则校验该动作' })));
    push('状态转换', s.transitions.filter((t) => t.behaviorIds.includes(b.id)).map((t) => ({ id: t.id, name: t.name, note: `${t.fromState} → ${t.toState}` })));
    push('业务流程', s.collabs.filter((c) => (c.steps ?? []).some((st) => st.refId === b.id)).map((c) => ({ id: c.id, name: c.name, note: '流程步骤调用该动作' })));
    return groups;
  }

  if (targetType === 'rule') {
    const r = s.rules.find((x) => x.id === targetId);
    if (!r) return groups;
    push('关联对象', r.targets.map((id) => ({ id, name: objectName(s, id), note: '规则校验对象' })));
    push('关联行为', r.behaviorIds.map((id) => ({ id, name: behaviorName(s, id), note: '规则前置校验' })));
    push('业务流程', s.collabs.filter((c) => (c.ruleIds ?? []).includes(r.id) || (c.steps ?? []).some((st) => st.refId === r.id)).map((c) => ({ id: c.id, name: c.name, note: '流程引用该规则' })));
    push('版本记录', s.versions.filter((v) => v.targetType === 'rule' && v.targetId === r.id).map((v) => ({ id: v.id, name: v.version, note: v.note })));
    return groups;
  }

  if (targetType === 'flow') {
    const flow = s.collabs.find((c) => c.id === targetId);
    if (!flow) return groups;
    (flow.steps ?? []).forEach((st) => {
      if (st.refId) {
        const target =
          s.collabs.find((c) => c.id === st.refId)?.name ??
          s.behaviors.find((b) => b.id === st.refId)?.name ??
          s.rules.find((r) => r.id === st.refId)?.name;
        if (target) push('流程调用节点', [{ id: st.id, name: st.name, note: `调用 ${target}` }]);
      }
    });
    push('触发事件', (flow.triggerEventIds ?? []).map((id) => ({ id, name: s.collabs.find((c) => c.id === id)?.name ?? id, note: '流程触发事件' })));
    push('依赖规则', (flow.ruleIds ?? []).map((id) => ({ id, name: s.rules.find((r) => r.id === id)?.name ?? id, note: '流程依赖规则' })));
    return groups;
  }

  const asset = s.collabs.find((c) => c.id === targetId);
  if (asset) {
    push('所属上下文', [{ id: asset.contextId, name: contextName(s, asset.contextId), note: '契约归属上下文' }]);
    push('调用该契约的流程', s.collabs
      .filter((c) => (c.steps ?? []).some((st) => st.refId === asset.id))
      .map((c) => ({ id: c.id, name: c.name, note: '流程节点引用' })));
    push('数据映射', asset.mappings.map((m) => ({ id: m.id, name: `${m.externalField} → ${m.internalField}`, note: m.transform ?? '直接映射' })));
    push('订阅方', (asset.subscribers ?? []).map((sub) => ({ id: sub.contextId, name: sub.name, note: contextName(s, sub.contextId) })));
    push('版本记录', s.versions.filter((v) => v.targetId === asset.id).map((v) => ({ id: v.id, name: v.version, note: v.note })));
  }
  return groups;
}

interface AppContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  nextVersion: (targetType: TargetType, targetId: string, current?: string) => string;
  todayStr: string;
  bump: (v: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (state.saveState !== 'saving') return;
    const t = setTimeout(() => dispatch({ type: 'mark-saved' }), 650);
    return () => clearTimeout(t);
  }, [state.revision, state.saveState]);

  useEffect(() => {
    if (!state.toast) return;
    const t = setTimeout(() => dispatch({ type: 'dismiss-toast' }), 2600);
    return () => clearTimeout(t);
  }, [state.toast?.id]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      todayStr: today(),
      bump: bumpVersion,
      nextVersion: (targetType, targetId, current) => {
        const latest = state.versions.find((v) => v.targetType === targetType && v.targetId === targetId);
        return bumpVersion(current ?? latest?.version ?? 'v1.0.0');
      },
    }),
    [state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
