"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase/client";

type AuthError = { code?: string };

function readableAuthError(cause: unknown) {
  const code = (cause as AuthError)?.code;
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") return "The email address or password is incorrect.";
  if (code === "auth/email-already-in-use") return "An account already exists with this email. Sign in instead.";
  if (code === "auth/invalid-email") return "Enter a valid email address.";
  if (code === "auth/weak-password") return "Choose a stronger password with at least 8 characters.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a moment and try again.";
  if (code === "auth/network-request-failed") return "A network error interrupted the request. Check your connection and try again.";
  if (code === "auth/user-disabled") return "This account is disabled. Contact your platform administrator.";
  return cause instanceof Error ? cause.message : "Authentication failed. Please try again.";
}

export default function AuthForm({ mode, destination, privateMode }: { mode: "login" | "register"; destination?: string; privateMode?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const router = useRouter();
  const registering = mode === "register";

  async function establishSession(user: Awaited<ReturnType<typeof signInWithEmailAndPassword>>["user"]) {
    let token = await user.getIdToken(true);
    let response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token, displayName: user.displayName }),
    });
    if (response.status === 409) {
      token = await user.getIdToken(true);
      response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token, displayName: user.displayName }),
      });
    }
    const payload = await response.json() as { error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Could not establish a secure session.");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const auth = getFirebaseAuth();
    try {
      if (registering) {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: name.trim() });
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setMessage("Your account has been created. Check your inbox and verify your email address before signing in.");
      } else {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        await credential.user.reload();
        if (!credential.user.emailVerified) {
          await signOut(auth);
          throw new Error("Verify your email address using the link we sent before signing in.");
        }
        await establishSession(credential.user);
        router.replace(destination ?? "/onboarding");
        router.refresh();
      }
    } catch (cause) {
      setError(readableAuthError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError(""); setMessage("");
    if (!email.trim()) {
      setError("Enter your email address first. We will send the password reset link there.");
      return;
    }
    setResetBusy(true);
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
      setMessage("If an account exists for this address, a password reset email has been sent.");
    } catch (cause) {
      setError(readableAuthError(cause));
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0c0e11] px-4 py-8 text-[#f5f3ee] sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_12%,rgba(216,173,88,.13),transparent_38%),radial-gradient(ellipse_at_90%_85%,rgba(67,79,94,.13),transparent_35%)]"/>
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-white/[.09] bg-[#121519] shadow-2xl shadow-black/50 lg:grid-cols-[.92fr_1.08fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[.07] bg-[#171a1f] p-10 lg:flex">
          <div className="absolute -right-24 top-24 h-64 w-64 rounded-full border border-[#f2b84b]/10"/><div className="absolute -right-12 top-36 h-40 w-40 rounded-full border border-[#f2b84b]/10"/>
          <div>
            <Link href={privateMode ? "/founder-access" : "/"} className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#f2b84b]/45 bg-[#f2b84b]/10 text-lg font-bold text-[#ffd27a]">S</span>
              <span><span className="block text-sm font-bold tracking-[.16em]">SPARK <span className="text-[#f2b84b]">REPAIRDESK</span></span><span className="mt-1 block text-[9px] tracking-[.2em] text-white/35">BUSINESS OPERATIONS</span></span>
            </Link>
            <div className="mt-20 max-w-sm">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#f2b84b]/20 bg-[#f2b84b]/[.07] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[.15em] text-[#ffd27a]"><Sparkles size={12}/> {privateMode ? "Private platform access" : "One connected workspace"}</span>
              <h2 className="mt-7 text-4xl font-semibold leading-[1.12] tracking-tight">{privateMode ? "Platform oversight starts here." : registering ? "Build a more organised business." : "Your business, ready for the day."}</h2>
              <p className="mt-5 text-sm leading-7 text-white/45">{privateMode ? "A restricted sign-in gateway for authorised Spark Stack platform operators." : "Keep repairs, sales, inventory and your team connected as your business grows."}</p>
            </div>
          </div>
          <div className="relative">
            <div className="flex items-center gap-3 rounded-xl border border-white/[.08] bg-white/[.025] p-4">
              <span className="rounded-lg bg-[#f2b84b]/10 p-2.5 text-[#f2b84b]"><ShieldCheck size={18}/></span>
              <div><p className="text-xs font-medium text-white/75">{privateMode ? "Restricted operator access" : "Structured access controls"}</p><p className="mt-1 text-[10px] text-white/35">{privateMode ? "Platform-owner and assigned operator roles" : "Business workspaces with role-based permissions"}</p></div>
            </div>
            <p className="mt-5 text-[9px] tracking-[.18em] text-white/25">SPARK STACK INTERNATIONAL TECH FIRM</p>
          </div>
        </aside>

        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mb-9 flex items-center justify-between lg:justify-end">
            <Link href={privateMode ? "/founder-access" : "/"} className="inline-flex items-center gap-2 text-xs text-white/40 transition hover:text-white/75 lg:hidden"><ArrowLeft size={14}/> {privateMode ? "Private gateway" : "Home"}</Link>
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.14em] text-white/30"><LockKeyhole size={12}/> Secure access</span>
          </div>
          <div className="mx-auto max-w-md">
            <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-xl border border-[#f2b84b]/25 bg-[#f2b84b]/[.08] text-[#f2b84b]"><KeyRound size={21}/></div>
            <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#f2b84b]">{privateMode ? "Authorised operators" : registering ? "Start your 7-day free trial" : "Welcome back"}</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">{registering ? "Create your account" : "Sign in to RepairDesk"}</h1>
            <p className="mt-3 text-sm leading-6 text-white/45">{registering ? "Create your owner account, then configure your business workspace." : privateMode ? "Sign in with your authorised platform operator account." : "Access your business workspace and continue where your team left off."}</p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              {registering && <label className="block text-xs font-medium text-white/65"><span className="mb-2 flex items-center gap-2"><UserRound size={14} className="text-white/35"/> Full name</span><input required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Your full name" className="w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#f2b84b]/60 focus:ring-2 focus:ring-[#f2b84b]/10"/></label>}
              <label className="block text-xs font-medium text-white/65"><span className="mb-2 flex items-center gap-2"><Mail size={14} className="text-white/35"/> Email address</span><input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@business.com" className="w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#f2b84b]/60 focus:ring-2 focus:ring-[#f2b84b]/10"/></label>
              <label className="block text-xs font-medium text-white/65"><span className="mb-2 flex items-center gap-2"><LockKeyhole size={14} className="text-white/35"/> Password</span><span className="relative block"><input required type={showPassword ? "text" : "password"} minLength={registering ? 8 : undefined} autoComplete={registering ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={registering ? "At least 8 characters" : "Enter your password"} className="w-full rounded-xl border border-white/10 bg-[#0c0e11] px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#f2b84b]/60 focus:ring-2 focus:ring-[#f2b84b]/10"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/35 transition hover:bg-white/[.06] hover:text-white/75">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>{registering && <span className="mt-2 block text-[10px] text-white/30">Use at least 8 characters.</span>}</label>

              {!registering && <div className="flex justify-end"><button type="button" disabled={resetBusy} onClick={resetPassword} className="text-xs text-[#ffd27a]/80 transition hover:text-[#ffd27a] disabled:opacity-50">{resetBusy ? "Sending reset link…" : "Forgot password?"}</button></div>}
              {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.07] p-3.5 text-xs leading-5 text-red-200">{error}</p>}
              {message && <p role="status" className="rounded-xl border border-[#f2b84b]/20 bg-[#f2b84b]/[.07] p-3.5 text-xs leading-5 text-[#ffd27a]">{message}</p>}
              <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2b84b] px-4 py-3.5 text-sm font-semibold text-[#171717] shadow-lg shadow-[#f2b84b]/10 transition hover:bg-[#ffd27a] disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Please wait…" : registering ? "Create account" : "Sign in"}{!busy && <ArrowRight size={16}/>}</button>
            </form>

            {!privateMode && <p className="mt-7 text-center text-xs text-white/40">{registering ? "Already have an account?" : "New to RepairDesk?"} <Link className="font-medium text-[#ffd27a] hover:underline" href={registering ? "/login" : "/register"}>{registering ? "Sign in" : "Create an account"}</Link></p>}
            {privateMode && <p className="mt-7 rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-center text-[10px] leading-5 text-white/30">Authorised platform operators only. Business accounts cannot access this console.</p>}
            {!privateMode && <p className="mt-8 text-center text-[10px] text-white/25">By continuing, you agree to use the platform in accordance with your business access and account permissions.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
