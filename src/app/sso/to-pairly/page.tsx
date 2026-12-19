import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** The former pairly.space matches site is retired. */
export default function SsoToPairlyPage() {
  redirect("/");
}
