import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import type { Status } from '../types';
import { STATUS_META } from '../types';

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger';
type ButtonSize = 'xs' | 'sm' | 'md';

export function Button({
  variant = 'secondary',
  size = 'sm',
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-white border-brand hover:bg-[#1D4ED8] shadow-[0_1px_2px_rgba(37,99,235,0.35)]',
    secondary: 'bg-white text-ink border-line hover:bg-[#F8FAFC]',
    ghost: 'bg-transparent text-sub border-transparent hover:bg-[#F1F5F9] hover:text-ink',
    soft: 'bg-brand-soft text-brand border-brand/15 hover:bg-[#E0ECFF]',
    danger: 'bg-white text-danger border-danger/25 hover:bg-danger-soft',
  };
  const sizes: Record<ButtonSize, string> = {
    xs: 'h-7 px-2 text-[11.5px] gap-1 rounded-md',
    sm: 'h-8 px-2.5 text-[12px] gap-1.5 rounded-md',
    md: 'h-9 px-3.5 text-[12.5px] gap-1.5 rounded-lg',
  };
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex shrink-0 items-center justify-center border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconButton({
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-sub transition-colors hover:bg-[#F1F5F9] hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-px text-[10.5px] font-medium',
        meta.className,
        className,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center rounded border border-line bg-[#F8FAFC] px-1.5 py-px text-[10.5px] text-sub',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-[#F8FAFC] px-1 py-px font-mono text-[10px] text-faint">
      {children}
    </kbd>
  );
}

export function Popover({
  trigger,
  children,
  align = 'left',
  width = 220,
  contentClassName,
}: {
  trigger: React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>;
  children: (close: () => void) => React.ReactNode;
  align?: 'left' | 'right';
  width?: number;
  contentClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      {React.cloneElement(trigger, {
        onClick: (event: React.MouseEvent) => {
          event.stopPropagation();
          trigger.props.onClick?.(event);
          setOpen((v) => !v);
        },
      })}
      {open && (
        <div
          style={{ width }}
          className={cx(
            'pop-in absolute top-full z-50 mt-1.5 rounded-lg border border-line bg-white p-1 shadow-[0_12px_32px_rgba(15,23,42,0.16)]',
            align === 'right' ? 'right-0' : 'left-0',
            contentClassName,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger,
  shortcut,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  shortcut?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[12px] transition-colors',
        danger ? 'text-danger hover:bg-danger-soft' : 'text-ink hover:bg-[#F5F7FA]',
      )}
    >
      {icon && <span className={danger ? 'text-danger' : 'text-sub'}>{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="font-mono text-[10px] text-faint">{shortcut}</span>}
    </button>
  );
}

export function MenuDivider() {
  return <div className="my-1 h-px bg-line-soft" />;
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
      {children}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  width = 520,
  title,
  desc,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  width?: number;
  title: string;
  desc?: string;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
      <div className="fade-in absolute inset-0 bg-[#0F172A]/35 backdrop-blur-[1px]" onClick={onClose} />
      <div
        style={{ width }}
        className="modal-in relative flex max-h-[86vh] flex-col overflow-hidden rounded-xl bg-white shadow-modal"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
            {desc && <p className="mt-0.5 text-[11.5px] text-sub">{desc}</p>}
          </div>
          <IconButton onClick={onClose} aria-label="关闭">
            <X size={16} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-[#FCFDFE] px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function PanelModal({
  open,
  onClose,
  children,
  maxWidth = 1180,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 xl:p-7">
      <div className="fade-in absolute inset-0 bg-[#0F172A]/38 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-label="设计对象详情"
        style={{ maxWidth, height: 'min(90vh, 960px)' }}
        className="modal-in relative flex w-full flex-col overflow-hidden rounded-xl border border-white/60 bg-white shadow-modal"
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({
  open,
  onClose,
  children,
  width = 400,
  title,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
  title: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[65]">
      <div className="fade-in absolute inset-0 bg-[#0F172A]/25" onClick={onClose} />
      <div
        style={{ width }}
        className="drawer-in absolute right-0 top-0 flex h-full max-w-[92vw] flex-col border-l border-line bg-white shadow-modal"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
          <h3 className="text-[13.5px] font-semibold text-ink">{title}</h3>
          <IconButton onClick={onClose} aria-label="关闭">
            <X size={16} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Section({
  title,
  desc,
  action,
  children,
  className,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('rounded-lg border border-line bg-white', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line-soft px-3.5 py-2.5">
        <div className="min-w-0">
          <h4 className="text-[12.5px] font-semibold text-ink">{title}</h4>
          {desc && <p className="mt-0.5 text-[11px] text-sub">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="px-3.5 py-3">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10.5px] font-medium text-sub">{label}</span>
      {children}
    </label>
  );
}

export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-[5px] text-[12px]">
      <span className="w-[92px] shrink-0 text-sub">{label}</span>
      <span className="min-w-0 flex-1 text-ink">{children}</span>
    </div>
  );
}

export function TextInput({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={cx(
        'h-8 w-full rounded-md border border-line bg-white px-2.5 text-[12px] text-ink outline-none transition-colors placeholder:text-faint focus:border-brand/50 focus:ring-2 focus:ring-brand/10',
        className,
      )}
    />
  );
}

export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...rest}
      className={cx(
        'w-full rounded-md border border-line bg-white px-2.5 py-2 text-[12px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-brand/50 focus:ring-2 focus:ring-brand/10',
        className,
      )}
    />
  );
}

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...rest}
        className={cx(
          'h-8 w-full appearance-none rounded-md border border-line bg-white pl-2.5 pr-7 text-[12px] text-ink outline-none transition-colors focus:border-brand/50 focus:ring-2 focus:ring-brand/10',
          className,
        )}
      >
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-sub" />
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label?: React.ReactNode;
}) {
  return (
    <button onClick={onChange} className="inline-flex items-center gap-1.5 text-left">
      <span
        className={cx(
          'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-colors',
          checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white',
        )}
      >
        {checked && <Check size={10} strokeWidth={3.5} />}
      </span>
      {label && <span className="text-[11.5px] text-ink">{label}</span>}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  desc,
}: {
  icon?: React.ReactNode;
  title: string;
  desc?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 py-7 text-center">
      {icon && (
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] text-faint">
          {icon}
        </span>
      )}
      <div className="text-[12px] font-medium text-sub">{title}</div>
      {desc && <div className="max-w-[280px] text-[11px] leading-relaxed text-faint">{desc}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-line bg-[#F8FAFC] p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            'rounded px-2.5 py-1 text-[11.5px] transition-colors',
            value === option.value
              ? 'bg-white font-medium text-brand shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
              : 'text-sub hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Divider() {
  return <div className="h-px w-full bg-line-soft" />;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  desc,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  desc: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width={420}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>取消</Button>
          <Button
            variant="primary"
            className="!border-danger !bg-danger hover:!bg-[#B91C1C]"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            确认删除
          </Button>
        </div>
      }
    >
      <div className="text-[12.5px] leading-relaxed text-sub">{desc}</div>
    </Modal>
  );
}
