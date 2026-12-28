import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clipboard,
  Copy,
  GitBranch,
  Play,
  Plus,
  Trash2,
  Variable,
} from 'lucide-react';
import type {
  BoundedContext,
  ContextRelation,
  DataMapping,
  Orchestration,
  RuleCondition,
  RuleEngineDesign,
  RuleTestRecord,
} from '../types';
import { Button, IconButton, Tag, cx } from './ui';
import { nodeIcon } from './icons';

const KEYWORDS = new Set([
  'def',
  'assert',
  'return',
  'if',
  'else',
  'each',
  'new',
  'true',
  'false',
  'null',
  'in',
  'it',
]);

function highlight(line: string) {
  const commentIndex = line.indexOf('//');
  const body = commentIndex >= 0 ? line.slice(0, commentIndex) : line;
  const comment = commentIndex >= 0 ? line.slice(commentIndex) : '';

  const tokens = body.split(/("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|[A-Za-z_][A-Za-z0-9_]*)/g);

  return (
    <>
      {tokens.map((token, index) => {
        if (!token) return null;
        if (/^["']/.test(token)) {
          return (
            <span key={index} className="text-[#86EFAC]">
              {token}
            </span>
          );
        }
        if (/^\d/.test(token)) {
          return (
            <span key={index} className="text-[#FCA5A5]">
              {token}
            </span>
          );
        }
        if (KEYWORDS.has(token)) {
          return (
            <span key={index} className="text-[#93C5FD]">
              {token}
            </span>
          );
        }
        if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
          return (
            <span key={index} className="text-[#FDE68A]">
              {token}
            </span>
          );
        }
        return <span key={index}>{token}</span>;
      })}
      {comment && <span className="text-[#64748B]">{comment}</span>}
    </>
  );
}

export function ScriptPanel({ script, name }: { script: string; name: string }) {
  const [output, setOutput] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const lines = useMemo(() => script.split('\n'), [script]);

  return (
    <div className="overflow-hidden rounded-lg border border-[#1E293B] bg-[#0B1220]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex items-center gap-2 text-[11.5px] text-[#CBD5E1]">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1D4ED8]/30 text-[#93C5FD]">
            <GitBranch size={12} />
          </span>
          <span className="font-medium text-white">{name}.groovy</span>
          <Tag className="!border-white/15 !bg-white/5 !text-[#94A3B8]">Groovy 脚本</Tag>
          <Tag className="!border-white/15 !bg-white/5 !text-[#94A3B8]">聚合动作</Tag>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1200);
            }}
            className="inline-flex items-center gap-1 rounded border border-white/15 px-1.5 py-1 text-[10.5px] text-[#CBD5E1] hover:bg-white/10"
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? '已复制' : '复制'}
          </button>
          <button
            onClick={() => setOutput(`脚本执行成功 · ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`)}
            className="inline-flex items-center gap-1 rounded border border-[#3B82F6]/40 bg-[#1D4ED8]/30 px-1.5 py-1 text-[10.5px] text-[#BFDBFE] hover:bg-[#1D4ED8]/50"
          >
            <Play size={11} /> 运行脚本
          </button>
        </div>
      </div>
      <div className="max-h-[360px] overflow-auto py-2 font-mono text-[11.5px] leading-[1.75]">
        <div className="min-w-max">
          {lines.map((line, index) => (
            <div key={index} className="code-line flex px-3">
              <span className="w-7 shrink-0 select-none pr-3 text-right text-[#475569]">{index + 1}</span>
              <span className="whitespace-pre text-[#E2E8F0]">{highlight(line) || ' '}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10 bg-[#070D18] px-3 py-2 font-mono text-[10.5px] text-[#64748B]">
        {output ? <span className="text-[#4ADE80]">{output}</span> : '沙箱执行 · 入参校验通过 · 未执行'}
      </div>
    </div>
  );
}

export function OrchestrationPanel({ orchestration }: { orchestration: Orchestration }) {
  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_252px]">
      <div className="rounded-lg border border-line bg-[#FBFCFE]">
        <div className="flex items-center justify-between border-b border-line-soft px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-warning-soft text-warning">
              <GitBranch size={13} />
            </span>
            <span className="text-[12px] font-semibold text-ink">动作编排画布</span>
            <Tag>{orchestration.engine}</Tag>
            <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{orchestration.version}</Tag>
          </div>
          <span className="text-[10.5px] text-faint">{orchestration.nodes.length} 个节点</span>
        </div>
        <div className="px-4 py-3">
          {orchestration.nodes.map((node, index) => (
            <div key={node.id}>
              <div className="flex items-start gap-2.5">
                <div className="flex flex-col items-center">
                  <span
                    className={cx(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                      node.kind === 'start' && 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
                      node.kind === 'condition' && 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
                      node.kind === 'branch' && 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]',
                      node.kind === 'action' && 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
                      node.kind === 'end' && 'border-line bg-[#F8FAFC] text-sub',
                    )}
                  >
                    {nodeIcon(node.kind)}
                  </span>
                  {index < orchestration.nodes.length - 1 && (
                    <span className="my-1 h-5 w-px bg-[#CBD5E1]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] font-medium text-ink">{node.title}</span>
                    {node.tag && <Tag>{node.tag}</Tag>}
                    <span className="font-mono text-[10px] text-faint">{node.id}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-sub">{node.desc}</p>
                </div>
              </div>
              {node.kind === 'branch' && (
                <div className="ml-[11px] mb-1 flex items-center gap-2 border-l border-dashed border-[#C4B5FD] pl-4 text-[10.5px] text-[#7C3AED]">
                  <span>是 → 后续动作</span>
                  <span className="text-[#CBD5E1]">|</span>
                  <span>否 → 跳过并记录原因</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-line bg-white">
          <div className="flex items-center gap-1.5 border-b border-line-soft px-3 py-2 text-[12px] font-semibold text-ink">
            <Variable size={13} className="text-sub" /> 编排变量
          </div>
          <div className="px-3 py-2">
            {orchestration.vars.length === 0 ? (
              <p className="py-2 text-[11px] text-faint">暂未定义编排变量</p>
            ) : (
              orchestration.vars.map((v) => (
                <div key={v.name} className="flex items-start justify-between gap-2 border-b border-line-soft py-1.5 last:border-0">
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[11px] text-ink">{v.name}</div>
                    <div className="text-[10.5px] text-faint">{v.desc}</div>
                  </div>
                  <Tag className="!bg-[#F8FAFC] font-mono">{v.type}</Tag>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-white">
          <div className="border-b border-line-soft px-3 py-2 text-[12px] font-semibold text-ink">编排设置</div>
          <div className="space-y-1.5 px-3 py-2.5 text-[11px] text-sub">
            <div className="flex justify-between">
              <span>执行模式</span>
              <span className="text-ink">同步（超时 3s）</span>
            </div>
            <div className="flex justify-between">
              <span>失败策略</span>
              <span className="text-ink">整体回滚</span>
            </div>
            <div className="flex justify-between">
              <span>幂等键</span>
              <span className="font-mono text-ink">orderDraft.requestId</span>
            </div>
            <div className="flex justify-between">
              <span>事件发布</span>
              <span className="text-ink">事务后发布</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConditionTable({ conditions }: { conditions: RuleCondition[] }) {
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
            <th className="px-2.5 py-1.5 font-medium">字段</th>
            <th className="px-2.5 py-1.5 font-medium">操作符</th>
            <th className="px-2.5 py-1.5 font-medium">值</th>
          </tr>
        </thead>
        <tbody>
          {conditions.map((condition, index) => (
            <tr key={index} className="border-t border-line-soft">
              <td className="px-2.5 py-1.5 font-mono text-ink">{condition.field}</td>
              <td className="px-2.5 py-1.5 text-sub">{condition.op}</td>
              <td className="px-2.5 py-1.5 font-mono text-ink">{condition.value}</td>
            </tr>
          ))}
          {conditions.length === 0 && (
            <tr>
              <td colSpan={3} className="px-2.5 py-3 text-center text-[11px] text-faint">
                暂无简单条件，请使用复杂模式规则引擎
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function RuleEnginePanel({ engine }: { engine: RuleEngineDesign }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] text-[#4338CA]">
            <GitBranch size={13} />
          </span>
          <span className="text-[12px] font-semibold text-ink">规则引擎编排</span>
          <Tag className="font-mono !text-ink">{engine.ruleset}</Tag>
          <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{engine.version}</Tag>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag>命中即停</Tag>
          <Tag>优先级升序</Tag>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-line">
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
              <th className="w-12 px-2.5 py-1.5 font-medium">优先级</th>
              <th className="px-2.5 py-1.5 font-medium">条件（When）</th>
              <th className="px-2.5 py-1.5 font-medium">结果（Then）</th>
            </tr>
          </thead>
          <tbody>
            {engine.decisionRows.map((row) => (
              <tr key={row.id} className="border-t border-line-soft align-top">
                <td className="px-2.5 py-1.5">
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-[#EEF2FF] px-1 font-mono text-[10px] text-[#4338CA]">
                    {row.priority}
                  </span>
                </td>
                <td className="px-2.5 py-1.5 leading-relaxed text-ink">{row.when}</td>
                <td className="px-2.5 py-1.5 leading-relaxed text-sub">{row.then}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] text-faint">输出</span>
        {engine.outputs.map((output) => (
          <Tag key={output} className="!border-[#A7F3D0] !bg-[#ECFDF5] !text-[#047857]">
            {output}
          </Tag>
        ))}
      </div>
    </div>
  );
}

export function TestRecordTable({ records }: { records: RuleTestRecord[] }) {
  if (records.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11px] text-faint">
        暂无测试记录，点击“运行全部用例”生成测试记录
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
            <th className="px-2.5 py-1.5 font-medium">执行时间</th>
            <th className="px-2.5 py-1.5 font-medium">用例</th>
            <th className="px-2.5 py-1.5 font-medium">输入</th>
            <th className="px-2.5 py-1.5 font-medium">期望</th>
            <th className="px-2.5 py-1.5 font-medium">实际</th>
            <th className="px-2.5 py-1.5 font-medium">结果</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record, index) => (
            <tr key={index} className="border-t border-line-soft">
              <td className="whitespace-nowrap px-2.5 py-1.5 font-mono text-[10.5px] text-faint">{record.time}</td>
              <td className="px-2.5 py-1.5 text-ink">{record.name}</td>
              <td className="px-2.5 py-1.5 text-sub">{record.input}</td>
              <td className="px-2.5 py-1.5 text-sub">{record.expected}</td>
              <td className="px-2.5 py-1.5 text-sub">{record.actual}</td>
              <td className="px-2.5 py-1.5">
                <span
                  className={cx(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-px text-[10px]',
                    record.passed
                      ? 'border-success/20 bg-success-soft text-success'
                      : 'border-danger/20 bg-danger-soft text-danger',
                  )}
                >
                  {record.passed ? <Check size={10} /> : <CircleAlert size={10} />}
                  {record.passed ? '通过' : '失败'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DataMappingTable({
  mappings,
  onChange,
}: {
  mappings: DataMapping[];
  onChange: (mappings: DataMapping[]) => void;
}) {
  const update = (index: number, patch: Partial<DataMapping>) => {
    onChange(mappings.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
            <th className="px-2 py-1.5 font-medium">外部字段</th>
            <th className="px-2 py-1.5 font-medium">外部别名</th>
            <th className="px-2 py-1.5 font-medium">内部字段</th>
            <th className="px-2 py-1.5 font-medium">类型</th>
            <th className="w-12 px-2 py-1.5 font-medium">必填</th>
            <th className="px-2 py-1.5 font-medium">转换规则</th>
            <th className="w-9 px-1 py-1.5" />
          </tr>
        </thead>
        <tbody>
          {mappings.map((row, index) => (
            <tr key={index} className="border-t border-line-soft">
              <td className="px-1.5 py-1">
                <input
                  value={row.externalField}
                  onChange={(e) => update(index, { externalField: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[11px] text-ink outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={row.externalAlias}
                  onChange={(e) => update(index, { externalAlias: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] text-ink outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={row.internalField}
                  onChange={(e) => update(index, { internalField: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[11px] text-ink outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={row.type}
                  onChange={(e) => update(index, { type: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[11px] text-sub outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1 text-center">
                <button
                  onClick={() => update(index, { required: !row.required })}
                  className={cx(
                    'rounded border px-1.5 py-px text-[10px]',
                    row.required
                      ? 'border-brand/20 bg-brand-soft text-brand'
                      : 'border-line bg-[#F8FAFC] text-faint',
                  )}
                >
                  {row.required ? '是' : '否'}
                </button>
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={row.transform}
                  onChange={(e) => update(index, { transform: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] text-sub outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1 py-1">
                <button
                  onClick={() => onChange(mappings.filter((_, i) => i !== index))}
                  className="flex h-6 w-6 items-center justify-center rounded text-faint hover:bg-danger-soft hover:text-danger"
                  aria-label="删除映射"
                >
                  <Trash2 size={12} />
                </button>
              </td>
            </tr>
          ))}
          {mappings.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-4 text-center text-[11px] text-faint">
                暂无数据映射，点击下方按钮定义外部交互别名
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <button
        onClick={() =>
          onChange([
            ...mappings,
            {
              externalField: '',
              externalAlias: '',
              internalField: '',
              type: 'String',
              required: false,
              transform: '直接映射',
            },
          ])
        }
        className="flex w-full items-center justify-center gap-1 border-t border-line-soft bg-[#FCFDFE] py-1.5 text-[11px] text-brand hover:bg-brand-soft/60"
      >
        <Plus size={12} /> 新增映射
      </button>
    </div>
  );
}

export function ContextRelationList({
  relations,
  contexts,
  currentId,
  onJump,
}: {
  relations: ContextRelation[];
  contexts: BoundedContext[];
  currentId: string;
  onJump: (contextId: string) => void;
}) {
  const current = contexts.find((c) => c.id === currentId);
  if (relations.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11px] text-faint">
        暂未定义上下文之间的关系
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {relations.map((relation) => {
        const target = contexts.find((c) => c.id === relation.targetId);
        const label =
          relation.type === 'upstream' ? '本上下文为上游' : relation.type === 'downstream' ? '本上下文为下游' : '合作关系';
        return (
          <div key={relation.targetId + relation.pattern} className="rounded-lg border border-line bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-brand/20 bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand">
                {current?.name ?? '当前上下文'}
              </span>
              <ArrowRight size={12} className="text-faint" />
              <button
                onClick={() => onJump(relation.targetId)}
                className="rounded border border-line bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] text-ink hover:border-brand/30 hover:text-brand"
              >
                {target?.name ?? relation.targetId}
              </button>
              <Tag>{label}</Tag>
              <Tag className="!border-[#DDD6FE] !bg-[#F5F3FF] !text-[#6D28D9]">{relation.pattern}</Tag>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-sub">{relation.desc}</p>
          </div>
        );
      })}
      <p className="text-[10.5px] text-faint">
        关联关系描述的是限界上下文之间的协作边界，不落到聚合或对象层级。
      </p>
    </div>
  );
}

export function RelationMap({
  centerName,
  relations,
  contexts,
  onJump,
}: {
  centerName: string;
  relations: ContextRelation[];
  contexts: BoundedContext[];
  onJump: (contextId: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-lg border border-line bg-[#FBFCFE] p-4">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="#94A3B8" />
            </marker>
          </defs>
          {relations.map((_, index) => {
            const y = 64 + index * 76;
            return <line key={index} x1="232" y1="52" x2="384" y2={y} stroke="#CBD5E1" strokeDasharray="4 3" />;
          })}
        </svg>
        <div className="relative flex items-start gap-10">
          <div className="w-[176px] shrink-0 rounded-lg border border-brand/25 bg-white p-3 shadow-card">
            <div className="text-[10.5px] text-faint">当前上下文</div>
            <div className="mt-1 text-[12.5px] font-semibold text-ink">{centerName}</div>
            <div className="mt-1 inline-flex items-center gap-1 rounded border border-brand/20 bg-brand-soft px-1.5 py-px text-[10px] text-brand">
              <Clipboard size={10} /> 设计范围
            </div>
          </div>
          <div className="flex-1 space-y-3">
            {relations.map((relation, index) => {
              const target = contexts.find((c) => c.id === relation.targetId);
              return (
                <div key={index} className="flex items-center gap-2">
                  <span className="w-[74px] shrink-0 text-right text-[10px] text-faint">
                    {relation.type === 'upstream' ? '上游发布' : relation.type === 'downstream' ? '下游消费' : '合作'}
                  </span>
                  <button
                    onClick={() => onJump(relation.targetId)}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-white p-2.5 text-left transition-colors hover:border-brand/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-medium text-ink">{target?.name ?? relation.targetId}</span>
                      <Tag className="!text-[9.5px]">{relation.pattern}</Tag>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-sub">{relation.desc}</p>
                  </button>
                </div>
              );
            })}
            {relations.length === 0 && (
              <div className="rounded-lg border border-dashed border-line bg-white px-3 py-5 text-center text-[11px] text-faint">
                暂无上下文关联
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
