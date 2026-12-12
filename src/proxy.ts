import { NextResponse, type NextRequest } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/session";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const protectedRoute = pathname.startsWith("/workspace") || pathname.startsWith("/onboarding");
  if (!protectedRoute) return NextResponse.next();

  const session = request.cookies.get(FIREBASE_SESSION_COOKIE)?.value;
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  try {
    await getFirebaseAdminAuth().verifySessionCookie(session, true);
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.set(FIREBASE_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    response.cookies.set("rd_firebase_id_token", "", { path: "/", maxAge: 0 });
    return response;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
