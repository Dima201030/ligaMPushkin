"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { fetchSwitchState } from "@/lib/api/admin-switches";
import { SWITCH_EVENT, SWITCH_STORAGE_KEY } from "@/lib/live-ui";

function applyHidden(disabled: Set<string>) {
  document.querySelectorAll<HTMLElement>("[data-switch]").forEach((node) => {
    const keys = (node.dataset.switch ?? "").split(/\s+/).filter(Boolean);
    node.hidden = keys.some((key) => disabled.has(key));
  });
}

export function PublicSwitchHider() {
  const router = useRouter();

  useEffect(() => {
    let disabled = new Set<string>();
    let cancelled = false;

    const load = async (restore = false) => {
      const state = await fetchSwitchState();
      if (cancelled) return;
      const next = new Set(state.disabled.map((item) => `${item.kind}:${item.key}`));
      const cameBack = restore && [...disabled].some((key) => !next.has(key));
      disabled = next;
      applyHidden(disabled);
      if (cameBack) router.refresh();
    };

    void load();
    const onStorage = (event: StorageEvent) => {
      if (event.key === SWITCH_STORAGE_KEY) void load(true);
    };
    const onSwitch = () => {
      void load(true);
    };
    const onFocus = () => {
      void load(true);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SWITCH_EVENT, onSwitch);
    window.addEventListener("focus", onFocus);
    const observer = new MutationObserver(() => applyHidden(disabled));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SWITCH_EVENT, onSwitch);
      window.removeEventListener("focus", onFocus);
      observer.disconnect();
    };
  }, [router]);

  return null;
}
