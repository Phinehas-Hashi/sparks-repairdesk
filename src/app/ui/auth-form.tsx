"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

export default function AuthForm({ mode, destination, privateMode }: { mode: "login" | "register"; destination?: string; privateMode?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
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
        setMessage("Account created. Check your email and verify your address before signing in.");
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
      setError(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191b1f] p-7 shadow-2xl">
        <Link href="/" className="mb-8 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d8ad58]/50 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</div><div><p className="text-sm font-bold tracking-[.16em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p><p className="mt-1 text-[10px] text-white/40">BUSINESS OPERATIONS PLATFORM</p></div></Link>
        <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">{registering ? "Start your 7-day trial" : "Secure workspace access"}</p>
        <h1 className="mt-2 text-2xl font-semibold">{registering ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-white/45">{registering ? "Register your owner account, then set up your business." : "Sign in to continue to your business workspace."}</p>
        {registering && <label className="mt-6 block text-xs text-white/60">Full name<input required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/></label>}
        <label className="mt-5 block text-xs text-white/60">Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/></label>
        <label className="mt-4 block text-xs text-white/60">Password<input required type="password" minLength={8} autoComplete={registering ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/><span className="mt-1 block text-[10px] text-white/30">At least 8 characters.</span></label>
        {error && <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-lg border border-[#d8ad58]/20 bg-[#d8ad58]/10 p-3 text-xs text-[#f0cb7b]">{message}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-[#171717] disabled:opacity-50">{busy ? "Please wait..." : registering ? "Create account" : "Sign in"}</button>
        {!privateMode && <p className="mt-6 text-center text-xs text-white/40">{registering ? "Already registered?" : "New to RepairDesk?"} <Link className="text-[#f0cb7b] hover:underline" href={registering ? "/login" : "/register"}>{registering ? "Sign in" : "Create an account"}</Link></p>}
        {privateMode && <p className="mt-6 text-center text-[10px] text-white/30">Authorised platform operators only. Shop accounts cannot access this console.</p>}
      </form>
    </main>
  );
}
