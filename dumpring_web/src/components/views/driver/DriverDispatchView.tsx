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
} from "lucide-react";

interface DriverDispatchViewProps {
  mode?: "home" | "jobs";
  setActivePath: (path: string) => void;
}

const SIDO_LIST = [
  "전체",
  "서울",
  "경기",
  "인천",
  "강원",
  "충북",
  "충남",
  "대전",
  "세종",
  "전북",
  "전남",
  "광주",
  "경북",
  "경남",
  "대구",
  "울산",
  "부산",
  "제주",
];

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

export function DriverDispatchView({ mode = "home", setActivePath }: DriverDispatchViewProps) {
  const [activeTickets, setActiveTickets] = useState<any[]>([]);
  const [openJobs, setOpenJobs] = useState<any[]>([]);
  const [selectedSido, setSelectedSido] = useState("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const native = isNativeApp();

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      const sidoQuery =
        selectedSido !== "전체" ? `?sido=${encodeURIComponent(selectedSido)}` : "";

      const [ticketsRes, jobsRes] = await Promise.all([
        fetch(`${baseUrl}/api/dispatch/active-tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseUrl}/api/dispatch/open-jobs${sidoQuery}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (ticketsRes.ok) {
        const tData = await ticketsRes.json();
        setActiveTickets(Array.isArray(tData) ? tData : tData?.tickets || []);
      }
      if (jobsRes.ok) {
        const jData = await jobsRes.json();
        setOpenJobs(Array.isArray(jData) ? jData : jData?.jobs || []);
      }
    } catch (e: any) {
      setFeedback({ type: "error", text: e?.message || "배차 정보를 불러오지 못했습니다." });
    } finally {
      setIsLoading(false);
    }
  }, [selectedSido]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
    const destName = ticket.dropoff_name || ticket.site_name || "목적지";
    const address = ticket.dropoff_address || ticket.site_address || "";
    const lat = ticket.dropoff_lat || ticket.site_lat;
    const lng = ticket.dropoff_lng || ticket.site_lng;

    if (native) {
      await callNativeBridge("LAUNCH_NAVI", { name: destName, address, lat, lng });
      return;
    }
    window.open(
      `https://map.kakao.com/link/search/${encodeURIComponent(address || destName)}`,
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
      setFeedback({ type: "success", text: "배차 콜 수락이 완료되었습니다!" });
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
    const text = `${job.site_name || ""} ${job.site_address || ""} ${job.dropoff_name || ""} ${job.dropoff_address || ""}`.toLowerCase();
    return text.includes(q);
  });

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {mode === "jobs" ? "실시간 배차 오더 찾기" : "기사 운행 홈"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {native
              ? "네이티브 GPS·미터기 브리지 연동 활성화됨"
              : "모바일 웹 모드 (앱 실행 시 미터기·티맵 자동 연동)"}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleScanQr}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-brand-600 text-white text-xs font-bold active:scale-95"
          >
            <QrCode className="w-4 h-4" />
            <span className="hidden sm:inline">QR 스캔</span>
          </button>
          <button
            type="button"
            onClick={fetchData}
            disabled={isLoading}
            className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-slate-200 active:scale-95"
            aria-label="새로고침"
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

      {/* Active Tickets Section */}
      {mode === "home" && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-brand-500" />
              진행 중인 배차 ({activeTickets.length})
            </h3>
            <button
              type="button"
              onClick={() => setActivePath("/driver/history")}
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              운행 이력 →
            </button>
          </div>

          {activeTickets.length === 0 ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-center space-y-2">
              <Clock className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                현재 진행 중인 배차가 없습니다
              </p>
              <p className="text-xs text-slate-500">
                아래 실시간 배차 오더에서 원하는 현장을 수락해 주세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-4 rounded-2xl bg-white dark:bg-gray-800 border-2 border-brand-500/30 shadow-md space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-700 border border-brand-200 mb-1">
                        {ticket.status || "운행 진행"}
                      </span>
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {ticket.site_name || `배차 #${ticket.id}`}
                      </h4>
                    </div>
                    <span className="text-sm font-black text-brand-600 shrink-0">
                      ₩{Number(ticket.fare || ticket.unit_price || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                      <span>상차: {ticket.site_address || ticket.site_name || "-"}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>하차: {ticket.dropoff_name || ticket.dropoff_address || "-"}</span>
                    </div>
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
              ))}
            </div>
          )}
        </section>
      )}

      {/* Open Jobs Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            모집 중인 배차 오더 ({filteredJobs.length})
          </h3>
          {mode === "home" && (
            <button
              type="button"
              onClick={() => setActivePath("/driver/jobs")}
              className="text-xs font-bold text-brand-600 hover:underline"
            >
              전체 필터 →
            </button>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="현장명, 지역 주소 검색..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <select
            value={selectedSido}
            onChange={(e) => setSelectedSido(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            {SIDO_LIST.map((s) => (
              <option key={s} value={s}>
                지역: {s}
              </option>
            ))}
          </select>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-center text-xs text-slate-500">
            조건에 맞는 모집 중인 배차 공고가 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {job.tonnage_type || job.required_tonnage || "25톤"}
                      </span>
                      {job.work_date && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          {job.work_date}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {job.site_name || job.title || `오더 #${job.id}`}
                    </h4>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-600">
                      ₩{Number(job.fare || job.unit_price || 0).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      잔여 {job.remaining_count ?? job.truck_count ?? "-"}대
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div className="truncate">상차: {job.site_address || "-"}</div>
                  <div className="truncate">하차: {job.dropoff_name || job.dropoff_address || "-"}</div>
                </div>

                <button
                  type="button"
                  disabled={actionBusyId === job.id}
                  onClick={() => handleAcceptJob(job)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-brand-600 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {actionBusyId === job.id ? "배차 수락 처리 중..." : "배차 콜 수락하기"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
