"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getApiBaseUrl } from "@/utils/api";
import { Menu, RefreshCw, History, Bell, X } from "lucide-react";

export default function MobileHeader() {
  const { user, changeRole, setActivePath } = useAuth();
  const isOwnerAndDriver = Boolean(user?.isOwner && user?.isDriver);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    const token =
      sessionStorage.getItem("dumpring_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token");
    if (!token) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/fleet/my-notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setNotifications(list);
        setUnreadCount(list.filter((n: any) => n.is_read === false).length);
      }
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    const timer = window.setInterval(fetchNotifications, 30000);
    return () => window.clearInterval(timer);
  }, [fetchNotifications]);

  const markAsRead = async (id: number) => {
    const token =
      sessionStorage.getItem("dumpring_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token");
    if (!token) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/fleet/read-notification/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch {
      // silent
    }
  };

  return (
    <>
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

        {/* Right: Mode Switcher / Notification Bell / Driver History */}
        {user ? (
          <div className="flex items-center gap-1 shrink-0">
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
              <>
                <button
                  type="button"
                  onClick={() => {
                    fetchNotifications();
                    setIsNotifOpen(true);
                  }}
                  className="relative p-2 rounded-lg text-[#465FFF] hover:bg-[#465FFF]/10 active:scale-95 transition-colors"
                  aria-label="알림"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F04438] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActivePath("/driver/history")}
                  className="p-2 -mr-2 rounded-lg text-[#465FFF] hover:bg-[#465FFF]/10 active:scale-95 transition-colors"
                  aria-label="운행 이력"
                >
                  <History className="w-5 h-5" />
                </button>
              </>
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

      {/* Flutter _showNotificationsDialog 대응 알림 모달 */}
      {isNotifOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-700 p-4 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EC] dark:border-gray-800">
              <h3 className="text-[15px] font-bold text-[#101828] dark:text-white flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-[#465FFF]" />
                실시간 알림 ({unreadCount})
              </h3>
              <button
                type="button"
                onClick={() => setIsNotifOpen(false)}
                className="p-1 text-[#98A2B3] hover:text-[#101828]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-[#475467]">
                  수신된 알림이 없습니다.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && markAsRead(n.id)}
                    className={`p-3 rounded-[12px] border text-[12px] space-y-1 cursor-pointer ${
                      n.is_read
                        ? "bg-[#F9FAFB] border-[#E4E7EC] text-[#475467]"
                        : "bg-[#465FFF]/5 border-[#465FFF]/30 text-[#101828]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{n.title || "배차 알림"}</span>
                      {!n.is_read && (
                        <span className="text-[10px] font-bold text-[#465FFF]">새 알림</span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed">{n.message || n.content || "-"}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
