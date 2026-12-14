"use client";

import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Menu, RefreshCw, History } from "lucide-react";

export default function MobileHeader() {
  const { user, changeRole, setActivePath } = useAuth();
  const isOwnerAndDriver = Boolean(user?.isOwner && user?.isDriver);

  return (
    <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white dark:bg-black border-b border-[#E4E7EC] dark:border-gray-800 pt-[env(safe-area-inset-top)]">
      {/* Left: Drawer Menu */}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent("dumpring:toggle-sidebar"))}
        className="p-2 -ml-2 rounded-lg text-[#101828] dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 active:scale-95 transition-colors"
        aria-label="메뉴 열기"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Center: Flutter AppBar Title */}
      <span className="text-[16px] font-bold text-[#101828] dark:text-white tracking-tight">
        덤프링
      </span>

      {/* Right: Mode Switcher / Role Badge / Driver History */}
      {user ? (
        <div className="flex items-center gap-1.5 shrink-0">
          {isOwnerAndDriver && (user.role === "owner" || user.role === "driver") && (
            <button
              type="button"
              onClick={() => changeRole(user.role === "owner" ? "driver" : "owner")}
              className="px-2.5 py-1 rounded-full text-[11px] font-black bg-[#465FFF] text-white hover:bg-[#3641F5] active:scale-95 transition-all flex items-center gap-1 whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3" />
              {user.role === "owner" ? "기사 모드" : "차주 모드"}
            </button>
          )}
          {user.role === "driver" ? (
            <button
              type="button"
              onClick={() => setActivePath("/driver/history")}
              className="p-2 -mr-2 rounded-lg text-[#465FFF] hover:bg-[#465FFF]/10 active:scale-95 transition-colors"
              aria-label="운행 이력"
            >
              <History className="w-5 h-5" />
            </button>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F9FAFB] dark:bg-gray-800 text-[#475467] dark:text-gray-200 border border-[#E4E7EC] dark:border-gray-700 whitespace-nowrap">
              {user.roleName}
            </span>
          )}
        </div>
      ) : (
        <div className="w-8" />
      )}
    </header>
  );
}
