import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { acceptInvitation } from "./actions";

export default async function InvitationAcceptancePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) redirect("/login?error=invalid_invitation");
  const user = await getVerifiedFirebaseUser();
  return <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
    <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191b1f] p-7">
      <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Spark RepairDesk</p>
      <h1 className="mt-3 text-2xl font-semibold">Join a business team</h1>
      <p className="mt-2 text-sm leading-6 text-white/45">Accept this invitation using the same verified email address the business owner invited. Invitations can only be accepted once and expire after seven days.</p>
      {!user ? <Link href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`} className="mt-6 block rounded-xl bg-[#d8ad58] px-4 py-3 text-center text-sm font-semibold text-[#17130a]">Sign in to continue</Link> : <form action={acceptInvitation} className="mt-6"><input type="hidden" name="token" value={token}/><button type="submit" className="w-full rounded-xl bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-[#17130a]">Accept invitation</button></form>}
      <p className="mt-5 text-center text-[10px] text-white/30">If you were not expecting this invitation, you can safely close this page.</p>
    </section>
  </main>;
}
