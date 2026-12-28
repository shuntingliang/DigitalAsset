import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import { STATUS_META } from '../types';
import type { Status } from '../types';

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
type ButtonSize = 'xs' | 'sm' | 'md';

const variantClass: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white border-brand hover:bg-brand-strong hover:border-brand-strong shadow-[0_1px_2px_rgba(37,99,235,0.25)]',
  secondary: 'bg-white text-ink border-line hover:bg-[#F8FAFC] hover:border-[#D5DDE9]',
  ghost: 'bg-transparent text-sub border-transparent hover:bg-[#F1F5F9] hover:text-ink',
  danger: 'bg-white text-danger border-[#FECACA] hover:bg-danger-soft',
  soft: 'bg-brand-soft text-brand border-brand/15 hover:bg-[#E3EEFF]',
};

const sizeClass: Record<ButtonSize, string> = {
  xs: 'h-7 px-2 text-[12px] gap-1 rounded-md',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
};

export function Button({
  variant = 'secondary',
  size = 'sm',
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center font-medium border transition-colors select-none',
        'disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        variantClass[variant],
        sizeClass[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconButton({
  className,
  active,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-sub',
        'hover:bg-[#F1F5F9] hover:text-ink transition-colors',
        active && 'bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand',
        className,
      )}
    />
  );
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2 h-[22px] text-[11px] font-medium leading-none',
        meta.className,
        className,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}

export function TypeTag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded border px-1.5 h-[20px] text-2xs font-medium leading-none whitespace-nowrap',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Popover({
  trigger,
  children,
  align = 'left',
  width = 220,
  className,
  contentClassName,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  align?: 'left' | 'right';
  width?: number;
  className?: string;
  contentClassName?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} className={cx('relative', className)}>
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          className={cx(
            'absolute top-[calc(100%+6px)] z-40 rounded-lg border border-line bg-white p-1 shadow-pop pop-in',
            align === 'left' ? 'left-0' : 'right-0',
            contentClassName,
          )}
          style={{ width }}
        >
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  children,
  onClick,
  icon,
  danger,
  shortcut,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
  shortcut?: string;
  disabled?: boolean;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2 rounded-md px-2 py-[7px] text-left text-[13px] transition-colors',
        danger ? 'text-danger hover:bg-danger-soft' : 'text-ink hover:bg-[#F5F7FA]',
        disabled && 'opacity-40 pointer-events-none',
      )}
    >
      <span className={cx('flex h-4 w-4 items-center justify-center', danger ? 'text-danger' : 'text-sub')}>
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-2xs text-faint">{shortcut}</span>}
    </button>
  );
}

export function MenuDivider() {
  return <div className="my-1 h-px bg-line-soft" />;
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-2 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">{children}</div>;
}

function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const esc = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', esc);
    };
  }, [open, onClose]);
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  width = 520,
  footer,
  children,
  bodyClassName,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  width?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
  bodyClassName?: string;
}) {
  useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/35 px-6 py-10 fade-in">
      <div
        className="relative w-full rounded-xl border border-line bg-white shadow-modal modal-in"
        style={{ maxWidth: width }}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">{title}</div>
            {subtitle && <div className="mt-0.5 text-[12.5px] text-sub">{subtitle}</div>}
          </div>
          <IconButton onClick={onClose} aria-label="关闭" className="-mr-1 -mt-1">
            <X size={16} />
          </IconButton>
        </div>
        <div className={cx('px-5 py-4', bodyClassName)}>{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function PanelModal({
  open,
  onClose,
  children,
  width = 1120,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}) {
  useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 fade-in md:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="flex w-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-modal modal-in"
        style={{ maxWidth: width, height: 'min(88vh, 900px)' }}
        role="dialog"
        aria-modal="true"
        aria-label="设计对象详情"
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
  title,
  subtitle,
  width = 440,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  width?: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/25 fade-in">
      <div className="drawer-in flex h-full flex-col border-l border-line bg-white shadow-modal" style={{ width }}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">{title}</div>
            {subtitle && <div className="mt-0.5 text-[12.5px] text-sub">{subtitle}</div>}
          </div>
          <IconButton onClick={onClose} aria-label="关闭" className="-mr-1 -mt-1">
            <X size={16} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Section({
  title,
  action,
  description,
  className,
  children,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cx('border-b border-line-soft px-6 py-4 last:border-b-0', className)}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-sub">{title}</h3>
        </div>
        {action}
      </div>
      {description && <p className="mb-2.5 text-[12px] leading-relaxed text-sub">{description}</p>}
      {children}
    </section>
  );
}

export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3 py-[5px]">
      <div className="pt-0.5 text-[12px] leading-5 text-sub">{label}</div>
      <div className="min-w-0 text-[12.5px] leading-5 text-ink">{children}</div>
    </div>
  );
}

const fieldBase =
  'w-full rounded-md border border-line bg-white px-2.5 text-[12.5px] text-ink placeholder:text-faint outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/10';

export function TextInput({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(fieldBase, 'h-8', className)} />;
}

export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(fieldBase, 'py-2 leading-relaxed', className)} />;
}

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...rest} className={cx(fieldBase, 'h-8 appearance-none pr-7 cursor-pointer', className)}>
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sub" />
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  className,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <label className={cx('inline-flex cursor-pointer select-none items-center gap-2', disabled && 'opacity-50', className)}>
      <span
        onClick={(e) => {
          if (disabled) return;
          e.preventDefault();
          onChange(!checked);
        }}
        className={cx(
          'flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-[4px] border transition-colors',
          checked ? 'border-brand bg-brand text-white' : 'border-[#CBD5E1] bg-white hover:border-brand',
        )}
      >
        {checked && <Check size={11} strokeWidth={3} />}
      </span>
      {label && <span className="text-[12.5px] text-ink">{label}</span>}
    </label>
  );
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-[#F8FAFC] text-faint">
          {icon}
        </div>
      )}
      <div className="text-[13px] font-medium text-ink">{title}</div>
      {desc && <div className="mt-1 max-w-[280px] text-[12px] leading-relaxed text-sub">{desc}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-line bg-[#F8FAFC] px-1 font-mono text-[10px] text-sub">
      {children}
    </span>
  );
}
