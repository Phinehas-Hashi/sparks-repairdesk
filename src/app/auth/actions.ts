"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FIREBASE_ID_TOKEN_COOKIE, FIREBASE_SESSION_COOKIE } from "@/lib/firebase/session";

export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.set(FIREBASE_SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  cookieStore.set(FIREBASE_ID_TOKEN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  redirect("/login");
}


export async function signOutFounder() {
  const cookieStore = await cookies();
  cookieStore.set(FIREBASE_SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  cookieStore.set(FIREBASE_ID_TOKEN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  redirect("/founder-access");
}
