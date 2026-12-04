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
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">내 차량 관리</h2>
          <p className="text-xs text-slate-500 mt-0.5">배정 및 등록된 덤프트럭 정보를 확인합니다.</p>
        </div>
        <button
          type="button"
          onClick={loadCars}
          className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {cars.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-center text-xs text-slate-500">
          {isLoading ? "차량 정보를 불러오는 중입니다..." : "등록되거나 배정된 차량이 없습니다."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cars.map((car, idx) => (
            <div
              key={car.id ?? idx}
              className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      {car.car_number || car.vehicle_number || "차량번호 미상"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {car.tonnage_type || car.tonnage || "25톤"} · {car.car_model || "덤프트럭"}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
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
