"use client";

import { useState, useTransition } from "react";
import { Copy, Link2, ShieldCheck } from "lucide-react";
import { issueRepairTrackingToken, revokeRepairTrackingToken } from "./tracking-actions";

export default function TrackingTokenPanel({ ticketId }: { ticketId: string }) {
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [verificationPin, setVerificationPin] = useState("");
  const [message, setMessage] = useState("");
  const [customerConsent, setCustomerConsent] = useState(false);

  function issue() {
    if (!customerConsent) {
      setMessage("Confirm that the customer agreed to receive this tracking link.");
      return;
    }
    setMessage("");
    setLink("");
    setVerificationPin("");
    startTransition(async () => {
      try {
        const result = await issueRepairTrackingToken(ticketId, customerConsent);
        if (!result.ok) {
          setMessage(result.error);
          return;
        }
        const url = new URL("/track", window.location.origin);
        url.hash = new URLSearchParams({ token: result.token }).toString();
        setLink(url.toString());
        setVerificationPin(result.verificationPin);
        setExpiresAt(result.expiresAt);
        setMessage("Link and separate PIN generated. Send the link and PIN through different channels; never put the PIN in the same message as the link.");
      } catch {
        setMessage("Unable to issue a tracking link. Please try again.");
      }
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Tracking link copied.");
    } catch {
      setMessage("Copy was blocked by the browser. Select and copy the link manually.");
    }
  }

  function revoke() {
    if (!window.confirm("Revoke the active customer tracking link? The customer will no longer be able to use it.")) return;
    setMessage("");
    startTransition(async () => {
      try {
        const result = await revokeRepairTrackingToken(ticketId);
        if (!result.ok) {
          setMessage(result.error);
          return;
        }
        setLink("");
        setVerificationPin("");
        setExpiresAt("");
        setMessage("The active tracking link has been revoked.");
      } catch {
        setMessage("Unable to revoke the tracking link. Please try again.");
      }
    });
  }

  return (
    <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck size={16} className="text-[#d8ad58}" />
        <h2 className="text-sm font-semibold">Customer tracking link</h2>
      </div>
      <p className="mt-2 text-xs leading-5 text-white/45">
        Generate a private, 30-day link and a separate six-digit PIN. Give the PIN to the customer in person or through a different channel from the link. A link without the PIN cannot reveal repair details. Re-issuing invalidates previous credentials.
      </p>
      <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-white/60">
        <input type="checkbox" checked={customerConsent} onChange={(event) => setCustomerConsent(event.target.checked)} className="mt-1 accent-[#d8ad58]" />
        The customer has confirmed their contact details and agreed to receive this private tracking link.
      </label>
      <button type="button" onClick={issue} disabled={pending || !customerConsent}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#171717] disabled:opacity-50">
        <Link2 size={14} /> {pending ? "Generating…" : "Generate tracking link"}
      </button>
      <button type="button" onClick={revoke} disabled={pending}
        className="ml-2 mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-400/25 px-4 py-3 text-xs font-semibold text-rose-200 disabled:opacity-50">
        {pending ? "Please wait…" : "Revoke active link"}
      </button>
      {link && (
        <div className="mt-4 space-y-2">
          <label className="block text-[10px] uppercase tracking-wider text-white/35">One-time link · expires {new Date(expiresAt).toLocaleString("en-KE")}</label>
          <textarea readOnly value={link} rows={3}
            className="w-full break-all rounded-lg border border-white/10 bg-[#111214] p-3 text-xs text-white/75" />
          <button type="button" onClick={copy}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-xs font-semibold text-white/75">
            <Copy size={14} /> Copy link
          </button>
          <div className="rounded-lg border border-[#d8ad58]/20 bg-[#d8ad58]/[.06] p-4">
            <p className="text-[10px] uppercase tracking-wider text-[#d8ad58]">Separate customer PIN · show once</p>
            <p className="mt-2 text-2xl font-semibold tracking-[.3em] text-white">{verificationPin}</p>
            <p className="mt-2 text-[11px] leading-5 text-white/45">Give this code separately from the tracking link, preferably in person or on a printed intake receipt. Do not send both in one message.</p>
          </div>
        </div>
      )}
      {message && <p role="status" className="mt-3 text-xs text-white/60">{message}</p>}
    </section>
  );
}
