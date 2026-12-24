import { useMemo } from 'react';
import { ArrowUpRight, Link2, Network } from 'lucide-react';
import type { ContextKey } from '../types';
import type { RelationEdge } from '../selectors';
import { Button, EmptyState, Modal, cx } from './ui';

const groupColor: Record<RelationEdge['group'], string> = {
  结构: '#2563EB',
  行为: '#0F766E',
  规则: '#7C3AED',
  协作: '#C2410C',
  资产: '#64748B',
};

const groupBg: Record<RelationEdge['group'], string> = {
  结构: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  行为: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  规则: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  协作: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
  资产: 'bg-[#F1F5F9] text-sub border-line',
};

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

function RelationGraph({ name, meta, relations }: { name: string; meta: string; relations: RelationEdge[] }) {
  const nodeH = 46;
  const gap = 8;
  const maxNodes = 10;
  const visible = relations.slice(0, maxNodes);
  const rest = relations.length - visible.length;
  const height = Math.max(240, visible.length * (nodeH + gap) + 40 + (rest > 0 ? 24 : 0));
  const startY = 20;
  const cy = startY + nodeH / 2 + 9;

  return (
    <svg viewBox={`0 0 860 ${height}`} className="w-full" role="img" aria-label="关系视图">
      <defs>
        <linearGradient id="rel-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#BFD3F5" />
          <stop offset="100%" stopColor="#DEE7F5" />
        </linearGradient>
      </defs>
      {relations.map((rel, index) => {
        if (index >= visible.length) return null;
        const y = startY + index * (nodeH + gap) + nodeH / 2;
        return (
          <path
            key={`line-${rel.key}`}
            d={`M 236 ${cy} C 380 ${cy}, 400 ${y}, 540 ${y}`}
            fill="none"
            stroke="url(#rel-fade)"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        );
      })}
      <rect x={20} y={startY} width={216} height={64} rx={10} fill="#EFF5FF" stroke="#2563EB" strokeWidth={1.2} />
      <circle cx={38} cy={startY + 21} r={4} fill="#2563EB" />
      <text x={50} y={startY + 25} fontSize={12.5} fontWeight={600} fill="#172033">
        {truncate(name, 14)}
      </text>
      <text x={38} y={startY + 45} fontSize={11} fill="#475569">
        {truncate(meta, 22)}
      </text>
      <text x={38} y={startY + 60} fontSize={10} fill="#64748B">
        当前设计对象
      </text>

      {visible.map((rel, index) => {
        const y = startY + index * (nodeH + gap);
        return (
          <g key={`node-${rel.key}`}>
            <rect x={540} y={y} width={300} height={nodeH} rx={8} fill="#FFFFFF" stroke="#E5EAF1" />
            <circle cx={556} cy={y + nodeH / 2} r={3.5} fill={groupColor[rel.group]} />
            <text x={568} y={y + 16} fontSize={10} fill="#94A3B8">
              {rel.relation}
            </text>
            <text x={568} y={y + 29} fontSize={12} fontWeight={600} fill="#172033">
              {truncate(rel.name, 22)}
            </text>
            <text x={568} y={y + 41} fontSize={10} fill="#64748B">
              {truncate(rel.meta, 26)}
            </text>
          </g>
        );
      })}
      {rest > 0 && (
        <text x={540} y={height - 12} fontSize={10.5} fill="#94A3B8">
          其余 {rest} 条关系见下方关系清单
        </text>
      )}
    </svg>
  );
}

export function RelationViewModal({
  open,
  onClose,
  name,
  meta,
  relations,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  meta: string;
  relations: RelationEdge[];
  onJump: (context: ContextKey, id: string) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<RelationEdge['group'], RelationEdge[]>();
    relations.forEach((rel) => {
      const list = map.get(rel.group) ?? [];
      list.push(rel);
      map.set(rel.group, list);
    });
    return Array.from(map.entries());
  }, [relations]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={920}
      title={
        <span className="flex items-center gap-2">
          <Network size={16} className="text-brand" />
          关系视图
        </span>
      }
      subtitle={`${name} · ${relations.length} 条关系 · 引用关系不会复制资产定义`}
      bodyClassName="p-0"
      footer={
        <>
          <span className="mr-auto flex flex-wrap items-center gap-2 text-[11px] text-sub">
            {groups.map(([group, list]) => (
              <span key={group} className={cx('inline-flex items-center gap-1 rounded border px-1.5 py-0.5', groupBg[group])}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: groupColor[group] }} />
                {group} · {list.length}
              </span>
            ))}
          </span>
          <Button size="sm" onClick={onClose}>
            关闭
          </Button>
        </>
      }
    >
      {relations.length === 0 ? (
        <EmptyState icon={<Link2 size={16} />} title="暂无关联关系" desc="为该对象补充聚合、行为、规则或资产引用后，关系会显示在此处。" />
      ) : (
        <div className="max-h-[68vh] overflow-y-auto">
          <div className="border-b border-line-soft bg-[#FBFCFE] px-4 py-3">
            <RelationGraph name={name} meta={meta} relations={relations} />
          </div>
          <div className="px-4 py-3">
            {groups.map(([group, list]) => (
              <div key={group} className="mb-3 last:mb-0">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: groupColor[group] }} />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-sub">{group}关系</span>
                  <span className="text-[10.5px] text-faint">{list.length}</span>
                </div>
                <div className="overflow-hidden rounded-lg border border-line">
                  {list.map((rel) => (
                    <div
                      key={rel.key}
                      className="flex items-center gap-3 border-b border-line-soft px-3 py-2 last:border-b-0 hover:bg-[#FAFBFD]"
                    >
                      <span className="w-[92px] shrink-0 text-[11.5px] text-sub">{rel.relation}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-ink">{rel.name}</span>
                        <span className="block truncate text-[11px] text-faint">{rel.meta}</span>
                      </span>
                      {rel.context && rel.targetId ? (
                        <button
                          onClick={() => {
                            onJump(rel.context as ContextKey, rel.targetId as string);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[11px] text-sub hover:border-brand/30 hover:text-brand"
                        >
                          定位 <ArrowUpRight size={11} />
                        </button>
                      ) : (
                        <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 text-[10.5px] text-faint">
                          {rel.group === '资产' ? '引用资产' : '外部关系'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
