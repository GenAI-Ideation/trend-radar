"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, Check, Info, X } from "lucide-react";

export type ToastTone = "success" | "info" | "error";

export interface ToastPayload {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (payload: ToastPayload) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      pushToast: () => {},
    };
  }
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description, tone = "success", durationMs = 2800 }: ToastPayload) => {
      const id = nextIdRef.current++;
      setItems((prev) => [...prev.slice(-2), { id, title, description, tone }]);

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Floating Non-Blocking Toast Viewport */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-5 z-[95] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6"
      >
        {items.map((item) => {
          const iconBg =
            item.tone === "error"
              ? "bg-rose-500/15 text-rose-500 dark:text-rose-300"
              : item.tone === "info"
                ? "bg-sky-500/15 text-sky-600 dark:text-sky-300"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300";

          return (
            <div
              key={item.id}
              role={item.tone === "error" ? "alert" : "status"}
              data-toast-item="true"
              className="toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-[var(--ink-primary)] backdrop-blur-xl sm:w-auto sm:min-w-[270px]"
              style={{
                boxShadow: "var(--shadow-toast)",
              }}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${iconBg}`}
              >
                {item.tone === "error" ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : item.tone === "info" ? (
                  <Info className="h-3.5 w-3.5" />
                ) : (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                )}
              </span>

              <div className="min-w-0 flex-1 pr-1">
                <p className="text-[13px] font-semibold leading-snug text-[var(--ink-primary)]">
                  {item.title}
                </p>
                {item.description && (
                  <p className="mt-0.5 text-[11.5px] font-normal leading-snug text-[var(--ink-muted)]">
                    {item.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="알림 닫기"
                className="-mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.95]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
