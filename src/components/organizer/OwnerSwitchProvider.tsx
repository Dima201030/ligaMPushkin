"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchSwitchState } from "@/lib/api/admin-switches";
import { SWITCH_EVENT, SWITCH_STORAGE_KEY, broadcastSwitchChange, type SwitchChangeDetail } from "@/lib/live-ui";

type SwitchItem = { kind: string; key: string };

type OwnerSwitchValue = {
  owner: boolean;
  disabledTabs: string[];
  isHidden: (kind: string, key: string) => boolean;
  applySwitch: (kind: string, key: string, enabled: boolean) => void;
};

const OwnerSwitchContext = createContext<OwnerSwitchValue>({
  owner: false,
  disabledTabs: [],
  isHidden: () => false,
  applySwitch: () => undefined,
});

function keyOf(kind: string, key: string) {
  return `${kind}:${key}`;
}

export function OwnerSwitchProvider({
  enabled,
  disabledTabs,
  disabled,
  children,
}: {
  enabled: boolean;
  disabledTabs: string[];
  disabled: SwitchItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [tabs, setTabs] = useState(disabledTabs);
  const [off, setOff] = useState(() => new Set(disabled.map((item) => keyOf(item.kind, item.key))));

  useEffect(() => {
    setTabs(disabledTabs);
  }, [disabledTabs]);

  useEffect(() => {
    setOff(new Set(disabled.map((item) => keyOf(item.kind, item.key))));
  }, [disabled]);

  const reload = useCallback(async () => {
    const state = await fetchSwitchState();
    setTabs(state.disabledTabs);
    setOff(new Set(state.disabled.map((item) => keyOf(item.kind, item.key))));
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SWITCH_STORAGE_KEY) void reload();
    };
    const onFocus = () => {
      void reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, [reload]);

  const applySwitch = useCallback(
    (kind: string, key: string, enabledNow: boolean) => {
      if (kind === "tab") {
        setTabs((current) => {
          if (enabledNow) return current.filter((item) => item !== key);
          return current.includes(key) ? current : [...current, key];
        });
      } else {
        setOff((current) => {
          const next = new Set(current);
          const id = keyOf(kind, key);
          if (enabledNow) next.delete(id);
          else next.add(id);
          return next;
        });
      }
      const detail: SwitchChangeDetail = { kind, key, enabled: enabledNow };
      broadcastSwitchChange(detail);
      if (enabledNow) router.refresh();
    },
    [router],
  );

  useEffect(() => {
    const onLocal = (event: Event) => {
      const detail = (event as CustomEvent<SwitchChangeDetail>).detail;
      if (!detail?.enabled) return;
      void reload();
    };
    window.addEventListener(SWITCH_EVENT, onLocal);
    return () => window.removeEventListener(SWITCH_EVENT, onLocal);
  }, [reload]);

  const value = useMemo<OwnerSwitchValue>(
    () => ({
      owner: enabled,
      disabledTabs: tabs,
      isHidden: (kind, key) => off.has(keyOf(kind, key)),
      applySwitch,
    }),
    [enabled, tabs, off, applySwitch],
  );

  return <OwnerSwitchContext.Provider value={value}>{children}</OwnerSwitchContext.Provider>;
}

export function useOwnerSwitches() {
  return useContext(OwnerSwitchContext).owner;
}

export function useSwitchLive() {
  return useContext(OwnerSwitchContext);
}
