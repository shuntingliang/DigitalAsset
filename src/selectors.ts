import type {
  BusinessRule,
  CollabAsset,
  ContextKey,
  DomainBehavior,
  DomainObject,
  ReferenceTarget,
  Status,
} from './types';
import {
  ASSET_TYPE_META,
  BEHAVIOR_TYPE_META,
  COLLAB_TYPE_META,
  OBJECT_KIND_META,
  RULE_TYPE_META,
  STATUS_META,
} from './types';
import type { AppState } from './store';

export interface ListItem {
  id: string;
  name: string;
  description: string;
  status: Status;
  typeKey: string;
  typeLabel: string;
  typeClass: string;
  metaLabel: string;
  metaPrefix: string;
  aggregateId?: string;
  kind?: string;
}

const statusOrder: Record<Status, number> = { designed: 0, designing: 1, pending: 2 };

export function toggleIn(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function filterList(items: ListItem[], state: AppState) {
  const q = state.search.trim().toLowerCase();
  const types = state.typeFilters[state.context];
  let result = items.filter((item) => {
    if (types.length && !types.includes(item.typeKey)) return false;
    if (state.statusFilter !== 'all' && item.status !== state.statusFilter) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.metaLabel.toLowerCase().includes(q)
    );
  });
  if (state.sort === 'name') {
    result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
  } else if (state.sort === 'status') {
    result = [...result].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  }
  return result;
}

export function structureItems(state: AppState): ListItem[] {
  return state.objects.map((o) => {
    const agg = state.aggregates.find((a) => a.id === o.aggregateId);
    return {
      id: o.id,
      name: o.name,
      description: o.description,
      status: o.status,
      typeKey: o.kind,
      typeLabel: OBJECT_KIND_META[o.kind].label,
      typeClass: OBJECT_KIND_META[o.kind].className,
      metaLabel: agg?.name ?? '未归属聚合',
      metaPrefix: '所属聚合',
      aggregateId: o.aggregateId,
      kind: o.kind,
    };
  });
}

export function behaviorItems(state: AppState): ListItem[] {
  return state.behaviors.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    status: b.status,
    typeKey: b.type,
    typeLabel: BEHAVIOR_TYPE_META[b.type].label,
    typeClass: BEHAVIOR_TYPE_META[b.type].className,
    metaLabel: b.owner,
    metaPrefix: b.type === 'service' ? '所属服务' : '所属对象',
  }));
}

export function ruleItems(state: AppState): ListItem[] {
  return state.rules.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    status: r.status,
    typeKey: r.type,
    typeLabel: RULE_TYPE_META[r.type].label,
    typeClass: RULE_TYPE_META[r.type].className,
    metaLabel: r.target,
    metaPrefix: '关联对象',
  }));
}

export function collabItems(state: AppState): ListItem[] {
  return state.collabs.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    status: c.status,
    typeKey: c.type,
    typeLabel: COLLAB_TYPE_META[c.type].label,
    typeClass: COLLAB_TYPE_META[c.type].className,
    metaLabel: c.target,
    metaPrefix: '关联对象 / 上下文',
  }));
}

export function contextItems(state: AppState, context: ContextKey): ListItem[] {
  if (context === 'structure') return structureItems(state);
  if (context === 'behavior') return behaviorItems(state);
  if (context === 'rule') return ruleItems(state);
  return collabItems(state);
}

export function selectedItem(state: AppState): ListItem | null {
  const id = state.selected[state.context];
  if (!id) return null;
  return contextItems(state, state.context).find((item) => item.id === id) ?? null;
}

export function contextFilterOptions(context: ContextKey) {
  if (context === 'structure') {
    return [
      { value: 'aggregateRoot', label: '聚合根' },
      { value: 'entity', label: '实体' },
      { value: 'valueObject', label: '值对象' },
    ];
  }
  if (context === 'behavior') {
    return [
      { value: 'aggregate', label: '聚合行为' },
      { value: 'service', label: '领域服务' },
      { value: 'event', label: '领域事件' },
    ];
  }
  if (context === 'rule') {
    return [
      { value: 'business', label: '业务规则' },
      { value: 'ruleSet', label: '规则集' },
      { value: 'constraint', label: '约束条件' },
    ];
  }
  return [
    { value: 'api', label: 'API' },
    { value: 'contextRelation', label: '上下文关系' },
    { value: 'eventContract', label: '事件契约' },
    { value: 'dataMapping', label: '数据映射' },
  ];
}

export function assetTypeLabel(state: AppState, assetId: string) {
  const asset = state.library.find((a) => a.id === assetId);
  return asset ? `${asset.name}` : assetId;
}

export function getAssetReferences(state: AppState, assetId: string): ReferenceTarget[] {
  const refs: ReferenceTarget[] = [];
  state.objects.forEach((o) => {
    if (o.assetRefs.includes(assetId)) {
      refs.push({
        targetType: 'object',
        targetId: o.id,
        name: o.name,
        typeLabel: `领域对象 · ${OBJECT_KIND_META[o.kind].label}`,
      });
    }
  });
  state.aggregates.forEach((a) => {
    if (a.assetRefs.includes(assetId)) {
      refs.push({ targetType: 'aggregate', targetId: a.id, name: a.name, typeLabel: '聚合' });
    }
  });
  state.behaviors.forEach((b) => {
    if (b.assetRefs.includes(assetId)) {
      refs.push({
        targetType: 'behavior',
        targetId: b.id,
        name: b.name,
        typeLabel: `领域行为 · ${BEHAVIOR_TYPE_META[b.type].label}`,
      });
    }
  });
  state.rules.forEach((r) => {
    if (r.assetRefs.includes(assetId)) {
      refs.push({
        targetType: 'rule',
        targetId: r.id,
        name: r.name,
        typeLabel: `业务规则 · ${RULE_TYPE_META[r.type].label}`,
      });
    }
  });
  state.collabs.forEach((c) => {
    if (c.assetRefs.includes(assetId)) {
      refs.push({
        targetType: 'collaboration',
        targetId: c.id,
        name: c.name,
        typeLabel: `协作资产 · ${COLLAB_TYPE_META[c.type].label}`,
      });
    }
  });
  return refs;
}

export function libraryUsageCount(state: AppState, assetId: string) {
  return getAssetReferences(state, assetId).length;
}

export function assetMeta(type: string) {
  return ASSET_TYPE_META[type as keyof typeof ASSET_TYPE_META];
}

export function findObject(state: AppState, nameOrId: string): DomainObject | undefined {
  return state.objects.find((o) => o.id === nameOrId || o.name === nameOrId);
}

export function findBehavior(state: AppState, nameOrId: string): DomainBehavior | undefined {
  return state.behaviors.find((b) => b.id === nameOrId || b.name === nameOrId);
}

export function findAggregate(state: AppState, nameOrId: string): ReturnType<typeof state.aggregates.find> {
  return state.aggregates.find((a) => a.id === nameOrId || a.name === nameOrId);
}

export interface RelationEdge {
  key: string;
  name: string;
  meta: string;
  relation: string;
  group: '结构' | '行为' | '规则' | '协作' | '资产';
  context?: ContextKey;
  targetId?: string;
  assetId?: string;
}

export function buildRelations(state: AppState, context: ContextKey, id: string): RelationEdge[] {
  const edges: RelationEdge[] = [];
  const pushAssetRefs = (refs: string[]) => {
    refs.forEach((assetId) => {
      const asset = state.library.find((a) => a.id === assetId);
      if (asset) {
        edges.push({
          key: `asset-${assetId}`,
          name: asset.name,
          meta: `${asset.code} · ${ASSET_TYPE_META[asset.type].label}`,
          relation: '引用资产',
          group: '资产',
          assetId,
        });
      }
    });
  };

  if (context === 'structure') {
    const obj = state.objects.find((o) => o.id === id);
    if (!obj) return edges;
    const agg = state.aggregates.find((a) => a.id === obj.aggregateId);
    if (agg) {
      edges.push({
        key: `agg-${agg.id}`,
        name: agg.name,
        meta: '聚合 · 一致性边界',
        relation: '所属聚合',
        group: '结构',
      });
      if (agg.rootId && agg.rootId !== obj.id) {
        const root = state.objects.find((o) => o.id === agg.rootId);
        if (root) {
          edges.push({
            key: `root-${root.id}`,
            name: root.name,
            meta: '聚合根',
            relation: '归属聚合根',
            group: '结构',
            context: 'structure',
            targetId: root.id,
          });
        }
      } else if (agg.rootId === obj.id) {
        agg.memberIds
          .filter((m) => m !== obj.id)
          .forEach((m) => {
            const member = state.objects.find((o) => o.id === m);
            if (member) {
              edges.push({
                key: `member-${m}`,
                name: member.name,
                meta: OBJECT_KIND_META[member.kind].label,
                relation: '聚合内包含',
                group: '结构',
                context: 'structure',
                targetId: member.id,
              });
            }
          });
      }
    }
    state.behaviors
      .filter((b) => b.owner === obj.name)
      .forEach((b) =>
        edges.push({
          key: `bh-${b.id}`,
          name: b.name,
          meta: BEHAVIOR_TYPE_META[b.type].label,
          relation: '聚合行为',
          group: '行为',
          context: 'behavior',
          targetId: b.id,
        }),
      );
    state.rules
      .filter((r) => r.target === obj.name)
      .forEach((r) =>
        edges.push({
          key: `rl-${r.id}`,
          name: r.name,
          meta: RULE_TYPE_META[r.type].label,
          relation: '规则约束',
          group: '规则',
          context: 'rule',
          targetId: r.id,
        }),
      );
    state.collabs
      .filter((c) => c.target === obj.name)
      .forEach((c) =>
        edges.push({
          key: `cl-${c.id}`,
          name: c.name,
          meta: COLLAB_TYPE_META[c.type].label,
          relation: '协作资产',
          group: '协作',
          context: 'collaboration',
          targetId: c.id,
        }),
      );
    if (obj.kind === 'valueObject') {
      state.objects
        .filter((o) => o.id !== obj.id && o.fields.some((f) => f.dataType === obj.name))
        .forEach((o) =>
          edges.push({
            key: `use-${o.id}`,
            name: o.name,
            meta: OBJECT_KIND_META[o.kind].label,
            relation: '使用该值对象',
            group: '结构',
            context: 'structure',
            targetId: o.id,
          }),
        );
    }
    pushAssetRefs(obj.assetRefs);
    return edges;
  }

  if (context === 'behavior') {
    const behavior = state.behaviors.find((b) => b.id === id);
    if (!behavior) return edges;
    edges.push({
      key: `owner-${behavior.owner}`,
      name: behavior.owner,
      meta: behavior.ownerKind === 'service' ? '领域服务' : '聚合 / 领域对象',
      relation: '归属',
      group: '结构',
    });
    const ownerObj = state.objects.find((o) => o.name === behavior.owner);
    if (ownerObj) {
      edges.push({
        key: `owner-obj-${ownerObj.id}`,
        name: ownerObj.name,
        meta: OBJECT_KIND_META[ownerObj.kind].label,
        relation: '所属领域对象',
        group: '结构',
        context: 'structure',
        targetId: ownerObj.id,
      });
    }
    state.collabs
      .filter((c) => c.behaviorRef === behavior.id)
      .forEach((c) =>
        edges.push({
          key: `api-${c.id}`,
          name: c.name,
          meta: COLLAB_TYPE_META[c.type].label,
          relation: '调用 / 契约',
          group: '协作',
          context: 'collaboration',
          targetId: c.id,
        }),
      );
    if (behavior.type === 'event') {
      edges.push({
        key: `sub-${behavior.id}`,
        name: '库存预占服务',
        meta: '下游订阅方',
        relation: '事件订阅',
        group: '协作',
      });
    } else {
      state.rules
        .filter((r) => r.target === behavior.owner)
        .forEach((r) =>
          edges.push({
            key: `rule-${r.id}`,
            name: r.name,
            meta: RULE_TYPE_META[r.type].label,
            relation: '行为校验规则',
            group: '规则',
            context: 'rule',
            targetId: r.id,
          }),
        );
    }
    pushAssetRefs(behavior.assetRefs);
    return edges;
  }

  if (context === 'rule') {
    const rule = state.rules.find((r) => r.id === id);
    if (!rule) return edges;
    const target = state.objects.find((o) => o.name === rule.target);
    edges.push({
      key: `target-${rule.target}`,
      name: rule.target,
      meta: target ? OBJECT_KIND_META[target.kind].label : '关联对象',
      relation: '约束对象',
      group: '结构',
      context: target ? 'structure' : undefined,
      targetId: target?.id,
    });
    if (target) {
      state.behaviors
        .filter((b) => b.owner === target.name)
        .forEach((b) =>
          edges.push({
            key: `bh-${b.id}`,
            name: b.name,
            meta: BEHAVIOR_TYPE_META[b.type].label,
            relation: '规则生效行为',
            group: '行为',
            context: 'behavior',
            targetId: b.id,
          }),
        );
    }
    pushAssetRefs(rule.assetRefs);
    return edges;
  }

  const collab = state.collabs.find((c) => c.id === id);
  if (!collab) return edges;
  const target = state.objects.find((o) => o.name === collab.target);
  edges.push({
    key: `target-${collab.target}`,
    name: collab.target,
    meta: target ? OBJECT_KIND_META[target.kind].label : '关联对象 / 上下文',
    relation: '关联对象',
    group: '结构',
    context: target ? 'structure' : undefined,
    targetId: target?.id,
  });
  if (collab.behaviorRef) {
    const behavior = state.behaviors.find((b) => b.id === collab.behaviorRef);
    if (behavior) {
      edges.push({
        key: `bh-${behavior.id}`,
        name: behavior.name,
        meta: BEHAVIOR_TYPE_META[behavior.type].label,
        relation: '调用领域行为',
        group: '行为',
        context: 'behavior',
        targetId: behavior.id,
      });
    }
  }
  if (collab.type === 'eventContract' && collab.publisher) {
    edges.push({
      key: `pub-${collab.id}`,
      name: collab.publisher,
      meta: '发布方上下文',
      relation: '发布 / 订阅',
      group: '协作',
    });
  }
  if (collab.type === 'contextRelation') {
    edges.push({
      key: `up-${collab.id}`,
      name: collab.upstream ?? '上游上下文',
      meta: '上游',
      relation: '上下文协作',
      group: '协作',
    });
    edges.push({
      key: `down-${collab.id}`,
      name: collab.downstream ?? '下游上下文',
      meta: '下游',
      relation: '上下文协作',
      group: '协作',
    });
  }
  pushAssetRefs(collab.assetRefs);
  return edges;
}

export function downstreamStatusText(status: Status) {
  return STATUS_META[status].label;
}

export function findRule(state: AppState, nameOrId: string): BusinessRule | undefined {
  return state.rules.find((r) => r.id === nameOrId || r.name === nameOrId);
}

export function findCollab(state: AppState, nameOrId: string): CollabAsset | undefined {
  return state.collabs.find((c) => c.id === nameOrId || c.name === nameOrId);
}
