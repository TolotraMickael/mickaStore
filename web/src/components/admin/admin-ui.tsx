import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("admin-panel", className)}>{children}</div>;
}

export function AdminField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

export function AdminNotice({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <ShieldAlert className="mx-auto size-10 text-[var(--brand-rose)]" />
      <h1 className="mt-3 text-xl font-extrabold text-[var(--admin-text)]">{title}</h1>
      <p className="mt-2 text-sm text-[var(--admin-text-muted)]">{message}</p>
    </div>
  );
}

export function AdminKpi({
  label,
  value,
  hint,
  icon,
  tone = "rose",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: "rose" | "emerald" | "amber" | "sky";
}) {
  const tones = {
    rose: "border-[var(--brand-rose)]/20 bg-[var(--brand-rose)]/10 text-[var(--brand-rose)]",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    sky: "border-sky-500/20 bg-sky-500/10 text-sky-400",
  } as const;
  return (
    <AdminPanel className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-[var(--admin-text-muted)]">{label}</p>
        <p className="mt-1 truncate text-xl font-extrabold text-[var(--admin-text)] sm:text-2xl">
          {value}
        </p>
        {hint ? <p className="mt-0.5 truncate text-[11px] text-[var(--admin-text-muted)]">{hint}</p> : null}
      </div>
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl border",
          tones[tone],
        )}
      >
        {icon}
      </span>
    </AdminPanel>
  );
}

export interface AdminSelectOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export function AdminSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  disabled = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: AdminSelectOption<T>[];
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "admin-input flex items-center gap-2 text-left disabled:opacity-50",
          open && "border-[var(--brand-rose)] ring-2 ring-[var(--brand-rose)]/20",
        )}
      >
        {selected?.icon ? (
          <span className="shrink-0 text-[var(--admin-text-muted)]">{selected.icon}</span>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-sm">{selected?.label}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-[var(--admin-text-muted)] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] p-1 shadow-[var(--shadow-admin-panel)]"
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors",
                  active
                    ? "bg-[var(--brand-rose)]/10 text-[var(--brand-rose)]"
                    : "text-[var(--admin-text-secondary)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]",
                )}
              >
                {option.icon ? (
                  <span
                    className={cn(
                      "shrink-0",
                      active ? "text-[var(--brand-rose)]" : "text-[var(--admin-text-muted)]",
                    )}
                  >
                    {option.icon}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {active ? <Check className="size-3.5 shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function AdminToggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 disabled:opacity-50"
    >
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "admin-gradient" : "bg-[var(--admin-border-strong)]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-[var(--brand-on-solid)] shadow transition-all",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </span>
      {label ? (
        <span className="text-xs font-semibold text-[var(--admin-text-secondary)]">{label}</span>
      ) : null}
    </button>
  );
}

export function AdminIconButton({
  label,
  onClick,
  children,
  tone = "rose",
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: "rose" | "amber" | "red" | "slate";
  disabled?: boolean;
}) {
  const tones = {
    rose: "border-[var(--brand-rose)]/25 bg-[var(--brand-rose)]/10 text-[var(--brand-rose)] hover:bg-[var(--brand-rose)]/20",
    amber: "border-amber-500/25 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20",
    red: "border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20",
    slate: "border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]",
  } as const;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-50",
        tones[tone],
      )}
    >
      {children}
    </button>
  );
}

export function AdminSaveButton({
  onClick,
  label = "Enregistrer",
  loading = false,
  disabled = false,
  className,
  icon,
}: {
  onClick: () => void;
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={loading || disabled}
      onClick={onClick}
      className={cn(
        "admin-gradient inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold text-[var(--brand-on-solid)] shadow-[var(--shadow-brand-lg)] transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
        className,
      )}
    >
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-[var(--admin-border-strong)] border-t-white" />
      ) : (
        icon ?? <Check className="size-4" />
      )}
      {label}
    </button>
  );
}

export function AdminThumb({
  src,
  initials,
  className,
}: {
  src?: string;
  initials: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-input)] text-[11px] font-black text-[var(--admin-text-muted)]",
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}
