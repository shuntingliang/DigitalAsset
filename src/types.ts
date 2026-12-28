export type Status = 'designed' | 'designing' | 'pending';
export type ContextKey = 'structure' | 'behavior' | 'rule' | 'collaboration';

export interface FieldDef {
  name: string;
  type: string;
  required?: boolean;
  desc?: string;
}

export interface Param {
  name: string;
  type: string;
  desc: string;
}

export interface StateChange {
  from: string;
  to: string;
  desc: string;
}

export interface ContextRelation {
  targetId: string;
  type: 'upstream' | 'downstream' | 'partnership';
  pattern: string;
  desc: string;
}

/**
 * 限界上下文：只描述职责边界与上下文之间的关系。
 * 其内容（对象、聚合）全部由“聚合.上下文”推导，避免多处维护造成不一致。
 */
export interface BoundedContext {
  id: string;
  name: string;
  code: string;
  subdomain: string;
  team: string;
  definition: string;
  language: string[];
  status: Status;
  relations: ContextRelation[];
  assetRefs: string[];
  updatedAt: string;
}

export type ObjectType = 'aggregateRoot' | 'entity' | 'valueObject';

/** 领域对象只归属聚合，上下文由聚合推导，不再单独保存 contextId。 */
export interface DomainObject {
  id: string;
  name: string;
  type: ObjectType;
  aggregateId: string;
  status: Status;
  desc: string;
  fields: FieldDef[];
  valueRules?: string[];
  updatedAt: string;
  assetRefs: string[];
}

export interface Aggregate {
  id: string;
  name: string;
  description: string;
  rootId: string;
  memberIds: string[];
  consistency: string;
  contextId: string;
  behaviorIds: string[];
  assetRefs: string[];
  updatedAt: string;
}

/** 行为建模中只有聚合动作：脚本 或 编排。 */
export type BehaviorType = 'script' | 'orchestration';

export type EngineKind = 'flow' | 'decision';
export type EngineNodeKind = 'start' | 'condition' | 'branch' | 'action' | 'end';

export interface EngineNode {
  id: string;
  kind: EngineNodeKind;
  title: string;
  desc: string;
  tag?: string;
  branches?: { label: string; hint: string }[];
}

export interface EngineDecisionRow {
  id: string;
  when: string;
  then: string;
  priority: number;
}

/**
 * 统一的规则引擎设计：
 * - 聚合动作的“编排”使用 kind=flow（流程编排）
 * - 业务规则的“复杂模式”使用 kind=decision（决策表）
 * 二者共用同一个设计器与数据结构，保证行为与规则口径一致。
 */
export interface EngineDesign {
  name: string;
  version: string;
  kind: EngineKind;
  nodes?: EngineNode[];
  decisions?: EngineDecisionRow[];
  vars: { name: string; type: string; desc: string }[];
  outputs: string[];
}

export interface Behavior {
  id: string;
  name: string;
  type: BehaviorType;
  aggregateId: string;
  trigger: string;
  inputs: Param[];
  outputs: Param[];
  stateChanges: StateChange[];
  logic: string;
  script?: string;
  orchestration?: EngineDesign;
  status: Status;
  updatedAt: string;
  assetRefs: string[];
}

export type RuleType = 'validation' | 'calculation' | 'constraint' | 'permission';
export type RuleMode = 'simple' | 'complex';

export interface RuleCondition {
  field: string;
  op: string;
  value: string;
}

export interface TestCase {
  name: string;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
}

export interface RuleTestRecord {
  time: string;
  name: string;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
}

export interface BusinessRule {
  id: string;
  name: string;
  type: RuleType;
  mode: RuleMode;
  target: string;
  status: Status;
  desc: string;
  conditions: RuleCondition[];
  expression: string;
  cases: TestCase[];
  engine?: EngineDesign;
  testRecords: RuleTestRecord[];
  updatedAt: string;
  assetRefs: string[];
}

export type CollabType = 'api' | 'event' | 'contextMap';

export interface DataMapping {
  externalSystem: string;
  externalField: string;
  externalAlias: string;
  internalField: string;
  type: string;
  direction: 'in' | 'out';
  required: boolean;
  transform: string;
}

export interface CollabAsset {
  id: string;
  name: string;
  type: CollabType;
  contextId: string;
  peerContextId: string;
  target: string;
  status: Status;
  desc: string;
  method?: string;
  path?: string;
  eventName?: string;
  protocol?: string;
  fields: FieldDef[];
  mappings: DataMapping[];
  contextRelations: ContextRelation[];
  updatedAt: string;
  assetRefs: string[];
}

export type AssetType = 'model' | 'aggregate' | 'script' | 'ruleEngine' | 'api';

export interface LibraryAsset {
  id: string;
  name: string;
  type: AssetType;
  version: string;
  desc: string;
  owner: string;
  usageCount: number;
  fields?: FieldDef[];
  updatedAt: string;
}

export interface LifecycleStep {
  id: string;
  name: string;
  desc: string;
  status: 'done' | 'current' | 'todo';
  note: string;
}

export interface Notification {
  id: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

export const STATUS_META: Record<Status, { label: string; dot: string; className: string }> = {
  designed: { label: '已设计', dot: 'bg-success', className: 'text-success bg-success-soft border-success/20' },
  designing: { label: '设计中', dot: 'bg-brand', className: 'text-brand bg-brand-soft border-brand/20' },
  pending: { label: '待设计', dot: 'bg-[#CBD5E1]', className: 'text-sub bg-[#F8FAFC] border-line' },
};

export const CONTEXT_META: Record<ContextKey, { title: string; short: string; desc: string }> = {
  structure: { title: '领域结构建模', short: '结构', desc: '限界上下文、聚合与领域对象的结构设计' },
  behavior: { title: '领域行为建模', short: '行为', desc: '以聚合为单位的脚本动作与编排动作设计' },
  rule: { title: '业务规则设计', short: '规则', desc: '简单规则与规则引擎编排式复杂规则' },
  collaboration: { title: '领域协作与治理', short: '协作', desc: '上下文之间的 API、事件与上下文映射' },
};

export const OBJECT_TYPE_META: Record<ObjectType, { label: string; className: string }> = {
  aggregateRoot: { label: '聚合根', className: 'border-brand/25 bg-brand-soft text-brand' },
  entity: { label: '实体', className: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]' },
  valueObject: { label: '值对象', className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]' },
};

export const BEHAVIOR_TYPE_META: Record<BehaviorType, { label: string; className: string; desc: string }> = {
  script: {
    label: '脚本',
    className: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA]',
    desc: '聚合内确定性脚本，直接操作聚合状态',
  },
  orchestration: {
    label: '编排',
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    desc: '由规则引擎编排动作、条件与分支，驱动聚合完成动作',
  },
};

export const RULE_TYPE_META: Record<RuleType, { label: string; className: string }> = {
  validation: { label: '校验规则', className: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' },
  calculation: { label: '计算规则', className: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]' },
  constraint: { label: '约束规则', className: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]' },
  permission: { label: '权限规则', className: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' },
};

export const RULE_MODE_META: Record<RuleMode, { label: string; desc: string }> = {
  simple: { label: '简单模式', desc: '条件组 + 规则表达式 + 测试用例' },
  complex: { label: '复杂模式', desc: '规则引擎设计器 + 测试记录' },
};

export const COLLAB_TYPE_META: Record<CollabType, { label: string; className: string; desc: string }> = {
  api: { label: 'API 协作', className: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]', desc: '同步接口契约' },
  event: { label: '事件协作', className: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]', desc: '领域事件契约' },
  contextMap: {
    label: '上下文映射',
    className: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    desc: '上下文之间的协作关系',
  },
};

export const ASSET_TYPE_META: Record<AssetType, { label: string; desc: string }> = {
  model: { label: '领域模型', desc: '可复用的领域对象与字段定义' },
  aggregate: { label: '聚合模板', desc: '可复用的聚合边界与一致性规则' },
  script: { label: '脚本片段', desc: '可复用的聚合动作脚本' },
  ruleEngine: { label: '规则引擎规则集', desc: '可复用的决策表与规则编排' },
  api: { label: 'API 契约', desc: '可复用的接口契约与数据映射' },
};

export const DATA_TYPES = ['String', 'Integer', 'Decimal', 'Boolean', 'DateTime', 'Money', 'Enum', 'List<OrderItem>'];

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
