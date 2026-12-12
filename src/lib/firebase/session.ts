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
