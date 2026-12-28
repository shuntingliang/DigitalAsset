import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { contextName, useApp } from '../store';
import type { Behavior, BoundedContext, BusinessRule, CollabAsset, DomainObject, TargetType } from '../types';
import { STATUS_META, uid } from '../types';
import { Button, Field, Modal, Select, StatusBadge, Tag, TextArea, TextInput, cx } from './ui';
import { kindIcon } from './icons';

export type CreateKind = 'object' | 'context' | 'aggregate' | 'behavior' | 'rule' | 'service' | 'event' | 'api' | 'flow';

const KIND_TITLE: Record<CreateKind, string> = {
  object: '新增领域模型',
  context: '新增限界上下文',
  aggregate: '新增聚合',
  behavior: '新增聚合动作',
  rule: '新增业务规则',
  service: '新增领域服务',
  event: '新增领域事件',
  api: '新增 API',
  flow: '新增业务流程',
};

interface Form {
  name: string;
  code: string;
  desc: string;
  objectType: DomainObject['objectType'];
  aggregateId: string;
  moduleId: string;
  collectionId: string;
  contextId: string;
  owner: string;
  contextType: string;
  rootObjectId: string;
  boundary: string;
  behaviorType: Behavior['type'];
  ruleMode: BusinessRule['mode'];
  method: string;
  path: string;
  status: 'draft' | 'review';
}

const initialForm = (): Form => ({
  name: '',
  code: '',
  desc: '',
  objectType: 'entity',
  aggregateId: '',
  moduleId: 'mod-order',
  collectionId: 'col-order',
  contextId: 'ctx-order',
  owner: '领域架构组',
  contextType: '支撑域',
  rootObjectId: '',
  boundary: '',
  behaviorType: 'script',
  ruleMode: 'expression',
  method: 'POST',
  path: '/api/v1/',
  status: 'draft',
});

export function NewItemModal() {
  const { state, dispatch } = useApp();
  const kind = state.createKind as CreateKind;
  const [form, setForm] = useState<Form>(initialForm());

  useEffect(() => {
    if (state.createOpen) {
      const f = initialForm();
      f.contextId = state.contexts[0]?.id ?? '';
      f.aggregateId = state.aggregates[0]?.id ?? '';
      f.moduleId = state.modules[0]?.id ?? '';
      f.collectionId = state.collections[0]?.id ?? '';
      f.rootObjectId = state.objects[0]?.id ?? '';
      setForm(f);
    }
  }, [state.createOpen, state.createKind]);

  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  const create = () => {
    if (!form.name.trim()) return;
    const base = {
      name: form.name,
      code: form.code || form.name.toUpperCase().replace(/\s+/g, '-'),
      description: form.desc,
    };
    if (kind === 'object') {
      const item: DomainObject = {
        id: uid('obj'),
        name: form.name,
        code: form.code || form.name,
        objectType: form.objectType,
        aggregateId: form.aggregateId || null,
        moduleId: form.moduleId,
        collectionId: form.collectionId,
        status: 'draft',
        description: form.desc,
        fields: [],
        version: 'v0.1.0',
        published: false,
      };
      dispatch({ type: 'add-object', item });
      dispatch({ type: 'open-detail', detail: { kind: 'object', id: item.id } });
    } else if (kind === 'context') {
      const item: BoundedContext = {
        id: uid('ctx'),
        name: form.name,
        code: form.code || 'CTX-NEW',
        type: form.contextType,
        owner: form.owner,
        status: 'draft',
        description: form.desc,
        relations: [],
      };
      dispatch({ type: 'add-context', item });
      dispatch({ type: 'open-detail', detail: { kind: 'context', id: item.id } });
    } else if (kind === 'aggregate') {
      const root = state.objects.find((o) => o.id === form.rootObjectId);
      const aggId = uid('agg');
      dispatch({
        type: 'add-aggregate',
        item: {
          id: aggId,
          name: form.name,
          code: form.code || 'AGG-NEW',
          contextId: form.contextId,
          rootObjectId: form.rootObjectId,
          memberIds: root ? [root.id] : [],
          boundary: form.boundary,
          description: form.desc,
          status: 'draft',
          version: 'v0.1.0',
          published: false,
        },
      });
      if (root) dispatch({ type: 'update-object', item: { ...root, aggregateId: aggId }, change: '纳入新建聚合' });
      dispatch({ type: 'open-detail', detail: { kind: 'aggregate', id: aggId } });
    } else if (kind === 'behavior') {
      const item: Behavior = {
        id: uid('bhv'),
        name: form.name,
        code: form.code || 'BEH-NEW',
        aggregateId: form.aggregateId || state.aggregates[0]?.id || '',
        type: form.behaviorType,
        status: 'draft',
        description: form.desc,
        inputs: [],
        outputs: [],
        scripts: [
          {
            id: uid('scr'),
            name: `${form.name}脚本`,
            language: 'TypeScript',
            code: 'export function execute(ctx) {\n  // TODO: 实现领域行为\n  return { success: true };\n}',
            versions: [],
          },
        ],
        orchestration: {
          name: `${form.name}编排`,
          version: 'v0.1.0',
          kind: 'flow',
          nodes: [
            { id: uid('node'), name: '开始', kind: 'start', order: 1 },
            { id: uid('node'), name: '结束', kind: 'end', order: 2 },
          ],
          decisions: [],
          vars: [],
          outputs: ['success'],
        },
        version: 'v0.1.0',
      };
      dispatch({ type: 'add-behavior', item });
      dispatch({ type: 'open-detail', detail: { kind: 'behavior', id: item.id } });
    } else if (kind === 'rule') {
      const item: BusinessRule = {
        id: uid('rule'),
        name: form.name,
        code: form.code || 'RULE-NEW',
        contextId: form.contextId,
        mode: form.ruleMode,
        targets: [],
        behaviorIds: [],
        priority: 100,
        priorityLevel: 'medium',
        conflictPolicy: 'reject',
        conditions: [],
        expression: '',
        engine: {
          name: `${form.name}决策表`,
          version: 'v0.1.0',
          kind: 'decision',
          nodes: [],
          decisions: [],
          vars: [],
          outputs: ['decision'],
        },
        testCases: [],
        testRecords: [],
        status: 'draft',
        version: 'v0.1.0',
        description: form.desc,
      };
      dispatch({ type: 'add-rule', item });
      dispatch({ type: 'open-detail', detail: { kind: 'rule', id: item.id } });
    } else {
      const item: CollabAsset = {
        id: uid(kind),
        kind,
        ...base,
        contextId: form.contextId,
        status: 'draft',
        version: 'v0.1.0',
        inputs: [],
        outputs: [],
        mappings: [],
        method: kind === 'api' ? form.method : undefined,
        path: kind === 'api' ? form.path : undefined,
        subscribers: kind === 'event' ? [] : undefined,
        steps: kind === 'flow' ? [] : undefined,
        triggerEventIds: kind === 'flow' ? [] : undefined,
        ruleIds: kind === 'flow' ? [] : undefined,
      };
      dispatch({ type: 'add-collab', item });
      dispatch({ type: 'open-detail', detail: { kind: 'collab', id: item.id } });
    }
    dispatch({ type: 'toast', message: `${KIND_TITLE[kind]}已创建` });
    dispatch({ type: 'close-create' });
  };

  const isCollab = kind === 'service' || kind === 'event' || kind === 'api' || kind === 'flow';

  return (
    <Modal open={state.createOpen} onClose={() => dispatch({ type: 'close-create' })} width={580}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5">
        <h3 className="text-[15px] font-semibold text-ink">{KIND_TITLE[kind]}</h3>
        <p className="mt-0.5 text-[11.5px] text-faint">创建后可在大尺寸详情弹窗中继续完善属性、关系与版本。</p>
      </div>
      <div className="grid max-h-[62vh] grid-cols-2 gap-3 overflow-auto px-5 py-4">
        <Field label="名称" required>
          <TextInput value={form.name} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Field label="编码">
          <TextInput value={form.code} onChange={(e) => patch({ code: e.target.value })} />
        </Field>

        {kind === 'object' && (
          <>
            <Field label="模型类型">
              <Select value={form.objectType} onChange={(e) => patch({ objectType: e.target.value as DomainObject['objectType'] })}>
                <option value="entity">实体</option>
                <option value="value">值对象</option>
                <option value="enum">枚举</option>
              </Select>
            </Field>
            <Field label="所属聚合">
              <Select value={form.aggregateId} onChange={(e) => patch({ aggregateId: e.target.value })}>
                <option value="">未归属</option>
                {state.aggregates.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {contextName(state, a.contextId)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="业务模块">
              <Select value={form.moduleId} onChange={(e) => patch({ moduleId: e.target.value })}>
                {state.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="业务对象集合">
              <Select value={form.collectionId} onChange={(e) => patch({ collectionId: e.target.value })}>
                {state.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}

        {kind === 'context' && (
          <>
            <Field label="上下文类型">
              <Select value={form.contextType} onChange={(e) => patch({ contextType: e.target.value })}>
                <option value="核心域">核心域</option>
                <option value="支撑域">支撑域</option>
                <option value="通用域">通用域</option>
              </Select>
            </Field>
            <Field label="归属团队">
              <TextInput value={form.owner} onChange={(e) => patch({ owner: e.target.value })} />
            </Field>
          </>
        )}

        {kind === 'aggregate' && (
          <>
            <Field label="所属上下文" required>
              <Select value={form.contextId} onChange={(e) => patch({ contextId: e.target.value })}>
                {state.contexts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="聚合根" required>
              <Select value={form.rootObjectId} onChange={(e) => patch({ rootObjectId: e.target.value })}>
                <option value="">请选择</option>
                {state.objects.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="一致性边界" className="col-span-2">
              <TextInput value={form.boundary} onChange={(e) => patch({ boundary: e.target.value })} />
            </Field>
          </>
        )}

        {kind === 'behavior' && (
          <>
            <Field label="归属聚合">
              <Select value={form.aggregateId} onChange={(e) => patch({ aggregateId: e.target.value })}>
                {state.aggregates.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="实现方式">
              <Select value={form.behaviorType} onChange={(e) => patch({ behaviorType: e.target.value as Behavior['type'] })}>
                <option value="script">脚本</option>
                <option value="orchestration">编排</option>
              </Select>
            </Field>
          </>
        )}

        {kind === 'rule' && (
          <>
            <Field label="所属上下文">
              <Select value={form.contextId} onChange={(e) => patch({ contextId: e.target.value })}>
                {state.contexts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="实现模式">
              <Select value={form.ruleMode} onChange={(e) => patch({ ruleMode: e.target.value as BusinessRule['mode'] })}>
                <option value="expression">条件表达式模式</option>
                <option value="engine">规则引擎模式</option>
              </Select>
            </Field>
          </>
        )}

        {isCollab && (
          <>
            <Field label="所属上下文" required>
              <Select value={form.contextId} onChange={(e) => patch({ contextId: e.target.value })}>
                {state.contexts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            {kind === 'api' && (
              <>
                <Field label="请求方法">
                  <Select value={form.method} onChange={(e) => patch({ method: e.target.value })}>
                    <option>GET</option>
                    <option>POST</option>
                    <option>PUT</option>
                    <option>DELETE</option>
                  </Select>
                </Field>
                <Field label="接口路径" className="col-span-2">
                  <TextInput value={form.path} onChange={(e) => patch({ path: e.target.value })} />
                </Field>
              </>
            )}
          </>
        )}

        <Field label="描述" className={cx('col-span-2', kind === 'context' && 'col-span-2')}>
          <TextArea value={form.desc} onChange={(e) => patch({ desc: e.target.value })} />
        </Field>
      </div>
      <div className="flex items-center justify-between border-t border-[#EEF2F8] px-5 py-3">
        <div className="flex items-center gap-1.5 text-[11px] text-faint">
          {isCollab ? kindIcon(kind) : null}
          创建后将自动写入变更记录
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => dispatch({ type: 'close-create' })}>
            取消
          </Button>
          <Button variant="primary" disabled={!form.name.trim()} onClick={create}>
            创建
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Global search
// ----------------------------------------------------------------------------
export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [q, setQ] = useState('');

  const results = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const match = (s: string) => !kw || s.toLowerCase().includes(kw);
    const groups: { label: string; items: { id: string; name: string; note: string; kind: 'object' | 'aggregate' | 'context' | 'behavior' | 'rule' | 'collab'; targetType?: TargetType }[] }[] = [];

    const objects = state.objects.filter((o) => match(o.name) || match(o.code)).slice(0, 4);
    if (objects.length)
      groups.push({
        label: '领域模型',
        items: objects.map((o) => ({ id: o.id, name: o.name, note: `${o.code} · ${o.fields.length} 字段`, kind: 'object' })),
      });
    const aggs = state.aggregates.filter((a) => match(a.name)).slice(0, 3);
    if (aggs.length) groups.push({ label: '聚合', items: aggs.map((a) => ({ id: a.id, name: a.name, note: `${a.memberIds.length} 成员`, kind: 'aggregate' })) });
    const ctxs = state.contexts.filter((c) => match(c.name)).slice(0, 3);
    if (ctxs.length) groups.push({ label: '限界上下文', items: ctxs.map((c) => ({ id: c.id, name: c.name, note: c.code, kind: 'context' })) });
    const behaviors = state.behaviors.filter((b) => match(b.name) || match(b.code)).slice(0, 4);
    if (behaviors.length) groups.push({ label: '聚合动作', items: behaviors.map((b) => ({ id: b.id, name: b.name, note: b.type === 'script' ? '脚本' : '编排', kind: 'behavior' })) });
    const rules = state.rules.filter((r) => match(r.name) || match(r.code)).slice(0, 4);
    if (rules.length) groups.push({ label: '业务规则', items: rules.map((r) => ({ id: r.id, name: r.name, note: r.mode === 'engine' ? '规则引擎' : '条件表达式', kind: 'rule' })) });
    const collabs = state.collabs.filter((c) => match(c.name) || match(c.code)).slice(0, 5);
    if (collabs.length) groups.push({ label: '协作资产', items: collabs.map((c) => ({ id: c.id, name: c.name, note: c.kind, kind: 'collab' })) });
    return groups;
  }, [q, state]);

  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} width={620}>
      <div className="flex items-center gap-2 border-b border-[#EEF2F8] px-4 py-3">
        <Search size={15} className="text-faint" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索模型、聚合、上下文、动作、规则、协作契约…"
          className="h-7 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-[#A6B4C8]"
        />
        <button onClick={onClose} className="rounded p-1 text-faint hover:bg-[#F4F7FC]">
          <X size={14} />
        </button>
      </div>
      <div className="max-h-[56vh] overflow-auto px-2 py-2">
        {results.map((g) => (
          <div key={g.label} className="mb-1.5">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-faint">{g.label}</p>
            {g.items.map((it) => (
              <button
                key={`${it.kind}-${it.id}`}
                onClick={() => {
                  dispatch({ type: 'open-detail', detail: { kind: it.kind, id: it.id } });
                  onClose();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#F6F8FC]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand/50" />
                <span className="text-[12.5px] font-medium text-ink">{it.name}</span>
                <span className="flex-1 truncate text-[11px] text-faint">{it.note}</span>
                <ArrowRight size={12} className="text-faint" />
              </button>
            ))}
          </div>
        ))}
        {!results.length && (
          <div className="px-3 py-8 text-center text-[12px] text-faint">
            {q ? `未找到与「${q}」匹配的资产` : '输入关键词开始搜索'}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 border-t border-[#EEF2F8] px-4 py-2 text-[10.5px] text-faint">
        <span>ESC 关闭</span>
        <span>·</span>
        <span>支持名称与编码搜索</span>
        <span className="ml-auto">SD-01 工作台</span>
      </div>
    </Modal>
  );
}
