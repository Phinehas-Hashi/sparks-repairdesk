import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import { FIREBASE_ID_TOKEN_COOKIE, FIREBASE_SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/firebase/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { idToken?: string; displayName?: string };
    if (!body.idToken || body.idToken.length > 10_000) {
      return NextResponse.json({ error: "A Firebase ID token is required." }, { status: 400 });
    }

    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(body.idToken, true);
    if (!decoded.email_verified) {
      return NextResponse.json({ error: "Verify your email address before signing in." }, { status: 403 });
    }

    if (decoded.role !== "authenticated") {
      const existingUser = await adminAuth.getUser(decoded.uid);
      await adminAuth.setCustomUserClaims(decoded.uid, {
        ...(existingUser.customClaims ?? {}),
        role: "authenticated",
      });
      return NextResponse.json({ refreshToken: true }, { status: 409 });
    }

    const sessionCookie = await adminAuth.createSessionCookie(body.idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: "Database configuration is incomplete." }, { status: 500 });
    }

    const supabase = createSupabaseClient(supabaseUrl, supabaseKey, {
      accessToken: async () => body.idToken!,
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error: provisionError } = await supabase.rpc("provision_firebase_identity", {
      p_display_name: body.displayName ?? decoded.name ?? null,
    });
    if (provisionError) {
      return NextResponse.json({ error: "Could not provision the RepairDesk profile. Apply the reviewed Firebase identity migration first." }, { status: 503 });
    }

    const response = NextResponse.json({ ok: true });
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set(FIREBASE_SESSION_COOKIE, sessionCookie, {
      httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS,
    });
    response.cookies.set(FIREBASE_ID_TOKEN_COOKIE, body.idToken, {
      httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 55 * 60,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Firebase session verification failed." }, { status: 401 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(FIREBASE_ID_TOKEN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
