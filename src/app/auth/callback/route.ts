import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next");
  let destination = new URL("/onboarding", request.nextUrl.origin);

  if (next) {
    try {
      const candidate = new URL(next, request.nextUrl.origin);
      // Only redirect to this application. URL parsing also normalizes
      // protocol-relative and backslash-based external URL variants.
      if (candidate.origin === request.nextUrl.origin) {
        destination = candidate;
      }
    } catch {
      // Keep the safe onboarding destination for malformed values.
    }
  }

  return NextResponse.redirect(destination);
}
