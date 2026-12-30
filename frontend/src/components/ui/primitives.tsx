import {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import type { AssignmentStatus } from "../../types";
import { STATUS_META } from "../../utils/format";

/* ---------------- Brand Wordmark ---------------- */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl shrink-0"
        style={{
          background: "linear-gradient(145deg, #a855f7 0%, #7c3aed 100%)",
          boxShadow: "0 0 22px rgba(168, 85, 247, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.38)",
        }}
        aria-hidden="true"
      >
        <svg width="17" height="17" viewBox="0 0 16 16" fill="none">
          <rect x="2" y="2" width="5" height="5" rx="1.2" fill="#FFFFFF" />
          <rect x="9" y="2" width="5" height="5" rx="1.2" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="2" y="9" width="5" height="5" rx="1.2" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="9" y="9" width="5" height="5" rx="1.2" fill="#FFFFFF" />
        </svg>
      </span>
      {!compact && (
        <span
          className="text-base font-semibold tracking-tight whitespace-nowrap"
          style={{ color: "var(--text-primary)" }}
        >
          Next up
        </span>
      )}
    </span>
  );
}

/* ---------------- Button ---------------- */
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 px-3 text-xs gap-1.5"
      : size === "lg"
      ? "h-11 px-5 text-sm gap-2"
      : "h-9 px-3.5 text-sm gap-2";

  const glowClassMap: Record<ButtonVariant, string> = {
    primary: "btn-glow-primary",
    secondary: "btn-glow-secondary",
    ghost: "btn-glow-ghost",
    danger: "btn-glow-danger",
    success: "btn-glow-success",
  };

  const styleMap: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      color: "#FFFFFF",
    },
    secondary: {
      backgroundColor: "var(--surface-secondary)",
      color: "var(--text-primary)",
      border: "1px solid var(--border)",
    },
    ghost: {
      backgroundColor: "transparent",
      color: "var(--text-secondary)",
      border: "1px solid transparent",
    },
    danger: {
      backgroundColor: "var(--status-red-bg)",
      color: "var(--status-red-fg)",
      border: "1px solid var(--status-red-border)",
    },
    success: {
      backgroundColor: "var(--status-green-bg)",
      color: "var(--status-green-fg)",
      border: "1px solid var(--status-green-border)",
    },
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none hover:brightness-110 ${glowClassMap[variant]} ${sizeClass} ${className}`}
      style={styleMap[variant]}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/* ---------------- Card ---------------- */
export function Card({
  className = "",
  children,
  onClick,
}: {
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`glass-card rounded-2xl ${
        onClick ? "cursor-pointer hover:-translate-y-0.5" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* ---------------- Status Badge ---------------- */
export function StatusBadge({
  status,
  overdue = false,
}: {
  status: AssignmentStatus;
  overdue?: boolean;
}) {
  const meta = STATUS_META[status] || STATUS_META.assigned;
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
        style={{
          backgroundColor: meta.bg,
          color: meta.fg,
          border: `1px solid ${meta.border}`,
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: meta.dot, boxShadow: `0 0 6px ${meta.dot}` }}
        />
        {meta.label}
      </span>
      {overdue && (
        <span
          className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
          style={{
            backgroundColor: "var(--status-amber-bg)",
            color: "var(--status-amber-fg)",
            border: "1px solid var(--status-amber-border)",
          }}
        >
          Overdue
        </span>
      )}
    </span>
  );
}

/* ---------------- Generic Pill Badge ---------------- */
export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "purple" | "blue" | "green" | "amber" | "red";
  children: ReactNode;
}) {
  const map = {
    neutral: {
      bg: "var(--surface-secondary)",
      fg: "var(--text-secondary)",
      border: "var(--border)",
    },
    purple: {
      bg: "var(--status-purple-bg)",
      fg: "var(--status-purple-fg)",
      border: "var(--status-purple-border)",
    },
    blue: {
      bg: "var(--status-blue-bg)",
      fg: "var(--status-blue-fg)",
      border: "var(--status-blue-border)",
    },
    green: {
      bg: "var(--status-green-bg)",
      fg: "var(--status-green-fg)",
      border: "var(--status-green-border)",
    },
    amber: {
      bg: "var(--status-amber-bg)",
      fg: "var(--status-amber-fg)",
      border: "var(--status-amber-border)",
    },
    red: {
      bg: "var(--status-red-bg)",
      fg: "var(--status-red-fg)",
      border: "var(--status-red-border)",
    },
  };
  const s = map[tone];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ backgroundColor: s.bg, color: s.fg, border: `1px solid ${s.border}` }}
    >
      {children}
    </span>
  );
}

/* ---------------- Form Controls ---------------- */
const fieldBaseClass =
  "w-full px-4 text-sm transition-all duration-150 focus:outline-none";

export function FieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-medium mb-1.5"
      style={{ color: "var(--text-secondary)" }}
    >
      {children}
      {required && <span className="ml-0.5" style={{ color: "var(--status-red-fg)" }}>*</span>}
    </label>
  );
}

export function Input({ className = "", style, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 rounded-full glass-field ${fieldBaseClass} ${className}`}
      style={style}
      {...props}
    />
  );
}

export function Select({ className = "", style, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-10 rounded-full glass-field ${fieldBaseClass} ${className}`}
      style={style}
      {...props}
    >
      {children}
    </select>
  );
}

export interface FilterPillOption {
  value: string;
  label: string;
  dot?: string;
}

export function FilterPillSelect({
  ariaLabel,
  value,
  onChange,
  options,
  className = "",
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterPillOption[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative inline-block ${open ? "z-50" : "z-10"} ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="glass-filter-pill h-10 px-4 rounded-full inline-flex items-center justify-between gap-3 text-[13px] font-medium whitespace-nowrap w-full focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
        style={
          selected?.dot
            ? ({ "--pill-glow": selected.dot } as React.CSSProperties)
            : undefined
        }
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {selected?.dot && (
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{
                backgroundColor: selected.dot,
                boxShadow: `0 0 8px ${selected.dot}`,
              }}
            />
          )}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          style={{ color: "var(--text-secondary)" }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="glass-filter-menu absolute left-0 mt-2 min-w-full w-max max-w-[260px] rounded-2xl p-1.5 z-50 animate-expand-down origin-top-left"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value || "__all"}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-[13px] font-medium flex items-center justify-between gap-3 transition-colors duration-150"
                style={{
                  backgroundColor: isSelected ? "var(--accent-soft)" : "transparent",
                  color: isSelected ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  {opt.dot && (
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: opt.dot,
                        boxShadow: `0 0 6px ${opt.dot}`,
                      }}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: opt.dot || "var(--accent)" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Textarea({ className = "", style, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`py-2.5 rounded-2xl glass-field ${fieldBaseClass} ${className}`}
      style={style}
      {...props}
    />
  );
}

/* ---------------- Theme Toggle ---------------- */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
      className={`inline-flex items-center justify-center rounded-lg transition-colors duration-150 ${
        compact ? "h-9 w-9" : "h-9 px-3 gap-2 text-xs font-medium"
      }`}
      style={{
        backgroundColor: "var(--surface-secondary)",
        color: "var(--text-secondary)",
        border: "1px solid var(--border)",
      }}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {!compact && <span>{theme === "dark" ? "Light" : "Dark"}</span>}
    </button>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const timer = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 190);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!rendered) return null;

  const maxW =
    size === "sm"
      ? "max-w-md"
      : size === "lg"
      ? "max-w-2xl"
      : size === "xl"
      ? "max-w-4xl"
      : "max-w-lg";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-md ${
          closing ? "animate-backdrop-out" : "animate-backdrop-in"
        }`}
        onClick={onClose}
      />
      <div
        className={`${
          closing ? "animate-modal-out" : "animate-modal-in"
        } glass-modal relative z-10 w-full ${maxW} max-h-[88svh] flex flex-col rounded-3xl overflow-hidden`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-8 top-0 h-[2px] rounded-full z-20"
          style={{
            background: "linear-gradient(90deg, #ec4899 0%, #a855f7 50%, #3b82f6 100%)",
            boxShadow: "0 0 14px rgba(168, 85, 247, 0.7)",
          }}
        />
        <div
          className="flex items-start justify-between gap-4 px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.1)" }}
        >
          <div className="min-w-0">
            <h2
              id="modal-heading"
              className="text-base font-semibold tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              {title}
            </h2>
            {description && (
              <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="glass-filter-pill h-8 w-8 rounded-full inline-flex items-center justify-center shrink-0 transition-transform hover:scale-105"
            style={{ color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Metric Card ---------------- */
export function StatCard({
  label,
  value,
  hint,
  icon,
  accent,
  iconBg,
  iconBorder,
  highlighted = false,
  variant,
  badge,
  cardTint,
  cardBorder,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: ReactNode;
  accent?: string;
  iconBg?: string;
  iconBorder?: string;
  highlighted?: boolean;
  variant?: "pink" | "blue" | "purple" | "green";
  badge?: ReactNode;
  cardTint?: string;
  cardBorder?: string;
}) {
  const kpiClass = variant
    ? `glass-kpi glass-kpi-${variant}`
    : highlighted
    ? "glass-card-highlight"
    : "";

  if (kpiClass) {
    return (
      <div className={`${kpiClass} rounded-2xl p-5 flex flex-col justify-between gap-4 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-white/95">{label}</span>
          <span
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center shrink-0 text-white"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.18)",
              border: "1px solid rgba(255, 255, 255, 0.28)",
            }}
          >
            {icon}
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-3xl font-semibold tracking-tight tabular-nums leading-none text-white">
              {value}
            </span>
            {badge}
          </div>
          {hint && <p className="text-xs mt-2 text-white/90">{hint}</p>}
        </div>
      </div>
    );
  }

  return (
    <div
      className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
      style={{
        background: cardTint || undefined,
        borderColor: cardBorder || undefined,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
          {label}
        </span>
        <span
          className="h-8 w-8 rounded-lg inline-flex items-center justify-center shrink-0"
          style={{
            backgroundColor: iconBg || "var(--surface-secondary)",
            color: accent || "var(--text-secondary)",
            border: `1px solid ${iconBorder || "var(--border-subtle)"}`,
            boxShadow: accent ? `0 0 14px ${iconBg}` : undefined,
          }}
        >
          {icon}
        </span>
      </div>
      <div>
        <div className="flex items-center gap-2.5">
          <div
            className="text-3xl font-semibold tracking-tight tabular-nums leading-none"
            style={{ color: "var(--text-primary)" }}
          >
            {value}
          </div>
          {badge}
        </div>
        {hint && (
          <p className="text-xs mt-2" style={{ color: "var(--text-secondary)" }}>
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- Empty & Loading States ---------------- */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-card rounded-2xl px-6 py-12 text-center flex flex-col items-center gap-3">
      <div
        className="h-10 w-10 rounded-xl inline-flex items-center justify-center"
        style={{
          backgroundColor: "rgba(168, 85, 247, 0.14)",
          color: "var(--status-purple-fg)",
          border: "1px solid rgba(168, 85, 247, 0.28)",
          boxShadow: "0 0 18px rgba(168, 85, 247, 0.22)",
        }}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          {title}
        </p>
        <p className="text-xs mt-1 max-w-sm" style={{ color: "var(--text-secondary)" }}>
          {description}
        </p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div className="min-w-0">
        <h1
          className="text-2xl font-semibold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          {title}
        </h1>
        {description && (
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-xl animate-pulse"
          style={{ backgroundColor: "var(--surface-card)", border: "1px solid var(--border)" }}
        />
      ))}
    </div>
  );
}
