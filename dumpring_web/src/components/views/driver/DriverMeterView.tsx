"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getApiBaseUrl } from "@/utils/api";
import { callNativeBridge, isNativeApp } from "@/utils/nativeBridge";
import { FeedbackPopup, FeedbackMessage } from "@/components/common/FeedbackPopup";
import {
  ArrowLeft,
  Navigation,
  Play,
  MapPin,
  Clock,
  CheckCircle2,
  QrCode,
  RefreshCw,
  Flag,
} from "lucide-react";

interface DriverMeterViewProps {
  setActivePath: (path: string) => void;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    sessionStorage.getItem("dumpring_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token")
  );
}

function formatDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function statusToStep(status?: string): number {
  const st = (status || "").toUpperCase();
  if (st === "ARRIVED_LOADING" || st === "LOADING_APPROVED") return 2;
  if (st === "DRIVING") return 3;
  if (st === "ARRIVED" || st === "WAITING_ABSENT_APPROVAL") return 4;
  if (st === "APPROVED" || st === "COMPLETED") return 5;
  return 1; // ACCEPTED
}

export function DriverMeterView({ setActivePath }: DriverMeterViewProps) {
  const [ticket, setTicket] = useState<any | null>(null);
  const [step, setStep] = useState<number>(1);
  const [fare, setFare] = useState<number>(230000);
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const native = isNativeApp();

  const loadTicket = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const baseUrl = getApiBaseUrl();
      let savedId = "";
      try {
        savedId = sessionStorage.getItem("dumpring_active_meter_ticket_id") || "";
      } catch {}

      let loaded: any = null;
      if (savedId) {
        const res = await fetch(`${baseUrl}/api/dispatch/tickets/${savedId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) loaded = await res.json();
      }
      if (!loaded) {
        const res = await fetch(`${baseUrl}/api/dispatch/active-tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const list = await res.json();
          const arr = Array.isArray(list) ? list : list?.tickets || [];
          loaded = arr[0] || null;
        }
      }

      if (loaded) {
        setTicket(loaded);
        const nextStep = statusToStep(loaded.status);
        setStep(nextStep);
        const unitFare = Number(
          loaded.fare ??
            loaded.job_post?.offered_unit_price ??
            loaded.unit_price ??
            230000
        );
        setFare(unitFare > 0 ? unitFare : 230000);

        if (native) {
          const stateRes = await callNativeBridge("GET_TRACKING_STATE", {}, 3000);
          if (stateRes.ok && stateRes.data?.isTracking && stateRes.data?.ticketId === loaded.id) {
            setDistanceKm(Number(stateRes.data.distanceKm || 0));
            setElapsedSeconds(Number(stateRes.data.elapsedSeconds || 0));
          } else if (nextStep === 3) {
            await callNativeBridge("START_TRACKING", {
              ticketId: loaded.id,
              baseFare: unitFare > 0 ? unitFare : 230000,
              distanceKm: Number(loaded.distance_km || 0),
              elapsedSeconds: Number(loaded.elapsed_seconds || 0),
            });
          }
        }
      }
    } catch {
      setFeedback({ type: "error", text: "운행 전표 정보를 불러오지 못했습니다." });
    } finally {
      setIsLoading(false);
    }
  }, [native]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  // Flutter 백그라운드 GPS 엔진으로부터 1초마다 METER_TICK 수신
  useEffect(() => {
    const onNativeCallback = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      if (payload?.action === "METER_TICK" && payload?.ok && payload?.data) {
        setDistanceKm(Number(payload.data.distanceKm ?? 0));
        setElapsedSeconds(Number(payload.data.elapsedSeconds ?? 0));
        if (payload.data.fare) setFare(Number(payload.data.fare));
      }
    };
    window.addEventListener("dumpring:native-callback", onNativeCallback);
    return () => window.removeEventListener("dumpring:native-callback", onNativeCallback);
  }, []);

  // 일반 브라우저 테스트용 타이머 폴백
  useEffect(() => {
    if (native || step !== 3) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [native, step]);

  const callTicketAction = async (
    endpoint: string,
    body: Record<string, any> = {},
    successMsg?: string
  ) => {
    if (!ticket) return false;
    const token = getToken();
    if (!token) return false;
    setIsBusy(true);
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/dispatch/tickets/${ticket.id}/${endpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || "처리 중 오류가 발생했습니다.");
      }
      if (successMsg) setFeedback({ type: "success", text: successMsg });
      return true;
    } catch (e: any) {
      setFeedback({ type: "error", text: e?.message || "요청에 실패했습니다." });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleArriveLoading = async () => {
    const ok = await callTicketAction("arrive-loading", {}, "상차지 도착 처리되었습니다.");
    if (ok) {
      setStep(2);
      await loadTicket();
    }
  };

  const handleStartDriving = async () => {
    const ok = await callTicketAction("start-driving", {}, "운행을 시작합니다. 안전 운전하세요!");
    if (ok) {
      setStep(3);
      if (native && ticket) {
        await callNativeBridge("START_TRACKING", {
          ticketId: ticket.id,
          baseFare: fare,
        });
      }
      await loadTicket();
    }
  };

  const handleArriveDropoff = async () => {
    let summary = { distanceKm, elapsedSeconds, fare };
    if (native) {
      const stopRes = await callNativeBridge("STOP_TRACKING", {});
      if (stopRes.ok && stopRes.data) {
        summary = stopRes.data;
      }
    }
    const ok = await callTicketAction(
      "arrive",
      {
        distance_km: summary.distanceKm,
        elapsed_seconds: summary.elapsedSeconds,
        fare: summary.fare,
      },
      "하차지 도착 처리되었습니다. 반입 승인을 대기합니다."
    );
    if (ok) {
      setStep(4);
      await loadTicket();
    }
  };

  const handleLaunchNavi = async () => {
    if (!ticket) return;
    const jobPost = ticket.job_post || ticket;
    const isGoingToLoading = step <= 2;
    const name = isGoingToLoading
      ? jobPost.site_name || "상차지"
      : jobPost.drop_off_name || "하차지";
    const address = isGoingToLoading
      ? jobPost.site_address || name
      : jobPost.drop_off_address || name;
    const lat = isGoingToLoading ? jobPost.site_lat : jobPost.drop_off_lat;
    const lng = isGoingToLoading ? jobPost.site_lng : jobPost.drop_off_lng;

    if (native) {
      await callNativeBridge("LAUNCH_NAVI", { name, address, lat, lng });
      return;
    }
    window.open(`https://map.kakao.com/link/search/${encodeURIComponent(address)}`, "_blank");
  };

  const handleScanQr = async () => {
    if (!native) {
      setFeedback({ type: "info", text: "QR 스캔은 덤프링 모바일 앱에서 지원됩니다." });
      return;
    }
    const res = await callNativeBridge("SCAN_QR", {
      title: "상·하차 전표 QR 스캔",
      mode: "driver",
    });
    if (res.ok) {
      setFeedback({ type: "success", text: "QR 인증이 완료되었습니다." });
      await loadTicket();
    }
  };

  const jobPost = ticket?.job_post || ticket || {};

  return (
    <div className="space-y-4 pt-4 md:pt-0 max-w-2xl mx-auto animate-fadeIn">
      <FeedbackPopup feedback={feedback} onClose={() => setFeedback(null)} />

      {/* 상단 네비게이션 바 */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActivePath("/driver/status")}
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#475467] hover:text-[#101828]"
        >
          <ArrowLeft className="w-4 h-4" />
          배차현황으로
        </button>
        <button
          type="button"
          onClick={loadTicket}
          disabled={isLoading}
          className="p-2 rounded-[10px] bg-white border border-[#E4E7EC] text-[#475467]"
          aria-label="새로고침"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {!ticket ? (
        <div className="dr-card py-10 text-center space-y-3">
          <p className="text-[14px] font-bold text-[#101828]">
            {isLoading ? "운행 정보를 불러오는 중입니다..." : "진행 중인 배차가 없습니다."}
          </p>
          {!isLoading && (
            <button
              type="button"
              onClick={() => setActivePath("/driver/jobs")}
              className="dr-btn-primary text-[13px]"
            >
              배차 조회로 이동
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 단계 표시 스텝퍼 */}
          <div className="dr-card">
            <div className="grid grid-cols-4 gap-1 text-center text-[11px] font-bold">
              {[
                { n: 1, label: "상차지이동" },
                { n: 2, label: "상차대기" },
                { n: 3, label: "주행중" },
                { n: 4, label: "도착완료" },
              ].map((s) => (
                <div key={s.n} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full ${
                      step >= s.n ? "bg-[#465FFF]" : "bg-[#E4E7EC]"
                    }`}
                  />
                  <span className={step >= s.n ? "text-[#465FFF]" : "text-[#98A2B3]"}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 미터기 계기판 카드 */}
          <div className="dr-card space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4E7EC]">
              <div>
                <div className="text-[11px] font-bold text-[#465FFF]">
                  {step === 3
                    ? "● 실시간 GPS 미터기 가동 중"
                    : step >= 4
                    ? "하차지 반입 승인 대기"
                    : "운행 준비"}
                </div>
                <h2 className="text-[16px] font-extrabold text-[#101828] mt-0.5">
                  {jobPost.site_name || "상차지"} → {jobPost.drop_off_name || "하차지"}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#98A2B3] shrink-0">
                #{ticket.id}
              </span>
            </div>

            {/* 운임 / 거리 / 경과시간 */}
            <div className="text-center py-2">
              <div className="text-[12px] font-semibold text-[#475467]">현재 예상 운임</div>
              <div className="text-[32px] font-black text-[#101828] tracking-tight mt-0.5">
                ₩{fare.toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[12px] bg-[#F9FAFB] border border-[#E4E7EC] text-center">
                <div className="text-[11px] font-semibold text-[#475467] flex items-center justify-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#465FFF]" />
                  주행 거리
                </div>
                <div className="text-[18px] font-black text-[#101828] mt-1">
                  {distanceKm.toFixed(2)} km
                </div>
              </div>
              <div className="p-3 rounded-[12px] bg-[#F9FAFB] border border-[#E4E7EC] text-center">
                <div className="text-[11px] font-semibold text-[#475467] flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#12B76A]" />
                  경과 시간
                </div>
                <div className="text-[18px] font-black text-[#101828] mt-1 font-mono">
                  {formatDuration(elapsedSeconds)}
                </div>
              </div>
            </div>
          </div>

          {/* 단계별 액션 버튼 */}
          <div className="space-y-2.5">
            {step === 1 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleArriveLoading}
                className="w-full dr-btn-primary py-3.5 flex items-center justify-center gap-2"
              >
                <MapPin className="w-4 h-4" />
                {isBusy ? "처리 중..." : "상차지 도착"}
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleStartDriving}
                className="w-full dr-btn-primary py-3.5 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                {isBusy ? "처리 중..." : "미터기 가동 (운행 출발)"}
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleArriveDropoff}
                className="w-full dr-btn-warning py-3.5 text-[14px] font-black flex items-center justify-center gap-2"
              >
                <Flag className="w-4 h-4" />
                {isBusy ? "처리 중..." : "하차지 도착 (운행 종료)"}
              </button>
            )}

            {step >= 4 && (
              <div className="dr-card text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#12B76A] mx-auto" />
                <div className="text-[14px] font-bold text-[#101828]">
                  {step === 5 ? "반입 승인 및 운행이 완료되었습니다." : "하차지 반입 승인을 대기 중입니다."}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleLaunchNavi}
                className="py-3 px-4 rounded-[10px] bg-white border border-[#D0D5DD] text-[13px] font-bold text-[#101828] flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Navigation className="w-4 h-4 text-[#465FFF]" />
                티맵 길안내
              </button>
              <button
                type="button"
                onClick={handleScanQr}
                className="py-3 px-4 rounded-[10px] bg-white border border-[#D0D5DD] text-[13px] font-bold text-[#101828] flex items-center justify-center gap-1.5 active:scale-95"
              >
                <QrCode className="w-4 h-4 text-[#465FFF]" />
                QR 인증
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
