import RepairTrackingLookup from "./repair-tracking-lookup";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private Repair Tracking | Spark RepairDesk",
  robots: { index: false, follow: false, noarchive: true },
};

export default function TrackPage() {
  return <RepairTrackingLookup />;
}
