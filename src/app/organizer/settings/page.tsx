import { redirect } from "next/navigation";

export default async function OrganizerSettingsRedirect({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>;
}) {
  const params = await searchParams;
  if (params.club) {
    redirect(`/organizer/clubs/${encodeURIComponent(params.club)}`);
  }
  redirect("/organizer/clubs");
}
