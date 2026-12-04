"use client";

import React from "react";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Truck,
  Calendar,
  Receipt,
  MapPin,
  FileText,
  Menu,
  History,
  DollarSign,
  Users,
  ShieldCheck,
} from "lucide-react";

interface BottomTab {
  label: string;
  path: string; // "#menu" opens the full drawer
  icon: React.ComponentType<any>;
}

const tabsByRole: Partial<Record<UserRole, BottomTab[]>> = {
  driver: [
    { label: "운행홈", path: "/driver", icon: Truck },
    { label: "오더찾기", path: "/driver/jobs", icon: MapPin },
    { label: "운행이력", path: "/driver/history", icon: History },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
  owner: [
    { label: "홈", path: "/owner", icon: LayoutDashboard },
    { label: "배차스케줄", path: "/owner/schedule", icon: Calendar },
    { label: "정산", path: "/owner/revenues", icon: Receipt },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
  site_manager: [
    { label: "관제홈", path: "/site", icon: LayoutDashboard },
    { label: "배차요청", path: "/site/dispatch-request", icon: Truck },
    { label: "배차현황", path: "/site/dispatch", icon: MapPin },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
  site_worker: [
    { label: "관제홈", path: "/site", icon: LayoutDashboard },
    { label: "배차현황", path: "/site/dispatch", icon: Truck },
    { label: "운행이력", path: "/site/history", icon: History },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
  dropoff_manager: [
    { label: "홈", path: "/dropoff", icon: LayoutDashboard },
    { label: "공고관리", path: "/dropoff/dispatch-request", icon: FileText },
    { label: "배차현황", path: "/dropoff/dispatch", icon: Truck },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
  platform_admin: [
    { label: "홈", path: "/admin", icon: LayoutDashboard },
    { label: "승인관리", path: "/admin/approve", icon: ShieldCheck },
    { label: "배차관제", path: "/admin/dispatch-monitor", icon: MapPin },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ],
};

export default function MobileBottomNav() {
  const { user, activePath, setActivePath } = useAuth();
  if (!user) return null;

  const tabs = tabsByRole[user.role] || [
    { label: "홈", path: "/", icon: LayoutDashboard },
    { label: "전체메뉴", path: "#menu", icon: Menu },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 pb-[env(safe-area-inset-bottom)]">
      <div className={`grid ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-2"} h-16`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isMenu = tab.path === "#menu";
          const isActive = !isMenu && activePath === tab.path;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                if (isMenu) {
                  window.dispatchEvent(new CustomEvent("dumpring:toggle-sidebar"));
                } else {
                  setActivePath(tab.path);
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors active:scale-95 ${
                isActive
                  ? "text-brand-600 dark:text-brand-400"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
