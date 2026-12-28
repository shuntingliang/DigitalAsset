import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  Copy,
  Save,
  History,
  GitCompareArrows,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  CircleDot,
  Pencil,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { useApp, analyzeImpact } from '../store';
import type {
  BusinessRule,
  DataMapping,
  DecisionRow,
  EngineDesign,
  FieldDef,
  FieldType,
  FlowNode,
  FlowStep,
  Param,
  RuleTestCase,
  ScriptDoc,
  TestRecord,
  VersionRecord,
} from '../types';
import { CONFLICT_META, FIELD_TYPE_META, uid } from '../types';
import {
  Button,
  Checkbox,
  EmptyState,
  Field,
  IconButton,
  MenuItem,
  Modal,
  Popover,
  Section,
  Select,
  Tag,
  TextArea,
  TextInput,
  cx,
} from './ui';

const FIELD_TYPES: FieldType[] = ['string', 'number', 'decimal', 'boolean', 'date', 'datetime', 'enum', 'json', 'ref'];

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function bumpPatch(v: string) {
  const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return 'v1.0.0';
  return `v${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
}

// ----------------------------------------------------------------------------
// Field editor
// ----------------------------------------------------------------------------
export function FieldTable({
  fields,
  onChange,
  title = '模型属性',
  desc = '维护字段类型与属性约束（必填 / 长度 / 格式 / 枚举 / 唯一 / 默认值）',
}: {
  fields: FieldDef[];
  onChange: (fields: FieldDef[], change: string) => void;
  title?: string;
  desc?: string;
}) {
  const [editing, setEditing] = useState<FieldDef | null>(null);
  const [open, setOpen] = useState(false);

  const startNew = () => {
    setEditing({
      id: uid('fld'),
      name: '',
      type: 'string',
      required: false,
      unique: false,
    });
    setOpen(true);
  };

  const save = (item: FieldDef) => {
    const exists = fields.some((f) => f.id === item.id);
    const next = exists ? fields.map((f) => (f.id === item.id ? item : f)) : [...fields, item];
    onChange(next, `${exists ? '修改' : '新增'}字段 ${item.name}`);
    setOpen(false);
  };

  const constraintText = (f: FieldDef) => {
    const parts: string[] = [];
    if (f.length) parts.push(`长度 ${f.length}`);
    if (f.format) parts.push(`格式 ${f.format}`);
    if (f.enumValues?.length) parts.push(`枚举 ${f.enumValues.length} 项`);
    if (f.defaultValue) parts.push(`默认 ${f.defaultValue}`);
    if (f.description) parts.push(f.description);
    return parts.join(' · ') || '—';
  };

  return (
    <Section
      title={title}
      desc={desc}
      extra={
        <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={startNew}>
          新增字段
        </Button>
      }
    >
      <div className="overflow-hidden rounded-lg border border-line">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
              <th className="px-3 py-2 font-medium">字段</th>
              <th className="w-[92px] px-2 py-2 font-medium">类型</th>
              <th className="w-[52px] px-2 py-2 font-medium">必填</th>
              <th className="w-[52px] px-2 py-2 font-medium">唯一</th>
              <th className="px-2 py-2 font-medium">约束</th>
              <th className="w-[78px] px-2 py-2 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.id} className="group border-t border-[#EEF2F8] hover:bg-[#FAFCFF]">
                <td className="px-3 py-2">
                  <div className="font-medium text-ink">{f.name}</div>
                  {f.label && <div className="text-[10.5px] text-faint">{f.label}</div>}
                </td>
                <td className="px-2 py-2 text-sub">{FIELD_TYPE_META[f.type]}</td>
                <td className="px-2 py-2">{f.required ? <Tag tone="danger">必填</Tag> : <span className="text-faint">—</span>}</td>
                <td className="px-2 py-2">{f.unique ? <Tag tone="brand">唯一</Tag> : <span className="text-faint">—</span>}</td>
                <td className="px-2 py-2 text-[11px] leading-4 text-sub">{constraintText(f)}</td>
                <td className="px-2 py-2">
                  <div className="flex items-center justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <IconButton
                      label="编辑字段"
                      className="h-6 w-6"
                      onClick={() => {
                        setEditing(f);
                        setOpen(true);
                      }}
                    >
                      <Pencil size={12} />
                    </IconButton>
                    <IconButton
                      label="删除字段"
                      className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                      onClick={() => onChange(fields.filter((x) => x.id !== f.id), `删除字段 ${f.name}`)}
                    >
                      <Trash2 size={12} />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {!fields.length && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-[12px] text-faint">
                  暂无字段，点击右上角新增
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <FieldEditor
        open={open}
        value={editing}
        onClose={() => setOpen(false)}
        onSave={save}
      />
    </Section>
  );
}

function FieldEditor({ open, value, onClose, onSave }: { open: boolean; value: FieldDef | null; onClose: () => void; onSave: (f: FieldDef) => void }) {
  const [draft, setDraft] = useState<FieldDef | null>(value);
  useEffect(() => setDraft(value), [value]);
  if (!draft) return null;
  const patch = (p: Partial<FieldDef>) => setDraft({ ...draft, ...p });
  return (
    <Modal open={open} onClose={onClose} width={560}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5">
        <h3 className="text-[14px] font-semibold text-ink">{value && value.name ? '编辑模型属性' : '新增模型属性'}</h3>
        <p className="mt-0.5 text-[11.5px] text-faint">字段名用于生成模型与映射契约，保存后自动纳入变更记录。</p>
      </div>
      <div className="grid max-h-[64vh] grid-cols-2 gap-3 overflow-auto px-5 py-4">
        <Field label="字段名" required>
          <TextInput value={draft.name} placeholder="如 totalAmount" onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Field label="显示名称">
          <TextInput value={draft.label ?? ''} placeholder="订单总额" onChange={(e) => patch({ label: e.target.value })} />
        </Field>
        <Field label="数据类型" required>
          <Select value={draft.type} onChange={(e) => patch({ type: e.target.value as FieldType })}>
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_META[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="列长度/精度" hint="字符串为长度，小数为精度，如 0.00">
          <div className="flex gap-2">
            <TextInput
              type="number"
              value={draft.length ?? ''}
              placeholder="长度"
              onChange={(e) => patch({ length: e.target.value ? Number(e.target.value) : undefined })}
            />
            <TextInput value={draft.format ?? ''} placeholder="格式，如 0.00 / mobile" onChange={(e) => patch({ format: e.target.value })} />
          </div>
        </Field>
        <Field label="枚举值" hint="多个值用英文逗号分隔">
          <TextInput
            value={(draft.enumValues ?? []).join(',')}
            placeholder="DRAFT,PENDING_PAY,PAID"
            onChange={(e) => patch({ enumValues: e.target.value ? e.target.value.split(',').map((v) => v.trim()).filter(Boolean) : undefined })}
          />
        </Field>
        <Field label="默认值">
          <TextInput value={draft.defaultValue ?? ''} placeholder="如 0.00" onChange={(e) => patch({ defaultValue: e.target.value })} />
        </Field>
        <Field label="说明" className="col-span-2">
          <TextArea value={draft.description ?? ''} onChange={(e) => patch({ description: e.target.value })} />
        </Field>
        <div className="col-span-2 flex items-center gap-5">
          <Checkbox checked={draft.required} onChange={(v) => patch({ required: v })} label="必填" />
          <Checkbox checked={!!draft.unique} onChange={(v) => patch({ unique: v })} label="唯一约束" />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button variant="primary" disabled={!draft.name.trim()} onClick={() => onSave(draft)}>
          保存字段
        </Button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Param table
// ----------------------------------------------------------------------------
export function ParamTable({
  params,
  onChange,
  title,
  desc,
  addLabel = '新增参数',
}: {
  params: Param[];
  onChange: (params: Param[], change: string) => void;
  title: string;
  desc?: string;
  addLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Param>({ id: uid('p'), name: '', type: 'string', required: false });

  const save = () => {
    const exists = params.some((p) => p.id === draft.id);
    onChange(
      exists ? params.map((p) => (p.id === draft.id ? draft : p)) : [...params, draft],
      `${exists ? '修改' : '新增'}参数 ${draft.name}`,
    );
    setOpen(false);
  };

  return (
    <Section
      title={title}
      desc={desc}
      extra={
        <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={() => { setDraft({ id: uid('p'), name: '', type: 'string', required: false }); setOpen(true); }}>
          {addLabel}
        </Button>
      }
    >
      <div className="space-y-2">
        {params.map((p) => (
          <div key={p.id} className="group flex items-center gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
            <span className="min-w-[120px] text-[12px] font-medium text-ink">{p.name}</span>
            <Tag tone="brand">{FIELD_TYPE_META[p.type]}</Tag>
            {p.required ? <Tag tone="danger">必填</Tag> : <Tag>可选</Tag>}
            <span className="flex-1 truncate text-[11.5px] text-faint">{p.description || '—'}</span>
            <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <IconButton label="编辑参数" className="h-6 w-6" onClick={() => { setDraft(p); setOpen(true); }}>
                <Pencil size={12} />
              </IconButton>
              <IconButton
                label="删除参数"
                className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                onClick={() => onChange(params.filter((x) => x.id !== p.id), `删除参数 ${p.name}`)}
              >
                <Trash2 size={12} />
              </IconButton>
            </div>
          </div>
        ))}
        {!params.length && <p className="py-2 text-center text-[11.5px] text-faint">暂无参数</p>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} width={480}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">参数定义</div>
        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <Field label="参数名" required>
            <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field label="类型">
            <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as FieldType })}>
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {FIELD_TYPE_META[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="说明" className="col-span-2">
            <TextInput value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <div className="col-span-2">
            <Checkbox checked={draft.required} onChange={(v) => setDraft({ ...draft, required: v })} label="必填参数" />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={!draft.name.trim()} onClick={save}>
            保存参数
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

// ----------------------------------------------------------------------------
// Script panel
// ----------------------------------------------------------------------------
export function ScriptPanel({
  scripts,
  onChange,
  onToast,
  title = '脚本实现',
}: {
  scripts: ScriptDoc[];
  onChange: (scripts: ScriptDoc[], change: string) => void;
  onToast: (msg: string, kind?: 'success' | 'info' | 'warning') => void;
  title?: string;
}) {
  const [activeId, setActiveId] = useState(scripts[0]?.id ?? '');
  const active = scripts.find((s) => s.id === activeId) ?? scripts[0];
  const [code, setCode] = useState(active?.code ?? '');
  const [dirty, setDirty] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [newScript, setNewScript] = useState({ name: '', language: 'TypeScript' });
  const [tab, setTab] = useState<'code' | 'versions'>('code');

  useEffect(() => {
    if (!scripts.find((s) => s.id === activeId)) setActiveId(scripts[0]?.id ?? '');
  }, [scripts, activeId]);
  useEffect(() => {
    setCode(active?.code ?? '');
    setDirty(false);
  }, [active?.id]);

  if (!active) {
    return (
      <Section title={title} desc="当前行为尚未创建脚本">
        <EmptyState
          title="暂无脚本"
          desc="创建脚本后即可编写实现、保存版本并执行验证。"
          action={
            <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={() => setCreateOpen(true)}>
              新建脚本
            </Button>
          }
        />
        <NewScriptModal
          open={createOpen}
          value={newScript}
          onClose={() => setCreateOpen(false)}
          onChange={setNewScript}
          onCreate={() => {
            const s: ScriptDoc = {
              id: uid('scr'),
              name: newScript.name || '新脚本',
              language: newScript.language,
              code: '// 在此编写脚本\nexport function execute(ctx) {\n  return { success: true };\n}',
              versions: [],
            };
            onChange([...scripts, s], '新增脚本');
            setActiveId(s.id);
            setCreateOpen(false);
            setNewScript({ name: '', language: 'TypeScript' });
            onToast('脚本已创建');
          }}
        />
      </Section>
    );
  }

  const save = () => {
    const last = active.versions[active.versions.length - 1];
    const version = bumpPatch(last?.version ?? 'v1.0.0');
    const nextScript: ScriptDoc = {
      ...active,
      code,
      versions: [...active.versions, { id: uid('sv'), version, savedAt: nowStr(), note: '保存脚本修改', code }],
    };
    onChange(scripts.map((s) => (s.id === active.id ? nextScript : s)), `保存脚本 ${active.name} · ${version}`);
    setDirty(false);
    onToast(`脚本已保存，生成版本 ${version}`);
  };

  return (
    <Section
      title={title}
      desc="支持多脚本管理与版本记录，保存时自动生成脚本版本"
      extra={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" icon={<Plus size={13} />} onClick={() => setCreateOpen(true)}>
            新建脚本
          </Button>
          <Popover
            width={220}
            trigger={({ toggle }) => (
              <Button size="sm" variant="ghost" onClick={toggle}>
                {active.name}
              </Button>
            )}
          >
            {({ close }) => (
              <>
                {scripts.map((s) => (
                  <MenuItem
                    key={s.id}
                    onClick={() => {
                      setActiveId(s.id);
                      close();
                    }}
                  >
                    <span className={cx('flex-1 truncate', s.id === active.id && 'font-medium text-brand')}>{s.name}</span>
                    <span className="text-[10.5px] text-faint">{s.versions.length} 版本</span>
                  </MenuItem>
                ))}
                <div className="my-1 h-px bg-[#EEF2F8]" />
                <MenuItem danger icon={<Trash2 size={13} />} onClick={() => { setDeleteId(active.id); close(); }}>
                  删除当前脚本
                </MenuItem>
              </>
            )}
          </Popover>
        </div>
      }
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-[#F4F7FC] p-[3px]">
          <button
            onClick={() => setTab('code')}
            className={cx('h-6 rounded-md px-2 text-[11px] font-medium', tab === 'code' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
          >
            脚本代码
          </button>
          <button
            onClick={() => setTab('versions')}
            className={cx('h-6 rounded-md px-2 text-[11px] font-medium', tab === 'versions' ? 'bg-white text-ink shadow-sm' : 'text-faint')}
          >
            脚本版本 · {active.versions.length}
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag>{active.language}</Tag>
          {dirty && <Tag tone="warning">未保存</Tag>}
        </div>
      </div>

      {tab === 'code' ? (
        <>
          <div className="overflow-hidden rounded-lg border border-[#1E293B] bg-[#0F172A]">
            <div className="flex items-center justify-between border-b border-[#1E293B] px-3 py-1.5">
              <span className="font-mono text-[10.5px] text-[#94A3B8]">{active.name}.ts</span>
              <div className="flex items-center gap-0.5">
                <button className="rounded p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white" title="复制" onClick={() => { navigator.clipboard?.writeText(code); onToast('脚本已复制'); }}>
                  <Copy size={12} />
                </button>
                <button className="rounded p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white" title="运行" onClick={() => onToast('脚本执行通过（模拟）')}>
                  <Play size={12} />
                </button>
                <button className="rounded p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white" title="保存" onClick={save}>
                  <Save size={12} />
                </button>
              </div>
            </div>
            <div className="flex">
              <div className="select-none border-r border-[#1E293B] px-2 py-2 text-right font-mono text-[11px] leading-5 text-[#475569]">
                {code.split('\n').map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setDirty(true);
                }}
                spellCheck={false}
                className="h-[220px] flex-1 resize-none bg-transparent px-3 py-2 font-mono text-[11.5px] leading-5 text-[#E2E8F0] outline-none"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] text-faint">最近保存：{active.versions[active.versions.length - 1]?.savedAt ?? '尚未保存'}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setShowVersions(true)} icon={<History size={12} />}>
                版本记录
              </Button>
              <Button size="sm" variant="primary" onClick={save} disabled={!dirty} icon={<Save size={12} />}>
                保存脚本
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-2">
          {active.versions.length === 0 && <p className="py-3 text-center text-[11.5px] text-faint">保存脚本后会生成版本记录</p>}
          {[...active.versions].reverse().map((v) => (
            <div key={v.id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
              <Tag tone="brand">{v.version}</Tag>
              <span className="text-[12px] text-sub">{v.note}</span>
              <span className="ml-auto text-[11px] text-faint">{v.savedAt}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setCode(v.code);
                  setTab('code');
                  setDirty(true);
                  onToast(`已载入 ${v.version} 到编辑器`);
                }}
              >
                载入
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={showVersions} onClose={() => setShowVersions(false)} width={560}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">脚本版本记录</div>
        <div className="max-h-[50vh] space-y-2 overflow-auto px-5 py-4">
          {[...active.versions].reverse().map((v) => (
            <div key={v.id} className="rounded-lg border border-line p-2.5">
              <div className="flex items-center gap-2">
                <Tag tone="brand">{v.version}</Tag>
                <span className="text-[12px] text-sub">{v.note}</span>
                <span className="ml-auto text-[11px] text-faint">{v.savedAt}</span>
              </div>
              <pre className="mt-1.5 max-h-24 overflow-auto rounded bg-[#0F172A] p-2 font-mono text-[10.5px] leading-4 text-[#CBD5E1]">{v.code}</pre>
            </div>
          ))}
          {!active.versions.length && <p className="text-center text-[12px] text-faint">暂无版本</p>}
        </div>
      </Modal>

      <NewScriptModal
        open={createOpen}
        value={newScript}
        onClose={() => setCreateOpen(false)}
        onChange={setNewScript}
        onCreate={() => {
          const s: ScriptDoc = {
            id: uid('scr'),
            name: newScript.name || '新脚本',
            language: newScript.language,
            code: '// 在此编写脚本\nexport function execute(ctx) {\n  return { success: true };\n}',
            versions: [],
          };
          onChange([...scripts, s], '新增脚本');
          setActiveId(s.id);
          setCreateOpen(false);
          setNewScript({ name: '', language: 'TypeScript' });
          onToast('脚本已创建');
        }}
      />

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} width={400}>
        <div className="px-5 py-4">
          <h3 className="text-[14px] font-semibold text-ink">删除脚本</h3>
          <p className="mt-1.5 text-[12px] text-sub">删除后该脚本及其版本记录将从动作中移除，是否继续？</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setDeleteId(null)}>
            取消
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const rest = scripts.filter((s) => s.id !== deleteId);
              onChange(rest, '删除脚本');
              setActiveId(rest[0]?.id ?? '');
              setDeleteId(null);
              onToast('脚本已删除', 'warning');
            }}
          >
            删除
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

function NewScriptModal({
  open,
  value,
  onChange,
  onClose,
  onCreate,
}: {
  open: boolean;
  value: { name: string; language: string };
  onChange: (v: { name: string; language: string }) => void;
  onClose: () => void;
  onCreate: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} width={440}>
      <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">新建脚本</div>
      <div className="space-y-3 px-5 py-4">
        <Field label="脚本名称" required>
          <TextInput value={value.name} placeholder="如 订单取消校验脚本" onChange={(e) => onChange({ ...value, name: e.target.value })} />
        </Field>
        <Field label="语言">
          <Select value={value.language} onChange={(e) => onChange({ ...value, language: e.target.value })}>
            <option>TypeScript</option>
            <option>Java</option>
            <option>Groovy</option>
          </Select>
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onClose}>
          取消
        </Button>
        <Button variant="primary" onClick={onCreate}>
          创建脚本
        </Button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
// Engine designer
// ----------------------------------------------------------------------------
export function EngineDesigner({
  design,
  onChange,
  title,
  desc,
  allowEdit = true,
}: {
  design: EngineDesign;
  onChange: (design: EngineDesign, change: string) => void;
  title?: string;
  desc?: string;
  allowEdit?: boolean;
}) {
  const { state } = useApp();
  const [addOpen, setAddOpen] = useState(false);
  const [editNode, setEditNode] = useState<FlowNode | null>(null);
  const [nodeDraft, setNodeDraft] = useState<FlowNode>({
    id: '',
    name: '',
    kind: 'call',
    order: design.nodes.length + 1,
  });

  const callOptions = useMemo(() => {
    const list: { id: string; name: string; group: string }[] = [];
    state.collabs.forEach((c) => list.push({ id: c.id, name: c.name, group: c.kind === 'flow' ? '业务流程' : c.kind === 'service' ? '领域服务' : c.kind === 'api' ? 'API' : '领域事件' }));
    state.rules.forEach((r) => list.push({ id: r.id, name: r.name, group: '业务规则' }));
    state.behaviors.forEach((b) => list.push({ id: b.id, name: b.name, group: '聚合动作' }));
    return list;
  }, [state.collabs, state.rules, state.behaviors]);

  const targetName = (id?: string) => callOptions.find((o) => o.id === id)?.name ?? (id ? '未找到调用目标' : '未配置调用');

  const updateNodes = (nodes: FlowNode[], change: string) => {
    onChange({ ...design, nodes: nodes.map((n, i) => ({ ...n, order: i + 1 })) }, change);
  };

  const move = (id: string, dir: -1 | 1) => {
    const nodes = [...design.nodes].sort((a, b) => a.order - b.order);
    const i = nodes.findIndex((n) => n.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= nodes.length) return;
    const tmp = nodes[i];
    nodes[i] = nodes[j];
    nodes[j] = tmp;
    updateNodes(nodes, '调整编排步骤顺序');
  };

  const remove = (id: string) => {
    updateNodes(design.nodes.filter((n) => n.id !== id), '删除编排节点');
  };

  const saveNode = () => {
    const exists = design.nodes.some((n) => n.id === nodeDraft.id);
    const nodes = exists ? design.nodes.map((n) => (n.id === nodeDraft.id ? nodeDraft : n)) : [...design.nodes, nodeDraft];
    updateNodes(nodes, exists ? '修改编排节点' : '新增编排节点');
    setAddOpen(false);
    setEditNode(null);
  };

  if (design.kind === 'decision') {
    return (
      <Section
        title={title ?? '规则引擎 · 决策表'}
        desc={desc ?? '规则引擎以决策表表达复杂分支，可与条件表达式模式互相转换'}
        extra={
          allowEdit ? (
            <Button
              size="sm"
              variant="soft"
              icon={<Plus size={13} />}
              onClick={() =>
                onChange(
                  {
                    ...design,
                    decisions: [...design.decisions, { id: uid('row'), condition: '', result: '', priority: design.decisions.length + 1 }],
                  },
                  '新增决策行',
                )
              }
            >
              新增决策行
            </Button>
          ) : undefined
        }
      >
        <div className="overflow-hidden rounded-lg border border-line">
          <table className="w-full table-fixed border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="w-10 px-2 py-2 font-medium">#</th>
                <th className="px-2 py-2 font-medium">条件</th>
                <th className="w-[38%] px-2 py-2 font-medium">判断结果</th>
                {allowEdit && <th className="w-16 px-2 py-2 text-right font-medium">操作</th>}
              </tr>
            </thead>
            <tbody>
              {design.decisions.map((row, idx) => (
                <tr key={row.id} className="border-t border-[#EEF2F8]">
                  <td className="px-2 py-1.5 text-[11px] text-faint">{idx + 1}</td>
                  <td className="px-2 py-1.5">
                    {allowEdit ? (
                      <TextInput
                        value={row.condition}
                        placeholder="如 amount > 1000"
                        className="h-7 border-transparent bg-transparent px-1.5 hover:border-line focus:border-brand"
                        onChange={(e) =>
                          onChange(
                            { ...design, decisions: design.decisions.map((r) => (r.id === row.id ? { ...r, condition: e.target.value } : r)) },
                            '修改决策行条件',
                          )
                        }
                      />
                    ) : (
                      <span className="text-sub">{row.condition || '—'}</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    {allowEdit ? (
                      <TextInput
                        value={row.result}
                        placeholder="如 允许下单"
                        className="h-7 border-transparent bg-transparent px-1.5 hover:border-line focus:border-brand"
                        onChange={(e) =>
                          onChange(
                            { ...design, decisions: design.decisions.map((r) => (r.id === row.id ? { ...r, result: e.target.value } : r)) },
                            '修改决策行结果',
                          )
                        }
                      />
                    ) : (
                      <span className="text-sub">{row.result || '—'}</span>
                    )}
                  </td>
                  {allowEdit && (
                    <td className="px-2 py-1.5 text-right">
                      <div className="flex justify-end gap-0.5">
                        <IconButton
                          label="上移"
                          className="h-6 w-6"
                          onClick={() => {
                            const arr = [...design.decisions];
                            const i = arr.findIndex((r) => r.id === row.id);
                            if (i <= 0) return;
                            [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                            onChange({ ...design, decisions: arr.map((r, k) => ({ ...r, priority: k + 1 })) }, '调整决策行优先级');
                          }}
                        >
                          <ArrowUp size={11} />
                        </IconButton>
                        <IconButton
                          label="删除"
                          className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                          onClick={() => onChange({ ...design, decisions: design.decisions.filter((r) => r.id !== row.id) }, '删除决策行')}
                        >
                          <Trash2 size={11} />
                        </IconButton>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {!design.decisions.length && (
                <tr>
                  <td colSpan={allowEdit ? 4 : 3} className="px-3 py-6 text-center text-[11.5px] text-faint">
                    暂无决策行
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">变量</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {design.vars.map((v) => (
                <Tag key={v.id} tone="brand">
                  {v.name}={v.value}
                </Tag>
              ))}
              {!design.vars.length && <span className="text-[11.5px] text-faint">无</span>}
            </div>
          </div>
          <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">输出</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {design.outputs.map((o) => (
                <Tag key={o}>{o}</Tag>
              ))}
              {!design.outputs.length && <span className="text-[11.5px] text-faint">无</span>}
            </div>
          </div>
        </div>
      </Section>
    );
  }

  const nodes = [...design.nodes].sort((a, b) => a.order - b.order);

  return (
    <Section
      title={title ?? '行为执行流程编排'}
      desc={desc ?? '聚合动作内部步骤：添加节点、调整顺序、配置调用目标、放置条件分支'}
      extra={
        allowEdit ? (
          <Button
            size="sm"
            variant="soft"
            icon={<Plus size={13} />}
            onClick={() => {
              setNodeDraft({ id: uid('node'), name: '', kind: 'call', order: nodes.length + 1, condition: '', targetId: '' });
              setAddOpen(true);
            }}
          >
            添加步骤
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-2">
        {nodes.map((n, i) => (
          <div key={n.id} className="group flex items-start gap-2.5">
            <div className="flex flex-col items-center">
              <span className="mt-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#D7E6FF] bg-brand-soft text-[10.5px] font-semibold text-brand">
                {i + 1}
              </span>
              {i < nodes.length - 1 && <span className="my-0.5 h-full min-h-[12px] w-px flex-1 bg-[#DCE4F0]" />}
            </div>
            <div className="flex-1 rounded-lg border border-line bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,.03)]">
              <div className="flex items-center gap-2">
                <span
                  className={cx(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-[1px] text-[10.5px]',
                    n.kind === 'decision'
                      ? 'border-[#FDE3BF] bg-[#FFF7ED] text-[#B45309]'
                      : n.kind === 'start' || n.kind === 'end'
                        ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                        : 'border-[#D7E6FF] bg-brand-soft text-brand',
                  )}
                >
                  {n.kind === 'decision' ? '分支' : n.kind === 'script' ? '脚本' : n.kind === 'start' ? '开始' : n.kind === 'end' ? '结束' : '调用'}
                </span>
                <span className="text-[12.5px] font-medium text-ink">{n.name || '未命名步骤'}</span>
                {n.condition && <Tag tone="warning">条件：{n.condition}</Tag>}
                <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <IconButton label="上移" className="h-6 w-6" onClick={() => move(n.id, -1)}>
                    <ArrowUp size={11} />
                  </IconButton>
                  <IconButton label="下移" className="h-6 w-6" onClick={() => move(n.id, 1)}>
                    <ArrowDown size={11} />
                  </IconButton>
                  <IconButton
                    label="编辑步骤"
                    className="h-6 w-6"
                    onClick={() => {
                      setNodeDraft(n);
                      setAddOpen(true);
                    }}
                  >
                    <Pencil size={11} />
                  </IconButton>
                  <IconButton label="删除步骤" className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger" onClick={() => remove(n.id)}>
                    <Trash2 size={11} />
                  </IconButton>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                <span className="inline-flex items-center gap-1">
                  <CircleDot size={10} /> {targetName(n.targetId)}
                </span>
                {n.note && <span>{n.note}</span>}
              </div>
            </div>
          </div>
        ))}
        {!nodes.length && <p className="py-4 text-center text-[11.5px] text-faint">暂无编排步骤，点击右上角添加</p>}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} width={520}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">{design.nodes.some((n) => n.id === nodeDraft.id) ? '编辑编排步骤' : '添加编排步骤'}</div>
        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <Field label="步骤名称" required>
            <TextInput value={nodeDraft.name} onChange={(e) => setNodeDraft({ ...nodeDraft, name: e.target.value })} />
          </Field>
          <Field label="节点类型">
            <Select value={nodeDraft.kind} onChange={(e) => setNodeDraft({ ...nodeDraft, kind: e.target.value as FlowNode['kind'] })}>
              <option value="start">开始</option>
              <option value="call">调用</option>
              <option value="script">脚本</option>
              <option value="decision">条件分支</option>
              <option value="end">结束</option>
            </Select>
          </Field>
          <Field label="调用目标" className="col-span-2" hint="选择领域服务 / API / 业务规则 / 聚合动作 / 事件">
            <Select value={nodeDraft.targetId ?? ''} onChange={(e) => setNodeDraft({ ...nodeDraft, targetId: e.target.value })}>
              <option value="">不配置调用</option>
              {callOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  [{o.group}] {o.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="条件表达式" className="col-span-2" hint="分支或前置条件，如 couponCode != null">
            <TextInput value={nodeDraft.condition ?? ''} onChange={(e) => setNodeDraft({ ...nodeDraft, condition: e.target.value })} />
          </Field>
          <Field label="说明" className="col-span-2">
            <TextInput value={nodeDraft.note ?? ''} onChange={(e) => setNodeDraft({ ...nodeDraft, note: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setAddOpen(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={!nodeDraft.name.trim()} onClick={saveNode}>
            保存步骤
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

// ----------------------------------------------------------------------------
// Data mapping table
// ----------------------------------------------------------------------------
export function DataMappingTable({
  mappings,
  onChange,
  inputs,
  outputs,
  title = '数据映射',
  desc = '绑定外部字段与输入 / 输出参数或内部模型字段，并定义转换规则',
}: {
  mappings: DataMapping[];
  onChange: (mappings: DataMapping[], change: string) => void;
  inputs: Param[];
  outputs: Param[];
  title?: string;
  desc?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DataMapping>({
    id: '',
    externalSystem: '',
    externalField: '',
    externalAlias: '',
    binding: 'input',
    internalField: '',
    type: 'string',
    direction: 'in',
    required: false,
    transform: '',
  });

  const internalOptions = useMemo(() => {
    if (draft.binding === 'input') return inputs.map((p) => p.name);
    if (draft.binding === 'output') return outputs.map((p) => p.name);
    return ['orderId', 'totalAmount', 'status', 'customerId'];
  }, [draft.binding, inputs, outputs]);

  const save = () => {
    const exists = mappings.some((m) => m.id === draft.id);
    onChange(
      exists ? mappings.map((m) => (m.id === draft.id ? draft : m)) : [...mappings, draft],
      `${exists ? '修改' : '新增'}数据映射 ${draft.externalField} → ${draft.internalField}`,
    );
    setOpen(false);
  };

  return (
    <Section
      title={title}
      desc={desc}
      extra={
        <Button
          size="sm"
          variant="soft"
          icon={<Plus size={13} />}
          onClick={() => {
            setDraft({
              id: uid('dm'),
              externalSystem: '',
              externalField: '',
              externalAlias: '',
              binding: 'input',
              internalField: internalOptions[0] ?? '',
              type: 'string',
              direction: 'in',
              required: false,
              transform: '',
            });
            setOpen(true);
          }}
        >
          新增映射
        </Button>
      }
    >
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[760px] border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-[#F7F9FD] text-left text-[10.5px] text-faint">
              <th className="px-2.5 py-2 font-medium">外部系统</th>
              <th className="px-2.5 py-2 font-medium">外部字段</th>
              <th className="px-2.5 py-2 font-medium">外部别名</th>
              <th className="w-14 px-2 py-2 font-medium">方向</th>
              <th className="px-2 py-2 font-medium">绑定</th>
              <th className="px-2.5 py-2 font-medium">内部字段</th>
              <th className="px-2.5 py-2 font-medium">转换规则</th>
              <th className="w-14 px-2 py-2 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {mappings.map((m) => (
              <tr key={m.id} className="group border-t border-[#EEF2F8] hover:bg-[#FAFCFF]">
                <td className="px-2.5 py-2 text-sub">{m.externalSystem}</td>
                <td className="px-2.5 py-2 font-medium text-ink">{m.externalField}</td>
                <td className="px-2.5 py-2 text-sub">{m.externalAlias}</td>
                <td className="px-2 py-2">
                  <Tag tone={m.direction === 'in' ? 'brand' : 'success'}>{m.direction === 'in' ? '入' : '出'}</Tag>
                </td>
                <td className="px-2 py-2 text-sub">{m.binding === 'input' ? '输入参数' : m.binding === 'output' ? '输出参数' : '内部模型'}</td>
                <td className="px-2.5 py-2 font-mono text-[11px] text-ink">{m.internalField}</td>
                <td className="px-2.5 py-2 text-sub">{m.transform || '直接映射'}</td>
                <td className="px-2 py-2">
                  <div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100">
                    <IconButton label="编辑" className="h-6 w-6" onClick={() => { setDraft(m); setOpen(true); }}>
                      <Pencil size={11} />
                    </IconButton>
                    <IconButton label="删除" className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger" onClick={() => onChange(mappings.filter((x) => x.id !== m.id), `删除数据映射 ${m.externalField}`)}>
                      <Trash2 size={11} />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {!mappings.length && (
              <tr>
                <td colSpan={8} className="px-3 py-5 text-center text-[11.5px] text-faint">
                  暂无映射，点击右上角新增
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} width={540}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">数据映射</div>
        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <Field label="外部系统" required>
            <TextInput value={draft.externalSystem} placeholder="如 支付网关" onChange={(e) => setDraft({ ...draft, externalSystem: e.target.value })} />
          </Field>
          <Field label="外部字段" required>
            <TextInput value={draft.externalField} placeholder="如 trade_no" onChange={(e) => setDraft({ ...draft, externalField: e.target.value })} />
          </Field>
          <Field label="外部别名">
            <TextInput value={draft.externalAlias} placeholder="对外暴露的别名" onChange={(e) => setDraft({ ...draft, externalAlias: e.target.value })} />
          </Field>
          <Field label="绑定类型">
            <Select
              value={draft.binding}
              onChange={(e) => setDraft({ ...draft, binding: e.target.value as DataMapping['binding'], internalField: '', direction: e.target.value === 'output' ? 'out' : 'in' })}
            >
              <option value="input">输入参数</option>
              <option value="output">输出参数</option>
              <option value="model">内部模型字段</option>
            </Select>
          </Field>
          <Field label="内部字段" required>
            {draft.binding === 'model' ? (
              <TextInput value={draft.internalField} placeholder="如 orderId" onChange={(e) => setDraft({ ...draft, internalField: e.target.value })} />
            ) : (
              <Select value={draft.internalField} onChange={(e) => setDraft({ ...draft, internalField: e.target.value })}>
                <option value="">请选择</option>
                {internalOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="数据类型">
            <Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as FieldType })}>
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {FIELD_TYPE_META[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="转换规则" className="col-span-2" hint="如 金额单位转换、枚举映射、日期格式化">
            <TextInput value={draft.transform ?? ''} placeholder="如 amount / 100 保留两位小数" onChange={(e) => setDraft({ ...draft, transform: e.target.value })} />
          </Field>
          <div className="col-span-2">
            <Checkbox checked={draft.required} onChange={(v) => setDraft({ ...draft, required: v })} label="必填映射" />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={!draft.externalField.trim() || !draft.internalField.trim()} onClick={save}>
            保存映射
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

// ----------------------------------------------------------------------------
// Test cases
// ----------------------------------------------------------------------------
function evalCase(rule: BusinessRule, c: RuleTestCase): { result: 'pass' | 'fail'; actual: string } {
  const inputMap = new Map(c.inputs.map((i) => [i.name, i.value]));
  let ok = true;
  for (const cond of rule.conditions) {
    const raw = inputMap.get(cond.field) ?? inputMap.get(cond.field.split('.').pop() ?? '');
    if (raw === undefined) continue;
    const num = Number(raw);
    const rawTarget = inputMap.get(cond.value) ?? cond.value;
    const targetNum = Number(rawTarget);
    const target = Number.isNaN(targetNum) ? rawTarget : targetNum;
    const left = Number.isNaN(num) ? raw : num;
    switch (cond.operator) {
      case '>=':
        if (!(Number(left) >= Number(target))) ok = false;
        break;
      case '<=':
        if (!(Number(left) <= Number(target))) ok = false;
        break;
      case '>':
        if (!(Number(left) > Number(target))) ok = false;
        break;
      case '<':
        if (!(Number(left) < Number(target))) ok = false;
        break;
      case '==':
        if (String(left) !== String(target)) ok = false;
        break;
      case '!=':
        if (String(left) === String(target)) ok = false;
        break;
      default:
        break;
    }
    if (!ok) break;
  }
  const actual = ok ? '通过' : '拒绝：条件不满足';
  const negative = /拒绝|失败|不通过|拦截/.test(c.expected);
  const pass = ok ? !negative : negative;
  return { result: pass ? 'pass' : 'fail', actual };
}

export function TestCasePanel({
  rule,
  onChange,
  onToast,
  onFix,
}: {
  rule: BusinessRule;
  onChange: (updater: (r: BusinessRule) => BusinessRule, change: string) => void;
  onToast: (msg: string, kind?: 'success' | 'info' | 'warning') => void;
  onFix?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<RuleTestCase | null>(null);

  const save = () => {
    if (!draft) return;
    onChange(
      (r) => ({
        ...r,
        testCases: r.testCases.some((c) => c.id === draft.id) ? r.testCases.map((c) => (c.id === draft.id ? draft : c)) : [...r.testCases, draft],
      }),
      '维护测试用例',
    );
    setOpen(false);
  };

  const runAll = () => {
    const records: TestRecord[] = [];
    const nextCases = rule.testCases.map((c) => {
      const { result, actual } = evalCase(rule, c);
      records.push({
        id: uid('tr'),
        at: nowStr(),
        caseName: c.name,
        result,
        detail: result === 'pass' ? `实际：${actual}` : `期望：${c.expected}，实际：${actual}`,
      });
      return { ...c, actual, result };
    });
    onChange((r) => ({ ...r, testCases: nextCases, testRecords: [...records.reverse(), ...r.testRecords] }), '执行规则测试');
    const failed = nextCases.filter((c) => c.result === 'fail').length;
    if (failed) onToast(`执行完成，${failed} 条用例未通过，已回写用例状态`, 'warning');
    else onToast('全部用例执行通过');
  };

  const runOne = (id: string) => {
    const c = rule.testCases.find((x) => x.id === id);
    if (!c) return;
    const { result, actual } = evalCase(rule, c);
    const rec: TestRecord = {
      id: uid('tr'),
      at: nowStr(),
      caseName: c.name,
      result,
      detail: result === 'pass' ? `实际：${actual}` : `期望：${c.expected}，实际：${actual}`,
    };
    onChange(
      (r) => ({
        ...r,
        testCases: r.testCases.map((x) => (x.id === id ? { ...x, actual, result } : x)),
        testRecords: [rec, ...r.testRecords],
      }),
      `执行测试用例 ${c.name}`,
    );
    onToast(result === 'pass' ? '用例执行通过' : '用例未通过，请修改条件或表达式', result === 'pass' ? 'success' : 'warning');
  };

  const counts = {
    pass: rule.testCases.filter((c) => c.result === 'pass').length,
    fail: rule.testCases.filter((c) => c.result === 'fail').length,
    pending: rule.testCases.filter((c) => c.result === 'pending').length,
  };

  return (
    <div className="space-y-3">
      <Section
        title="测试用例"
        desc="用例可新增、编辑、删除，执行结果自动回写用例状态与测试记录"
        extra={
          <div className="flex items-center gap-1.5">
            <Tag tone="success">{counts.pass} 通过</Tag>
            <Tag tone="danger">{counts.fail} 失败</Tag>
            <Tag>{counts.pending} 待执行</Tag>
            <Button size="sm" variant="secondary" icon={<Play size={12} />} onClick={runAll}>
              运行全部
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={<Plus size={12} />}
              onClick={() => {
                setDraft({ id: uid('tc'), name: '', inputs: [{ name: '', value: '' }], expected: '', result: 'pending' });
                setOpen(true);
              }}
            >
              新增用例
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          {rule.testCases.map((c) => (
            <div key={c.id} className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
              <div className="flex items-center gap-2">
                {c.result === 'pass' ? (
                  <CheckCircle2 size={14} className="text-success" />
                ) : c.result === 'fail' ? (
                  <XCircle size={14} className="text-danger" />
                ) : (
                  <CircleDot size={14} className="text-faint" />
                )}
                <span className="text-[12.5px] font-medium text-ink">{c.name}</span>
                <Tag tone={c.result === 'pass' ? 'success' : c.result === 'fail' ? 'danger' : 'neutral'}>
                  {c.result === 'pass' ? '通过' : c.result === 'fail' ? '未通过' : '待执行'}
                </Tag>
                <div className="ml-auto flex items-center gap-1">
                  <Button size="sm" variant="ghost" icon={<Play size={11} />} onClick={() => runOne(c.id)}>
                    执行
                  </Button>
                  <IconButton label="编辑用例" className="h-6 w-6" onClick={() => { setDraft(c); setOpen(true); }}>
                    <Pencil size={11} />
                  </IconButton>
                  <IconButton
                    label="删除用例"
                    className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger"
                    onClick={() => onChange((r) => ({ ...r, testCases: r.testCases.filter((x) => x.id !== c.id) }), '删除测试用例')}
                  >
                    <Trash2 size={11} />
                  </IconButton>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                <span>
                  输入：{c.inputs.map((i) => `${i.name}=${i.value}`).join('，') || '—'}
                </span>
                <span>期望：{c.expected || '—'}</span>
                {c.actual && <span>实际：{c.actual}</span>}
              </div>
              {c.result === 'fail' && c.note && (
                <div className="mt-1 flex items-center gap-2 rounded bg-[#FEF5F5] px-2 py-1 text-[11px] text-[#B91C1C]">
                  <span className="flex-1">校验失败：{c.note}</span>
                  {onFix && (
                    <button className="rounded border border-[#FAD4D4] bg-white px-1.5 py-0.5 text-[10.5px] hover:bg-[#FFF5F5]" onClick={onFix}>
                      跳回修改
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {!rule.testCases.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无测试用例</p>}
        </div>
      </Section>

      <Section
        title="测试记录"
        desc="每次执行都会写入记录，失败记录可回跳定位用例"
        extra={<Tag>{rule.testRecords.length} 条</Tag>}
      >
        <div className="max-h-[220px] space-y-1.5 overflow-auto">
          {rule.testRecords.map((r) => (
            <div key={r.id} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-[11.5px]">
              <Tag tone={r.result === 'pass' ? 'success' : 'danger'}>{r.result === 'pass' ? '通过' : '失败'}</Tag>
              <span className="font-medium text-ink">{r.caseName}</span>
              <span className="flex-1 truncate text-faint">{r.detail}</span>
              <span className="text-[10.5px] text-faint">{r.at}</span>
            </div>
          ))}
          {!rule.testRecords.length && <p className="py-2 text-center text-[11.5px] text-faint">暂无执行记录</p>}
        </div>
      </Section>

      <Modal open={open} onClose={() => setOpen(false)} width={560}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">测试用例</div>
        {draft && (
          <div className="space-y-3 px-5 py-4">
            <Field label="用例名称" required>
              <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <Field label="输入参数">
              <div className="space-y-2">
                {draft.inputs.map((inp, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <TextInput
                      placeholder="参数名"
                      value={inp.name}
                      onChange={(e) => setDraft({ ...draft, inputs: draft.inputs.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })}
                    />
                    <TextInput
                      placeholder="值"
                      value={inp.value}
                      onChange={(e) => setDraft({ ...draft, inputs: draft.inputs.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)) })}
                    />
                    <IconButton label="删除" className="h-7 w-7" onClick={() => setDraft({ ...draft, inputs: draft.inputs.filter((_, i) => i !== idx) })}>
                      <Trash2 size={12} />
                    </IconButton>
                  </div>
                ))}
                <Button size="sm" variant="ghost" icon={<Plus size={12} />} onClick={() => setDraft({ ...draft, inputs: [...draft.inputs, { name: '', value: '' }] })}>
                  添加输入
                </Button>
              </div>
            </Field>
            <Field label="期望结果" required hint="与规则判断结果文案保持一致，用于断言">
              <TextInput value={draft.expected} onChange={(e) => setDraft({ ...draft, expected: e.target.value })} />
            </Field>
            <Field label="备注">
              <TextArea value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </Field>
          </div>
        )}
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={!draft?.name.trim()} onClick={save}>
            保存用例
          </Button>
        </div>
      </Modal>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Version panel (per target) & impact
// ----------------------------------------------------------------------------
export function VersionPanel({
  targetType,
  targetId,
  targetName,
  currentVersion,
}: {
  targetType: VersionRecord['targetType'];
  targetId: string;
  targetName: string;
  currentVersion: string;
}) {
  const { state, dispatch, bump } = useApp();
  const list = state.versions.filter((v) => v.targetType === targetType && v.targetId === targetId);
  const [note, setNote] = useState('');
  const [version, setVersion] = useState(bump(currentVersion));
  const [openDiff, setOpenDiff] = useState<VersionRecord | null>(null);

  return (
    <div className="space-y-3">
      <Section
        title="版本与变更"
        desc="创建版本会生成当前资产快照，并记录与上一版本的差异"
        extra={
          <Button size="sm" variant="secondary" icon={<ShieldAlert size={12} />} onClick={() => dispatch({ type: 'open-impact', targetType, targetId, targetName })}>
            影响分析
          </Button>
        }
      >
        <div className="grid grid-cols-[120px_1fr_auto] items-end gap-2">
          <Field label="版本号">
            <TextInput value={version} onChange={(e) => setVersion(e.target.value)} />
          </Field>
          <Field label="变更说明">
            <TextInput value={note} placeholder="描述本次变更内容" onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button
            variant="primary"
            icon={<GitCompareArrows size={13} />}
            onClick={() => {
              dispatch({ type: 'create-version', targetType, targetId, targetName, version, note: note || '常规版本快照' });
              setNote('');
              setVersion(bump(version));
            }}
          >
            创建版本
          </Button>
        </div>
      </Section>

      <Section title="版本记录" desc={`${targetName} · 共 ${list.length} 个版本`}>
        <div className="space-y-2">
          {list.map((v) => (
            <div key={v.id} className="rounded-lg border border-line px-3 py-2">
              <div className="flex items-center gap-2">
                <Tag tone="brand">{v.version}</Tag>
                <span className="text-[12px] text-sub">{v.note}</span>
                <span className="ml-auto text-[10.5px] text-faint">
                  {v.author} · {v.createdAt}
                </span>
                <Button size="sm" variant="ghost" icon={<GitCompareArrows size={11} />} onClick={() => setOpenDiff(v)}>
                  差异
                </Button>
              </div>
              {v.diff.length > 0 && <p className="mt-1 text-[11px] text-faint">变更 {v.diff.length} 项：{v.diff.map((d) => d.field).join('、')}</p>}
            </div>
          ))}
          {!list.length && <p className="py-2 text-center text-[11.5px] text-faint">暂无版本记录</p>}
        </div>
      </Section>

      <Section title="变更记录" desc="保存资产修改时自动写入">
        <div className="max-h-[180px] space-y-1.5 overflow-auto">
          {state.changes
            .filter((c) => c.targetId === targetId)
            .map((c) => (
              <div key={c.id} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-[11.5px]">
                <Tag>{c.action}</Tag>
                <span className="flex-1 truncate text-sub">{c.detail}</span>
                <span className="text-[10.5px] text-faint">{c.at}</span>
              </div>
            ))}
          {!state.changes.filter((c) => c.targetId === targetId).length && <p className="py-2 text-center text-[11.5px] text-faint">暂无变更记录</p>}
        </div>
      </Section>

      <Modal open={!!openDiff} onClose={() => setOpenDiff(null)} width={640}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5">
          <h3 className="text-[14px] font-semibold text-ink">差异对比 · {openDiff?.version}</h3>
          <p className="mt-0.5 text-[11.5px] text-faint">与上一版本快照比较，展示关键属性变化</p>
        </div>
        <div className="max-h-[56vh] overflow-auto px-5 py-4">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F7F9FD] text-left text-[11px] text-faint">
                <th className="px-2 py-2 font-medium">属性</th>
                <th className="px-2 py-2 font-medium">变更前</th>
                <th className="px-2 py-2 font-medium">变更后</th>
              </tr>
            </thead>
            <tbody>
              {openDiff?.diff.map((d) => (
                <tr key={d.field} className="border-t border-[#EEF2F8]">
                  <td className="px-2 py-2 font-medium text-ink">{d.field}</td>
                  <td className="px-2 py-2 text-[11px] text-[#B91C1C]">{d.before}</td>
                  <td className="px-2 py-2 text-[11px] text-[#15803D]">{d.after}</td>
                </tr>
              ))}
              {!openDiff?.diff.length && (
                <tr>
                  <td colSpan={3} className="px-2 py-4 text-center text-[12px] text-faint">
                    该版本为首个快照，无差异
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t border-[#EEF2F8] px-5 py-3">
          <Button onClick={() => setOpenDiff(null)}>关闭</Button>
        </div>
      </Modal>
    </div>
  );
}

export function ImpactPanel({ targetType, targetId, targetName }: { targetType: VersionRecord['targetType']; targetId: string; targetName: string }) {
  const { state } = useApp();
  const groups = analyzeImpact(state, targetType, targetId);
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-[#FDE3BF] bg-[#FFF9F0] px-3 py-2.5 text-[12px] text-[#92400E]">
        <div className="flex items-center gap-1.5 font-medium">
          <AlertTriangle size={13} /> 影响分析 · {targetName}
        </div>
        <p className="mt-0.5 text-[11.5px] text-[#B45309]">修改该资产会影响以下对象、行为、规则与协作契约，请评估后再发布。</p>
      </div>
      {groups.map((g) => (
        <Section key={g.label} title={g.label} extra={<Tag>{g.items.length} 项</Tag>}>
          <div className="space-y-1.5">
            {g.items.map((it) => (
              <div key={`${g.label}-${it.id}`} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand/60" />
                <span className="text-[12px] font-medium text-ink">{it.name}</span>
                <span className="flex-1 truncate text-[11px] text-faint">{it.note}</span>
              </div>
            ))}
          </div>
        </Section>
      ))}
      {!groups.length && <EmptyState title="暂无关联影响" desc="该资产尚未被其他对象、行为、规则或协作契约引用。" />}
      <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2 text-[11.5px] text-sub">
        <span className="font-medium text-ink">冲突策略提示：</span>
        修改规则条件或模型字段前，需确认关联行为的发布状态与流程节点引用，避免跨上下文契约失配。
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Business flow step editor
// ----------------------------------------------------------------------------
export function FlowStepEditor({
  steps,
  onChange,
  flowId,
  onToast,
}: {
  steps: FlowStep[];
  onChange: (steps: FlowStep[], change: string) => void;
  flowId: string;
  onToast: (msg: string, kind?: 'success' | 'info' | 'warning') => void;
}) {
  const { state } = useApp();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FlowStep>({
    id: '',
    name: '',
    order: steps.length + 1,
    kind: 'service',
    refId: '',
    contextId: '',
    condition: '',
    onError: 'abort',
    note: '',
  });

  const options = useMemo(() => {
    const services = state.collabs.filter((c) => c.kind === 'service').map((c) => ({ id: c.id, name: c.name, group: '领域服务' }));
    const apis = state.collabs.filter((c) => c.kind === 'api').map((c) => ({ id: c.id, name: c.name, group: 'API' }));
    const events = state.collabs.filter((c) => c.kind === 'event').map((c) => ({ id: c.id, name: c.name, group: '领域事件' }));
    const rules = state.rules.map((r) => ({ id: r.id, name: r.name, group: '业务规则' }));
    const behaviors = state.behaviors.map((b) => ({ id: b.id, name: b.name, group: '聚合动作' }));
    return [...services, ...apis, ...events, ...rules, ...behaviors];
  }, [state.collabs, state.rules, state.behaviors]);

  const ordered = [...steps].sort((a, b) => a.order - b.order);

  const commit = (next: FlowStep[], change: string) => onChange(next.map((s, i) => ({ ...s, order: i + 1 })), change);

  const move = (id: string, dir: -1 | 1) => {
    const arr = [...ordered];
    const i = arr.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    commit(arr, '调整流程步骤顺序');
  };

  const save = () => {
    const exists = steps.some((s) => s.id === draft.id);
    commit(
      exists ? ordered.map((s) => (s.id === draft.id ? draft : s)) : [...ordered, draft],
      exists ? '修改流程步骤' : '新增流程步骤',
    );
    setOpen(false);
  };

  const validate = () => {
    const issues: string[] = [];
    ordered.forEach((s, i) => {
      if (!s.name.trim()) issues.push(`第 ${i + 1} 步缺少名称`);
      if (s.kind !== 'branch' && s.kind !== 'manual' && !s.refId) issues.push(`第 ${i + 1} 步「${s.name}」未配置调用目标`);
      if (s.kind === 'branch' && !s.condition) issues.push(`第 ${i + 1} 步「${s.name}」缺少分支条件`);
    });
    const refs = ordered.filter((s) => s.refId).map((s) => s.refId);
    if (new Set(refs).size !== refs.length) issues.push('存在重复的调用节点，请确认流程是否为环');
    if (issues.length) {
      onToast(`执行校验发现 ${issues.length} 个问题：${issues[0]}`, 'warning');
    } else {
      onToast('执行校验通过：步骤完整、调用参数匹配');
    }
    return issues;
  };

  return (
    <Section
      title="业务流程编排"
      desc="跨上下文 / 服务 / API 的协作流程，与聚合动作内部的行为执行流程区分"
      extra={
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" icon={<ShieldAlert size={12} />} onClick={validate}>
            执行校验
          </Button>
          <Button
            size="sm"
            variant="soft"
            icon={<Plus size={13} />}
            onClick={() => {
              setDraft({
                id: uid('step'),
                name: '',
                order: ordered.length + 1,
                kind: 'service',
                refId: '',
                contextId: state.collabs.find((c) => c.id === flowId)?.contextId ?? '',
                condition: '',
                onError: 'abort',
                note: '',
              });
              setOpen(true);
            }}
          >
            添加步骤
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        {ordered.map((s, i) => {
          const target = options.find((o) => o.id === s.refId);
          return (
            <div key={s.id} className="group flex items-start gap-2.5">
              <div className="flex flex-col items-center">
                <span className="mt-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#D7E6FF] bg-brand-soft text-[10.5px] font-semibold text-brand">
                  {i + 1}
                </span>
                {i < ordered.length - 1 && <span className="my-0.5 h-full min-h-[12px] w-px flex-1 bg-[#DCE4F0]" />}
              </div>
              <div className="flex-1 rounded-lg border border-line bg-white px-3 py-2">
                <div className="flex items-center gap-2">
                  <Tag tone={s.kind === 'branch' ? 'warning' : s.kind === 'api' ? 'success' : s.kind === 'event' ? 'danger' : 'brand'}>
                    {s.kind === 'service' ? '领域服务' : s.kind === 'api' ? 'API' : s.kind === 'event' ? '事件' : s.kind === 'rule' ? '规则' : s.kind === 'branch' ? '分支' : '人工'}
                  </Tag>
                  <span className="text-[12.5px] font-medium text-ink">{s.name}</span>
                  {s.contextId && <Tag>{state.contexts.find((c) => c.id === s.contextId)?.name}</Tag>}
                  <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <IconButton label="上移" className="h-6 w-6" onClick={() => move(s.id, -1)}>
                      <ArrowUp size={11} />
                    </IconButton>
                    <IconButton label="下移" className="h-6 w-6" onClick={() => move(s.id, 1)}>
                      <ArrowDown size={11} />
                    </IconButton>
                    <IconButton label="编辑" className="h-6 w-6" onClick={() => { setDraft(s); setOpen(true); }}>
                      <Pencil size={11} />
                    </IconButton>
                    <IconButton label="删除" className="h-6 w-6 hover:bg-[#FEF5F5] hover:text-danger" onClick={() => commit(ordered.filter((x) => x.id !== s.id), '删除流程步骤')}>
                      <Trash2 size={11} />
                    </IconButton>
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                  <span className="inline-flex items-center gap-1">
                    <ArrowRight size={10} /> {target ? `[${target.group}] ${target.name}` : s.kind === 'branch' ? '条件分支' : '未配置调用'}
                  </span>
                  {s.condition && <Tag tone="warning">条件：{s.condition}</Tag>}
                  <span>异常：{s.onError === 'abort' ? '中止' : s.onError === 'retry' ? '重试' : '补偿'}</span>
                  {s.note && <span>{s.note}</span>}
                </div>
              </div>
            </div>
          );
        })}
        {!ordered.length && <p className="py-3 text-center text-[11.5px] text-faint">暂无流程步骤</p>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} width={560}>
        <div className="border-b border-[#EEF2F8] px-5 py-3.5 text-[14px] font-semibold text-ink">{steps.some((s) => s.id === draft.id) ? '编辑流程步骤' : '添加流程步骤'}</div>
        <div className="grid grid-cols-2 gap-3 px-5 py-4">
          <Field label="步骤名称" required>
            <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field label="步骤类型">
            <Select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as FlowStep['kind'] })}>
              <option value="service">领域服务</option>
              <option value="api">API</option>
              <option value="event">领域事件</option>
              <option value="rule">业务规则</option>
              <option value="branch">条件分支</option>
              <option value="manual">人工任务</option>
            </Select>
          </Field>
          <Field label="调用目标" className="col-span-2" hint="配置该步骤调用的服务 / API / 事件 / 规则 / 聚合动作">
            <Select value={draft.refId ?? ''} onChange={(e) => setDraft({ ...draft, refId: e.target.value })}>
              <option value="">不配置</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  [{o.group}] {o.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="参与上下文">
            <Select value={draft.contextId ?? ''} onChange={(e) => setDraft({ ...draft, contextId: e.target.value })}>
              <option value="">待指定</option>
              {state.contexts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="异常处理">
            <Select value={draft.onError ?? 'abort'} onChange={(e) => setDraft({ ...draft, onError: e.target.value as FlowStep['onError'] })}>
              <option value="abort">中止流程</option>
              <option value="retry">重试</option>
              <option value="compensate">补偿回滚</option>
            </Select>
          </Field>
          <Field label="条件表达式" className="col-span-2" hint="分支条件或执行前置条件">
            <TextInput value={draft.condition ?? ''} onChange={(e) => setDraft({ ...draft, condition: e.target.value })} />
          </Field>
          <Field label="说明" className="col-span-2">
            <TextInput value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={!draft.name.trim()} onClick={save}>
            保存步骤
          </Button>
        </div>
      </Modal>
    </Section>
  );
}

// ----------------------------------------------------------------------------
// Rule condition editor
// ----------------------------------------------------------------------------
export function ConditionTable({
  rule,
  onChange,
}: {
  rule: BusinessRule;
  onChange: (updater: (r: BusinessRule) => BusinessRule, change: string) => void;
}) {
  return (
    <Section
      title="规则条件"
      desc="条件之间可组合 AND / OR，支持比较运算符与变量"
      extra={
        <Button
          size="sm"
          variant="soft"
          icon={<Plus size={13} />}
          onClick={() =>
            onChange(
              (r) => ({ ...r, conditions: [...r.conditions, { id: uid('cond'), field: '', operator: '==', value: '', logic: 'AND' }] }),
              '新增规则条件',
            )
          }
        >
          新增条件
        </Button>
      }
    >
      <div className="space-y-2">
        {rule.conditions.map((c, idx) => (
          <div key={c.id} className="flex items-center gap-2">
            <span className="w-10 text-[10.5px] text-faint">{idx === 0 ? 'IF' : c.logic}</span>
            <TextInput
              className="flex-1"
              value={c.field}
              placeholder="字段，如 customer.creditLimit"
              onChange={(e) =>
                onChange(
                  (r) => ({ ...r, conditions: r.conditions.map((x) => (x.id === c.id ? { ...x, field: e.target.value } : x)) }),
                  '修改规则条件字段',
                )
              }
            />
            <Select
              className="w-20"
              value={c.operator}
              onChange={(e) =>
                onChange(
                  (r) => ({ ...r, conditions: r.conditions.map((x) => (x.id === c.id ? { ...x, operator: e.target.value } : x)) }),
                  '修改规则运算符',
                )
              }
            >
              {['==', '!=', '>', '>=', '<', '<=', 'contains', 'in', 'exists'].map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </Select>
            <TextInput
              className="flex-1"
              value={c.value}
              placeholder="比较值 / 变量"
              onChange={(e) =>
                onChange(
                  (r) => ({ ...r, conditions: r.conditions.map((x) => (x.id === c.id ? { ...x, value: e.target.value } : x)) }),
                  '修改规则比较值',
                )
              }
            />
            <Select
              className="w-[72px]"
              value={c.logic}
              onChange={(e) =>
                onChange(
                  (r) => ({ ...r, conditions: r.conditions.map((x) => (x.id === c.id ? { ...x, logic: e.target.value as 'AND' | 'OR' } : x)) }),
                  '修改条件组合逻辑',
                )
              }
            >
              <option value="AND">AND</option>
              <option value="OR">OR</option>
            </Select>
            <IconButton
              label="删除条件"
              className="h-7 w-7 hover:bg-[#FEF5F5] hover:text-danger"
              onClick={() => onChange((r) => ({ ...r, conditions: r.conditions.filter((x) => x.id !== c.id) }), '删除规则条件')}
            >
              <Trash2 size={12} />
            </IconButton>
          </div>
        ))}
        {!rule.conditions.length && <p className="py-2 text-center text-[11.5px] text-faint">暂无条件</p>}
      </div>
    </Section>
  );
}

// ----------------------------------------------------------------------------
// Conflict check
// ----------------------------------------------------------------------------
export function ConflictPanel({
  rule,
  onToast,
  onRecord,
}: {
  rule: BusinessRule;
  onToast: (msg: string, kind?: 'success' | 'info' | 'warning') => void;
  onRecord?: () => void;
}) {
  const { state } = useApp();
  const related = state.rules.filter((r) => r.id !== rule.id && r.targets.some((t) => rule.targets.includes(t)));
  return (
    <Section
      title="优先级与冲突策略"
      desc="规则级优先级决定执行顺序，冲突时按策略处理并记录"
      extra={
        <Button
          size="sm"
          variant="secondary"
          icon={<Wand2 size={12} />}
          onClick={() => {
            onRecord?.();
            if (!related.length) onToast('未发现作用于相同对象的规则冲突');
            else onToast(`检测到 ${related.length} 条同对象规则，已记录冲突检查结果`, 'warning');
          }}
        >
          冲突检测
        </Button>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">规则优先级</p>
          <p className="mt-1 text-[13px] font-semibold text-ink">
            {rule.priority}
            <span className="ml-2 text-[11px] font-normal text-sub">
              {rule.priorityLevel === 'high' ? '高' : rule.priorityLevel === 'medium' ? '中' : '低'}
            </span>
          </p>
        </div>
        <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">冲突处理策略</p>
          <p className="mt-1 text-[13px] font-semibold text-ink">{CONFLICT_META[rule.conflictPolicy]}</p>
        </div>
        <div className="rounded-lg border border-line bg-[#FBFCFE] px-3 py-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">同对象规则</p>
          <p className="mt-1 text-[13px] font-semibold text-ink">{related.length} 条</p>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {related.map((r) => (
            <div key={r.id} className="flex items-center gap-2 rounded border border-[#EEF2F8] px-2.5 py-1.5 text-[11.5px]">
              <Tag tone={r.priority < rule.priority ? 'warning' : 'neutral'}>{r.priority < rule.priority ? '优先级更高' : '优先级更低'}</Tag>
              <span className="font-medium text-ink">{r.name}</span>
              <span className="flex-1 truncate text-faint">冲突策略：{CONFLICT_META[r.conflictPolicy]}</span>
              <span className="text-[10.5px] text-faint">{r.version}</span>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
