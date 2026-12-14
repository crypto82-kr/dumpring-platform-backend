"use client";

import React, { useState, useEffect } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { FeedbackPopup, FeedbackMessage } from "@/components/common/FeedbackPopup";
import { Truck, ShieldCheck, RefreshCw, FileText } from "lucide-react";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

export function DriverVehicleView() {
  const [assignedCar, setAssignedCar] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadAssignedCar = async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/fleet/my-cars`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.cars || [];
        setAssignedCar(list[0] || null);
      } else {
        setFeedback({ type: "error", text: "할당된 차량 정보를 불러오지 못했습니다." });
      }
    } catch {
      setFeedback({ type: "error", text: "차량 조회 중 네트워크 오류가 발생했습니다." });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAssignedCar();
  }, []);

  return (
    <div className="space-y-4 pt-4 md:pt-0 animate-fadeIn max-w-2xl">
      <FeedbackPopup feedback={feedback} onClose={() => setFeedback(null)} />

      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[#101828] dark:text-white">내 차량</h2>
          <p className="text-[12px] text-[#475467] dark:text-gray-400 mt-0.5">
            현재 기사님에게 배정된 운행 차량 정보입니다.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAssignedCar}
          className="p-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-800 text-[#475467] active:scale-95"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {!assignedCar ? (
        <div className="dr-card py-10 text-center space-y-2">
          <Truck className="w-8 h-8 text-[#98A2B3] mx-auto" />
          <p className="text-[13px] font-bold text-[#101828] dark:text-white">
            {isLoading ? "배정된 차량 정보를 불러오는 중입니다..." : "현재 배정된 차량이 없습니다."}
          </p>
          {!isLoading && (
            <p className="text-[12px] text-[#475467]">
              소속 운송사(차주)에서 차량 배정을 완료하면 이곳에 표시됩니다.
            </p>
          )}
        </div>
      ) : (
        <div className="dr-card space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-[12px] bg-[#465FFF]/10 text-[#465FFF]">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[18px] font-black text-[#101828] dark:text-white">
                  {assignedCar.car_number || assignedCar.vehicle_number || "차량번호 미상"}
                </div>
                <div className="text-[12px] text-[#475467] dark:text-gray-400">
                  {assignedCar.tonnage_type || `${assignedCar.tonnage || 25}톤`} ·{" "}
                  {assignedCar.car_model || "덤프트럭"}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#12B76A]/10 text-[#12B76A] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              {assignedCar.is_approved === false ? "승인대기" : "운행가능"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E4E7EC] dark:border-gray-800 text-[12px]">
            <div className="p-3 rounded-[10px] bg-[#F9FAFB] dark:bg-gray-800 border border-[#E4E7EC] dark:border-gray-700">
              <div className="text-[#98A2B3] font-semibold">차량 톤수</div>
              <div className="font-bold text-[#101828] dark:text-white mt-0.5">
                {assignedCar.tonnage ? `${assignedCar.tonnage}톤` : assignedCar.tonnage_type || "-"}
              </div>
            </div>
            <div className="p-3 rounded-[10px] bg-[#F9FAFB] dark:bg-gray-800 border border-[#E4E7EC] dark:border-gray-700">
              <div className="text-[#98A2B3] font-semibold">차종 / 모델</div>
              <div className="font-bold text-[#101828] dark:text-white mt-0.5 truncate">
                {assignedCar.car_model || "덤프트럭"}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E7EC] dark:border-gray-800 space-y-2">
            <div className="text-[12px] font-bold text-[#475467] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#465FFF]" />
              차량 서류 등록 현황
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  assignedCar.machinery_reg_file || assignedCar.machinery_reg_url
                    ? "bg-[#12B76A]/10 text-[#12B76A] border-[#12B76A]/30"
                    : "bg-[#F9FAFB] text-[#98A2B3] border-[#E4E7EC]"
                }`}
              >
                건설기계등록증{" "}
                {assignedCar.machinery_reg_file || assignedCar.machinery_reg_url ? "등록됨" : "미등록"}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  assignedCar.insurance_file || assignedCar.insurance_url
                    ? "bg-[#12B76A]/10 text-[#12B76A] border-[#12B76A]/30"
                    : "bg-[#F9FAFB] text-[#98A2B3] border-[#E4E7EC]"
                }`}
              >
                보험증권 {assignedCar.insurance_file || assignedCar.insurance_url ? "등록됨" : "미등록"}
              </span>
            </div>
            <p className="text-[11px] text-[#98A2B3] pt-1">
              차량 등록·변경·삭제는 소속 운송사(차주) 계정에서 관리합니다.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
