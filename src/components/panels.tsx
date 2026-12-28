import { useState } from 'react';
import { ArrowRight, Check, CircleAlert, Copy, GitBranch, Play, Plus, Settings2, Trash2, Variable } from 'lucide-react';
import type { DataMapping, EngineDecisionRow, EngineDesign, RuleCondition, RuleTestRecord } from '../types';
import { Button, Tag, cx } from './ui';
import { nodeIcon } from './icons';

const KEYWORDS = new Set(['def', 'assert', 'return', 'if', 'else', 'each', 'new', 'true', 'false', 'null', 'in', 'it']);

function highlight(line: string) {
  const index = line.indexOf('//');
  const body = index >= 0 ? line.slice(0, index) : line;
  const comment = index >= 0 ? line.slice(index) : '';
  return (
    <>
      {body.split(/("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|[A-Za-z_][A-Za-z0-9_]*)/g).map((token, i) => {
        if (!token) return null;
        if (/^["']/.test(token))
          return (
            <span key={i} className="text-[#86EFAC]">
              {token}
            </span>
          );
        if (/^\d/.test(token))
          return (
            <span key={i} className="text-[#FCA5A5]">
              {token}
            </span>
          );
        if (KEYWORDS.has(token))
          return (
            <span key={i} className="text-[#93C5FD]">
              {token}
            </span>
          );
        if (/^[A-Z][A-Za-z0-9_]*$/.test(token))
          return (
            <span key={i} className="text-[#FDE68A]">
              {token}
            </span>
          );
        return <span key={i}>{token}</span>;
      })}
      {comment && <span className="text-[#64748B]">{comment}</span>}
    </>
  );
}

export function ScriptPanel({
  script,
  name,
  onSave,
}: {
  script: string;
  name: string;
  onSave?: (code: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(script);
  const [output, setOutput] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const lines = script.split('\n');

  return (
    <div className="overflow-hidden rounded-lg border border-[#1E293B] bg-[#0B1220]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex items-center gap-2 text-[11.5px] text-[#CBD5E1]">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1D4ED8]/30 text-[#93C5FD]">
            <GitBranch size={12} />
          </span>
          <span className="font-medium text-white">{name}.groovy</span>
          <Tag className="!border-white/15 !bg-white/5 !text-[#94A3B8]">聚合脚本</Tag>
        </div>
        <div className="flex items-center gap-1.5">
          {onSave &&
            (editing ? (
              <>
                <button
                  onClick={() => {
                    onSave(draft);
                    setEditing(false);
                  }}
                  className="rounded border border-[#3B82F6]/40 bg-[#1D4ED8]/40 px-2 py-1 text-[10.5px] text-white hover:bg-[#1D4ED8]/60"
                >
                  保存脚本
                </button>
                <button
                  onClick={() => {
                    setDraft(script);
                    setEditing(false);
                  }}
                  className="rounded border border-white/15 px-2 py-1 text-[10.5px] text-[#CBD5E1] hover:bg-white/10"
                >
                  取消
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="rounded border border-white/15 px-2 py-1 text-[10.5px] text-[#CBD5E1] hover:bg-white/10"
              >
                编辑脚本
              </button>
            ))}
          <button
            onClick={() => {
              navigator.clipboard?.writeText(script);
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
      {editing ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          spellCheck={false}
          className="h-[300px] w-full resize-none bg-[#0B1220] px-3 py-2 font-mono text-[11.5px] leading-[1.75] text-[#E2E8F0] outline-none"
        />
      ) : (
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
      )}
      <div className="border-t border-white/10 bg-[#070D18] px-3 py-2 font-mono text-[10.5px] text-[#64748B]">
        {output ? <span className="text-[#4ADE80]">{output}</span> : '沙箱执行 · 入参校验通过 · 未执行'}
      </div>
    </div>
  );
}

export function EngineDesigner({
  design,
  editable,
  onChange,
}: {
  design: EngineDesign;
  editable?: boolean;
  onChange?: (design: EngineDesign) => void;
}) {
  const updateDecision = (index: number, patch: Partial<EngineDecisionRow>) => {
    if (!onChange) return;
    onChange({
      ...design,
      decisions: (design.decisions ?? []).map((row, i) => (i === index ? { ...row, ...patch } : row)),
    });
  };

  const addDecision = () => {
    if (!onChange) return;
    onChange({
      ...design,
      decisions: [...(design.decisions ?? []), { id: `row-${Date.now()}`, when: '待补充条件', then: '待补充动作', priority: (design.decisions?.length ?? 0) + 1 }],
    });
  };

  const addNode = () => {
    if (!onChange) return;
    onChange({
      ...design,
      nodes: [...(design.nodes ?? []), { id: `n-${Date.now()}`, kind: 'action', title: '新动作节点', desc: '待补充节点说明', tag: '动作' }],
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-[#FBFCFE] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] text-[#4338CA]">
            <GitBranch size={13} />
          </span>
          <span className="text-[12px] font-semibold text-ink">规则引擎设计器</span>
          <Tag className="font-mono !text-ink">{design.name}</Tag>
          <Tag className="!border-brand/20 !bg-brand-soft !text-brand">{design.version}</Tag>
          <Tag>{design.kind === 'flow' ? '流程编排' : '决策表'}</Tag>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag>命中即停</Tag>
          {editable && (
            <Button size="xs" variant="soft" onClick={design.kind === 'flow' ? addNode : addDecision}>
              <Plus size={11} /> {design.kind === 'flow' ? '新增节点' : '新增规则行'}
            </Button>
          )}
        </div>
      </div>

      {design.kind === 'flow' ? (
        <div className="grid grid-cols-1 gap-0 xl:grid-cols-[minmax(0,1fr)_240px]">
          <div className="px-4 py-3">
            {(design.nodes ?? []).map((node, index) => (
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
                    {index < (design.nodes?.length ?? 0) - 1 && <span className="my-1 h-5 w-px bg-[#CBD5E1]" />}
                  </div>
                  <div className="min-w-0 flex-1 pb-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-medium text-ink">{node.title}</span>
                      {node.tag && <Tag>{node.tag}</Tag>}
                      <span className="font-mono text-[10px] text-faint">{node.id}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-sub">{node.desc}</p>
                    {node.branches && (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {node.branches.map((branch) => (
                          <span
                            key={branch.label}
                            className="inline-flex items-center gap-1 rounded border border-dashed border-[#C4B5FD] bg-[#FAF5FF] px-1.5 py-0.5 text-[10px] text-[#6D28D9]"
                          >
                            {branch.label}
                            <ArrowRight size={9} />
                            {branch.hint}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-line-soft p-3 xl:border-l xl:border-t-0">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <Variable size={12} className="text-sub" /> 编排变量
            </div>
            {design.vars.length === 0 ? (
              <p className="py-2 text-[10.5px] text-faint">暂无变量</p>
            ) : (
              design.vars.map((v) => (
                <div key={v.name} className="flex items-center justify-between gap-2 border-b border-line-soft py-1.5 last:border-0">
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-[10.5px] text-ink">{v.name}</span>
                    <span className="block truncate text-[10px] text-faint">{v.desc}</span>
                  </span>
                  <Tag className="font-mono">{v.type}</Tag>
                </div>
              ))
            )}
            <div className="mt-2 border-t border-line-soft pt-2">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                <Settings2 size={12} className="text-sub" /> 输出
              </div>
              <div className="flex flex-wrap gap-1">
                {design.outputs.map((output) => (
                  <Tag key={output} className="!border-[#A7F3D0] !bg-[#ECFDF5] !text-[#047857]">
                    {output}
                  </Tag>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
                <th className="w-16 px-2.5 py-1.5 font-medium">优先级</th>
                <th className="px-2.5 py-1.5 font-medium">条件（When）</th>
                <th className="px-2.5 py-1.5 font-medium">结果（Then）</th>
                {editable && <th className="w-9 px-1 py-1.5" />}
              </tr>
            </thead>
            <tbody>
              {(design.decisions ?? []).map((row, index) => (
                <tr key={row.id} className="border-t border-line-soft align-top">
                  <td className="px-2 py-1">
                    <input
                      value={row.priority}
                      type="number"
                      onChange={(e) => updateDecision(index, { priority: Number(e.target.value) })}
                      className="w-10 rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[10.5px] text-[#4338CA] outline-none hover:border-line focus:border-brand/50"
                      readOnly={!editable}
                    />
                  </td>
                  <td className="px-2 py-1">
                    <input
                      value={row.when}
                      onChange={(e) => updateDecision(index, { when: e.target.value })}
                      readOnly={!editable}
                      className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] leading-relaxed text-ink outline-none hover:border-line focus:border-brand/50"
                    />
                  </td>
                  <td className="px-2 py-1">
                    <input
                      value={row.then}
                      onChange={(e) => updateDecision(index, { then: e.target.value })}
                      readOnly={!editable}
                      className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] leading-relaxed text-sub outline-none hover:border-line focus:border-brand/50"
                    />
                  </td>
                  {editable && (
                    <td className="px-1 py-1">
                      <button
                        onClick={() => onChange?.({ ...design, decisions: (design.decisions ?? []).filter((_, i) => i !== index) })}
                        className="flex h-6 w-6 items-center justify-center rounded text-faint hover:bg-danger-soft hover:text-danger"
                        aria-label="删除规则行"
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line-soft px-3 py-2">
            <div className="mb-1 text-[10.5px] font-medium text-sub">输出</div>
            <div className="flex flex-wrap gap-1">
              {design.outputs.map((output) => (
                <Tag key={output} className="!border-[#A7F3D0] !bg-[#ECFDF5] !text-[#047857]">
                  {output}
                </Tag>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ConditionTable({ conditions, onChange }: { conditions: RuleCondition[]; onChange?: (list: RuleCondition[]) => void }) {
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <table className="w-full border-collapse text-[11.5px]">
        <thead>
          <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
            <th className="px-2.5 py-1.5 font-medium">字段</th>
            <th className="w-[96px] px-2.5 py-1.5 font-medium">操作符</th>
            <th className="px-2.5 py-1.5 font-medium">值</th>
          </tr>
        </thead>
        <tbody>
          {conditions.map((condition, index) => (
            <tr key={index} className="border-t border-line-soft">
              <td className="px-1.5 py-1">
                <input
                  value={condition.field}
                  onChange={(e) => onChange?.(conditions.map((c, i) => (i === index ? { ...c, field: e.target.value } : c)))}
                  readOnly={!onChange}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[11px] text-ink outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={condition.op}
                  onChange={(e) => onChange?.(conditions.map((c, i) => (i === index ? { ...c, op: e.target.value } : c)))}
                  readOnly={!onChange}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] text-sub outline-none hover:border-line focus:border-brand/50"
                />
              </td>
              <td className="px-1.5 py-1">
                <input
                  value={condition.value}
                  onChange={(e) => onChange?.(conditions.map((c, i) => (i === index ? { ...c, value: e.target.value } : c)))}
                  readOnly={!onChange}
                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 font-mono text-[11px] text-ink outline-none hover:border-line focus:border-brand/50"
                />
              </td>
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
                    record.passed ? 'border-success/20 bg-success-soft text-success' : 'border-danger/20 bg-danger-soft text-danger',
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

export function DataMappingTable({ mappings, onChange }: { mappings: DataMapping[]; onChange: (list: DataMapping[]) => void }) {
  const update = (index: number, patch: Partial<DataMapping>) => {
    onChange(mappings.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table className="w-full min-w-[760px] border-collapse text-[11.5px]">
        <thead>
          <tr className="bg-[#F8FAFC] text-left text-[10.5px] text-faint">
            <th className="px-2 py-1.5 font-medium">外部系统</th>
            <th className="px-2 py-1.5 font-medium">外部字段</th>
            <th className="px-2 py-1.5 font-medium">外部别名</th>
            <th className="px-2 py-1.5 font-medium">内部字段</th>
            <th className="w-14 px-2 py-1.5 font-medium">方向</th>
            <th className="px-2 py-1.5 font-medium">类型</th>
            <th className="w-12 px-2 py-1.5 font-medium">必填</th>
            <th className="px-2 py-1.5 font-medium">转换规则</th>
            <th className="w-8 px-1 py-1.5" />
          </tr>
        </thead>
        <tbody>
          {mappings.map((row, index) => (
            <tr key={index} className="border-t border-line-soft">
              {(['externalSystem', 'externalField', 'externalAlias', 'internalField'] as const).map((key) => (
                <td key={key} className="px-1.5 py-1">
                  <input
                    value={row[key]}
                    onChange={(e) => update(index, { [key]: e.target.value })}
                    className={cx(
                      'w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] text-ink outline-none hover:border-line focus:border-brand/50',
                      key === 'externalField' || key === 'internalField' ? 'font-mono' : '',
                    )}
                  />
                </td>
              ))}
              <td className="px-1.5 py-1">
                <button
                  onClick={() => update(index, { direction: row.direction === 'in' ? 'out' : 'in' })}
                  className={cx(
                    'rounded border px-1.5 py-px text-[10px]',
                    row.direction === 'in' ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
                  )}
                >
                  {row.direction === 'in' ? '入向' : '出向'}
                </button>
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
                    row.required ? 'border-brand/20 bg-brand-soft text-brand' : 'border-line bg-[#F8FAFC] text-faint',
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
              <td colSpan={9} className="px-3 py-4 text-center text-[11px] text-faint">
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
              externalSystem: '',
              externalField: '',
              externalAlias: '',
              internalField: '',
              type: 'String',
              direction: 'in',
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
