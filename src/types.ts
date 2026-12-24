export type Status = 'designed' | 'designing' | 'pending';

export type ContextKey = 'structure' | 'behavior' | 'rule' | 'collaboration';

export type ObjectKind = 'aggregateRoot' | 'entity' | 'valueObject';

export type BehaviorType = 'aggregate' | 'service' | 'event';

export type RuleType = 'business' | 'ruleSet' | 'constraint';

export type CollabType = 'api' | 'contextRelation' | 'eventContract' | 'dataMapping';

export type AssetType = 'model' | 'aggregate' | 'script' | 'ruleEngine' | 'api';

export type SaveState = 'saved' | 'saving' | 'idle';

export interface Field {
  id: string;
  name: string;
  dataType: string;
  required: boolean;
  description: string;
}

export interface Param {
  id: string;
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface DomainObject {
  id: string;
  name: string;
  kind: ObjectKind;
  aggregateId: string;
  description: string;
  status: Status;
  fields: Field[];
  behaviors: string[];
  assetRefs: string[];
  valueRules?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Aggregate {
  id: string;
  name: string;
  description: string;
  rootId: string;
  memberIds: string[];
  consistency: string;
  behaviors: string[];
  assetRefs: string[];
  updatedAt: string;
}

export interface DomainBehavior {
  id: string;
  name: string;
  type: BehaviorType;
  owner: string;
  ownerKind: 'aggregate' | 'service';
  status: Status;
  description: string;
  inputs: Param[];
  outputs: Param[];
  stateChange: string;
  logic: string;
  assetRefs: string[];
  updatedAt: string;
}

export interface BusinessRule {
  id: string;
  name: string;
  type: RuleType;
  target: string;
  status: Status;
  description: string;
  condition: string;
  expression: string;
  execution: string;
  testResult: string;
  testCases?: { id: string; name: string; input: string; expect: string; pass: boolean }[];
  assetRefs: string[];
  updatedAt: string;
}

export interface FieldMapping {
  id: string;
  source: string;
  target: string;
  note: string;
}

export interface CollabAsset {
  id: string;
  name: string;
  type: CollabType;
  target: string;
  status: Status;
  description: string;
  method?: string;
  path?: string;
  requestParams?: Param[];
  responseSample?: string;
  behaviorRef?: string;
  upstream?: string;
  downstream?: string;
  collaborationMode?: string;
  topic?: string;
  payloadSample?: string;
  publisher?: string;
  subscriber?: string;
  sourceSystem?: string;
  targetSystem?: string;
  mappings?: FieldMapping[];
  assetRefs: string[];
  updatedAt: string;
}

export interface LibraryAsset {
  id: string;
  name: string;
  type: AssetType;
  code: string;
  description: string;
  version: string;
  domain: string;
  tags: string[];
  updatedAt: string;
  fields?: { name: string; type: string; constraint: string }[];
  relations?: string[];
}

export interface LifecycleStep {
  id: string;
  name: string;
  status: 'done' | 'current' | 'todo';
  note: string;
  refs: { context: ContextKey; id: string }[];
}

export interface ReferenceTarget {
  targetType: 'object' | 'aggregate' | 'behavior' | 'rule' | 'collaboration';
  targetId: string;
  name: string;
  typeLabel: string;
}

export const STATUS_META: Record<
  Status,
  { label: string; dot: string; className: string }
> = {
  designed: {
    label: '已设计',
    dot: 'bg-success',
    className: 'bg-success-soft text-success border-success/20',
  },
  designing: {
    label: '设计中',
    dot: 'bg-brand',
    className: 'bg-brand-soft text-brand border-brand/20',
  },
  pending: {
    label: '待设计',
    dot: 'bg-faint',
    className: 'bg-[#F1F5F9] text-sub border-line',
  },
};

export const OBJECT_KIND_META: Record<
  ObjectKind,
  { label: string; short: string; className: string }
> = {
  aggregateRoot: {
    label: '聚合根',
    short: '聚合根',
    className: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
  },
  entity: {
    label: '实体',
    short: '实体',
    className: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  },
  valueObject: {
    label: '值对象',
    short: '值对象',
    className: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]',
  },
};

export const BEHAVIOR_TYPE_META: Record<BehaviorType, { label: string; className: string }> = {
  aggregate: { label: '聚合行为', className: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  service: { label: '领域服务', className: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]' },
  event: { label: '领域事件', className: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]' },
};

export const RULE_TYPE_META: Record<RuleType, { label: string; className: string }> = {
  business: { label: '业务规则', className: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  ruleSet: { label: '规则集', className: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]' },
  constraint: { label: '约束条件', className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
};

export const COLLAB_TYPE_META: Record<CollabType, { label: string; className: string }> = {
  api: { label: 'API', className: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  contextRelation: {
    label: '上下文关系',
    className: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  },
  eventContract: {
    label: '事件契约',
    className: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
  },
  dataMapping: { label: '数据映射', className: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]' },
};

export const ASSET_TYPE_META: Record<AssetType, { label: string; desc: string }> = {
  model: { label: '模型', desc: '可复用的领域模型与数据结构定义' },
  aggregate: { label: '聚合', desc: '跨业务复用的聚合设计资产' },
  script: { label: '脚本', desc: '领域行为中可挂载的执行脚本' },
  ruleEngine: { label: '规则引擎', desc: '可复用的规则集与决策能力' },
  api: { label: 'API', desc: '领域对外协作的接口资产' },
};

export const CONTEXT_META: Record<
  ContextKey,
  { title: string; short: string; listTitle: string; subtitle: string }
> = {
  structure: {
    title: '领域结构建模',
    short: '结构建模',
    listTitle: '领域对象清单',
    subtitle: '管理聚合、实体、值对象等领域对象的结构定义。',
  },
  behavior: {
    title: '领域行为建模',
    short: '行为建模',
    listTitle: '领域行为清单',
    subtitle: '定义聚合行为、领域服务与领域事件，明确状态变化与业务逻辑。',
  },
  rule: {
    title: '业务规则设计',
    short: '业务规则',
    listTitle: '业务规则清单',
    subtitle: '沉淀业务规则、规则集与约束条件，支持表达式与规则测试。',
  },
  collaboration: {
    title: '领域协作与治理',
    short: '协作治理',
    listTitle: '协作资产清单',
    subtitle: '维护 API、上下文关系、事件契约与数据映射等协作资产。',
  },
};

export const DATA_TYPES = ['String', 'Integer', 'Decimal', 'Boolean', 'DateTime', 'Enum', 'List', 'Object'];
