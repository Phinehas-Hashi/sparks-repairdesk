import type { Metadata } from "next";
import "./globals.css";
import FirebaseSessionSync from "@/components/firebase-session-sync";

export const metadata: Metadata = {
  title: "Spark RepairDesk",
  description: "Repairs, retail, inventory and branches in one workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><FirebaseSessionSync />{children}</body>
    </html>
  );
}
