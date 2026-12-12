import "server-only";
import { cookies } from "next/headers";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const FIREBASE_SESSION_COOKIE = "rd_firebase_session";
export const FIREBASE_ID_TOKEN_COOKIE = "rd_firebase_id_token";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5;

export async function getVerifiedFirebaseUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;
  if (!session) return null;
  try {
    return await getFirebaseAdminAuth().verifySessionCookie(session, true);
  } catch {
    return null;
  }
}

export async function getFirebaseIdTokenForServer() {
  const cookieStore = await cookies();
  const idToken = cookieStore.get(FIREBASE_ID_TOKEN_COOKIE)?.value;
  const adminAuth = getFirebaseAdminAuth();

  if (idToken) {
    try {
      await adminAuth.verifyIdToken(idToken, true);
      return idToken;
    } catch {
      // The Firebase session cookie can outlive the short-lived ID token.
    }
  }

  const session = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;
  if (!session) return null;

  const decodedSession = await adminAuth.verifySessionCookie(session, true);
  const customToken = await adminAuth.createCustomToken(decodedSession.uid);
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not configured.");

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${apiKey}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("Could not refresh the Firebase database token.");
  const payload = await response.json() as { idToken?: string };
  if (!payload.idToken) throw new Error("Firebase did not return an ID token.");
  await adminAuth.verifyIdToken(payload.idToken, true);
  return payload.idToken;
}
