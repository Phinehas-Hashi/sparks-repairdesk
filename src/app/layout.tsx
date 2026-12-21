import type { Metadata } from "next";
import "./globals.css";
import FirebaseSessionSync from "@/components/firebase-session-sync";

export const metadata: Metadata = {
  title: {
    default: "SparkFix | Repair Management Platform",
    template: "%s | SparkFix",
  },
  description:
    "Repair smarter with connected job tracking, customers, inventory, point of sale and multi-branch operations. Powered by Spark Stack International.",
  applicationName: "SparkFix",
  keywords: [
    "SparkFix",
    "repair management platform",
    "phone repair shop software",
    "electronics repair management",
    "repair tickets",
    "inventory management",
    "point of sale",
    "multi-branch repair business",
  ],
  openGraph: {
    title: "SparkFix | Repair Management Platform",
    description:
      "Repair Smarter. Manage Better. Grow Faster. A connected workspace for repair shops and electronics retailers.",
    type: "website",
    siteName: "SparkFix",
  },
  twitter: {
    card: "summary_large_image",
    title: "SparkFix | Repair Management Platform",
    description:
      "Repair Smarter. Manage Better. Grow Faster. Powered by Spark Stack International.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <FirebaseSessionSync />
        {children}
      </body>
    </html>
  );
}
