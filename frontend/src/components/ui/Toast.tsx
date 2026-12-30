import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((type: ToastType, message: string) => {
    const id = nextId++;
    setItems((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismiss = (id: number) => setItems((prev) => prev.filter((item) => item.id !== id));

  const value: ToastContextValue = {
    toast: {
      success: (m) => push("success", m),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
    },
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-20 right-4 z-[70] flex flex-col gap-2 sm:bottom-5 sm:right-5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="animate-modal-in pointer-events-auto flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm"
            style={{
              backgroundColor: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              boxShadow: "var(--elevated-shadow)",
              color: "var(--text-primary)",
            }}
          >
            {item.type === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--status-green-fg)" }} />
            )}
            {item.type === "error" && (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--status-red-fg)" }} />
            )}
            {item.type === "info" && (
              <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--status-purple-fg)" }} />
            )}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx.toast;
}
