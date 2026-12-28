export type Status = 'draft' | 'review' | 'published' | 'deprecated';
export type PublishState = 'draft' | 'published';
export type TargetType =
  | 'context'
  | 'aggregate'
  | 'object'
  | 'model'
  | 'behavior'
  | 'rule'
  | 'service'
  | 'event'
  | 'api'
  | 'flow';

export type FieldType = 'string' | 'number' | 'decimal' | 'boolean' | 'date' | 'datetime' | 'enum' | 'json' | 'ref';

export interface FieldDef {
  id: string;
  name: string;
  label?: string;
  type: FieldType;
  required: boolean;
  length?: number;
  format?: string;
  enumValues?: string[];
  unique?: boolean;
  defaultValue?: string;
  description?: string;
}

export interface Param {
  id: string;
  name: string;
  type: FieldType;
  required: boolean;
  description?: string;
}

export interface ModelRelation {
  id: string;
  name: string;
  code: string;
  sourceObjectId: string;
  targetObjectId: string;
  relationType: 'association' | 'composition' | 'aggregation' | 'reference';
  cardinality: 'one-to-one' | 'one-to-many' | 'many-to-many';
  sourceField: string;
  targetField: string;
  description?: string;
  status: Status;
}

export interface StateTransition {
  id: string;
  name: string;
  code: string;
  aggregateId: string;
  fromState: string;
  toState: string;
  behaviorIds: string[];
  description?: string;
  status: Status;
}

export interface ContextRelation {
  id: string;
  contextId: string;
  peerContextId: string;
  type: 'upstream-downstream' | 'partnership' | 'shared-kernel';
  description?: string;
}

export interface BoundedContext {
  id: string;
  name: string;
  code: string;
  type: string;
  owner: string;
  status: Status;
  description: string;
  relations: ContextRelation[];
}

export interface ModuleDef {
  id: string;
  name: string;
}

export interface CollectionDef {
  id: string;
  name: string;
}

export interface DomainObject {
  id: string;
  name: string;
  code: string;
  objectType: 'entity' | 'value' | 'enum';
  aggregateId: string | null;
  moduleId: string;
  collectionId: string;
  status: Status;
  description: string;
  fields: FieldDef[];
  version: string;
  published: boolean;
}

export interface Aggregate {
  id: string;
  name: string;
  code: string;
  contextId: string;
  rootObjectId: string;
  memberIds: string[];
  boundary: string;
  description: string;
  status: Status;
  version: string;
  published: boolean;
}

export interface ScriptVersion {
  id: string;
  version: string;
  savedAt: string;
  note: string;
  code: string;
}

export interface ScriptDoc {
  id: string;
  name: string;
  language: string;
  code: string;
  versions: ScriptVersion[];
}

export type FlowNodeKind = 'start' | 'call' | 'script' | 'decision' | 'end';

export interface FlowNode {
  id: string;
  name: string;
  kind: FlowNodeKind;
  targetId?: string;
  condition?: string;
  order: number;
  note?: string;
}

export interface DecisionRow {
  id: string;
  condition: string;
  result: string;
  priority: number;
}

export interface EngineVar {
  id: string;
  name: string;
  value: string;
}

export interface EngineDesign {
  name: string;
  version: string;
  kind: 'flow' | 'decision';
  nodes: FlowNode[];
  decisions: DecisionRow[];
  vars: EngineVar[];
  outputs: string[];
}

export interface Behavior {
  id: string;
  name: string;
  code: string;
  aggregateId: string;
  type: 'script' | 'orchestration';
  status: PublishState;
  description: string;
  inputs: Param[];
  outputs: Param[];
  scripts: ScriptDoc[];
  orchestration: EngineDesign;
  version: string;
}

export interface RuleCondition {
  id: string;
  field: string;
  operator: string;
  value: string;
  logic: 'AND' | 'OR';
}

export interface RuleTestCase {
  id: string;
  name: string;
  inputs: { name: string; value: string }[];
  expected: string;
  actual?: string;
  result: 'pending' | 'pass' | 'fail';
  note?: string;
}

export interface TestRecord {
  id: string;
  at: string;
  caseName: string;
  result: 'pass' | 'fail';
  detail: string;
}

export interface BusinessRule {
  id: string;
  name: string;
  code: string;
  contextId: string;
  mode: 'expression' | 'engine';
  targets: string[];
  behaviorIds: string[];
  priority: number;
  priorityLevel: 'high' | 'medium' | 'low';
  conflictPolicy: 'reject' | 'override' | 'best' | 'manual';
  conditions: RuleCondition[];
  expression: string;
  engine: EngineDesign;
  testCases: RuleTestCase[];
  testRecords: TestRecord[];
  status: PublishState;
  version: string;
  description: string;
}

export type CollabKind = 'service' | 'event' | 'api' | 'flow';

export interface DataMapping {
  id: string;
  externalSystem: string;
  externalField: string;
  externalAlias: string;
  binding: 'input' | 'output' | 'model';
  internalField: string;
  type: FieldType;
  direction: 'in' | 'out';
  required: boolean;
  transform?: string;
}

export interface Subscriber {
  contextId: string;
  name: string;
  note?: string;
}

export interface FlowStep {
  id: string;
  name: string;
  order: number;
  kind: 'service' | 'api' | 'event' | 'rule' | 'manual' | 'branch';
  refId?: string;
  contextId?: string;
  condition?: string;
  onError?: 'abort' | 'retry' | 'compensate';
  note?: string;
}

export interface CollabAsset {
  id: string;
  kind: CollabKind;
  name: string;
  code: string;
  contextId: string;
  description: string;
  status: PublishState;
  version: string;
  inputs: Param[];
  outputs: Param[];
  mappings: DataMapping[];
  method?: string;
  path?: string;
  subscribers?: Subscriber[];
  steps?: FlowStep[];
  triggerEventIds?: string[];
  ruleIds?: string[];
}

export interface DiffItem {
  field: string;
  before: string;
  after: string;
}

export interface VersionRecord {
  id: string;
  targetType: TargetType;
  targetId: string;
  targetName: string;
  version: string;
  note: string;
  createdAt: string;
  author: string;
  diff: DiffItem[];
  snapshot: string;
}

export interface ChangeRecord {
  id: string;
  targetType: TargetType;
  targetId: string;
  targetName: string;
  action: string;
  detail: string;
  at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  at: string;
  read: boolean;
  tone: 'info' | 'success' | 'warning';
}

export interface ImpactGroup {
  label: string;
  items: { id: string; name: string; note: string }[];
}

export const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

export const STATUS_META: Record<Status, { label: string; tone: 'neutral' | 'brand' | 'success' | 'warning' }> = {
  draft: { label: '草稿', tone: 'neutral' },
  review: { label: '评审中', tone: 'warning' },
  published: { label: '已发布', tone: 'success' },
  deprecated: { label: '已废弃', tone: 'neutral' },
};

export const PUBLISH_META: Record<PublishState, { label: string; tone: 'neutral' | 'success' }> = {
  draft: { label: '草稿', tone: 'neutral' },
  published: { label: '已发布', tone: 'success' },
};

export const FIELD_TYPE_META: Record<FieldType, string> = {
  string: '字符串',
  number: '整数',
  decimal: '小数',
  boolean: '布尔',
  date: '日期',
  datetime: '日期时间',
  enum: '枚举',
  json: 'JSON',
  ref: '引用',
};

export const CARDINALITY_META: Record<ModelRelation['cardinality'], string> = {
  'one-to-one': '一对一',
  'one-to-many': '一对多',
  'many-to-many': '多对多',
};

export const RELATION_TYPE_META: Record<ModelRelation['relationType'], string> = {
  association: '关联',
  composition: '组合',
  aggregation: '聚合',
  reference: '引用',
};

export const CONFLICT_META: Record<BusinessRule['conflictPolicy'], string> = {
  reject: '拒绝并阻断',
  override: '后规则覆盖',
  best: '取最优结果',
  manual: '转人工裁定',
};

export const VALUE_OBJECT_TYPES = new Set(['value', 'enum']);
