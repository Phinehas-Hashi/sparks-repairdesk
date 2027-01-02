import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { acceptInvitation } from "./actions";
import InvitationRegistration from "./invitation-registration";

export default async function InvitationAcceptancePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) redirect("/login?error=invalid_invitation");
  const user = await getVerifiedFirebaseUser();
  return <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
    <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191b1f] p-7">
      <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Spark Fix</p>
      <h1 className="mt-3 text-2xl font-semibold">Join a business team</h1>
      <p className="mt-2 text-sm leading-6 text-white/45">Your business owner has already assigned your workspace, role and branch. Create your account with the invited email, verify it, and join automatically.</p>
      {user ? <form action={acceptInvitation} className="mt-6"><input type="hidden" name="token" value={token}/><button type="submit" className="w-full rounded-xl bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-[#17130a]">Accept invitation and join workspace</button></form> : <div className="mt-6"><InvitationRegistration token={token}/></div>}
      <p className="mt-5 text-center text-[10px] text-white/30">Invitations are single-use and expire after seven days. If you were not expecting this invitation, close this page.</p>
      <p className="mt-4 text-center"><Link href="/" className="text-xs text-white/40 hover:text-white/70">Return to Spark Fix</Link></p>
    </section>
  </main>;
}
