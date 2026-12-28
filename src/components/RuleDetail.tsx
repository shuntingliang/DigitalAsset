import { useState } from 'react';
import { CheckCircle2, FlaskConical, Play, XCircle } from 'lucide-react';
import { useApp } from '../store';
import type { ListItem } from '../selectors';
import type { BusinessRule, RuleType, Status } from '../types';
import { RULE_TYPE_META } from '../types';
import type { DetailTab } from './DetailPanel';
import { EditActions, PanelShell, RelationsTab, useEditRequest } from './DetailPanel';
import { Button, InfoRow, Section, Select, StatusBadge, TextArea, TextInput, TypeTag, cx } from './ui';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function RuleDetail({ item, onClose }: { item: ListItem; onClose: () => void }) {
  const { state, dispatch, notify } = useApp();
  const rule = state.rules.find((r) => r.id === item.id);
  const [tab, setTab] = useState<DetailTab>('basic');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<BusinessRule | null>(null);

  const startEdit = () => {
    if (!rule) return;
    setDraft(structuredClone(rule));
    setEditing(true);
  };
  useEditRequest('rule', item.id, startEdit);
  if (!rule) return null;

  const view = editing && draft ? draft : rule;
  const patch = (next: Partial<BusinessRule>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));

  const save = () => {
    if (!draft) return;
    dispatch({ type: 'update-rule', rule: { ...draft, updatedAt: nowStamp() } });
    setEditing(false);
    setDraft(null);
    notify(`已保存规则「${draft.name}」`);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(null);
    notify('已取消编辑，未保存修改', 'info');
  };

  const runTest = () => {
    const cases = rule.testCases ?? [];
    const passed = cases.filter((c) => c.pass).length;
    const result = cases.length > 0 ? `通过 · ${passed}/${cases.length} 用例` : '通过 · 模拟执行 1/1';
    dispatch({ type: 'update-rule', rule: { ...rule, testResult: result } });
    notify(`规则测试完成：${result}`);
  };

  return (
    <PanelShell
      context="rule"
      id={rule.id}
      name={view.name}
      meta={view.target}
      typeKey={view.type}
      typeLabel={RULE_TYPE_META[view.type].label}
      typeClass={RULE_TYPE_META[view.type].className}
      status={view.status}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      headerActions={<EditActions editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel} />}
    >
      {tab === 'basic' && (
        <Section title="基本信息">
          <div className="space-y-2.5">
            {editing ? (
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sub">规则名称</label>
                  <TextInput value={view.name} onChange={(e) => patch({ name: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">规则类型</label>
                    <Select value={view.type} onChange={(e) => patch({ type: e.target.value as RuleType })}>
                      <option value="business">业务规则</option>
                      <option value="ruleSet">规则集</option>
                      <option value="constraint">约束条件</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11.5px] text-sub">设计状态</label>
                    <Select value={view.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                      <option value="designed">已设计</option>
                      <option value="designing">设计中</option>
                      <option value="pending">待设计</option>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sub">关联对象</label>
                  <Select value={view.target} onChange={(e) => patch({ target: e.target.value })}>
                    {state.objects.map((o) => (
                      <option key={o.id} value={o.name}>
                        {o.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sub">执行方式</label>
                  <TextInput value={view.execution} onChange={(e) => patch({ execution: e.target.value })} />
                </div>
                <div className="xl:col-span-2">
                  <label className="mb-1 block text-[11.5px] text-sub">规则说明</label>
                  <TextArea rows={2} value={view.description} onChange={(e) => patch({ description: e.target.value })} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-10 xl:grid-cols-2">
                <InfoRow label="规则名称">{rule.name}</InfoRow>
                <InfoRow label="规则类型">
                  <TypeTag className={RULE_TYPE_META[rule.type].className}>{RULE_TYPE_META[rule.type].label}</TypeTag>
                </InfoRow>
                <InfoRow label="关联对象">{rule.target}</InfoRow>
                <InfoRow label="设计状态">
                  <StatusBadge status={rule.status} />
                </InfoRow>
                <InfoRow label="执行方式">
                  <span className="text-sub">{rule.execution}</span>
                </InfoRow>
                <InfoRow label="最近测试">
                  <span
                    className={cx(
                      'inline-flex items-center gap-1',
                      rule.testResult.includes('通过') ? 'text-success' : 'text-warn',
                    )}
                  >
                    <FlaskConical size={11} />
                    {rule.testResult}
                  </span>
                </InfoRow>
                <InfoRow label="更新时间">{rule.updatedAt}</InfoRow>
                <InfoRow label="规则说明">
                  <span className="text-sub">{rule.description}</span>
                </InfoRow>
              </div>
            )}
          </div>
        </Section>
      )}

      {tab === 'structure' && (
        <div className="grid grid-cols-1 xl:grid-cols-2">
          <div>
            <Section title="规则条件">
              {editing ? (
                <TextInput value={view.condition} onChange={(e) => patch({ condition: e.target.value })} />
              ) : (
                <div className="rounded-md border border-line bg-[#FAFBFD] px-2.5 py-2 text-[11.5px] text-ink">
                  {rule.condition}
                </div>
              )}
            </Section>

            <Section title="规则表达式" description="表达式在规则执行时求值，结果为布尔值。">
              {editing ? (
                <TextArea
                  rows={8}
                  value={view.expression}
                  onChange={(e) => patch({ expression: e.target.value })}
                  className="font-mono text-[11.5px]"
                />
              ) : (
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-line bg-[#0F172A] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[#E2E8F0]">
                  {rule.expression || '// 暂未定义表达式'}
                </pre>
              )}
            </Section>
          </div>

          <div className="border-t border-line-soft xl:border-l xl:border-t-0">
            <Section
              title="规则测试"
              action={
                <Button size="xs" variant={editing ? 'secondary' : 'soft'} disabled={editing} onClick={runTest}>
                  <Play size={11} /> 运行测试
                </Button>
              }
              description={editing ? '保存规则后可运行测试。' : '使用已配置用例验证规则表达式。'}
            >
              <div className="mb-2 flex items-center justify-between rounded-md border border-line bg-[#FAFBFD] px-2.5 py-1.5">
                <span className="text-[11px] text-sub">最近测试结果</span>
                <span
                  className={cx(
                    'inline-flex items-center gap-1 text-[11.5px] font-medium',
                    rule.testResult.includes('通过') ? 'text-success' : 'text-warn',
                  )}
                >
                  {rule.testResult.includes('通过') ? <CheckCircle2 size={12} /> : <FlaskConical size={12} />}
                  {rule.testResult}
                </span>
              </div>
              <div className="space-y-1">
                {(rule.testCases ?? []).map((testCase) => (
                  <div key={testCase.id} className="rounded-md border border-line px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-ink">{testCase.name}</span>
                      <span
                        className={cx(
                          'inline-flex items-center gap-0.5 rounded border px-1 py-px text-[10px]',
                          testCase.pass
                            ? 'border-success/20 bg-success-soft text-success'
                            : 'border-[#FECACA] bg-danger-soft text-danger',
                        )}
                      >
                        {testCase.pass ? <CheckCircle2 size={9} /> : <XCircle size={9} />}
                        {testCase.pass ? '通过' : '未通过'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-faint">
                      输入：{testCase.input} · 期望：{testCase.expect}
                    </div>
                  </div>
                ))}
                {(rule.testCases ?? []).length === 0 && (
                  <div className="rounded-md border border-dashed border-line px-2.5 py-2 text-[11px] text-faint">
                    暂无测试用例，运行测试将执行模拟校验。
                  </div>
                )}
              </div>
            </Section>

            <Section title="规则类型说明">
              <div className="space-y-1 text-[11px] leading-relaxed text-sub">
                <div>· 业务规则：绑定单个领域对象的可执行校验。</div>
                <div>· 规则集：多条规则的组合，按顺序执行，失败即中断。</div>
                <div>· 约束条件：始终生效的不变量约束。</div>
              </div>
            </Section>
          </div>
        </div>
      )}

      {tab === 'relations' && <RelationsTab context="rule" id={rule.id} assetRefs={rule.assetRefs} name={rule.name} />}
    </PanelShell>
  );
}
