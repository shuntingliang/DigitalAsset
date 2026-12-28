import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  initialAggregates,
  initialBehaviors,
  initialCollabs,
  initialLibrary,
  initialObjects,
  initialRules,
  uid,
} from './data';
import type {
  Aggregate,
  BusinessRule,
  CollabAsset,
  ContextKey,
  DomainBehavior,
  DomainObject,
  LibraryAsset,
  SaveState,
  Status,
} from './types';

export type ListView = 'type' | 'aggregate';
export type SortKey = 'default' | 'name' | 'status';

export interface AppState {
  objects: DomainObject[];
  aggregates: Aggregate[];
  behaviors: DomainBehavior[];
  rules: BusinessRule[];
  collabs: CollabAsset[];
  library: LibraryAsset[];
  context: ContextKey;
  selected: Record<ContextKey, string | null>;
  selectedAggregateId: string | null;
  detailOpen: boolean;
  view: ListView;
  search: string;
  typeFilters: Record<ContextKey, string[]>;
  statusFilter: Status | 'all';
  sort: SortKey;
  page: number;
  pageSize: number;
  expandedAggregates: string[];
  saveState: SaveState;
  lastSaved: string;
  mutations: number;
  editRequest: { context: ContextKey; id: string; nonce: number } | null;
  toast: { id: number; message: string; kind: 'success' | 'info' } | null;
}

export type RefTargetType = 'object' | 'aggregate' | 'behavior' | 'rule' | 'collaboration';

export type Action =
  | { type: 'switch-context'; context: ContextKey }
  | { type: 'select'; context: ContextKey; id: string | null }
  | { type: 'select-aggregate'; id: string }
  | { type: 'open-detail'; context?: ContextKey; id?: string }
  | { type: 'close-detail' }
  | { type: 'set-view'; view: ListView }
  | { type: 'set-search'; value: string }
  | { type: 'toggle-type'; context: ContextKey; value: string }
  | { type: 'clear-types'; context: ContextKey }
  | { type: 'set-status'; value: Status | 'all' }
  | { type: 'set-sort'; value: SortKey }
  | { type: 'set-page'; page: number }
  | { type: 'toggle-aggregate'; id: string }
  | { type: 'update-object'; object: DomainObject }
  | { type: 'add-object'; object: DomainObject; newAggregateName?: string }
  | { type: 'delete-object'; id: string }
  | { type: 'update-aggregate'; aggregate: Aggregate }
  | { type: 'update-behavior'; behavior: DomainBehavior }
  | { type: 'add-behavior'; behavior: DomainBehavior }
  | { type: 'delete-behavior'; id: string }
  | { type: 'update-rule'; rule: BusinessRule }
  | { type: 'add-rule'; rule: BusinessRule }
  | { type: 'delete-rule'; id: string }
  | { type: 'update-collab'; collab: CollabAsset }
  | { type: 'add-collab'; collab: CollabAsset }
  | { type: 'delete-collab'; id: string }
  | { type: 'set-refs'; target: RefTargetType; id: string; refs: string[] }
  | { type: 'request-edit'; context: ContextKey; id: string }
  | { type: 'save-state'; state: SaveState; time?: string }
  | { type: 'toast'; message: string; kind?: 'success' | 'info' }
  | { type: 'dismiss-toast' };

const nowTime = () =>
  new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

const initialSelected: Record<ContextKey, string | null> = {
  structure: 'obj-order',
  behavior: 'b-01',
  rule: 'r-01',
  collaboration: 'c-01',
};

const initialTypeFilters: Record<ContextKey, string[]> = {
  structure: [],
  behavior: [],
  rule: [],
  collaboration: [],
};

const initialState: AppState = {
  objects: initialObjects,
  aggregates: initialAggregates,
  behaviors: initialBehaviors,
  rules: initialRules,
  collabs: initialCollabs,
  library: initialLibrary,
  context: 'structure',
  selected: initialSelected,
  selectedAggregateId: null,
  detailOpen: false,
  view: 'type',
  search: '',
  typeFilters: initialTypeFilters,
  statusFilter: 'all',
  sort: 'default',
  page: 1,
  pageSize: 6,
  expandedAggregates: initialAggregates.map((a) => a.id),
  saveState: 'saved',
  lastSaved: '14:32',
  mutations: 0,
  editRequest: null,
  toast: null,
};

const withMutation = (state: AppState, patch: Partial<AppState>): AppState => ({
  ...state,
  ...patch,
  saveState: 'saving',
  mutations: state.mutations + 1,
});

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'switch-context': {
      const first = firstItemId(state, action.context);
      return {
        ...state,
        context: action.context,
        selected: { ...state.selected, [action.context]: first },
        selectedAggregateId: null,
        detailOpen: false,
        search: '',
        statusFilter: 'all',
        sort: 'default',
        page: 1,
      };
    }
    case 'select':
      return {
        ...state,
        selected: { ...state.selected, [action.context]: action.id },
        selectedAggregateId: null,
      };
    case 'select-aggregate':
      return { ...state, selectedAggregateId: action.id, detailOpen: true };
    case 'open-detail': {
      const context = action.context ?? state.context;
      return {
        ...state,
        context,
        selected: action.id ? { ...state.selected, [context]: action.id } : state.selected,
        selectedAggregateId: null,
        detailOpen: true,
      };
    }
    case 'close-detail':
      return { ...state, detailOpen: false };
    case 'set-view':
      return {
        ...state,
        view: action.view,
        page: 1,
        selectedAggregateId: action.view === 'type' ? null : state.selectedAggregateId,
      };
    case 'set-search':
      return { ...state, search: action.value, page: 1 };
    case 'toggle-type': {
      const current = state.typeFilters[action.context];
      const next = current.includes(action.value)
        ? current.filter((v) => v !== action.value)
        : [...current, action.value];
      return {
        ...state,
        typeFilters: { ...state.typeFilters, [action.context]: next },
        page: 1,
      };
    }
    case 'clear-types':
      return {
        ...state,
        typeFilters: { ...state.typeFilters, [action.context]: [] },
        page: 1,
      };
    case 'set-status':
      return { ...state, statusFilter: action.value, page: 1 };
    case 'set-sort':
      return { ...state, sort: action.value, page: 1 };
    case 'set-page':
      return { ...state, page: action.page };
    case 'toggle-aggregate':
      return {
        ...state,
        expandedAggregates: state.expandedAggregates.includes(action.id)
          ? state.expandedAggregates.filter((id) => id !== action.id)
          : [...state.expandedAggregates, action.id],
      };
    case 'update-object': {
      const objects = state.objects.map((o) => (o.id === action.object.id ? action.object : o));
      let aggregates = state.aggregates;
      const original = state.objects.find((o) => o.id === action.object.id);
      if (original && original.aggregateId !== action.object.aggregateId) {
        aggregates = aggregates.map((a) => {
          if (a.id === original.aggregateId) {
            const memberIds = a.memberIds.filter((id) => id !== action.object.id);
            return {
              ...a,
              memberIds,
              rootId: a.rootId === action.object.id ? memberIds[0] ?? '' : a.rootId,
            };
          }
          if (a.id === action.object.aggregateId) {
            return a.memberIds.includes(action.object.id)
              ? a
              : { ...a, memberIds: [...a.memberIds, action.object.id] };
          }
          return a;
        });
      }
      return withMutation(state, { objects, aggregates });
    }
    case 'add-object': {
      let aggregates = state.aggregates;
      let aggregateId = action.object.aggregateId;
      if (action.newAggregateName) {
        const agg: Aggregate = {
          id: uid('agg'),
          name: action.newAggregateName,
          description: `${action.newAggregateName}的聚合设计，待补充一致性边界说明。`,
          rootId: action.object.id,
          memberIds: [action.object.id],
          consistency: '待补充一致性边界说明',
          behaviors: [],
          assetRefs: [],
          updatedAt: action.object.updatedAt,
        };
        aggregates = [...aggregates, agg];
        aggregateId = agg.id;
      } else if (aggregateId) {
        aggregates = aggregates.map((a) =>
          a.id === aggregateId
            ? { ...a, memberIds: [...a.memberIds, action.object.id], rootId: a.rootId || action.object.id }
            : a,
        );
      }
      const object = { ...action.object, aggregateId };
      return withMutation(state, {
        objects: [object, ...state.objects],
        aggregates,
        selected: { ...state.selected, structure: object.id },
        page: 1,
        detailOpen: true,
      });
    }
    case 'delete-object': {
      let aggregates = state.aggregates.map((a) => {
        if (!a.memberIds.includes(action.id)) return a;
        const memberIds = a.memberIds.filter((id) => id !== action.id);
        return { ...a, memberIds, rootId: a.rootId === action.id ? memberIds[0] ?? '' : a.rootId };
      });
      if (state.objects.some((o) => o.id === action.id)) {
        aggregates = aggregates.filter((a) => a.memberIds.length > 0);
      }
      const objects = state.objects.filter((o) => o.id !== action.id);
      const wasSelected = state.selected.structure === action.id;
      const wasAggregate = state.selectedAggregateId === action.id;
      return withMutation(state, {
        objects,
        aggregates,
        selected: {
          ...state.selected,
          structure: wasSelected || wasAggregate ? objects[0]?.id ?? null : state.selected.structure,
        },
        selectedAggregateId: null,
        detailOpen: false,
      });
    }
    case 'update-aggregate': {
      const agg = action.aggregate;
      const aggregates = state.aggregates.map((a) => {
        if (a.id === agg.id) return agg;
        if (!a.memberIds.some((id) => agg.memberIds.includes(id))) return a;
        const memberIds = a.memberIds.filter((id) => !agg.memberIds.includes(id));
        return {
          ...a,
          memberIds,
          rootId: a.rootId && !agg.memberIds.includes(a.rootId) ? memberIds[0] ?? '' : a.rootId,
        };
      });
      const objects = state.objects.map((o) => {
        if (agg.memberIds.includes(o.id)) return o.aggregateId === agg.id ? o : { ...o, aggregateId: agg.id };
        if (o.aggregateId === agg.id) return { ...o, aggregateId: '' };
        return o;
      });
      return withMutation(state, { aggregates, objects });
    }
    case 'update-behavior':
      return withMutation(state, {
        behaviors: state.behaviors.map((b) => (b.id === action.behavior.id ? action.behavior : b)),
      });
    case 'add-behavior':
      return withMutation(state, {
        behaviors: [action.behavior, ...state.behaviors],
        selected: { ...state.selected, behavior: action.behavior.id },
        detailOpen: true,
        page: 1,
      });
    case 'delete-behavior': {
      const behaviors = state.behaviors.filter((b) => b.id !== action.id);
      return withMutation(state, {
        behaviors,
        selected: {
          ...state.selected,
          behavior: state.selected.behavior === action.id ? behaviors[0]?.id ?? null : state.selected.behavior,
        },
        detailOpen: false,
      });
    }
    case 'update-rule':
      return withMutation(state, {
        rules: state.rules.map((r) => (r.id === action.rule.id ? action.rule : r)),
      });
    case 'add-rule':
      return withMutation(state, {
        rules: [action.rule, ...state.rules],
        selected: { ...state.selected, rule: action.rule.id },
        detailOpen: true,
        page: 1,
      });
    case 'delete-rule': {
      const rules = state.rules.filter((r) => r.id !== action.id);
      return withMutation(state, {
        rules,
        selected: {
          ...state.selected,
          rule: state.selected.rule === action.id ? rules[0]?.id ?? null : state.selected.rule,
        },
        detailOpen: false,
      });
    }
    case 'update-collab':
      return withMutation(state, {
        collabs: state.collabs.map((c) => (c.id === action.collab.id ? action.collab : c)),
      });
    case 'add-collab':
      return withMutation(state, {
        collabs: [action.collab, ...state.collabs],
        selected: { ...state.selected, collaboration: action.collab.id },
        detailOpen: true,
        page: 1,
      });
    case 'delete-collab': {
      const collabs = state.collabs.filter((c) => c.id !== action.id);
      return withMutation(state, {
        collabs,
        selected: {
          ...state.selected,
          collaboration:
            state.selected.collaboration === action.id ? collabs[0]?.id ?? null : state.selected.collaboration,
        },
        detailOpen: false,
      });
    }
    case 'set-refs': {
      const patch: Partial<AppState> = {};
      if (action.target === 'object') {
        patch.objects = state.objects.map((o) => (o.id === action.id ? { ...o, assetRefs: action.refs } : o));
      } else if (action.target === 'aggregate') {
        patch.aggregates = state.aggregates.map((a) =>
          a.id === action.id ? { ...a, assetRefs: action.refs } : a,
        );
      } else if (action.target === 'behavior') {
        patch.behaviors = state.behaviors.map((b) =>
          b.id === action.id ? { ...b, assetRefs: action.refs } : b,
        );
      } else if (action.target === 'rule') {
        patch.rules = state.rules.map((r) => (r.id === action.id ? { ...r, assetRefs: action.refs } : r));
      } else {
        patch.collabs = state.collabs.map((c) => (c.id === action.id ? { ...c, assetRefs: action.refs } : c));
      }
      return withMutation(state, patch);
    }
    case 'request-edit':
      return {
        ...state,
        editRequest: { context: action.context, id: action.id, nonce: Date.now() },
      };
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

function firstItemId(state: AppState, context: ContextKey): string | null {
  if (context === 'structure') return state.objects[0]?.id ?? null;
  if (context === 'behavior') return state.behaviors[0]?.id ?? null;
  if (context === 'rule') return state.rules[0]?.id ?? null;
  return state.collabs[0]?.id ?? null;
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
  }, [state.mutations, state.saveState]);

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

export function useSelected() {
  const { state } = useApp();
  return state.selected[state.context];
}
