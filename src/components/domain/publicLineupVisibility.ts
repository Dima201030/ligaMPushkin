import type { TeamTie } from "@/lib/types";

/** Public redaction is decided by the API (`lineupHidden`). Do not re-gate on publish flags. */
export function canSeePublicLineup(tie: Pick<TeamTie, "lineupHidden">) {
  return !tie.lineupHidden;
}
