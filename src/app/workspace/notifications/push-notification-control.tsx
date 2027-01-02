"use client";

import { useEffect, useState } from "react";
import { BellRing, BellOff, LoaderCircle, ShieldCheck } from "lucide-react";
import { getMessaging, getToken, isSupported, onMessage, deleteToken } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase/client";
import { useRouter } from "next/navigation";

type PushState = "checking" | "disabled" | "enabled" | "loading" | "unsupported" | "error";

async function getActiveMessagingRegistration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
  const registration = await navigator.serviceWorker.ready;
  if (!registration.active) {
    throw new Error("Spark Fix's notification worker has not activated yet. Please wait a moment and try again.");
  }
  return registration;
}

export default function PushNotificationControl() {
  const router = useRouter();
  const [status, setStatus] = useState<PushState>("checking");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    async function check() {
      try {
        if (!(await isSupported())) {
          if (active) setStatus("unsupported");
          return;
        }
        if (!("Notification" in window) || Notification.permission !== "granted") {
          if (active) setStatus("disabled");
          return;
        }
        const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
        if (!vapidKey) {
          if (active) { setStatus("error"); setMessage("Push notifications need a Firebase Web Push key to be configured."); }
          return;
        }
        const registration = await getActiveMessagingRegistration();
        const messaging = getMessaging(getFirebaseApp());
        const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
        if (token) {
          const response = await fetch("/api/notifications/push", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ token }),
          });
          if (!response.ok) throw new Error("This device could not be registered.");
          if (active) setStatus("enabled");
        } else if (active) setStatus("disabled");
        unsubscribe = onMessage(messaging, () => router.refresh());
      } catch {
        if (active) { setStatus("error"); setMessage("We couldn't check push notification settings on this device."); }
      }
    }
    void check();
    return () => { active = false; unsubscribe?.(); };
  }, [router]);

  async function enable() {
    setStatus("loading");
    setMessage("");
    try {
      if (!(await isSupported())) throw new Error("This browser does not support push notifications.");
      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      if (!vapidKey) throw new Error("Firebase Web Push key has not been configured yet.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Notification permission was not granted in your browser.");
      const registration = await getActiveMessagingRegistration();
      const messaging = getMessaging(getFirebaseApp());
      const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
      if (!token) throw new Error("The browser did not provide a push token. Please try again.");
      const response = await fetch("/api/notifications/push", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error("Your device could not be registered with Spark Fix.");
      setStatus("enabled");
      setMessage("This device is ready to receive Spark Fix alerts.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to enable push notifications.");
    }
  }

  async function disable() {
    setStatus("loading");
    setMessage("");
    try {
      if (await isSupported()) {
        const registration = await getActiveMessagingRegistration();
        const messaging = getMessaging(getFirebaseApp());
        const token = await getToken(messaging, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
          serviceWorkerRegistration: registration,
        });
        if (token) {
          await fetch("/api/notifications/push", {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ token }),
          });
          await deleteToken(messaging);
        }
      }
      setStatus("disabled");
      setMessage("Push notifications are disabled on this device.");
    } catch {
      setStatus("error");
      setMessage("We couldn't disable push notifications. Check your browser settings.");
    }
  }

  return <section className="rounded-2xl border border-[#d8ad58]/20 bg-[linear-gradient(125deg,rgba(216,173,88,.10),rgba(25,27,31,.96)_48%)] p-4 sm:p-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d8ad58]/20 bg-[#d8ad58]/10 text-[#f0cb7b]">
          {status === "enabled" ? <ShieldCheck size={20}/> : <BellRing size={20}/>}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">Browser push alerts</p>
          <p className="mt-1 text-xs leading-5 text-white/50">Receive important business updates on this device, even when Spark Fix is not open.</p>
          <p className="mt-2 text-[10px] text-white/35">
            {status === "enabled" ? "Enabled on this device" : status === "unsupported" ? "Not supported by this browser" : status === "checking" ? "Checking this device…" : status === "loading" ? "Updating settings…" : "Optional · You control browser permission"}
          </p>
        </div>
      </div>
      {status === "enabled"
        ? <button type="button" onClick={() => void disable()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/70 hover:border-white/20"><BellOff size={14}/>Disable on this device</button>
        : <button type="button" onClick={() => void enable()} disabled={status === "loading" || status === "checking" || status === "unsupported"} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#17130c] transition hover:bg-[#f0cb7b] disabled:cursor-not-allowed disabled:opacity-50">
            {status === "loading" || status === "checking" ? <LoaderCircle size={14} className="animate-spin"/> : <BellRing size={14}/>}
            Enable alerts
          </button>}
    </div>
    {message && <p role="status" className={`mt-3 text-xs ${status === "error" ? "text-rose-200" : "text-emerald-200"}`}>{message}</p>}
  </section>;
}
