"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { callNativeBridge, isNativeApp } from "@/utils/nativeBridge";
import { FeedbackPopup, FeedbackMessage } from "@/components/common/FeedbackPopup";
import {
  Truck,
  Play,
  Navigation,
  Receipt,
  TrendingUp,
  MapPin,
  Calendar,
  ArrowRight,
  RefreshCw,
  Clock,
} from "lucide-react";

interface DriverOverviewDashboardProps {
  setActivePath: (path: string) => void;
}

const DISPATCH_STATUS_MAP: Record<string, { label: string; color: string }> = {
  ACCEPTED: { label: "배차 수락", color: "bg-[#12B76A]/10 text-[#12B76A]" },
  DRIVING: { label: "운행 중", color: "bg-[#465FFF]/10 text-[#465FFF]" },
  ARRIVED: { label: "도착 완료", color: "bg-[#F79009]/10 text-[#F79009]" },
  APPROVED: { label: "반입 승인", color: "bg-[#12B76A]/10 text-[#12B76A]" },
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

export function DriverOverviewDashboard({ setActivePath }: DriverOverviewDashboardProps) {
  const [activeTickets, setActiveTickets] = useState<any[]>([]);
  const [openJobCount, setOpenJobCount] = useState(0);
  const [assignedCar, setAssignedCar] = useState<any | null>(null);
  const [recentHistory, setRecentHistory] = useState<any[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [todayFare, setTodayFare] = useState(0);
  const [totalTrips, setTotalTrips] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const native = isNativeApp();

  const loadDashboard = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      const [ticketsRes, jobsRes, carsRes, histRes] = await Promise.all([
        fetch(`${baseUrl}/api/dispatch/active-tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/dispatch/open-jobs?limit=50&offset=0`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/fleet/my-cars`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/dispatch/tickets/history?limit=50&offset=0`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (ticketsRes.ok) {
        const tData = await ticketsRes.json();
        setActiveTickets(Array.isArray(tData) ? tData : tData?.tickets || []);
      }
      if (jobsRes.ok) {
        const jData = await jobsRes.json();
        const list = Array.isArray(jData) ? jData : jData?.jobs || [];
        setOpenJobCount(list.length);
      }
      if (carsRes.ok) {
        const cData = await carsRes.json();
        const list = Array.isArray(cData) ? cData : cData?.cars || [];
        setAssignedCar(list[0] || null);
      }
      if (histRes.ok) {
        const hData = await histRes.json();
        const records = Array.isArray(hData) ? hData : hData?.tickets || hData?.records || [];
        setTotalTrips(records.length);
        setRecentHistory(records.slice(0, 3));
        const todayStr = new Date().toISOString().slice(0, 10);
        const todayItems = records.filter((r: any) =>
          String(r.completed_at || r.created_at || "").startsWith(todayStr)
        );
        setTodayCount(todayItems.length);
        setTodayFare(
          todayItems.reduce(
            (acc: number, r: any) => acc + Number(r.fare ?? r.accumulated_fare ?? r.unit_price ?? 0),
            0
          )
        );
      }
    } catch {
      setFeedback({ type: "error", text: "운행 홈 데이터를 불러오지 못했습니다." });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleStartMeter = async (ticket: any) => {
    if (!native) {
      setFeedback({
        type: "info",
        text: "실시간 GPS 주행 미터기는 덤프링 모바일 앱(WebView) 환경에서 실행됩니다.",
      });
      return;
    }
    const res = await callNativeBridge("START_METER", { ticketId: ticket.id, ticket });
    if (res.ok) {
      setFeedback({ type: "success", text: "운행 상태를 최신으로 갱신했습니다." });
      loadDashboard();
    } else if (res.error) {
      setFeedback({ type: "error", text: res.error });
    }
  };

  const handleLaunchNavi = async (ticket: any) => {
    const jobPost = ticket.job_post || ticket;
    const destName = jobPost.drop_off_name || jobPost.site_name || "목적지";
    const address = jobPost.drop_off_address || jobPost.site_address || destName;
    if (native) {
      await callNativeBridge("LAUNCH_NAVI", {
        name: destName,
        address,
        lat: jobPost.drop_off_lat || jobPost.site_lat,
        lng: jobPost.drop_off_lng || jobPost.site_lng,
      });
      return;
    }
    window.open(`https://map.kakao.com/link/search/${encodeURIComponent(address)}`, "_blank");
  };

  return (
    <div className="space-y-5 pt-4 md:pt-0 animate-fadeIn">
      <FeedbackPopup feedback={feedback} onClose={() => setFeedback(null)} />

      {/* 상단 타이틀 + 새로고침 */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] md:text-xl font-bold text-[#101828] dark:text-white">
            기사 운행 대시보드
          </h2>
          <p className="text-[12px] text-[#475467] dark:text-gray-400 mt-0.5">
            오늘의 배차 진행 상태와 운행 실적을 한눈에 확인합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          disabled={isLoading}
          className="p-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-800 text-[#475467] active:scale-95"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* 1. KPI 요약 4카드 (모바일 2x2 / PC 4열) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="dr-card">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#475467]">
            <span>금일 완료 운행</span>
            <Clock className="w-4 h-4 text-[#465FFF]" />
          </div>
          <div className="text-[22px] font-black text-[#101828] dark:text-white mt-1.5">
            {todayCount} 건
          </div>
        </div>
        <div className="dr-card">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#475467]">
            <span>금일 예상 운임</span>
            <TrendingUp className="w-4 h-4 text-[#12B76A]" />
          </div>
          <div className="text-[20px] font-black text-[#12B76A] mt-1.5 truncate">
            ₩{todayFare.toLocaleString()}
          </div>
        </div>
        <div
          onClick={() => setActivePath("/driver/history")}
          className="dr-card cursor-pointer hover:border-[#465FFF] transition-colors"
        >
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#475467]">
            <span>누적 운행 이력</span>
            <Receipt className="w-4 h-4 text-[#465FFF]" />
          </div>
          <div className="text-[22px] font-black text-[#101828] dark:text-white mt-1.5">
            {totalTrips} 건
          </div>
        </div>
        <div
          onClick={() => setActivePath("/driver/jobs")}
          className="dr-card cursor-pointer hover:border-[#465FFF] transition-colors"
        >
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#475467]">
            <span>모집 중 배차 공고</span>
            <MapPin className="w-4 h-4 text-[#F79009]" />
          </div>
          <div className="text-[22px] font-black text-[#465FFF] mt-1.5">
            {openJobCount} 건
          </div>
        </div>
      </div>

      {/* 2. 중단 2컬럼 (PC 7:5 분할 / 모바일 1열) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        {/* 좌측 7칸: 진행 중인 배차 */}
        <section className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#101828] dark:text-white">
              📅 진행 중인 배차 ({activeTickets.length}건)
            </h3>
            <button
              type="button"
              onClick={() => setActivePath("/driver/jobs")}
              className="text-[12px] font-bold text-[#465FFF] hover:underline flex items-center gap-0.5"
            >
              배차 찾기 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeTickets.length === 0 ? (
            <div className="dr-card py-7 text-center space-y-3">
              <p className="text-[13px] font-semibold text-[#475467]">
                현재 진행 중인 배차가 없습니다.
              </p>
              <button
                type="button"
                onClick={() => setActivePath("/driver/jobs")}
                className="dr-btn-warning inline-flex items-center gap-1"
              >
                배차 공고 보러가기 <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeTickets.map((ticket) => {
                const jobPost = ticket.job_post || ticket;
                const st = DISPATCH_STATUS_MAP[ticket.status] || {
                  label: ticket.status || "진행 중",
                  color: "bg-slate-100 text-[#475467]",
                };
                return (
                  <div key={ticket.id} className="dr-card space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-1 ${st.color}`}>
                          {st.label}
                        </span>
                        <div className="text-[14px] font-bold text-[#101828] dark:text-white">
                          {jobPost.site_name || "현장"} → {jobPost.drop_off_name || "하차지"}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E4E7EC] dark:border-gray-800">
                      <button
                        type="button"
                        onClick={() => handleStartMeter(ticket)}
                        className="col-span-2 dr-btn-primary py-2.5 text-[12px] flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        미터기 주행 시작
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLaunchNavi(ticket)}
                        className="py-2.5 px-2 rounded-[10px] bg-[#F9FAFB] border border-[#D0D5DD] text-[12px] font-bold text-[#101828] flex items-center justify-center gap-1 active:scale-95"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        티맵
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 우측 5칸: 할당 차량 1대 + 최근 운행 이력 */}
        <div className="lg:col-span-5 space-y-4">
          {/* 내 할당 차량 (1대) */}
          <div
            onClick={() => setActivePath("/driver/vehicle")}
            className="dr-card flex items-center justify-between cursor-pointer hover:border-[#465FFF] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-[10px] bg-[#465FFF]/10 text-[#465FFF] shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#98A2B3]">내 할당 차량</div>
                <div className="text-[14px] font-bold text-[#101828] dark:text-white truncate">
                  {assignedCar
                    ? `${assignedCar.car_number || assignedCar.vehicle_number} (${assignedCar.tonnage_type || `${assignedCar.tonnage || 25}톤`})`
                    : "배정된 차량 정보 확인"}
                </div>
              </div>
            </div>
            <span className="text-[12px] font-bold text-[#465FFF] shrink-0">상세 →</span>
          </div>

          {/* 최근 운행 이력 (최대 3건) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#101828] dark:text-white">
                최근 운행 이력
              </h3>
              <button
                type="button"
                onClick={() => setActivePath("/driver/history")}
                className="text-[12px] font-bold text-[#465FFF] hover:underline"
              >
                전체보기 →
              </button>
            </div>
            {recentHistory.length === 0 ? (
              <div className="dr-card py-5 text-center text-[12px] text-[#475467]">
                최근 운행 이력이 없습니다.
              </div>
            ) : (
              <div className="space-y-2">
                {recentHistory.map((item, idx) => {
                  const siteName =
                    item.job_post?.site?.name ||
                    item.job_post?.site_name ||
                    item.site_name ||
                    `전표 #${item.id}`;
                  return (
                    <div
                      key={item.id ?? idx}
                      onClick={() => setActivePath("/driver/history")}
                      className="dr-card py-3 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[#101828] dark:text-white truncate">
                          {siteName}
                        </div>
                        <div className="text-[11px] text-[#98A2B3] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {String(item.completed_at || item.created_at || "").slice(0, 10) || "-"}
                        </div>
                      </div>
                      <span className="text-[13px] font-black text-[#101828] dark:text-white shrink-0">
                        ₩{Number(item.fare ?? item.accumulated_fare ?? item.unit_price ?? 0).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
