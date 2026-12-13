import type { Metadata } from "next";
import "./globals.css";
import FirebaseSessionSync from "@/components/firebase-session-sync";

export const metadata: Metadata = {
  title: {
    default: "Spark RepairDesk | Business Operations Platform",
    template: "%s | Spark RepairDesk",
  },
  description: "Manage repair tickets, retail sales, inventory, customers and branches in one connected business workspace.",
  applicationName: "Spark RepairDesk",
  keywords: ["repair shop management", "electronics retail", "repair tickets", "inventory management", "point of sale", "multi-branch business"],
  openGraph: {
    title: "Spark RepairDesk | Business Operations Platform",
    description: "Repairs, retail, inventory and branch operations in one connected workspace.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><FirebaseSessionSync />{children}</body>
    </html>
  );
}
