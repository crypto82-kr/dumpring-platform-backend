"use client";

import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Menu, RefreshCw } from "lucide-react";

export default function MobileHeader() {
  const { user, changeRole } = useAuth();
  const isOwnerAndDriver = Boolean(user?.isOwner && user?.isDriver);

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white dark:bg-black border-b border-gray-200 dark:border-gray-800 md:hidden sticky top-0 z-30 transition-colors pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("dumpring:toggle-sidebar"))}
          className="p-2 -ml-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300 transition-colors active:scale-95"
          aria-label="메뉴 열기"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="font-black text-base tracking-wider bg-gradient-to-r from-brand-500 to-brand-700 dark:from-brand-400 dark:to-brand-600 bg-clip-text text-transparent uppercase truncate">
          DUMPRING
        </span>
      </div>

      {user && (
        <div className="flex items-center gap-2 shrink-0">
          {isOwnerAndDriver && (user.role === "owner" || user.role === "driver") && (
            <button
              type="button"
              onClick={() => changeRole(user.role === "owner" ? "driver" : "owner")}
              className="px-2.5 py-1 rounded-full text-[11px] font-black bg-blue-600 text-white hover:bg-blue-700 active:scale-95 transition-all flex items-center gap-1 whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3" />
              {user.role === "owner" ? "기사 모드" : "차주 모드"}
            </button>
          )}
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 whitespace-nowrap">
            {user.roleName}
          </span>
        </div>
      )}
    </header>
  );
}
