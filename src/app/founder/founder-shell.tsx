"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity, Bell, Building2, CreditCard, LayoutDashboard, LifeBuoy,
  LogOut, Menu, Settings, Shield, Users, X, ChevronRight
} from "lucide-react";
import { signOutFounder } from "@/app/auth/actions";

const nav = [
  { href: "/founder", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/founder/businesses", label: "Businesses", icon: Building2 },
  { href: "/founder/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/founder/team", label: "Platform team", icon: Users },
  { href: "/founder/notifications", label: "Notifications", icon: Bell },
  { href: "/founder/activity", label: "Audit & activity", icon: Activity },
  { href: "/founder/support", label: "Support centre", icon: LifeBuoy },
  { href: "/founder/operations", label: "Operations centre", icon: Shield },
  { href: "/founder/system", label: "System monitoring", icon: Activity },
  { href: "/founder/settings", label: "Platform settings", icon: Settings },
];

type Props = {
  children: React.ReactNode;
  userName: string;
  unreadCount: number;
};

export default function FounderShell({ children, userName, unreadCount }: Props) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const initials = userName.trim().split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "FO";

  ¶»§q«^