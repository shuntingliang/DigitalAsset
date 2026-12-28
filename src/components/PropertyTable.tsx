import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { uid } from '../data';
import { DATA_TYPES } from '../types';
import { Button, Checkbox, TextInput, cx } from './ui';

export interface PropertyRow {
  id: string;
  name: string;
  dataType: string;
  required: boolean;
  description: string;
}

export function PropertyTable({
  rows,
  editing,
  onChange,
  maxPreview = 5,
  nameLabel = '属性名称',
  addLabel = '添加属性',
}: {
  rows: PropertyRow[];
  editing: boolean;
  onChange: (rows: PropertyRow[]) => void;
  maxPreview?: number;
  nameLabel?: string;
  addLabel?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!editing) setExpanded(false);
  }, [editing]);

  const update = (id: string, patch: Partial<PropertyRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  if (editing) {
    return (
      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
        {rows.map((row) => (
          <div key={row.id} className="rounded-md border border-line bg-[#FCFDFE] p-2.5">
            <div className="flex items-center gap-1.5">
              <TextInput
                value={row.name}
                onChange={(e) => update(row.id, { name: e.target.value })}
                placeholder={nameLabel}
                className="h-7 flex-1 text-[12px]"
              />
              <select
                value={row.dataType}
                onChange={(e) => update(row.id, { dataType: e.target.value })}
                className="h-7 w-[92px] rounded-md border border-line bg-white px-1.5 text-[11.5px] text-ink"
              >
                {DATA_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button
                onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-danger-soft hover:text-danger"
                aria-label="删除字段"
              >
                <Trash2 size={13} />
              </button>
            </div>
            <TextInput
              value={row.description}
              onChange={(e) => update(row.id, { description: e.target.value })}
              placeholder="字段说明"
              className="mt-1.5 h-7 text-[11.5px]"
            />
            <div className="mt-1.5 flex items-center justify-between">
              <Checkbox checked={row.required} onChange={(v) => update(row.id, { required: v })} label="必填" />
              <span className="font-mono text-[10px] text-faint">{row.id.toUpperCase()}</span>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[11.5px] text-faint">
            暂无字段，点击下方按钮添加
          </div>
        )}
        <div className="xl:col-span-2">
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              onChange([...rows, { id: uid('f'), name: '', dataType: 'String', required: false, description: '' }])
            }
          >
            <Plus size={12} /> {addLabel}
          </Button>
        </div>
      </div>
    );
  }

  const visible = expanded ? rows : rows.slice(0, maxPreview);
  const hasMore = rows.length > maxPreview;

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <table className="w-full table-fixed text-[11.5px]">
        <thead>
          <tr className="bg-[#FAFBFD] text-left text-[10.5px] font-medium uppercase tracking-wider text-faint">
            <th className="w-[28%] px-3 py-2 font-medium">{nameLabel}</th>
            <th className="w-[18%] px-2 py-2 font-medium">数据类型</th>
            <th className="w-[9%] px-2 py-2 font-medium">必填</th>
            <th className="px-3 py-2 font-medium">说明</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} className="border-t border-line-soft">
              <td className="px-3 py-[7px] text-ink">
                <span className="block truncate font-medium">{row.name || '—'}</span>
              </td>
              <td className="px-2 py-[7px]">
                <span className="inline-flex rounded border border-line bg-[#F8FAFC] px-1 py-px font-mono text-[10.5px] text-sub">
                  {row.dataType}
                </span>
              </td>
              <td className={cx('px-2 py-[7px]', row.required ? 'text-ink' : 'text-faint')}>
                {row.required ? '是' : '否'}
              </td>
              <td className="px-3 py-[7px] text-sub">
                <span className="block truncate" title={row.description}>
                  {row.description || '—'}
                </span>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="px-3 py-4 text-center text-[11.5px] text-faint">
                暂无字段
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {hasMore && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1 border-t border-line-soft bg-[#FCFDFE] py-1.5 text-[11px] text-brand hover:bg-brand-soft/50"
        >
          {expanded ? (
            <>
              收起字段 <ChevronUp size={11} />
            </>
          ) : (
            <>
              展开全部 {rows.length} 个字段 <ChevronDown size={11} />
            </>
          )}
        </button>
      )}
    </div>
  );
}
