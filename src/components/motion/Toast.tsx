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
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "neutral" | "positive" | "negative" | "warning";

export type ToastInput = {
  /** Short headline. The message is rendered below it. */
  title?: string;
  message: string;
  /** Optional second line with details. */
  description?: string;
  tone?: ToastTone;
  /** Auto-dismiss delay in ms. Notifications with an action stay longer. */
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
};

type ToastItem = ToastInput & {
  id: number;
  tone: ToastTone;
};

type ToastApi = {
  push: (input: string | ToastInput, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const MAX_VISIBLE = 4;
const DEFAULT_DURATION = 4800;
const ACTION_DURATION = 8000;
const ATTENTION_DURATION = 6400;

let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (input: string | ToastInput, tone: ToastTone = "neutral") => {
      const payload: ToastInput = typeof input === "string" ? { message: input, tone } : input;
      const itemTone = payload.tone ?? tone;
      const id = ++toastId;
      const item: ToastItem = { ...payload, id, tone: itemTone };

      setItems((prev) => {
        const next = [...prev, item];
        const overflow = next.slice(0, Math.max(0, next.length - MAX_VISIBLE));
        for (const dropped of overflow) {
          const timer = timers.current.get(dropped.id);
          if (timer !== undefined) {
            window.clearTimeout(timer);
            timers.current.delete(dropped.id);
          }
        }
        return next.slice(-MAX_VISIBLE);
      });

      const duration =
        payload.duration ??
        (payload.action
          ? ACTION_DURATION
          : itemTone === "negative" || itemTone === "warning"
            ? ATTENTION_DURATION
            : DEFAULT_DURATION);

      const timer = window.setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) window.clearTimeout(timer);
      activeTimers.clear();
    };
  }, []);

  const api = useMemo(() => ({ push, dismiss }), [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-relevant="additions">
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === "negative" || item.tone === "warning" ? "alert" : "status"}
            className={cn(
              "toast-item",
              item.title && "toast-item-rich",
              item.tone === "positive" && "toast-positive",
              item.tone === "negative" && "toast-negative",
              item.tone === "warning" && "toast-warning",
            )}
          >
            <div className="toast-head">
              <div className="min-w-0">
                {item.title ? <p className="toast-title">{item.title}</p> : null}
                <p className={cn("toast-message", item.title && "toast-message-sub")}>
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                className="toast-close"
                aria-label="Закрыть уведомление"
                onClick={() => dismiss(item.id)}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            {item.description ? <p className="toast-description">{item.description}</p> : null}
            {item.action ? (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  item.action?.onClick();
                  dismiss(item.id);
                }}
              >
                {item.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      push: () => {
        /* no-op outside provider */
      },
      dismiss: () => {
        /* no-op outside provider */
      },
    };
  }
  return ctx;
}
