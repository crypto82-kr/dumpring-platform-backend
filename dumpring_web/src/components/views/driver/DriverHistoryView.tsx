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
    <div className="space-y-4 pt-4 md:pt-0 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-bold text-[#101828] dark:text-white">운행 이력 및 수익</h2>
          <p className="text-[12px] text-[#475467] dark:text-gray-400 mt-0.5">
            완료된 전자전표와 정산 예정 운임을 확인합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          className="p-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-800 text-[#475467] active:scale-95"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="dr-card">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475467] dark:text-gray-400">
            <Receipt className="w-4 h-4 text-[#465FFF]" />
            총 운행 건수
          </div>
          <div className="text-[22px] font-black text-[#101828] dark:text-white mt-1.5">
            {history.length} 건
          </div>
        </div>
        <div className="dr-card">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475467] dark:text-gray-400">
            <TrendingUp className="w-4 h-4 text-[#12B76A]" />
            누적 운임 합계
          </div>
          <div className="text-[20px] font-black text-[#12B76A] mt-1.5 truncate">
            ₩{totalFare.toLocaleString()}
          </div>
        </div>
      </div>

      {/* History Card List */}
      {history.length === 0 ? (
        <div className="dr-card py-8 text-center text-[12px] text-[#475467]">
          {isLoading ? "운행 이력을 불러오는 중입니다..." : "아직 완료된 운행 이력이 없습니다."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {history.map((item, idx) => {
            const statusMap: Record<string, { label: string; style: string }> = {
              APPROVED: { label: "반입 승인(완료)", style: "bg-[#12B76A]/10 text-[#12B76A]" },
              COMPLETED: { label: "운행 완료", style: "bg-[#12B76A]/10 text-[#12B76A]" },
              REJECTED: { label: "반입 반려(회차)", style: "bg-[#F04438]/10 text-[#F04438]" },
              CANCELLED: { label: "배차 취소", style: "bg-slate-100 text-[#475467]" },
            };
            const st = statusMap[item.status] || {
              label: "운행 완료",
              style: "bg-[#465FFF]/10 text-[#465FFF]",
            };
            const siteName =
              item.job_post?.site?.name ||
              item.job_post?.site_name ||
              item.site_name ||
              `운행 전표 #${item.id}`;
            const dropoffName =
              item.job_post?.matched_drop_off?.name ||
              item.job_post?.drop_off_name ||
              item.job_post?.dropoff_name ||
              item.dropoff_name ||
              "하차지 미지정";

            return (
              <div key={item.id ?? idx} className="dr-card space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${st.style}`}>
                        {st.label}
                      </span>
                      <span className="text-[11px] font-mono text-[#98A2B3]">#{item.id}</span>
                    </div>
                    <h4 className="text-[14px] font-bold text-[#101828] dark:text-white truncate">
                      {siteName}
                    </h4>
                  </div>
                  <span className="text-[14px] font-black text-[#101828] dark:text-white shrink-0 whitespace-nowrap">
                    ₩{Number(item.fare ?? item.accumulated_fare ?? item.unit_price ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="text-[12px] text-[#475467] dark:text-gray-400 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-[#465FFF]" />
                    <span className="truncate">
                      {siteName} → {dropoffName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0 text-[#98A2B3]" />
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
