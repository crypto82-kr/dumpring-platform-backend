"use client";

import React, { useState, useEffect } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { Truck, ShieldCheck, RefreshCw, Plus, Trash2, Edit2, X, AlertCircle } from "lucide-react";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

export function DriverVehicleView() {
  const [cars, setCars] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<any | null>(null);
  const [carNumber, setCarNumber] = useState("");
  const [tonnage, setTonnage] = useState("25");
  const [carModel, setCarModel] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadCars = async () => {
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

  const openAddModal = () => {
    setEditingCar(null);
    setCarNumber("");
    setTonnage("25");
    setCarModel("");
    setIsModalOpen(true);
  };

  const openEditModal = (car: any) => {
    setEditingCar(car);
    setCarNumber(car.car_number || car.vehicle_number || "");
    setTonnage(String(car.tonnage ?? "25"));
    setCarModel(car.car_model || "");
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carNumber.trim()) {
      setFeedback({ type: "error", text: "차량 번호를 입력해 주세요." });
      return;
    }
    const token = getToken();
    if (!token) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/fleet/my-cars`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: editingCar?.id,
          car_number: carNumber.trim(),
          tonnage: Number(tonnage) || 25,
          car_model: carModel.trim() || "덤프트럭",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || "차량 정보 저장에 실패했습니다.");
      }
      setIsModalOpen(false);
      setFeedback({
        type: "success",
        text: editingCar ? "차량 정보가 수정되었습니다." : "새 차량이 등록되었습니다.",
      });
      await loadCars();
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "차량 저장 중 오류가 발생했습니다." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (carId: number) => {
    if (!window.confirm("정말 이 차량을 삭제하시겠습니까?")) return;
    const token = getToken();
    if (!token) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/fleet/my-cars/${carId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || "차량 삭제에 실패했습니다.");
      }
      setFeedback({ type: "success", text: "차량이 삭제되었습니다." });
      await loadCars();
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "차량 삭제 중 오류가 발생했습니다." });
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[#101828] dark:text-white">내 차량 관리</h2>
          <p className="text-[12px] text-[#475467] dark:text-gray-400 mt-0.5">
            등록된 덤프트럭 정보를 등록·수정·삭제합니다.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openAddModal}
            className="dr-btn-primary py-2 px-3 text-[12px] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            차량 등록
          </button>
          <button
            type="button"
            onClick={loadCars}
            className="p-2.5 rounded-[10px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-800 text-[#475467] active:scale-95"
            aria-label="새로고침"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-[12px] border text-[12px] font-semibold flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-[#12B76A]/10 border-[#12B76A]/30 text-[#12B76A]"
              : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F04438]"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>✕</button>
        </div>
      )}

      {cars.length === 0 ? (
        <div className="dr-card py-8 text-center text-[12px] text-[#475467]">
          {isLoading ? "차량 정보를 불러오는 중입니다..." : "등록된 차량이 없습니다. 우측 상단 '차량 등록'을 눌러 등록해 주세요."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cars.map((car, idx) => (
            <div key={car.id ?? idx} className="dr-card space-y-3">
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
                      {car.tonnage_type || `${car.tonnage || 25}톤`} · {car.car_model || "덤프트럭"}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#12B76A]/10 text-[#12B76A]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {car.is_approved === false ? "승인대기" : "운행가능"}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E7EC] dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => openEditModal(car)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] border border-[#D0D5DD] text-[12px] font-bold text-[#475467]"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  수정
                </button>
                {car.id && (
                  <button
                    type="button"
                    onClick={() => handleDelete(car.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] border border-[#F04438]/30 bg-[#F04438]/5 text-[12px] font-bold text-[#F04438]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    삭제
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-sm rounded-[16px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-700 p-5 space-y-4 animate-fadeIn"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EC] dark:border-gray-800">
              <h3 className="text-[16px] font-bold text-[#101828] dark:text-white">
                {editingCar ? "차량 정보 수정" : "새 차량 등록"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-[#98A2B3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#475467] mb-1">차량 번호 *</label>
                <input
                  type="text"
                  value={carNumber}
                  onChange={(e) => setCarNumber(e.target.value)}
                  placeholder="예: 경기80사1234"
                  className="dr-input w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#475467] mb-1">톤수 (톤)</label>
                <input
                  type="number"
                  value={tonnage}
                  onChange={(e) => setTonnage(e.target.value)}
                  placeholder="25"
                  className="dr-input w-full"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#475467] mb-1">차종 / 모델</label>
                <input
                  type="text"
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="예: 현대 엑시언트 25.5톤"
                  className="dr-input w-full"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2.5 rounded-[10px] border border-[#D0D5DD] text-[13px] font-bold text-[#475467]"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="dr-btn-primary text-[13px] py-2.5"
              >
                {isSaving ? "저장 중..." : "저장"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
