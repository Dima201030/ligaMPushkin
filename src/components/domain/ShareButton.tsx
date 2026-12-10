"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

type State = "idle" | "copied" | "error";

export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [state, setState] = useState<State>("idle");

  function flash(next: State) {
    setState(next);
    window.setTimeout(() => setState("idle"), 2500);
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flash("copied");
    } catch {
      flash("error");
    }
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={share}
      title="Поделиться публикацией"
    >
      {state === "copied" ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Share2 className="size-4" aria-hidden="true" />
      )}
      <span aria-live="polite">
        {state === "copied" ? "Ссылка скопирована" : state === "error" ? "Не удалось скопировать" : "Поделиться"}
      </span>
    </button>
  );
}
