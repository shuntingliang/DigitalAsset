import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, ChevronDown, Search } from 'lucide-react';
import type { PublishState, Status } from '../types';
import { PUBLISH_META, STATUS_META } from '../types';

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  icon?: ReactNode;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-white hover:bg-brand-deep border border-brand shadow-sm',
    secondary: 'bg-white text-[#1E293B] border border-line hover:border-[#C8D4E6] hover:bg-[#FAFCFF]',
    ghost: 'bg-transparent text-sub hover:bg-[#EEF3FA] border border-transparent',
    danger: 'bg-white text-danger border border-[#F3D3D3] hover:bg-[#FEF5F5]',
    soft: 'bg-brand-soft text-brand border border-[#D7E6FF] hover:bg-[#E6F0FF]',
  };
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-3.5 text-[13px]',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-[#EEF3FA] hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status];
  const tones: Record<string, string> = {
    neutral: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]',
    brand: 'bg-brand-soft text-brand border-[#D7E6FF]',
    success: 'bg-[#ECFDF3] text-[#15803D] border-[#CDEFD8]',
    warning: 'bg-[#FFF7ED] text-[#B45309] border-[#FDE3BF]',
  };
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-[2px] text-[11px] font-medium', tones[meta.tone])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {meta.label}
    </span>
  );
}

export function PublishBadge({ status }: { status: PublishState }) {
  const meta = PUBLISH_META[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-[2px] text-[11px] font-medium',
        meta.tone === 'success'
          ? 'border-[#CDEFD8] bg-[#ECFDF3] text-[#15803D]'
          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {meta.label}
    </span>
  );
}

export function Tag({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger'; className?: string }) {
  const tones: Record<string, string> = {
    neutral: 'bg-[#F4F6FA] text-[#5B6B82] border-[#E7ECF4]',
    brand: 'bg-brand-soft text-brand border-[#DBE8FF]',
    success: 'bg-[#ECFDF3] text-[#15803D] border-[#CDEFD8]',
    warning: 'bg-[#FFF7ED] text-[#B45309] border-[#FDE3BF]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FAD4D4]',
  };
  return (
    <span className={cx('inline-flex items-center rounded-md border px-1.5 py-[1px] text-[11px] leading-5', tones[tone], className)}>
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div className={cx('inline-flex items-center gap-1 rounded-lg border border-line bg-[#F4F7FC] p-[3px]', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-md font-medium transition-all',
            size === 'sm' ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5 text-xs',
            value === o.value ? 'bg-white text-ink shadow-sm' : 'text-faint hover:text-sub',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, desc, extra, children, className }: { title: string; desc?: string; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-xl border border-line bg-white', className)}>
      <header className="flex items-start justify-between gap-3 border-b border-[#EEF2F8] px-4 py-3">
        <div>
          <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
          {desc && <p className="mt-0.5 text-[11.5px] leading-4 text-faint">{desc}</p>}
        </div>
        {extra}
      </header>
      <div className="px-4 py-3.5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, required, children, className }: { label: string; hint?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 flex items-center gap-1 text-[11.5px] font-medium text-sub">
        {label}
        {required && <span className="text-danger">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-faint">{hint}</span>}
    </label>
  );
}

const fieldCls =
  'w-full rounded-lg border border-line bg-white px-2.5 text-[12.5px] text-ink placeholder:text-[#A6B4C8] outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/10 disabled:bg-[#F7F9FC] disabled:text-faint';

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(fieldCls, 'h-8', className)} {...rest} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldCls, 'min-h-[68px] py-2 leading-5', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cx(fieldCls, 'h-8 appearance-none pr-7', className)} {...rest}>
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-faint" />
    </div>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="inline-flex items-center gap-1.5 text-left text-[12px] text-sub">
      <span
        className={cx(
          'flex h-[15px] w-[15px] items-center justify-center rounded border transition-colors',
          checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white',
        )}
      >
        {checked && <Check size={11} strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

export function EmptyState({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#DCE4F0] bg-[#FAFCFF] px-4 py-10 text-center">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3FA] text-faint">
        <Search size={16} />
      </div>
      <p className="text-[13px] font-medium text-sub">{title}</p>
      {desc && <p className="max-w-[320px] text-[11.5px] leading-5 text-faint">{desc}</p>}
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  width = 520,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-[#0B1220]/40 backdrop-blur-[1px] anim-fade" onClick={onClose} />
      <div className="relative anim-pop rounded-2xl bg-white shadow-modal" style={{ width, maxWidth: '94vw' }}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function PanelModal({
  open,
  onClose,
  children,
  width = 1180,
  height = 'min(90vh, 960px)',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  height?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 md:p-6">
      <div className="absolute inset-0 bg-[#0B1220]/45 backdrop-blur-[2px] anim-fade" onClick={onClose} />
      <div className="relative anim-pop overflow-hidden rounded-2xl bg-white shadow-modal" style={{ width, maxWidth: '96vw', height }}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, title, children, width = 420 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[75]">
      <div className="absolute inset-0 bg-[#0B1220]/35 anim-fade" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full flex-col bg-white shadow-modal anim-drawer" style={{ width }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="text-[14px] font-semibold text-ink">{title}</div>
          <IconButton label="关闭" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="flex-1 overflow-auto px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  desc,
  onCancel,
  onConfirm,
  confirmText = '确认删除',
}: {
  open: boolean;
  title: string;
  desc?: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmText?: string;
}) {
  return (
    <Modal open={open} onClose={onCancel} width={420}>
      <div className="px-5 py-4">
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        {desc && <p className="mt-1.5 text-[12.5px] leading-5 text-sub">{desc}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F8] px-5 py-3">
        <Button variant="ghost" onClick={onCancel}>
          取消
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}

export function Popover({
  trigger,
  children,
  align = 'right',
  width = 220,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (props: { close: () => void }) => ReactNode;
  align?: 'left' | 'right';
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          className={cx('absolute z-50 mt-1.5 anim-pop rounded-xl border border-line bg-white p-1 shadow-card', align === 'right' ? 'right-0' : 'left-0')}
          style={{ width }}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, icon, danger }: { children: ReactNode; onClick?: () => void; icon?: ReactNode; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors',
        danger ? 'text-danger hover:bg-[#FEF5F5]' : 'text-sub hover:bg-[#F4F7FC] hover:text-ink',
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function MenuDivider() {
  return <div className="my-1 h-px bg-[#EEF2F8]" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-faint">{children}</div>;
}

export function DetailTabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'relative inline-flex h-10 shrink-0 items-center gap-1.5 px-3 text-[12.5px] font-medium transition-colors',
            value === t.value ? 'text-brand' : 'text-faint hover:text-sub',
          )}
        >
          {t.label}
          {typeof t.count === 'number' && (
            <span className={cx('rounded px-1 text-[10.5px]', value === t.value ? 'bg-brand-soft text-brand' : 'bg-[#F1F5F9] text-faint')}>{t.count}</span>
          )}
          {value === t.value && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-brand" />}
        </button>
      ))}
    </div>
  );
}
