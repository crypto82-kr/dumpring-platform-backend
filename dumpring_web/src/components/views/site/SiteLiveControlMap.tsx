"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, Truck, Navigation, Radio } from "lucide-react";

export interface LiveMapDropoff {
  id: string | number;
  name: string;
  address?: string;
  lat: number;
  lng: number;
  volume?: number;
}

export interface LiveMapDriver {
  id: string;
  name: string;
  carNumber: string;
  status: "NORMAL" | "WARNING" | "CRITICAL";
  statusLabel: string;
  progressPct: number; // 0 ~ 100
  dropoffName: string;
  lat?: number;
  lng?: number;
  onClick?: () => void;
}

interface SiteLiveControlMapProps {
  siteName: string;
  siteAddress?: string;
  siteLat?: number;
  siteLng?: number;
  dropoffs: LiveMapDropoff[];
  drivers: LiveMapDriver[];
  tick?: number;
}

declare global {
  interface Window {
    kakao: any;
  }
}

export function SiteLiveControlMap({
  siteName,
  siteAddress,
  siteLat = 37.5012,
  siteLng = 127.0016,
  dropoffs,
  drivers,
}: SiteLiveControlMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const hasFittedBoundsRef = useRef<string>("");
  const [kakaoReady, setKakaoReady] = useState(false);

  // 1. 카카오맵 SDK 동적 로드 및 지도 초기화
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY || "7acd38e59f0935b4ba4dfb9eb5936bdd";

    const initMap = () => {
      if (cancelled || !mapContainerRef.current) return;
      if (!window.kakao || !window.kakao.maps) return;
      window.kakao.maps.load(() => {
        if (cancelled || !mapContainerRef.current) return;
        const center = new window.kakao.maps.LatLng(siteLat, siteLng);
        const map = new window.kakao.maps.Map(mapContainerRef.current, {
          center,
          level: 7,
        });
        mapRef.current = map;
        setKakaoReady(true);
      });
    };

    if (window.kakao && window.kakao.maps) {
      initMap();
      return () => {
        cancelled = true;
      };
    }

    const scriptId = "kakao-map-script";
    const existingScript = document.getElementById(scriptId);

    if (!existingScript) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&libraries=services&autoload=false`;
      script.async = true;
      script.onload = () => initMap();
      document.head.appendChild(script);
    } else {
      existingScript.addEventListener("load", initMap);
    }

    return () => {
      cancelled = true;
      if (existingScript) {
        existingScript.removeEventListener("load", initMap);
      }
    };
  }, [siteLat, siteLng]);

  // 2. 현장 · 하차지 · 실시간 이동 기사 마커 및 경로선 갱신
  useEffect(() => {
    const map = mapRef.current;
    if (!kakaoReady || !map || !window.kakao?.maps) return;

    // 기존 오버레이/선 정리
    overlaysRef.current.forEach((ov) => ov.setMap(null));
    overlaysRef.current = [];
    polylinesRef.current.forEach((pl) => pl.setMap(null));
    polylinesRef.current = [];

    const kakao = window.kakao;
    const bounds = new kakao.maps.LatLngBounds();
    const sitePos = new kakao.maps.LatLng(siteLat, siteLng);
    bounds.extend(sitePos);

    // (A) 상차 현장 마커
    const siteOverlay = new kakao.maps.CustomOverlay({
      position: sitePos,
      yAnchor: 1.15,
      zIndex: 20,
      content: `
        <div style="display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:#0f172a;color:#ffffff;font-size:11px;font-weight:800;border:2px solid #38bdf8;box-shadow:0 4px 12px rgba(15,23,42,0.35);white-space:nowrap;">
          <span style="width:8px;height:8px;border-radius:9999px;background:#38bdf8;display:inline-block;"></span>
          <span>현장 · ${siteName}</span>
        </div>
      `,
    });
    siteOverlay.setMap(map);
    overlaysRef.current.push(siteOverlay);

    // (B) 연결된 하차지 마커 (직선 경로선 없이 실제 하차지 위치만 깔끔하게 표시)
    dropoffs.forEach((d) => {
      const dPos = new kakao.maps.LatLng(d.lat, d.lng);
      bounds.extend(dPos);

      const dOverlay = new kakao.maps.CustomOverlay({
        position: dPos,
        yAnchor: 1.1,
        zIndex: 15,
        content: `
          <div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;background:#ffffff;color:#065f46;font-size:10.5px;font-weight:800;border:1.5px solid #10b981;box-shadow:0 2px 8px rgba(16,185,129,0.25);white-space:nowrap;">
            <span style="width:7px;height:7px;border-radius:9999px;background:#10b981;display:inline-block;"></span>
            <span>하차 · ${d.name}</span>
          </div>
        `,
      });
      dOverlay.setMap(map);
      overlaysRef.current.push(dOverlay);
    });

    // (C) 실제 GPS 좌표(lat, lng)가 수신된 기사만 지도에 표시
    drivers.forEach((drv) => {
      if (typeof drv.lat !== "number" || typeof drv.lng !== "number") return;

      const bgColor =
        drv.status === "CRITICAL"
          ? "#e11d48"
          : drv.status === "WARNING"
          ? "#d97706"
          : "#0284c7";

      const driverPos = new kakao.maps.LatLng(drv.lat, drv.lng);
      bounds.extend(driverPos);
      const drvOverlay = new kakao.maps.CustomOverlay({
        position: driverPos,
        yAnchor: 0.5,
        zIndex: drv.status === "CRITICAL" ? 30 : 25,
        content: `
          <div style="display:flex;align-items:center;gap:4px;padding:3px 7px;border-radius:9999px;background:${bgColor};color:#ffffff;font-size:10px;font-weight:800;border:1.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;">
            <span>🚛</span>
            <span>${drv.name}</span>
          </div>
        `,
      });
      drvOverlay.setMap(map);
      overlaysRef.current.push(drvOverlay);
    });

    // 최초 로드 또는 선택 현장이 바뀔 때 딱 1번만 영역 자동 맞춤 (사용자 줌/드래그 유지)
    const boundsKey = `${siteName}-${siteLat}-${siteLng}-${dropoffs.length}`;
    if (dropoffs.length > 0 && hasFittedBoundsRef.current !== boundsKey) {
      map.setBounds(bounds, 50, 50, 50, 50);
      hasFittedBoundsRef.current = boundsKey;
    }
  }, [kakaoReady, siteName, siteLat, siteLng, dropoffs, drivers]);

  return (
    <div className="relative w-full h-full flex flex-col rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden min-h-0">
      {/* 지도 상단 헤더 바 */}
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-cyan-600 shrink-0" />
          <span className="text-xs font-black text-slate-900 truncate">
            실시간 현장 · 하차지 운행 관제 지도 ({siteName})
          </span>
          {siteAddress && (
            <span className="hidden xl:inline text-[11px] font-semibold text-slate-400 truncate">
              · {siteAddress}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <Radio className="w-3 h-3 animate-pulse" />
            연결 하차지 {dropoffs.length}곳 · 운행 {drivers.length}대
          </span>
        </div>
      </div>

      {/* 지도 본문 (카카오맵 + 미로드 시 실시간 경로 관제 폴백) */}
      <div className="relative flex-1 w-full min-h-0 bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full" />

        {!kakaoReady && (
          <div className="absolute inset-0 bg-slate-50/90 flex flex-col items-center justify-center gap-2 text-xs font-bold text-slate-500">
            <Navigation className="w-6 h-6 text-cyan-600 animate-pulse" />
            <span>카카오 실시간 관제 지도를 불러오는 중입니다...</span>
          </div>
        )}

        {/* 하단 범례 오버레이 */}
        <div className="absolute bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-white/92 backdrop-blur-xs border border-slate-200 shadow-xs text-[10px] font-bold text-slate-600">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-900" /> 상차 현장
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> 하차지
          </span>
          <span className="flex items-center gap-1">
            <Truck className="w-3 h-3 text-sky-600" /> 정상 운행
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> 지연
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-600" /> 이상 감지
          </span>
        </div>
      </div>
    </div>
  );
}
