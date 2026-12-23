import { ShieldCheck, TrendingUp, UserPlus, Users } from "lucide-react";
import { listOrganizerPlayers } from "@/lib/data";
import { formatNumber } from "@/lib/utils";
import { OrganizerHeader, OrgStat } from "@/components/organizer/OrganizerUI";
import { OrganizerPlayersTable } from "@/components/organizer/OrganizerPlayersTable";
import { hasCapability } from "@/lib/api/auth";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { redirect } from "next/navigation";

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
        eyebrow="База игроков"
        title="Игроки"
        description="Добавляйте участников без регистрации, связывайте заготовку с заявкой. Удаление обезличивает аккаунт («Удалённый аккаунт») во всех списках."
      />
      <div className="space-y-7 px-4 py-7 md:px-8 lg:px-10">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
          <OrgStat label="Игроков в базе" value={players.length} hint="активные профили" icon={<Users className="size-4" />} tone="neutral" />
          <OrgStat label="Средний рейтинг" value={averageRating} hint={`${formatNumber(totalMatches)} матчей сыграно`} icon={<TrendingUp className="size-4" />} />
          <OrgStat label="Без аккаунта" value={placeholders} hint="ждут объединения с заявкой" icon={<UserPlus className="size-4" />} tone="positive" />
          <OrgStat label="Ждут проверки" value={pendingVerification} hint="профили без подтверждения" icon={<ShieldCheck className="size-4" />} tone={pendingVerification ? "warning" : "neutral"} />
        </div>

        <OrganizerPlayersTable
          players={players}
          canEditCapabilities={Boolean(session?.canEditCapabilities)}
          canWipe={Boolean(session && hasCapability(session, "wipe"))}
        />
      </div>
    </>
  );
}
