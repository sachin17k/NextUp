import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseValue(value: string, includeTime: boolean): Date {
  if (value) {
    const parsed = new Date(includeTime ? value : `${value}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function formatDateValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateTimeValue(d: Date): string {
  return `${formatDateValue(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatDisplay(value: string, includeTime: boolean): string {
  if (!value) return includeTime ? "Select date & time" : "Select date";
  const d = parseValue(value, includeTime);
  if (Number.isNaN(d.getTime())) return value;
  if (includeTime) {
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function GlassDatePicker({
  id,
  value,
  onChange,
  includeTime = false,
  required = false,
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  includeTime?: boolean;
  required?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const selectedDate = parseValue(value, includeTime);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  useEffect(() => {
    if (open) {
      const d = parseValue(value, includeTime);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [open, value, includeTime]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = 304;
    const popH = includeTime ? 380 : 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popH + 12 || rect.top < popH + 12
        ? Math.min(rect.bottom + 8, window.innerHeight - popH - 12)
        : Math.max(12, rect.top - popH - 8);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
    setCoords({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, includeTime]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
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

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells: { day: number; monthOffset: -1 | 0 | 1 }[] = [];
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    cells.push({ day: daysInPrevMonth - i, monthOffset: -1 });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, monthOffset: 0 });
  }
  while (cells.length < 42) {
    cells.push({ day: cells.length - (firstDayOfMonth + daysInMonth) + 1, monthOffset: 1 });
  }

  const today = new Date();
  const selY = selectedDate.getFullYear();
  const selM = selectedDate.getMonth();
  const selD = selectedDate.getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (day: number, monthOffset: -1 | 0 | 1) => {
    const next = new Date(viewYear, viewMonth + monthOffset, day, selectedDate.getHours(), selectedDate.getMinutes());
    onChange(includeTime ? formatDateTimeValue(next) : formatDateValue(next));
    if (!includeTime) setOpen(false);
    else {
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    }
  };

  const updateTime = (hours: number, minutes: number) => {
    const clampedH = Math.max(0, Math.min(23, Number.isNaN(hours) ? 0 : hours));
    const clampedM = Math.max(0, Math.min(59, Number.isNaN(minutes) ? 0 : minutes));
    const next = new Date(selY, selM, selD, clampedH, clampedM);
    onChange(formatDateTimeValue(next));
  };

  return (
    <>
      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((p) => !p)}
          className="glass-field h-10 w-full rounded-full px-4 text-sm flex items-center justify-between gap-2 text-left focus:outline-none"
        >
          <span className="truncate tabular-nums" style={{ color: value ? "var(--text-primary)" : "var(--text-secondary)" }}>
            {formatDisplay(value, includeTime)}
          </span>
          <Calendar className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
        </button>
        {required && (
          <input
            tabIndex={-1}
            aria-hidden="true"
            required
            value={value}
            onChange={() => {}}
            className="sr-only"
          />
        )}
      </div>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Calendar picker"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 304,
              zIndex: 140,
            }}
            className="glass-modal rounded-3xl p-4 animate-expand-down origin-top"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="glass-filter-pill h-8 w-8 rounded-full inline-flex items-center justify-center"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span
                className="text-sm font-semibold tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                {MONTHS[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="glass-filter-pill h-8 w-8 rounded-full inline-flex items-center justify-center"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday labels */}
            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
              {WEEKDAYS.map((wd) => (
                <span
                  key={wd}
                  className="text-[11px] font-medium py-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {wd}
                </span>
              ))}
            </div>

            {/* Day grid (all rounded-full, zero sharp corners) */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, idx) => {
                const cellDate = new Date(viewYear, viewMonth + cell.monthOffset, cell.day);
                const isSelected =
                  Boolean(value) &&
                  cellDate.getFullYear() === selY &&
                  cellDate.getMonth() === selM &&
                  cellDate.getDate() === selD;
                const isToday =
                  cellDate.getFullYear() === today.getFullYear() &&
                  cellDate.getMonth() === today.getMonth() &&
                  cellDate.getDate() === today.getDate();

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectDay(cell.day, cell.monthOffset)}
                    className="h-8 w-8 mx-auto rounded-full text-xs font-medium tabular-nums inline-flex items-center justify-center transition-all duration-150"
                    style={{
                      background: isSelected
                        ? "linear-gradient(135deg, #ec4899 0%, #a855f7 55%, #3b82f6 100%)"
                        : isToday
                        ? "rgba(168, 85, 247, 0.18)"
                        : "transparent",
                      color: isSelected
                        ? "#FFFFFF"
                        : cell.monthOffset === 0
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                      opacity: cell.monthOffset === 0 || isSelected ? 1 : 0.42,
                      border: isToday && !isSelected ? "1px solid rgba(168, 85, 247, 0.45)" : "1px solid transparent",
                      boxShadow: isSelected
                        ? "0 0 16px rgba(168, 85, 247, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.35)"
                        : "none",
                    }}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Optional time controls */}
            {includeTime && (
              <div
                className="mt-3 pt-3 flex items-center justify-between gap-2"
                style={{ borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}
              >
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Clock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                  Time
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    aria-label="Hour"
                    value={pad2(selectedDate.getHours())}
                    onChange={(e) => updateTime(parseInt(e.target.value, 10), selectedDate.getMinutes())}
                    className="glass-field h-8 w-14 rounded-full text-center text-xs font-medium tabular-nums focus:outline-none"
                  />
                  <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                    :
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    aria-label="Minute"
                    value={pad2(selectedDate.getMinutes())}
                    onChange={(e) => updateTime(selectedDate.getHours(), parseInt(e.target.value, 10))}
                    className="glass-field h-8 w-14 rounded-full text-center text-xs font-medium tabular-nums focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Footer actions */}
            <div className="mt-3 pt-2.5 flex items-center justify-between gap-2" style={{ borderTop: "1px solid rgba(255, 255, 255, 0.08)" }}>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  onChange(includeTime ? formatDateTimeValue(now) : formatDateValue(now));
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  if (!includeTime) setOpen(false);
                }}
                className="glass-filter-pill h-7 px-3 rounded-full text-[11px] font-medium"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-glow-primary h-7 px-3.5 rounded-full text-[11px] font-medium text-white"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
