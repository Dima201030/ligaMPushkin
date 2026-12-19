"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { resetOrganizerTournament } from "@/lib/api/tournaments";
import {
  RESET_CONFIRM_WORD,
  TOURNAMENT_RESET_ACTIONS,
  resetConfirmPhraseOk,
  type TournamentResetScope,
} from "@/lib/tournament-reset";
import { Modal } from "@/components/motion/Modal";

export function TournamentResetPanel({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const router = useRouter();
  const [scope, setScope] = useState<TournamentResetScope | null>(null);
  const [step, setStep] = useState<"ask" | "phrase" | null>(null);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const action = TOURNAMENT_RESET_ACTIONS.find((item) => item.scope === scope) ?? null;
  const phraseOk = resetConfirmPhraseOk(phrase, title);

  function openAsk(next: TournamentResetScope) {
    setScope(next);
    setStep("ask");
    setPhrase("");
    setError(null);
  }

  function closeAll() {
    if (busy) return;
    setStep(null);
    setScope(null);
    setPhrase("");
  }

  async function submitReset() {
    if (!scope || !phraseOk || busy) return;
    setBusy(true);
    setError(null);
    const result = await resetOrganizerTournament(id, scope, phrase.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    closeAll();
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-2 border-t border-line pt-4">
      <p className="text-[0.62rem] leading-relaxed text-ink-faint">
        Сброс доступен только супер-админу. Игроки, заявки и состав турнира не удаляются.
      </p>
      {TOURNAMENT_RESET_ACTIONS.map((item) => (
        <button
          key={item.scope}
          type="button"
          className="btn btn-ghost w-full text-negative hover:border-negative"
          onClick={() => openAsk(item.scope)}
          disabled={busy}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {item.button}
        </button>
      ))}

      {error && (
        <p role="alert" className="border border-negative/40 px-3 py-2 text-[0.7rem] text-negative">
          {error}
        </p>
      )}

      <Modal
        open={step === "ask"}
        title={`Точно сбросить «${title}»?`}
        onClose={closeAll}
        confirmLabel="Продолжить"
        cancelLabel="Отмена"
        onConfirm={() => {
          setPhrase("");
          setStep("phrase");
        }}
      >
        {action?.detail} Это действие необратимо.
      </Modal>

      <Modal
        open={step === "phrase"}
        title={action?.title ?? "Подтвердите сброс"}
        onClose={closeAll}
        cancelLabel="Отмена"
      >
        <p>
          Введите название турнира <span className="font-medium text-ink">{title}</span> или слово{" "}
          <span className="font-medium text-ink">{RESET_CONFIRM_WORD}</span>. Без этого сброс не
          выполнится.
        </p>
        <label className="mt-3 block text-[0.7rem] text-ink-muted" htmlFor="tournament-reset-phrase">
          Подтверждение
        </label>
        <input
          id="tournament-reset-phrase"
          className="mt-1 w-full border border-line bg-canvas px-3 py-2 text-sm text-ink"
          value={phrase}
          onChange={(event) => setPhrase(event.target.value)}
          autoComplete="off"
          autoFocus
        />
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!phraseOk || busy}
            onClick={() => void submitReset()}
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Сбросить
          </button>
        </div>
      </Modal>
    </div>
  );
}
