"use client";

import React, { useState, useEffect } from "react";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Users,
  MapPin,
  Truck,
  Database,
  Terminal,
  Settings,
  FileText,
  ShieldCheck,
  Calendar,
  DollarSign,
  TrendingUp,
  Volume2,
  HardHat,
  BarChart3,
  LogOut,
  RefreshCw,
  Percent,
  ShieldAlert,
  MessageSquare,
  Building2,
  Receipt,
  Bell,
  Sliders,
  Activity,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  User
} from "lucide-react";

interface MenuItem {
  title: string;
  icon: React.ComponentType<any>;
  path: string;
  subItems?: { title: string; path: string }[];
}

const menuByRole: Record<UserRole, MenuItem[]> = {
  developer: [
    { title: "실시간 APM 모니터링", icon: Activity, path: "/dev/apm" },
    { title: "개발자 대시보드", icon: LayoutDashboard, path: "/dev" },
    { title: "앱/웹 통합 메뉴 관리", icon: Sliders, path: "/dev/menus" },
    { title: "공통 코드 설정", icon: Database, path: "/dev/codes" },
    { title: "API 매핑 제어", icon: Terminal, path: "/dev/api" },
    { title: "DB 테이블 조회", icon: Settings, path: "/dev/db" },
    { title: "시스템 로그 분석", icon: FileText, path: "/dev/logs" },
  ],
  platform_admin: [
    { title: "플랫폼 대시보드", icon: BarChart3, path: "/admin" },
    { title: "승인 관리", icon: ShieldCheck, path: "/admin/approve" },
    { title: "이용자 관리", icon: Users, path: "/admin/users" },
    { title: "배차 관제", icon: MapPin, path: "/admin/dispatch-monitor" },
    { title: "현장/하차지 관리", icon: Building2, path: "/admin/sites" },
    { title: "수수료/운임 관리", icon: Percent, path: "/admin/fees" },
    // { title: "분쟁/신고 관리", icon: ShieldAlert, path: "/admin/disputes" },
    // { title: "공지사항 관리", icon: Volume2, path: "/admin/notices" },
    // { title: "정산 관리", icon: DollarSign, path: "/admin/settlement" },
    // { title: "운행 통계", icon: TrendingUp, path: "/admin/stats" },
  ],
  site_manager: [
    { title: "현장 관리 대시보드", icon: LayoutDashboard, path: "/site" },
    { title: "현장담당자 관리", icon: Users, path: "/site/org-hierarchy" },
    { title: "현장 관리", icon: MapPin, path: "/site/request" },
    {
      title: "배차 관리",
      icon: Truck,
      path: "#site-dispatch",
      subItems: [
        { title: "배차 요청", path: "/site/dispatch-request" },
        { title: "배차 현황", path: "/site/dispatch" },
        { title: "운행 이력 조회", path: "/site/history" },
      ]
    },
    { title: "덤프비 정산 확인", icon: DollarSign, path: "/site/dump-expenses" },
    { title: "흙값 정산 관리", icon: TrendingUp, path: "/site/soil-expenses" },
    { title: "세무증빙관리", icon: Receipt, path: "/site/tax-invoice" },
    { title: "현장 안전 공지", icon: HardHat, path: "/site/safety" },
  ],
  site_worker: [
    { title: "담당 현장 대시보드", icon: LayoutDashboard, path: "/site" },
    { title: "현장 정보 관리", icon: Building2, path: "/site/request" },
    {
      title: "배차 관리",
      icon: Truck,
      path: "#site-dispatch",
      subItems: [
        { title: "배차 현황", path: "/site/dispatch" },
        { title: "운행 이력 조회", path: "/site/history" },
      ]
    },
    { title: "현장 안전 공지", icon: HardHat, path: "/site/safety" },
  ],
  dropoff_manager: [
    { title: "하차지 대시보드", icon: LayoutDashboard, path: "/dropoff" },
    { title: "하차지 등록", icon: MapPin, path: "/dropoff/register" },
    { title: "공고 관리", icon: FileText, path: "/dropoff/dispatch-request" },
    {
      title: "배차 관리",
      icon: Truck,
      path: "#dropoff-dispatch",
      subItems: [
        { title: "배차 현황", path: "/dropoff/dispatch" },
        { title: "운행 이력 현황", path: "/dropoff/history" },
      ]
    },
    { title: "흙값 정산 관리", icon: DollarSign, path: "/dropoff/soil-settlement" },
    { title: "거래명세서 관리", icon: FileText, path: "/dropoff/tax-invoice" },
    // { title: "하차지 정보 통계", icon: BarChart3, path: "/dropoff/stats" },
  ],
  owner: [
    { title: "운송사 대시보드", icon: LayoutDashboard, path: "/owner" },
    { title: "차량 관리", icon: Truck, path: "/owner/trucks" },
    { title: "기사 관리", icon: Users, path: "/owner/drivers" },
    { title: "배차 스케줄러", icon: Calendar, path: "/owner/schedule" },
    { title: "운행 통계 조회", icon: BarChart3, path: "/owner/statistics" },
    { title: "매출 및 운반 정산", icon: DollarSign, path: "/owner/revenues" },
    // { title: "마이페이지", icon: User, path: "/owner/mypage" },
  ],
  driver: [
    { title: "운행 홈", icon: LayoutDashboard, path: "/driver" },
    { title: "배차조회", icon: MapPin, path: "/driver/jobs" },
    { title: "배차현황", icon: Calendar, path: "/driver/status" },
    { title: "운행 이력 및 수익", icon: FileText, path: "/driver/history" },
    { title: "내 차량", icon: Truck, path: "/driver/vehicle" },
  ],
};

export default function Sidebar() {
  const { user, changeRole, logout, activePath, setActivePath } = useAuth();
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({ "승인 관리": true, "배차 관리": true });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Sync dark mode state with HTML class
  useEffect(() => {
    const root = window.document.documentElement;
    const initialDark = root.classList.contains("dark") || localStorage.getItem("darkMode") === "true";
    setIsDarkMode(initialDark);
    if (initialDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    const root = window.document.documentElement;
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    if (nextDark) {
      root.classList.add("dark");
      localStorage.setItem("darkMode", "true");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("darkMode", "false");
    }
  };

  const menus = user ? (menuByRole[user.role] || []) : [];

  // Auto-expand menu when active sub-item path changes
  useEffect(() => {
    menus.forEach(item => {
      if (item.subItems && item.subItems.some(sub => sub.path === activePath)) {
        setExpandedMenus(prev => ({ ...prev, [item.title]: true }));
      }
    });
  }, [activePath, menus]);

  if (!user) return null;

  const toggleMenu = (title: string) => {
    setExpandedMenus(prev => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <aside className="w-72 bg-white dark:bg-black border-r border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 flex flex-col justify-between h-screen sticky top-0 z-40 transition-colors duration-250">
      <div>
        {/* Logo / Header with Dark Mode Toggle */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center shadow-lg shadow-brand-500/20">
              <span className="font-black text-xl text-white">D</span>
            </div>
            <div>
              <h1 className="font-extrabold text-lg bg-gradient-to-r from-brand-500 to-brand-700 dark:from-brand-400 dark:to-brand-600 bg-clip-text text-transparent">
                DUMPRING
              </h1>
              <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">통합 모빌리티 플랫폼</p>
            </div>
          </div>

          {/* User toggleable Dark Mode button */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-white/5 transition-all text-gray-500 dark:text-gray-400 active:scale-95"
            title={isDarkMode ? "라이트 모드로 변경" : "다크 모드로 변경"}
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>
        </div>

        {/* Current Active User Profile info */}
        <div className="m-4 p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-gray-800 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center font-bold text-sm text-brand-500 font-sans">
                {user.name[0]}
              </div>
              <div>
                <div className="font-semibold text-sm text-gray-800 dark:text-gray-200">{user.name}</div>
                <div className="text-[11px] text-brand-500 dark:text-brand-400 font-bold bg-brand-50 dark:bg-brand-500/15 px-2.5 py-0.5 rounded-full inline-block mt-0.5 border border-brand-100 dark:border-brand-500/20">
                  {user.roleName}
                </div>
              </div>
            </div>

            {/* Notifications & Logout button */}
            <div className="flex items-center gap-1 relative">
              <button
                type="button"
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className={`p-1.5 rounded-lg border transition-all relative active:scale-95 ${isNotificationOpen
                    ? "bg-blue-50 border-blue-300 text-blue-600 dark:bg-blue-950/40 dark:border-blue-800"
                    : "border-gray-200 dark:border-gray-800 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:text-blue-600 text-gray-400"
                  }`}
                title="공통 알림 센터"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse border-2 border-white dark:border-slate-900"></span>
              </button>

              <button
                onClick={() => logout()}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 text-gray-400 transition-all active:scale-95"
                title="로그아웃"
              >
                <LogOut className="w-4 h-4" />
              </button>

              {/* 🔔 모던 슬라이드 플로팅 알림 팝업 레이어 (메인 콘텐츠 위로 항상 최상위 렌더링) */}
              {isNotificationOpen && (
                <div className="fixed top-24 left-64 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-[9999] p-4 space-y-3 animate-fadeIn backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-blue-600" />
                      <span className="font-extrabold text-xs text-slate-900 dark:text-slate-100">
                        [{user.roleName}] 실시간 알림
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsNotificationOpen(false)}
                      className="text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      닫기 ✕
                    </button>
                  </div>

                  {/* Role-specific Notification Items */}
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {(user.role as string) === "site_manager" || (user.role as string) === "site_worker" ? (
                      <>
                        <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-blue-900 dark:text-blue-300">하차지 매칭 완료</span>
                            <span className="text-[9px] font-mono text-slate-400">10분 전</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-tight">
                            신길 사토장과 매칭이 완료되어 덤프 기사 모집 공고가 게시되었습니다.
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-800 dark:text-slate-200">기사 콜 신청</span>
                            <span className="text-[9px] font-mono text-slate-400">30분 전</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-tight">
                            강동원 기사(25톤)가 배차 콜을 신청했습니다. 승인 대기 중입니다.
                          </p>
                        </div>
                      </>
                    ) : user.role === "dropoff_manager" ? (
                      <>
                        <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-emerald-900 dark:text-emerald-300">토사 반입 차량 진입</span>
                            <span className="text-[9px] font-mono text-slate-400">방금 전</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-tight">
                            마동석 기사 차량(경기80사5678)이 하차지에 진입하여 반입 확인을 요청했습니다.
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-blue-900 dark:text-blue-300">현장 오더 연동</span>
                            <span className="text-[9px] font-mono text-slate-400">1시간 전</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-tight">
                            서초 재건축 현장의 반출 매칭 건이 정상 연결되었습니다.
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 text-xs space-y-1">
                        <span className="font-bold text-blue-900">시스템 실시간 관제</span>
                        <p className="text-[11px] text-slate-600 font-medium">
                          덤프링 실시간 지오펜싱 및 배차 통합 관제가 정상 작동 중입니다.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 font-bold">읽지 않은 알림 2건</span>
                    <button
                      type="button"
                      onClick={() => {
                        alert("모든 알림을 읽음 처리했습니다.");
                        setIsNotificationOpen(false);
                      }}
                      className="text-blue-600 dark:text-blue-400 font-extrabold hover:underline"
                    >
                      모두 읽음
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 차주 겸 기사(1인 차주) 전용 모드 전환 버튼 */}
          {user.isOwner && user.isDriver && (user.role === "owner" || user.role === "driver") && (
            <button
              type="button"
              onClick={() => changeRole(user.role === "owner" ? "driver" : "owner")}
              className="mt-3 w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{user.role === "owner" ? "기사 운행 모드로 전환" : "차주 관리 모드로 전환"}</span>
            </button>
          )}
        </div>

        {/* Dynamic Navigation Menu Items */}
        <nav className="px-3 py-4 flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100vh-360px)] no-scrollbar">
          <div className="px-3 mb-2 text-xs font-bold text-gray-400 dark:text-gray-500 tracking-wider uppercase">
            서비스 메뉴 ({user.roleName})
          </div>
          {menus.map((item, idx) => {
            const Icon = item.icon;
            const hasSub = !!item.subItems;
            const isExpanded = !!expandedMenus[item.title];
            const isAnySubActive = hasSub && item.subItems!.some(sub => activePath === sub.path);
            const isActive = activePath === item.path || isAnySubActive;

            if (hasSub) {
              return (
                <div key={item.title} className="flex flex-col gap-1">
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); toggleMenu(item.title); }}
                    className={`menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"
                      }`}
                  >
                    <Icon
                      className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-brand-500 dark:text-brand-400" : "text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200"
                        }`}
                    />
                    <span className="flex-1">{item.title}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-gray-400 dark:text-gray-550" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-555" />
                    )}
                  </a>

                  {isExpanded && (
                    <div className="pl-6 flex flex-col gap-1 border-l border-gray-200 dark:border-gray-800 ml-5 mt-0.5 animate-fadeIn">
                      {item.subItems!.map(sub => {
                        const isSubActive = activePath === sub.path;
                        return (
                          <a
                            key={sub.title}
                            href="#"
                            onClick={(e) => { e.preventDefault(); setActivePath(sub.path); }}
                            className={`menu-dropdown-item group ${isSubActive ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"
                              }`}
                          >
                            {sub.title}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <a
                key={item.title}
                href="#"
                onClick={(e) => { e.preventDefault(); setActivePath(item.path); }}
                className={`menu-item group ${isActive ? "menu-item-active" : "menu-item-inactive"
                  }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-brand-500 dark:text-brand-400" : "text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200"
                    }`}
                />
                <span>{item.title}</span>
              </a>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
