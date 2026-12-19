"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function PrintSheetActions({ tournamentId }: { tournamentId: string }) {
  return (
    <div className="print-sheet-toolbar no-print">
      <Link href={`/organizer/tournaments/${tournamentId}`} className="btn btn-secondary btn-sm">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        К турниру
      </Link>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
        <Printer className="size-3.5" aria-hidden="true" />
        Печать
      </button>
    </div>
  );
}
