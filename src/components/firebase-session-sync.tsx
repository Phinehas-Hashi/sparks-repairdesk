"use client";

import { useEffect } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

export default function FirebaseSessionSync() {
  useEffect(() => {
    let active = true;
    const unsubscribe = onIdTokenChanged(getFirebaseAuth(), async (user) => {
      if (!active) return;
      if (!user) {
        await fetch("/api/auth/session", { method: "DELETE" });
        return;
      }
      try {
        let token = await user.getIdToken();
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
      } catch {
        // Protected server routes still verify the session cookie; sync retries on the next token event.
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  return null;
}
