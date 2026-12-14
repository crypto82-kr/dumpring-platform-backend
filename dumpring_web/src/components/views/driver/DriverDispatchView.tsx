"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { callNativeBridge, isNativeApp } from "@/utils/nativeBridge";
import {
  Truck,
  MapPin,
  Navigation,
  Play,
  QrCode,
  RefreshCw,
  CheckCircle2,
  Clock,
  Search,
  AlertCircle,
  XCircle,
  Calendar,
  Star,
  Plus,
  X,
} from "lucide-react";

interface DriverDispatchViewProps {
  mode?: "home" | "jobs";
  setActivePath: (path: string) => void;
}

const KOREAN_REGIONS: Record<string, string[]> = {
  서울특별시: ["영등포구", "강남구", "마포구", "서초구", "송파구"],
  경기도: ["김포시", "인천 검단", "고양시", "성남시", "수원시"],
  인천광역시: ["서구", "중구", "남동구", "부평구"],
  강원도: ["춘천시", "원주시", "강릉시"],
};

const SIDO_LIST = ["전체", ...Object.keys(KOREAN_REGIONS)];

const DISPATCH_STATUS_MAP: Record<string, { label: string; color: string }> = {
  ACCEPTED: { label: "배차 수락", color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" },
  DRIVING: { label: "운행 중", color: "bg-blue-500/15 text-blue-600 border-blue-500/30" },
  ARRIVED: { label: "도착 완료", color: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
  APPROVED: { label: "반입 승인", color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" },
  REJECTED: { label: "반입 반려", color: "bg-rose-500/15 text-rose-600 border-rose-500/30" },
  CANCELLED: { label: "운행 취소", color: "bg-slate-500/15 text-slate-500 border-slate-500/30" },
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

function formatWorkDate(raw?: string | null): string {
  if (!raw) return "날짜 미정";
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    return `${d.getMonth() + 1}/${d.getDate()} (${days[d.getDay()]})`;
  } catch {
    return String(raw).slice(0, 10);
  }
}

export function DriverDispatchView({ mode = "home", setActivePath }: DriverDispatchViewProps) {
  // Flutter DriverHomeScreen의 상단 2개 탭 ("공고 검색" | "배차 현황") 동일 구현
  const [activeTab, setActiveTab] = useState<"search" | "status">(
    mode === "jobs" ? "search" : "search"
  );
  const [activeTickets, setActiveTickets] = useState<any[]>([]);
  const [openJobs, setOpenJobs] = useState<any[]>([]);
  const [myCars, setMyCars] = useState<any[]>([]);
  const [pricingPolicy, setPricingPolicy] = useState<any>(null);
  const [todaySummary, setTodaySummary] = useState({ count: 0, fare: 0 });
  const [selectedSido, setSelectedSido] = useState("전체");
  const [selectedSigungu, setSelectedSigungu] = useState("전체");
  const [selectedDate, setSelectedDate] = useState("");
  const [useFavoritesOnly, setUseFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [showAddFavoriteModal, setShowAddFavoriteModal] = useState(false);
  const [favTempSido, setFavTempSido] = useState("");
  const [favTempSigungu, setFavTempSigungu] = useState("전체");
  const [isSavingFavorite, setIsSavingFavorite] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedJobModal, setSelectedJobModal] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const native = isNativeApp();

  useEffect(() => {
    if (mode === "jobs") setActiveTab("search");
  }, [mode]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("dumpring_driver_favorites_filter");
      if (saved === "true") setUseFavoritesOnly(true);
    } catch {}
  }, []);

  const fetchFavorites = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/favorites`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFavorites(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("즐겨찾는 지역 조회 실패:", e);
    }
  }, []);

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      const params = new URLSearchParams();
      params.set("limit", "30");
      params.set("offset", "0");
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (selectedDate) params.set("work_date", selectedDate);
      if (useFavoritesOnly) {
        params.set("use_favorites", "true");
      } else {
        if (selectedSido !== "전체") params.set("sido", selectedSido);
        if (selectedSigungu !== "전체") params.set("sigungu", selectedSigungu);
      }
      const query = `?${params.toString()}`;

      const [ticketsRes, jobsRes, carsRes, histRes, policyRes] = await Promise.all([
        fetch(`${baseUrl}/api/dispatch/active-tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/dispatch/open-jobs${query}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/fleet/my-cars`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/dispatch/tickets/history?limit=50&offset=0`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/common-codes/pricing-policy`),
      ]);

      if (ticketsRes.ok) {
        const tData = await ticketsRes.json();
        const list = Array.isArray(tData) ? tData : tData?.tickets || [];
        setActiveTickets(list);
        // 진행 중 배차가 있으면 홈 진입 시 '배차 현황' 탭이 먼저 보이도록 처리
        if (list.length > 0 && mode === "home") {
          setActiveTab((prev) => prev);
        }
      }
      if (jobsRes.ok) {
        const jData = await jobsRes.json();
        setOpenJobs(Array.isArray(jData) ? jData : jData?.jobs || []);
      }
      if (carsRes.ok) {
        const cData = await carsRes.json();
        setMyCars(Array.isArray(cData) ? cData : cData?.cars || []);
      }
      if (histRes.ok) {
        const hData = await histRes.json();
        const records = Array.isArray(hData) ? hData : hData?.tickets || hData?.records || [];
        const todayStr = new Date().toISOString().slice(0, 10);
        const todayItems = records.filter((r: any) =>
          String(r.completed_at || r.created_at || "").startsWith(todayStr)
        );
        const sumFare = todayItems.reduce(
          (acc: number, r: any) => acc + Number(r.fare ?? r.accumulated_fare ?? r.unit_price ?? 0),
          0
        );
        setTodaySummary({ count: todayItems.length, fare: sumFare });
      }
      if (policyRes.ok) {
        setPricingPolicy(await policyRes.json());
      }
    } catch (e: any) {
      setFeedback({ type: "error", text: e?.message || "배차 정보를 불러오지 못했습니다." });
    } finally {
      setIsLoading(false);
    }
  }, [selectedSido, selectedSigungu, selectedDate, useFavoritesOnly, searchQuery, mode]);

  useEffect(() => {
    fetchFavorites();
    fetchData();
  }, [fetchFavorites, fetchData]);

  const handleToggleFavoritesOnly = (checked: boolean) => {
    setUseFavoritesOnly(checked);
    try {
      localStorage.setItem("dumpring_driver_favorites_filter", String(checked));
    } catch {}
  };

  const handleAddFavorite = async () => {
    if (!favTempSido) {
      setFeedback({ type: "error", text: "시/도를 먼저 선택해 주세요." });
      return;
    }
    const token = getToken();
    if (!token) return;
    setIsSavingFavorite(true);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/favorites`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sido: favTempSido, sigungu: favTempSigungu || "전체" }),
      });
      if (res.ok) {
        setShowAddFavoriteModal(false);
        setFavTempSido("");
        setFavTempSigungu("전체");
        setFeedback({ type: "success", text: `⭐ ${favTempSido} ${favTempSigungu} 관심지역 추가 완료` });
        await fetchFavorites();
        if (useFavoritesOnly) await fetchData();
      } else {
        const err = await res.json().catch(() => ({}));
        setFeedback({ type: "error", text: err?.detail || "관심지역 등록에 실패했습니다." });
      }
    } catch {
      setFeedback({ type: "error", text: "관심지역 등록 중 오류가 발생했습니다." });
    } finally {
      setIsSavingFavorite(false);
    }
  };

  const handleDeleteFavorite = async (favId: number) => {
    const token = getToken();
    if (!token) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/favorites/${favId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setFeedback({ type: "info", text: "정상적으로 관심지역이 해제되었습니다." });
        await fetchFavorites();
        if (useFavoritesOnly) await fetchData();
      }
    } catch {
      setFeedback({ type: "error", text: "관심지역 해제에 실패했습니다." });
    }
  };

  const handleStartMeter = async (ticket: any) => {
    if (!native) {
      setFeedback({
        type: "info",
        text: "실시간 GPS 주행 미터기는 덤프링 모바일 앱(WebView) 환경에서 실행됩니다.",
      });
      return;
    }
    const res = await callNativeBridge("START_METER", {
      ticketId: ticket.id,
      ticket,
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "운행 상태를 최신으로 갱신합니다." });
      fetchData();
    } else if (res.error) {
      setFeedback({ type: "error", text: res.error });
    }
  };

  const handleLaunchNavi = async (ticket: any) => {
    const jobPost = ticket.job_post || ticket;
    const destName = jobPost.drop_off_name || jobPost.site_name || "목적지";
    const address = jobPost.drop_off_address || jobPost.site_address || destName;
    const lat = jobPost.drop_off_lat || jobPost.site_lat;
    const lng = jobPost.drop_off_lng || jobPost.site_lng;

    if (native) {
      await callNativeBridge("LAUNCH_NAVI", { name: destName, address, lat, lng });
      return;
    }
    window.open(
      `https://map.kakao.com/link/search/${encodeURIComponent(address)}`,
      "_blank"
    );
  };

  const handleScanQr = async () => {
    if (!native) {
      setFeedback({
        type: "info",
        text: "QR 카메라 스캔은 덤프링 모바일 앱에서 사용할 수 있습니다.",
      });
      return;
    }
    const res = await callNativeBridge("SCAN_QR", {
      title: "상·하차 전표 QR 스캔",
      mode: "driver",
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "QR 인증이 완료되었습니다." });
      fetchData();
    } else if (res.error) {
      setFeedback({ type: "error", text: res.error });
    }
  };

  const handleAcceptJob = async (job: any) => {
    const token = getToken();
    if (!token) return;
    setActionBusyId(job.id);
    setFeedback(null);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/jobs/${job.id}/accept`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || "배차 수락에 실패했습니다.");
      }
      setSelectedJobModal(null);
      setFeedback({ type: "success", text: "배차 수락이 완료되었습니다! [배차 현황] 탭에서 운행을 시작하세요." });
      setActiveTab("status");
      await fetchData();
    } catch (e: any) {
      setFeedback({ type: "error", text: e?.message || "배차 수락 오류" });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelTicket = async (ticketId: number | string) => {
    const token = getToken();
    if (!token) return;
    if (!window.confirm("진행 중인 배차를 취소하시겠습니까?")) return;
    setActionBusyId(ticketId);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/tickets/${ticketId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.detail || "배차 취소에 실패했습니다.");
      }
      setFeedback({ type: "info", text: "배차가 취소되었습니다." });
      await fetchData();
    } catch (e: any) {
      setFeedback({ type: "error", text: e?.message || "배차 취소 오류" });
    } finally {
      setActionBusyId(null);
    }
  };

  const filteredJobs = openJobs.filter((job) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const text = `${job.site_name || ""} ${job.site_address || ""} ${job.drop_off_name || ""} ${job.drop_off_address || ""}`.toLowerCase();
    return text.includes(q);
  });

  const primaryCar = myCars[0];

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Flutter AppBar.bottom TabBar 스타일 상단 2탭 ("공고 검색" | "배차 현황") */}
      <div className="sticky top-0 z-20 -mx-5 sm:-mx-6 md:mx-0 px-4 md:px-0 bg-white dark:bg-black border-b border-[#E4E7EC] dark:border-gray-800 flex items-center justify-between">
        <div className="grid grid-cols-2 flex-1">
          <button
            type="button"
            onClick={() => setActiveTab("search")}
            className={`py-3 text-[13px] font-bold border-b-2 transition-colors ${
              activeTab === "search"
                ? "border-[#465FFF] text-[#465FFF] dark:text-brand-400"
                : "border-transparent text-[#475467] dark:text-gray-400"
            }`}
          >
            공고 검색 ({filteredJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("status")}
            className={`py-3 text-[13px] font-bold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === "status"
                ? "border-[#465FFF] text-[#465FFF] dark:text-brand-400"
                : "border-transparent text-[#475467] dark:text-gray-400"
            }`}
          >
            배차 현황
            {activeTickets.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#465FFF] text-white">
                {activeTickets.length}
              </span>
            )}
          </button>
        </div>
        <div className="flex items-center gap-1 pl-2">
          <button
            type="button"
            onClick={fetchData}
            disabled={isLoading}
            className="p-2 rounded-lg text-[#475467] dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
            title="새로고침"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : feedback.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-blue-50 border-blue-200 text-blue-800"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="font-bold opacity-70">
            ✕
          </button>
        </div>
      )}

      {/* ==================== 탭 1: 공고 검색 ==================== */}
      {activeTab === "search" && (
        <div className="space-y-4">
          {/* 📍 전국 현장 공고 검색 패널 (Flutter _buildLocationFilterPanel & _buildFavoritesManager 1:1 동일) */}
          <div className="dr-card space-y-3">
            {/* 헤더: 제목 + 관심지역 체크 + 추가 버튼 */}
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[#101828] dark:text-white">
                📍 전국 현장 공고 검색
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-[#475467] cursor-pointer select-none">
                  <span>관심지역</span>
                  <input
                    type="checkbox"
                    checked={useFavoritesOnly}
                    onChange={(e) => handleToggleFavoritesOnly(e.target.checked)}
                    className="rounded accent-[#465FFF]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddFavoriteModal(true)}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#465FFF] hover:underline px-1.5 py-1 rounded-md active:scale-95"
                >
                  <Plus className="w-3 h-3" />
                  추가
                </button>
              </div>
            </div>

            {/* 검색창 + [조회] 버튼 */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#465FFF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchData()}
                  placeholder="현장명, 하차지 또는 현장 ID 입력"
                  className="dr-input w-full pl-9"
                />
              </div>
              <button
                type="button"
                onClick={fetchData}
                className="dr-btn-primary shrink-0 px-4 h-[44px] flex items-center justify-center text-[13px]"
              >
                조회
              </button>
            </div>

            {/* 날짜 필터 칩 (전체 | 오늘 | 내일 | 날짜선택) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(() => {
                const todayStr = new Date().toISOString().slice(0, 10);
                const tmr = new Date();
                tmr.setDate(tmr.getDate() + 1);
                const tmrStr = tmr.toISOString().slice(0, 10);
                const chips = [
                  { label: "전체", val: "" },
                  { label: "오늘", val: todayStr },
                  { label: "내일", val: tmrStr },
                ];
                return chips.map((c) => {
                  const active = selectedDate === c.val;
                  return (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => setSelectedDate(c.val)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border shrink-0 transition-colors ${
                        active
                          ? "bg-[#465FFF] text-white border-[#465FFF]"
                          : "bg-white dark:bg-gray-900 text-[#475467] border-[#E4E7EC] dark:border-gray-700"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                });
              })()}
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white dark:bg-gray-900 text-[#475467] border border-[#E4E7EC] dark:border-gray-700 shrink-0"
              />
            </div>

            {/* 시/도 + 시/군/구 2단계 지역 필터 */}
            {!useFavoritesOnly && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedSido}
                  onChange={(e) => {
                    setSelectedSido(e.target.value);
                    setSelectedSigungu("전체");
                  }}
                  className="dr-input font-semibold"
                >
                  {SIDO_LIST.map((s) => (
                    <option key={s} value={s}>
                      시/도: {s}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedSigungu}
                  onChange={(e) => setSelectedSigungu(e.target.value)}
                  disabled={selectedSido === "전체"}
                  className="dr-input font-semibold disabled:opacity-50"
                >
                  <option value="전체">시/군/구: 전체</option>
                  {(KOREAN_REGIONS[selectedSido] || []).map((sg) => (
                    <option key={sg} value={sg}>
                      {sg}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 관심지역 즐겨찾기 칩 목록 (Flutter _buildFavoritesManager 동일) */}
            <div className="pt-1 border-t border-[#E4E7EC] dark:border-gray-800">
              {favorites.length === 0 ? (
                <p className="text-[11px] text-[#475467] dark:text-gray-400 py-1">
                  등록된 관심 지역이 없습니다. 우측 상단의 &apos;추가&apos; 버튼을 눌러 등록해 보세요.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {favorites.map((fav) => {
                    const displayLabel =
                      fav.sigungu === "전체" ? `${fav.sido} 전체` : `${fav.sido} ${fav.sigungu}`;
                    const isSelected =
                      !useFavoritesOnly &&
                      selectedSido === fav.sido &&
                      selectedSigungu === fav.sigungu;
                    return (
                      <div
                        key={fav.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                          isSelected
                            ? "bg-[#465FFF]/15 text-[#465FFF] border-[#465FFF]/40"
                            : "bg-white dark:bg-gray-900 text-[#101828] dark:text-gray-200 border-[#E4E7EC] dark:border-gray-700"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            handleToggleFavoritesOnly(false);
                            setSelectedSido(fav.sido);
                            setSelectedSigungu(fav.sigungu || "전체");
                          }}
                          className="text-left"
                        >
                          {displayLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFavorite(fav.id)}
                          className="text-[#F04438] hover:opacity-75"
                          aria-label="관심지역 삭제"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 실시간 공고 카드 리스트 (Flutter _buildJobCard 디자인 동일) */}
          {filteredJobs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-center text-xs text-slate-500">
              {isLoading ? "배차 공고를 불러오는 중입니다..." : "조건에 맞는 모집 중인 공고가 없습니다."}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredJobs.map((job) => {
                const rawFare = Number(job.offered_unit_price || job.fare || 0);
                const fallbackFare = (() => {
                  const tariffs = pricingPolicy?.tonnage_tariffs;
                  if (Array.isArray(tariffs)) {
                    const found = tariffs.find((t: any) => t.code === (job.truck_type || "T_25"));
                    if (found?.base_tariff) return Number(found.base_tariff);
                  }
                  if (job.truck_type === "T_15") return 180000;
                  if (job.truck_type === "T_27") return 250000;
                  return 230000;
                })();
                const baseFare = rawFare > 0 ? rawFare : fallbackFare;
                return (
                  <div
                    key={job.id}
                    className="dr-card space-y-3"
                  >
                    {/* 상단 배지 + 모집 차량 */}
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
                        기사 모집중
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        모집 차량 {job.required_trucks ?? "-"}대
                      </span>
                    </div>

                    {/* 상차지 / 하차지 */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-brand-600 shrink-0" />
                        <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                          상차지: {job.site_name || `현장 ID ${job.site_id}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                        <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                          하차지: {job.drop_off_name || `매칭 ID ${job.matched_drop_off_id ?? "승인 완료"}`}
                        </span>
                      </div>
                    </div>

                    {/* 거리 / 시간 / 기본운임 */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold">
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Navigation className="w-3.5 h-3.5" />
                        {job.distance != null ? `${job.distance} km` : "거리 미정"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        {job.estimated_time != null ? `${job.estimated_time}분` : "시간 미정"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400">
                        기본운임 {baseFare > 0 ? `${baseFare.toLocaleString()}원` : "협의"}
                      </span>
                    </div>

                    {/* 하단 작업 예정일 + 공고 확인 버튼 */}
                    <div className="pt-3 border-t border-[#E4E7EC] dark:border-gray-800 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-[#98A2B3]">작업 예정일</div>
                        <div className="text-[12px] font-bold text-[#101828] dark:text-gray-200">
                          {formatWorkDate(job.work_date)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedJobModal(job)}
                        className="dr-btn-warning"
                      >
                        공고 확인
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== 탭 2: 배차 현황 ==================== */}
      {activeTab === "status" && (
        <div className="space-y-4">
          {/* 📅 내 배차 현황 */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              📅 내 배차 현황 ({activeTickets.length}건)
            </h3>

            {activeTickets.length === 0 ? (
              <div className="h-28 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 flex flex-col items-center justify-center text-xs text-slate-500 gap-2">
                <span>현재 진행 중인 배차가 없습니다.</span>
                <button
                  type="button"
                  onClick={() => setActiveTab("search")}
                  className="text-brand-600 font-bold underline"
                >
                  공고 검색으로 이동
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTickets.map((ticket) => {
                  const jobPost = ticket.job_post || ticket;
                  const siteName = jobPost.site_name || "현장명 없음";
                  const dropOffName = jobPost.drop_off_name || "하차지명 없음";
                  const st = DISPATCH_STATUS_MAP[ticket.status] || {
                    label: ticket.status || "진행 중",
                    color: "bg-slate-100 text-slate-700 border-slate-200",
                  };

                  return (
                    <div
                      key={ticket.id}
                      className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border mb-1.5 ${st.color}`}>
                            {st.label}
                          </span>
                          <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {siteName} → {dropOffName}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-slate-400 shrink-0">
                          {formatWorkDate(jobPost.work_date)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-gray-700">
                        <button
                          type="button"
                          onClick={() => handleStartMeter(ticket)}
                          className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          미터기 주행 시작
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLaunchNavi(ticket)}
                          className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-gray-700 text-slate-800 dark:text-white text-xs font-bold active:scale-95"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          티맵
                        </button>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={actionBusyId === ticket.id}
                          onClick={() => handleCancelTicket(ticket.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          배차 취소
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 내 차량 정보 요약 바 */}
          <div
            onClick={() => setActivePath("/driver/vehicle")}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 flex items-center justify-between cursor-pointer active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-brand-50 text-brand-600">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-400">내 배정 차량</div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {primaryCar
                    ? `${primaryCar.car_number || primaryCar.vehicle_number} (${primaryCar.tonnage_type || primaryCar.tonnage || "25톤"})`
                    : "등록된 차량 확인하기"}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-brand-600">관리 →</span>
          </div>

          {/* 📊 오늘의 정산 및 실적 요약 (Flutter _buildEarningsDashboard 동일) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                📊 오늘의 정산 및 실적 요약
              </h3>
              <button
                type="button"
                onClick={() => setActivePath("/driver/history")}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                전체 이력 →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
                <div className="text-xs font-bold text-slate-400">금일 완료 운행</div>
                <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                  {todaySummary.count} 건
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
                <div className="text-xs font-bold text-slate-400">금일 예상 운임</div>
                <div className="text-xl font-black text-brand-600 mt-1 truncate">
                  ₩{todaySummary.fare.toLocaleString()}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== 관심지역 즐겨찾기 추가 모달 (Flutter _showAddFavoriteDialog 동일) ==================== */}
      {showAddFavoriteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-700 p-5 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EC] dark:border-gray-800">
              <h3 className="text-[16px] font-bold text-[#101828] dark:text-white flex items-center gap-1.5">
                <Star className="w-4 h-4 text-[#F79009] fill-[#F79009]" />
                관심지역 즐겨찾기 추가
              </h3>
              <button
                type="button"
                onClick={() => setShowAddFavoriteModal(false)}
                className="p-1 text-[#98A2B3] hover:text-[#101828]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#475467] mb-1">시/도 선택</label>
                <select
                  value={favTempSido}
                  onChange={(e) => {
                    setFavTempSido(e.target.value);
                    setFavTempSigungu("전체");
                  }}
                  className="dr-input w-full"
                >
                  <option value="">시/도를 선택하세요</option>
                  {Object.keys(KOREAN_REGIONS).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#475467] mb-1">시/군/구 선택</label>
                <select
                  value={favTempSigungu}
                  onChange={(e) => setFavTempSigungu(e.target.value)}
                  disabled={!favTempSido}
                  className="dr-input w-full disabled:opacity-50"
                >
                  <option value="전체">전체</option>
                  {(KOREAN_REGIONS[favTempSido] || []).map((sg) => (
                    <option key={sg} value={sg}>
                      {sg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddFavoriteModal(false)}
                className="px-4 py-2.5 rounded-[10px] border border-[#D0D5DD] text-[13px] font-bold text-[#475467]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSavingFavorite}
                onClick={handleAddFavorite}
                className="dr-btn-primary text-[13px] py-2.5"
              >
                {isSavingFavorite ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 공고 확인 상세 모달 (Flutter DriverDispatchConfirmScreen 역할) ==================== */}
      {selectedJobModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 p-5 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-gray-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                배차 공고 상세 확인
              </h3>
              <button
                type="button"
                onClick={() => setSelectedJobModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-gray-800 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  상차지: {selectedJobModal.site_name || "-"}
                </div>
                <div className="text-slate-500">
                  {selectedJobModal.site_address || "주소 정보 없음"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-gray-800 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  하차지: {selectedJobModal.drop_off_name || "-"}
                </div>
                <div className="text-slate-500">
                  {selectedJobModal.drop_off_address || "주소 정보 없음"}
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#475467] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  작업 예정일: {formatWorkDate(selectedJobModal.work_date)}
                </span>
                <span className="text-sm font-black text-[#465FFF]">
                  기본운임 {Number(selectedJobModal.offered_unit_price || selectedJobModal.fare || 230000).toLocaleString()}원
                </span>
              </div>
            </div>

            {activeTickets.some((t) => t.status === "DRIVING") ? (
              <div className="p-3 rounded-[12px] bg-[#F04438]/10 border border-[#F04438]/30 text-[12px] font-bold text-[#F04438] text-center">
                현재 운행 중(DRIVING)인 배차가 있습니다. 기존 운행을 완료한 후 새 오더를 수락해 주세요.
              </div>
            ) : (
              <button
                type="button"
                disabled={actionBusyId === selectedJobModal.id}
                onClick={() => handleAcceptJob(selectedJobModal)}
                className="w-full dr-btn-warning py-3.5 text-[14px] font-black flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {actionBusyId === selectedJobModal.id ? "배차 수락 중..." : "배차 수락하기"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
