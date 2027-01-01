import { listOrganizerPlayers } from "@/lib/data";
import { formatNumber } from "@/lib/utils";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { OrganizerPlayersTable } from "@/components/organizer/OrganizerPlayersTable";
import { hasCapability } from "@/lib/api/auth";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { redirect } from "next/navigation";
import { IdentityMergePanel } from "@/components/organizer/IdentityMergePanel";
import { SeasonYear } from "@/components/SeasonYear";
import Link from "next/link";

export default async function OrganizerPlayersPage() {
  const session = await requireOrganizerSession();
  if (!hasCapability(session, "players") && !session.canEditCapabilities) {
    redirect("/organizer");
  }
  const players = await listOrganizerPlayers();
  const averageRating = players.length
    ? Math.round(players.reduce((sum, player) => sum + player.rating, 0) / players.length)
    : 0;
  const placeholders = players.filter((player) => player.isPlaceholder).length;
  const pendingVerification = players.filter(
    (player) => !player.isPlaceholder && (player.verificationStatus ?? "pending") === "pending",
  ).length;
  const totalMatches = players.reduce((sum, player) => sum + player.wins + player.losses, 0);

  return (
    <>
      <OrganizerHeader
        eyebrow={<>База · {players.length} игроков · сезон <SeasonYear /></>}
        title="Игроки платформы"
        description="Единый реестр: кто допущен к турнирам, в какой категории играет и как двигается рейтинг. Игроки сами профиль не меняют — правки делает организатор."
        actions={
          <Link href="/organizer/ratings" className="abtn">
            Рейтинг
          </Link>
        }
      />
      <div className="statline">
        <div className="stat">
          <span className="stat-k">Игроков в базе</span>
          <span className="stat-v">{players.length}</span>
          <span className="stat-h">активные профили</span>
        </div>
        <div className="stat">
          <span className="stat-k">Средний рейтинг</span>
          <span className="stat-v">{averageRating || "—"}</span>
          <span className="stat-h">{formatNumber(totalMatches)} матчей сыграно</span>
        </div>
        <div className="stat">
          <span className="stat-k">Без аккаунта</span>
          <span className="stat-v">{placeholders}</span>
          <span className="stat-h">ждут объединения с заявкой</span>
        </div>
        <div className="stat">
          <span className="stat-k">Ждут проверки</span>
          <span className="stat-v">{pendingVerification}</span>
          <span className="stat-h">профили без подтверждения</span>
        </div>
      </div>
      <OrganizerPlayersTable players={players} canWipe={Boolean(session && hasCapability(session, "wipe"))} />
      {hasCapability(session, "identity") ? (
        <div className="adm-legacy org-stack" style={{ marginTop: 22 }}>
          <IdentityMergePanel />
        </div>
      ) : null}
    </>
  );
}
