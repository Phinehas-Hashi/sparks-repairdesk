"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, reload, sendEmailVerification, updateProfile } from "firebase/auth";
import { ArrowRight, Building2, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { acceptInvitation } from "./actions";

type InvitationPreview = {
  email: string;
  businessName: string;
  role: string;
  branches: string[];
  expiresAt: string;
};

export default function InvitationRegistration({ token }: { token: string }) {
  const [invitation, setInvitation] = useState<InvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [stage, setStage] = useState<"register" | "verify">("register");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const invitePath = `/invite/${token}`;

  useEffect(() => {
    let active = true;
    fetch(`/api/invitations/${token}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json() as InvitationPreview & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "This invitation is unavailable.");
        if (!active) return;
        setInvitation(payload);
        setEmail(payload.email);
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load invitation."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!invitation) return;
    if (email.trim().toLowerCase() !== invitation.email.toLowerCase()) {
      setError("Use the exact email address the business owner invited.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const credential = await createUserWithEmailAndPassword(auth, invitation.email, password);
      await updateProfile(credential.user, { displayName: name.trim() });
      await sendEmailVerification(credential.user, {
        url: `${window.location.origin}${invitePath}?verified=1`,
        handleCodeInApp: false,
      });
      setStage("verify");
    } catch (cause) {
      const code = (cause as { code?: string })?.code;
      if (code === "auth/email-already-in-use") {
        setError("An account already exists for this email. Sign in with that account to accept the invitation.");
      } else if (code === "auth/weak-password") {
        setError("Choose a stronger password with at least 8 characters.");
      } else if (code === "auth/invalid-email") {
        setError("The invited email address is not valid. Ask the business owner to check the invitation.");
      } else {
        setError(cause instanceof Error ? cause.message : "We could not create your account. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function verifyAndJoin() {
    setBusy(true);
    setError("");
    let readyToAccept = false;
    try {
      const auth = getFirebaseAuth();
      const user = auth.currentUser;
      if (!user) throw new Error("Your registration session has expired. Sign in with the invited email and return to this invitation.");
      await reload(user);
      if (!user.emailVerified) {
        throw new Error("Your email is not verified yet. Open the verification link in your inbox, then try again.");
      }

      let idToken = await user.getIdToken(true);
      let response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken, displayName: user.displayName }),
      });
      if (response.status === 409) {
        idToken = await user.getIdToken(true);
        response = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ idToken, displayName: user.displayName }),
        });
      }
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "We could not establish your secure session.");
      readyToAccept = true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We could not complete your invitation.");
    } finally {
      setBusy(false);
    }

    if (readyToAccept) {
      const formData = new FormData();
      formData.set("token", token);
      await acceptInvitation(formData);
      router.refresh();
    }
  }

  if (loading) return <p className="py-8 text-center text-sm text-white/45">Checking your invitation…</p>;
  if (error && !invitation) return <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.07] p-4 text-sm text-red-200">{error}<p className="mt-3"><Link href="/login" className="underline">Go to sign in</Link></p></div>;
  if (!invitation) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/[.08] bg-white/[.025] p-4">
        <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#d8ad58]"><Building2 size={13}/> Your invitation</p>
        <p className="text-base font-semibold text-white">{invitation.businessName}</p>
        <p className="mt-1 text-xs text-white/50">{invitation.role}</p>
        <p className="mt-2 text-xs text-white/40">Branch access: {invitation.branches.length ? invitation.branches.join(", ") : "All branches"}</p>
        <p className="mt-3 text-[10px] text-white/30">Invited email: {invitation.email}</p>
      </div>

      {stage === "register" ? (
        <>
          <div>
            <h2 className="text-lg font-semibold">Create your staff account</h2>
            <p className="mt-2 text-xs leading-5 text-white/45">Use the invited email and choose your own password. Your business and branch access will be assigned automatically after verification.</p>
          </div>
          <form onSubmit={register} className="space-y-4">
            <label className="block text-xs font-medium text-white/65">Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your full name" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/60"/></label>
            <label className="block text-xs font-medium text-white/65">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/60"/></label>
            <label className="block text-xs font-medium text-white/65">Create password<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/60"/></label>
            <label className="block text-xs font-medium text-white/65">Confirm password<input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/60"/></label>
            {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.07] p-3 text-xs text-red-200">{error}</p>}
            <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8ad58] px-4 py-3.5 text-sm font-semibold text-[#17130a] disabled:opacity-50">{busy ? "Creating account…" : "Create account and verify email"}<ArrowRight size={15}/></button>
          </form>
          <p className="text-center text-xs text-white/40">Already have an account? <Link href={`/login?next=${encodeURIComponent(invitePath)}`} className="font-medium text-[#ffd27a] hover:underline">Sign in</Link></p>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#d8ad58]/20 bg-[#d8ad58]/[.06] p-4">
            <Mail size={19} className="mt-0.5 shrink-0 text-[#ffd27a]"/>
            <div><h2 className="text-sm font-semibold text-white">Verify your email address</h2><p className="mt-1 text-xs leading-5 text-white/50">We sent a verification link to {invitation.email}. Open it, then return here and select the button below. Your account will join this business automatically.</p></div>
          </div>
          <button type="button" disabled={busy} onClick={verifyAndJoin} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8ad58] px-4 py-3.5 text-sm font-semibold text-[#17130a] disabled:opacity-50">{busy ? "Checking verification…" : "I've verified my email — join business"}<CheckCircle2 size={16}/></button>
          {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.07] p-3 text-xs text-red-200">{error}</p>}
          <p className="text-center text-[10px] text-white/35">Keep this page open while you verify your email.</p>
        </div>
      )}
      <div className="flex items-center gap-2 text-[10px] leading-5 text-white/30"><ShieldCheck size={13} className="shrink-0"/> Your role and branch permissions are set by the business owner and cannot be changed during registration.</div>
    </div>
  );
}
