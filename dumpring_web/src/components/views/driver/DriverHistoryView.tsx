"use client";

import React, { useState, useEffect } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { Receipt, TrendingUp, Calendar, MapPin, RefreshCw } from "lucide-react";

export function DriverHistoryView() {
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = async () => {
    const token =
      sessionStorage.getItem("dumpring_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token");
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/tickets/history?limit=100&offset=0`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(Array.isArray(data) ? data : data?.tickets || data?.records || []);
      }
    } catch (e) {
      console.error("Failed to fetch driver history:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const totalFare = history.reduce(
    (sum, item) => sum + Number(item.fare ?? item.accumulated_fare ?? item.unit_price ?? 0),
    0
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">운행 이력 및 수익</h2>
          <p className="text-xs text-slate-500 mt-0.5">완료된 전자전표와 정산 예정 운임을 확인합니다.</p>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Receipt className="w-4 h-4 text-blue-500" />
            총 운행 건수
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white mt-1.5">
            {history.length} 건
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            누적 운임 합계
          </div>
          <div className="text-xl font-black text-emerald-600 mt-1.5 truncate">
            ₩{totalFare.toLocaleString()}
          </div>
        </div>
      </div>

      {/* History Card List */}
      {history.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-center text-xs text-slate-500">
          {isLoading ? "운행 이력을 불러오는 중입니다..." : "아직 완료된 운행 이력이 없습니다."}
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((item, idx) => {
            const statusMap: Record<string, { label: string; style: string }> = {
              APPROVED: { label: "반입 승인(완료)", style: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
              COMPLETED: { label: "운행 완료", style: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
              REJECTED: { label: "반입 반려(회차)", style: "bg-rose-50 text-rose-700 border border-rose-200" },
              CANCELLED: { label: "배차 취소", style: "bg-slate-100 text-slate-600 border border-slate-200" },
            };
            const st = statusMap[item.status] || {
              label: "운행 완료",
              style: "bg-slate-100 text-slate-700 border border-slate-200",
            };
            const siteName =
              item.job_post?.site?.name ||
              item.job_post?.site_name ||
              item.site_name ||
              `운행 전표 #${item.id}`;
            const dropoffName =
              item.job_post?.matched_drop_off?.name ||
              item.job_post?.dropoff_name ||
              item.dropoff_name ||
              "하차지 미지정";

            return (
              <div
                key={item.id ?? idx}
                className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${st.style}`}>
                        {st.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">#{item.id}</span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {siteName}
                    </h4>
                  </div>
                  <span className="text-sm font-black text-slate-900 dark:text-white shrink-0 whitespace-nowrap">
                    ₩{Number(item.fare ?? item.accumulated_fare ?? item.unit_price ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                    <span className="truncate">
                      {siteName} → {dropoffName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{String(item.completed_at || item.created_at || "").slice(0, 10) || "-"}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
