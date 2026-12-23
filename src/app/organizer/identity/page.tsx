import { redirect } from "next/navigation";

export default function OrganizerIdentityRedirect() {
  redirect("/organizer/players");
}
