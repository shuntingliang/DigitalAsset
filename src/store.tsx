import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  initialAggregates,
  initialBehaviors,
  initialCollabs,
  initialContexts,
  initialLibrary,
  initialObjects,
  initialRules,
} from './data';
import type {
  Aggregate,
  Behavior,
  BehaviorType,
  BoundedContext,
  BusinessRule,
  CollabAsset,
  CollabType,
  ContextKey,
  DomainObject,
  LibraryAsset,
  ObjectType,
  RuleMode,
  RuleType,
  Status,
} from './types';
import { uid } from './types';

export type ViewMode = 'type' | 'aggregate';
export type RefTarget = 'object' | 'context' | 'aggregate' | 'behavior' | 'rule' | 'collab';

export interface AppState {
  contexts: BoundedContext[];
  objects: DomainObject[];
  aggregates: Aggregate[];
  behaviors: Behavior[];
  rules: BusinessRule[];
  collabs: CollabAsset[];
  library: LibraryAsset[];
  context: ContextKey;
  selected: Record<ContextKey, string | null>;
  aggregateId: string | null;
  detailOpen: boolean;
  search: string;
  typeFilter: Record<ContextKey, string[]>;
  statusFilter: Status | 'all';
  view: ViewMode;
  page: number;
  saveState: 'saved' | 'saving';
  lastSaved: string;
  editRequest: { id: string; nonce: number } | null;
  toast: { id: number; message: string; kind: 'success' | 'info' } | null;
}

export type Action =
  | { type: 'switch-context'; context: ContextKey }
  | { type: 'open-detail'; context?: ContextKey; id?: string }
  | { type: 'open-aggregate'; id: string }
  | { type: 'close-detail' }
  | { type: 'set-search'; value: string }
  | { type: 'toggle-type'; context: ContextKey; value: string }
  | { type: 'clear-types'; context: ContextKey }
  | { type: 'set-status'; value: Status | 'all' }
  | { type: 'set-view'; view: ViewMode }
  | { type: 'set-page'; page: number }
  | { type: 'update-object'; object: DomainObject }
  | { type: 'add-object'; name: string; objectType: ObjectType; aggregateId: string; desc: string }
  | { type: 'update-context'; context: BoundedContext }
  | { type: 'add-context'; name: string; code: string; desc: string }
  | { type: 'update-aggregate'; aggregate: Aggregate }
  | { type: 'update-behavior'; behavior: Behavior }
  | { type: 'add-behavior'; name: string; behaviorType: BehaviorType; ownerId: string; desc: string }
  | { type: 'update-rule'; rule: BusinessRule }
  | { type: 'add-rule'; name: string; ruleType: RuleType; mode: RuleMode; target: string; desc: string }
  | { type: 'update-collab'; collab: CollabAsset }
  | { type: 'add-collab'; name: string; collabType: CollabType; contextId: string; peerContextId: string; desc: string }
  | { type: 'delete-item'; context: ContextKey; id: string }
  | { type: 'set-refs'; target: RefTarget; id: string; refs: string[] }
  | { type: 'request-edit'; id: string }
  | { type: 'save-state'; state: 'saved' | 'saving'; time?: string }
  | { type: 'toast'; message: string; kind?: 'success' | 'info' }
  | { type: 'dismiss-toast' };

const nowTime = () =>
  new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

const initialState: AppState = {
  contexts: initialContexts,
  objects: initialObjects,
  aggregates: initialAggregates,
  behaviors: initialBehaviors,
  rules: initialRules,
  collabs: initialCollabs,
  library: initialLibrary,
  context: 'structure',
  selected: {
    structure: 'ctx-order',
    behavior: 'b-01',
    rule: 'r-01',
    collaboration: 'c-01',
  },
  aggregateId: null,
  detailOpen: false,
  search: '',
  typeFilter: { structure: [], behavior: [], rule: [], collaboration: [] },
  statusFilter: 'all',
  view: 'type',
  page: 1,
  saveState: 'saved',
  lastSaved: '14:32',
  editRequest: null,
  toast: null,
};

const touched = (state: AppState, patch: Partial<AppState>): AppState => ({
  ...state,
  ...patch,
  saveState: 'saving',
});

function firstId(state: AppState, context: ContextKey): string | null {
  if (context === 'structure') return state.contexts[0]?.id ?? null;
  if (context === 'behavior') return state.behaviors[0]?.id ?? null;
  if (context === 'rule') return state.rules[0]?.id ?? null;
  return state.collabs[0]?.id ?? null;
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'switch-context':
      return {
        ...state,
        context: action.context,
        selected: { ...state.selected, [action.context]: firstId(state, action.context) },
        aggregateId: null,
        detailOpen: false,
        search: '',
        statusFilter: 'all',
        page: 1,
      };
    case 'open-detail':
      return {
        ...state,
        context: action.context ?? state.context,
        selected: action.id
          ? { ...state.selected, [action.context ?? state.context]: action.id }
          : state.selected,
        aggregateId: null,
        detailOpen: true,
      };
    case 'open-aggregate':
      return { ...state, context: 'structure', aggregateId: action.id, detailOpen: true };
    case 'close-detail':
      return { ...state, detailOpen: false };
    case 'set-search':
      return { ...state, search: action.value, page: 1 };
    case 'toggle-type': {
      const current = state.typeFilter[action.context];
      const next = current.includes(action.value)
        ? current.filter((v) => v !== action.value)
        : [...current, action.value];
      return { ...state, typeFilter: { ...state.typeFilter, [action.context]: next }, page: 1 };
    }
    case 'clear-types':
      return { ...state, typeFilter: { ...state.typeFilter, [action.context]: [] }, page: 1 };
    case 'set-status':
      return { ...state, statusFilter: action.value, page: 1 };
    case 'set-view':
      return { ...state, view: action.view, page: 1 };
    case 'set-page':
      return { ...state, page: action.page };
    case 'update-object': {
      const original = state.objects.find((o) => o.id === action.object.id);
      let aggregates = state.aggregates;
      if (original && original.aggregateId !== action.object.aggregateId) {
        aggregates = aggregates.map((a) => {
          if (a.id === original.aggregateId) {
            const memberIds = a.memberIds.filter((id) => id !== action.object.id);
            return { ...a, memberIds, rootId: a.rootId === action.object.id ? memberIds[0] ?? '' : a.rootId };
          }
          if (a.id === action.object.aggregateId) {
            return a.memberIds.includes(action.object.id)
              ? a
              : { ...a, memberIds: [...a.memberIds, action.object.id] };
          }
          return a;
        });
      }
      return touched(state, {
        objects: state.objects.map((o) => (o.id === action.object.id ? action.object : o)),
        aggregates,
      });
    }
    case 'add-object': {
      const id = uid('obj');
      const object: DomainObject = {
        id,
        name: action.name,
        type: action.objectType,
        aggregateId: action.aggregateId,
        contextId: state.aggregates.find((a) => a.id === action.aggregateId)?.contextId ?? 'ctx-order',
        status: 'pending',
        desc: action.desc,
        fields: [
          { name: 'code', type: 'String', required: true, desc: '业务编码' },
          { name: 'name', type: 'String', required: true, desc: '名称' },
        ],
        updatedAt: nowTime(),
        assetRefs: [],
      };
      return touched(state, {
        objects: [object, ...state.objects],
        aggregates: state.aggregates.map((a) =>
          a.id === action.aggregateId ? { ...a, memberIds: [...a.memberIds, id] } : a,
        ),
        selected: { ...state.selected, structure: id },
        detailOpen: true,
      });
    }
    case 'update-context':
      return touched(state, {
        contexts: state.contexts.map((c) => (c.id === action.context.id ? action.context : c)),
      });
    case 'add-context': {
      const id = uid('ctx');
      const context: BoundedContext = {
        id,
        name: action.name,
        code: action.code,
        subdomain: '核心域',
        team: '待指派',
        definition: action.desc,
        language: [],
        status: 'pending',
        aggregateIds: [],
        relations: [],
        assetRefs: [],
        updatedAt: nowTime(),
      };
      return touched(state, {
        contexts: [...state.contexts, context],
        selected: { ...state.selected, structure: id },
        detailOpen: true,
      });
    }
    case 'update-aggregate': {
      const agg = action.aggregate;
      return touched(state, {
        aggregates: state.aggregates.map((a) => (a.id === agg.id ? agg : a)),
        contexts: state.contexts.map((c) =>
          agg.contextId === c.id && !c.aggregateIds.includes(agg.id)
            ? { ...c, aggregateIds: [...c.aggregateIds, agg.id] }
            : c,
        ),
      });
    }
    case 'update-behavior': {
      const behavior = action.behavior;
      return touched(state, {
        behaviors: state.behaviors.map((b) => (b.id === behavior.id ? behavior : b)),
        aggregates: state.aggregates.map((a) => {
          const shouldOwn = a.id === behavior.ownerId;
          const owns = a.behaviorIds.includes(behavior.id);
          if (shouldOwn && !owns) return { ...a, behaviorIds: [...a.behaviorIds, behavior.id] };
          if (!shouldOwn && owns) return { ...a, behaviorIds: a.behaviorIds.filter((id) => id !== behavior.id) };
          return a;
        }),
      });
    }
    case 'add-behavior': {
      const id = uid('b');
      const behavior: Behavior = {
        id,
        name: action.name,
        type: action.behaviorType,
        ownerId: action.ownerId,
        trigger: '待补充触发方式',
        inputs: [],
        outputs: [],
        stateChanges: [],
        logic: action.desc,
        ...(action.behaviorType === 'script'
          ? { script: `// ${action.name} · 脚本动作\n// TODO: 补充聚合动作脚本\ndef aggregate = repository.load(id)\nreturn aggregate` }
          : {
              orchestration: {
                engine: '规则引擎 · 动作编排',
                version: 'v1.0',
                nodes: [
                  { id: 'n1', kind: 'start', title: '开始', desc: '接收动作入参', tag: '触发' },
                  { id: 'n2', kind: 'end', title: '结束', desc: '返回动作结果', tag: '结束' },
                ],
                vars: [],
              },
            }),
        status: 'pending',
        updatedAt: nowTime(),
        assetRefs: [],
      };
      return touched(state, {
        behaviors: [behavior, ...state.behaviors],
        aggregates: state.aggregates.map((a) =>
          a.id === action.ownerId ? { ...a, behaviorIds: [...a.behaviorIds, id] } : a,
        ),
        selected: { ...state.selected, behavior: id },
        detailOpen: true,
      });
    }
    case 'update-rule':
      return touched(state, {
        rules: state.rules.map((r) => (r.id === action.rule.id ? action.rule : r)),
      });
    case 'add-rule': {
      const id = uid('r');
      const rule: BusinessRule = {
        id,
        name: action.name,
        type: action.ruleType,
        mode: action.mode,
        target: action.target,
        status: 'pending',
        desc: action.desc,
        conditions: action.mode === 'simple' ? [{ field: '待补充字段', op: '=', value: '待补充' }] : [],
        expression: action.mode === 'simple' ? '// 待补充规则表达式' : '',
        cases: [],
        ...(action.mode === 'complex'
          ? {
              engine: {
                ruleset: `ruleset-${id}`,
                version: 'v0.1',
                decisionRows: [
                  { id: 'row-1', when: '待补充条件', then: '待补充动作', priority: 1 },
                ],
                outputs: ['决策结果'],
              },
            }
          : {}),
        testRecords: [],
        updatedAt: nowTime(),
        assetRefs: [],
      };
      return touched(state, {
        rules: [rule, ...state.rules],
        selected: { ...state.selected, rule: id },
        detailOpen: true,
      });
    }
    case 'update-collab':
      return touched(state, {
        collabs: state.collabs.map((c) => (c.id === action.collab.id ? action.collab : c)),
      });
    case 'add-collab': {
      const id = uid('c');
      const collab: CollabAsset = {
        id,
        name: action.name,
        type: action.collabType,
        contextId: action.contextId,
        target: '待补充协作对象',
        peerContextId: action.peerContextId,
        status: 'pending',
        desc: action.desc,
        protocol: 'HTTPS · JSON',
        fields: [],
        mappings: [],
        contextRelations: [],
        updatedAt: nowTime(),
        assetRefs: [],
      };
      return touched(state, {
        collabs: [collab, ...state.collabs],
        selected: { ...state.selected, collaboration: id },
        detailOpen: true,
      });
    }
    case 'delete-item': {
      if (action.context === 'structure') {
        if (action.id.startsWith('ctx-')) {
          return touched(state, {
            contexts: state.contexts.filter((c) => c.id !== action.id),
            selected: { ...state.selected, structure: state.contexts[0]?.id ?? null },
            detailOpen: false,
          });
        }
        let aggregates = state.aggregates.map((a) => {
          if (!a.memberIds.includes(action.id)) return a;
          const memberIds = a.memberIds.filter((id) => id !== action.id);
          return { ...a, memberIds, rootId: a.rootId === action.id ? memberIds[0] ?? '' : a.rootId };
        });
        aggregates = aggregates.filter((a) => a.memberIds.length > 0);
        return touched(state, {
          objects: state.objects.filter((o) => o.id !== action.id),
          aggregates,
          selected: { ...state.selected, structure: state.contexts[0]?.id ?? null },
          detailOpen: false,
        });
      }
      if (action.context === 'behavior') {
        return touched(state, {
          behaviors: state.behaviors.filter((b) => b.id !== action.id),
          aggregates: state.aggregates.map((a) => ({
            ...a,
            behaviorIds: a.behaviorIds.filter((id) => id !== action.id),
          })),
          detailOpen: false,
        });
      }
      if (action.context === 'rule') {
        return touched(state, {
          rules: state.rules.filter((r) => r.id !== action.id),
          detailOpen: false,
        });
      }
      return touched(state, {
        collabs: state.collabs.filter((c) => c.id !== action.id),
        detailOpen: false,
      });
    }
    case 'set-refs': {
      const update = <T extends { id: string; assetRefs: string[] }>(list: T[]): T[] =>
        list.map((item) => (item.id === action.id ? { ...item, assetRefs: action.refs } : item));
      if (action.target === 'object') return touched(state, { objects: update(state.objects) });
      if (action.target === 'context') return touched(state, { contexts: update(state.contexts) });
      if (action.target === 'aggregate') return touched(state, { aggregates: update(state.aggregates) });
      if (action.target === 'behavior') return touched(state, { behaviors: update(state.behaviors) });
      if (action.target === 'rule') return touched(state, { rules: update(state.rules) });
      return touched(state, { collabs: update(state.collabs) });
    }
    case 'request-edit':
      return { ...state, editRequest: { id: action.id, nonce: Date.now() } };
    case 'save-state':
      return { ...state, saveState: action.state, lastSaved: action.time ?? state.lastSaved };
    case 'toast':
      return { ...state, toast: { id: Date.now(), message: action.message, kind: action.kind ?? 'success' } };
    case 'dismiss-toast':
      return { ...state, toast: null };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  notify: (message: string, kind?: 'success' | 'info') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (state.saveState !== 'saving') return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dispatch({ type: 'save-state', state: 'saved', time: nowTime() });
    }, 650);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [state.saveState, state.lastSaved]);

  useEffect(() => {
    if (!state.toast) return;
    const id = window.setTimeout(() => dispatch({ type: 'dismiss-toast' }), 2400);
    return () => window.clearTimeout(id);
  }, [state.toast]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      notify: (message, kind = 'success') => dispatch({ type: 'toast', message, kind }),
    }),
    [state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export const contextName = (state: AppState, id: string) =>
  state.contexts.find((c) => c.id === id)?.name ?? '未知上下文';

export const objectName = (state: AppState, id: string) =>
  state.objects.find((o) => o.id === id)?.name ?? id;

export const aggregateName = (state: AppState, id: string) =>
  state.aggregates.find((a) => a.id === id)?.name ?? id;
