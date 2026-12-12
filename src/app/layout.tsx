import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spark RepairDesk",
  description: "Repairs, retail, inventory and branches in one workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
