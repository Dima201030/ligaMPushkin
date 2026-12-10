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
import {
  TIPS_STORAGE_KEY,
  completeTip,
  dismissTip,
  markTipShown,
  readTipState,
  resetAllTips,
  resetTip,
  shouldShowTipInState,
  subscribeTips,
  type TipRules,
  type TipState,
} from "@/lib/tips/store";

type TipApi = {
  ready: boolean;
  revision: number;
  state: TipState;
  dismiss: (id: string) => void;
  complete: (id: string) => void;
  reset: (id: string) => void;
  resetAll: () => void;
};

const TipContext = createContext<TipApi | null>(null);

/**
 * Shared tip state, backed by localStorage. Tips are hidden during server
 * rendering and until the stored state has been read, so markup never
 * depends on the visitor's previous sessions during hydration.
 */
export function TipProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TipState>(() => readTipState());
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    setState(readTipState());
    setReady(true);

    const unsubscribe = subscribeTips(() => setState(readTipState()));
    const onStorage = (event: StorageEvent) => {
      if (event.key === TIPS_STORAGE_KEY) setState(readTipState());
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    setState(dismissTip(id));
  }, []);

  const complete = useCallback((id: string) => {
    setState(completeTip(id));
  }, []);

  const reset = useCallback((id: string) => {
    setState(resetTip(id));
    setRevision((value) => value + 1);
  }, []);

  const resetAll = useCallback(() => {
    setState(resetAllTips());
    setRevision((value) => value + 1);
  }, []);

  const api = useMemo(
    () => ({ ready, revision, state, dismiss, complete, reset, resetAll }),
    [ready, revision, state, dismiss, complete, reset, resetAll],
  );

  return <TipContext.Provider value={api}>{children}</TipContext.Provider>;
}

export function useTips(): TipApi | null {
  return useContext(TipContext);
}

/**
 * Inline explainer that follows TipKit rules: shown once by default,
 * dismissible, and invalidated when the explained action is completed.
 */
export function Tip({
  id,
  title,
  children,
  actionLabel,
  onAction,
  dismissLabel = "Понятно",
  rules,
  className,
}: {
  id: string;
  title: string;
  children: ReactNode;
  /** Primary action; completing it marks the tip as no longer needed. */
  actionLabel?: string;
  onAction?: () => void;
  dismissLabel?: string;
  rules?: TipRules;
  className?: string;
}) {
  const tips = useTips();
  const [open, setOpen] = useState(false);
  const lastRevision = useRef<number | null>(null);
  const rulesKey = JSON.stringify(rules ?? {});

  useEffect(() => {
    if (!tips?.ready) return;
    if (lastRevision.current === tips.revision) return;
    lastRevision.current = tips.revision;

    const parsedRules = JSON.parse(rulesKey) as TipRules;
    if (!shouldShowTipInState(id, readTipState(), parsedRules, Date.now())) {
      setOpen(false);
      return;
    }
    markTipShown(id);
    setOpen(true);
  }, [tips?.ready, tips?.revision, id, rulesKey]);

  if (!tips?.ready || !open) return null;

  function closeWith(mark: () => void) {
    mark();
    setOpen(false);
  }

  return (
    <aside className={cn("tip-card", className)} role="note" aria-label={title}>
      <div className="tip-head">
        <p className="eyebrow eyebrow-plain tip-eyebrow">Подсказка</p>
        <button
          type="button"
          className="tip-close"
          aria-label="Скрыть подсказку"
          onClick={() => closeWith(() => tips?.dismiss(id))}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="tip-title">{title}</p>
      <div className="tip-body">{children}</div>
      <div className="tip-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => closeWith(() => tips?.complete(id))}
        >
          {dismissLabel}
        </button>
        {actionLabel ? (
          <button
            type="button"
            className="tip-action-link"
            onClick={() => {
              closeWith(() => tips?.complete(id));
              onAction?.();
            }}
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </aside>
  );
}

/** Lets the visitor bring dismissed tips back from settings. */
export function ResetTipsButton({ className }: { className?: string }) {
  const tips = useTips();
  if (!tips?.ready) return null;
  return (
    <button
      type="button"
      className={cn("btn btn-secondary btn-sm", className)}
      onClick={() => tips.resetAll()}
    >
      Показать подсказки снова
    </button>
  );
}
