"use client";

import React, { useState, useEffect } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { Truck, ShieldCheck, RefreshCw } from "lucide-react";

export function DriverVehicleView() {
  const [cars, setCars] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadCars = async () => {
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
      const res = await fetch(`${baseUrl}/api/fleet/my-cars`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCars(Array.isArray(data) ? data : data?.cars || []);
      }
    } catch (e) {
      console.error("Failed to fetch my cars:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCars();
  }, []);

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-bold text-[#101828] dark:text-white">내 차량 관리</h2>
          <p className="text-[12px] text-[#475467] dark:text-gray-400 mt-0.5">
            배정 및 등록된 덤프트럭 정보를 확인합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={loadCars}
          className="p-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-800 text-[#475467] active:scale-95"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {cars.length === 0 ? (
        <div className="dr-card py-8 text-center text-[12px] text-[#475467]">
          {isLoading ? "차량 정보를 불러오는 중입니다..." : "등록되거나 배정된 차량이 없습니다."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cars.map((car, idx) => (
            <div key={car.id ?? idx} className="dr-card space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-[10px] bg-[#465FFF]/10 text-[#465FFF]">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-[#101828] dark:text-white">
                      {car.car_number || car.vehicle_number || "차량번호 미상"}
                    </div>
                    <div className="text-[12px] text-[#475467] dark:text-gray-400">
                      {car.tonnage_type || car.tonnage || "25톤"} · {car.car_model || "덤프트럭"}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#12B76A]/10 text-[#12B76A]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {car.is_approved === false ? "승인대기" : "운행가능"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
