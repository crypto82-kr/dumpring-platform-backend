"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Clock,
  Menu,
  Maximize2,
  Minimize2,
  Activity,
  BarChart3,
  Sparkles,
  AlertTriangle,
  Radar,
  X,
  ArrowRight,
  Radio,
  ShieldAlert,
  Truck,
  CheckCircle2,
  PieChart,
  Gauge,
  TrendingUp,
} from "lucide-react";

interface SiteOverviewDashboardProps {
  registeredSiteList?: any[];
  dispatchRequestList?: any[];
  dropoffRequestList?: any[];
  registeredDropoffList?: any[];
  taxInvoiceApproved?: boolean;
  setTaxInvoiceApproved?: (val: boolean) => void;
  setActivePath?: (path: string) => void;
  onOpenCreateDispatch?: () => void;
}

interface AnomalyEventDetail {
  id: string;
  siteName: string;
  severity: "CRITICAL" | "WARNING";
  categoryLabel:
    | "반입 거부(회차)"
    | "배차·매칭 거절"
    | "검수·상하차 지연"
    | "계획 용량 초과 반출"
    | "현장 상차 중단 감지";
  title: string;
  dropoffName: string;
  orderNo: string;
  soilType: string;
  truckOrCount: string;
  reason: string;
  detectedTime: string;
  targetPath: string;
  baseX: number;
  baseY: number;
}

const SITE_PALETTE = [
  { main: "#22d3ee", glow: "rgba(34,211,238,0.45)", fill: "rgba(34,211,238,0.16)" },
  { main: "#fbbf24", glow: "rgba(251,191,36,0.45)", fill: "rgba(251,191,36,0.14)" },
  { main: "#34d399", glow: "rgba(52,211,153,0.45)", fill: "rgba(52,211,153,0.16)" },
  { main: "#a78bfa", glow: "rgba(167,139,250,0.45)", fill: "rgba(167,139,250,0.16)" },
];

export default function SiteOverviewDashboard({
  registeredSiteList = [],
  dispatchRequestList = [],
  registeredDropoffList = [],
  setActivePath,
}: SiteOverviewDashboardProps) {
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>("");
  const [tick, setTick] = useState<number>(0);
  const [timeSeriesHistory, setTimeSeriesHistory] = useState<
    Array<{ timeLabel: string; values: number[] }>
  >([]);
  const [emergencySimMode, setEmergencySimMode] = useState<boolean>(true);
  // 상단 탭에서 선택한 단일 현장 기준 보기 (기본값: 첫 번째 현장 1곳 기준, "ALL" 선택 시 전체)
  const [selectedSiteFilter, setSelectedSiteFilter] = useState<string>("FIRST");

  // 이상 징후 클릭 시 열리는 상세 모달 (1~3번 현장 그래프용)
  const [selectedDetailModal, setSelectedDetailModal] = useState<{
    siteName: string;
    events: AnomalyEventDetail[];
    focusedEvent?: AnomalyEventDetail;
  } | null>(null);

  // 4번째 그래프(기사별 실시간 움직임 이상 감지 분포도) 점 클릭 시 열리는 기사 상세 모달
  const [selectedDriverModal, setSelectedDriverModal] = useState<{
    driverName: string;
    carPlate: string;
    phone: string;
    siteName: string;
    statusType: "CRITICAL" | "WARNING" | "NORMAL";
    statusBadge: string;
    lastLocation: string;
    stoppedDuration: string;
    reason: string;
  } | null>(null);

  // 실시간 시계 및 1초 주기 시간 흐름 틱 (억지 출렁거림 없이 실제 시간 흐름에 따라 진행)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mi = String(now.getMinutes()).padStart(2, "0");
      const ss = String(now.getSeconds()).padStart(2, "0");
      setClockText(`${hh}:${mi}:${ss}`);
    };
    updateClock();
    const timer = setInterval(() => {
      updateClock();
      setTick((prev) => (prev + 1) % 10000);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleBrowserFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsBrowserFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsBrowserFullscreen(false);
    }
  };

  const handleOpenSidebarDrawer = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("dumpring:toggle-sidebar"));
    }
  };

  // 관제 대상 현장: 가짜 현장을 만들지 않고 100% 실제 DB에 등록된 현장(registeredSiteList)만 사용
  const showcaseSites = useMemo(() => {
    return registeredSiteList.map((s, idx) => ({
      id: s.id || `site-${idx}`,
      name: s.name,
      basePlanned: 20 + idx * 5,
      baseCompleted: 12 + idx * 3,
      baseActive: 4,
      role: (idx === 0 ? "CRITICAL" : idx === 1 ? "WARNING" : "NORMAL") as
        | "CRITICAL"
        | "WARNING"
        | "NORMAL",
    }));
  }, [registeredSiteList]);

  // 실제 DB 현장에 매핑되는 긴급 이상 감지 시연 건수 데이터
  const anomalyEvents = useMemo<AnomalyEventDetail[]>(() => {
    if (!emergencySimMode || showcaseSites.length === 0) return [];
    const events: AnomalyEventDetail[] = [];

    const s1 = showcaseSites[0].name;
    const s1Order = dispatchRequestList.find((d) => d.siteName === s1);

    events.push({
      id: "emerg-divert-1",
      siteName: s1,
      severity: "CRITICAL",
      categoryLabel: "반입 거부(회차)",
      title: `[${s1}] 반출 차량 하차지 자재 검수 불합격 — 긴급 회차 발생`,
      dropoffName: s1Order?.dropoffName || "지정 하차지",
      orderNo: s1Order ? `오더 #${s1Order.id}` : "오더 #1762",
      soilType: s1Order?.soilType || "양질토사",
      truckOrCount: "경기 82바 4519 (25톤) 외 1대",
      reason:
        "하차지 도착 후 자재 검수에서 함수율 기준 초과(젖은 토사 및 폐콘크리트 소량 혼입) 판정으로 반입이 거부되어 대체 하차지 전환이 시급합니다.",
      detectedTime: "실시간 긴급 감지",
      targetPath: "/site/dispatch",
      baseX: 66,
      baseY: 87,
    });

    if (showcaseSites.length > 1) {
      const s2 = showcaseSites[1].name;
      const s2Order = dispatchRequestList.find((d) => d.siteName === s2);
      events.push({
        id: "emerg-delay-2",
        siteName: s2,
        severity: "WARNING",
        categoryLabel: "검수·상하차 지연",
        title: `[${s2}] 하차지 담당자 부재로 반입 검수 25분째 대기 지연`,
        dropoffName: s2Order?.dropoffName || "지정 하차지",
        orderNo: s2Order ? `오더 #${s2Order.id}` : "오더 #1764",
        soilType: s2Order?.soilType || "풍화암 토사",
        truckOrCount: "서울 86아 9012 (25톤) 외 2대",
        reason:
          "차량 3대가 하차지에 도착했으나 하차지 검수 승인이 25분 이상 지연되어 후속 차량 배차 간격이 밀리고 있습니다.",
        detectedTime: "4분 전 감지",
        targetPath: "/site/dispatch",
        baseX: 52,
        baseY: 64,
      });
    }

    return events;
  }, [showcaseSites, dispatchRequestList, emergencySimMode]);

  // 현장별 실시간 텔레메트리:
  // 빠르게 위아래로 출렁이는 것이 아니라, 시간이 흐를수록(2초마다 1단계씩)
  // 1) 반출 완료 대수와 토사 루베(㎥)는 천천히 차오르고,
  // 2) 반출이 완료되어 운행 종료가 될수록 '현재 운행' 대수는 줄어들며 내려가고,
  // 3) 2번 토사 용량 기둥이 100%를 넘어가면 빨간색(초과 반출)으로 감지되는 자연스러운 흐름!
  // 빠르게 지나가지 않고 충분히 눈으로 확인하고 클릭할 수 있도록 4초마다 1단계씩 천천히 진행
  const slowStep = Math.floor(tick / 4); // 4초마다 1단계씩 천천히 진행

  const sitesTelemetry = useMemo(() => {
    return showcaseSites.map((site, idx) => {
      const palette = SITE_PALETTE[idx % SITE_PALETTE.length];
      const siteEvents = anomalyEvents.filter((e) => e.siteName === site.name);

      const divertCnt = siteEvents.filter((e) => e.categoryLabel === "반입 거부(회차)").length;
      const matchRejCnt = siteEvents.filter((e) => e.categoryLabel === "배차·매칭 거절").length;
      const delayCnt = siteEvents.filter((e) => e.categoryLabel === "검수·상하차 지연").length;

      const planned = site.basePlanned; // 예: 20대 (시스템 배차 오더 대수는 절대 20대를 초과할 수 없음!)

      // 0단계 ~ 11단계까지 천천히 진행 (한 사이클 48초: 36초 동안 이상/주의 표시 유지 -> 12초 동안 해소 표시)
      const stage = (slowStep + idx * 2) % 12; // 0 ~ 11

      // 1) 배차 부족 대수: stage 0~8(36초 동안)에는 부족/회차가 충분히 유지되어 눈으로 여유 있게 확인 가능 -> stage 9~11(12초 동안)에 해소
      const shortageCount =
        emergencySimMode && idx === 0
          ? stage <= 5
            ? 4
            : stage <= 8
            ? 2
            : 0
          : emergencySimMode && idx === 1
          ? stage <= 3
            ? 2
            : 0
          : 0;

      const matchedTotal = Math.max(1, planned - shortageCount);

      // 2) 완료 대수(completed): 절대 확보 대수(matchedTotal)나 목표 대수(planned, 20대)를 넘지 않음! (최대 20대 = 100%)
      const completed = Math.min(matchedTotal, 9 + stage);

      // 현재 운행 대수는 초반에 많이 운행하다가 완료(운행 종료)가 될수록 0대까지 서서히 줄어듦
      const activeMoving = Math.max(0, matchedTotal - completed);
      const remaining = shortageCount;

      const completedRatio = Math.round((completed / planned) * 100);
      const activeRatio = Math.round((activeMoving / planned) * 100);
      const shortageRatio = Math.round((shortageCount / planned) * 100);

      // 2번 그래프: 1번 그래프의 목표 대수(planned) 및 완료 대수(completed) × 15루베(25톤 1대 표준 적재량)로 100% 동일하게 산출!
      // 현장은 목표량(맥스 100%)을 넘지 않고 계획 총량 대비 현재 나간 반출량(루베 ㎥ · 톤수 · %)을 정직하고 선명하게 표시
      const tonPerTruck = 25;
      const rubePerTruck = 15;
      const plannedTons = planned * tonPerTruck; // 예: 20대 × 25톤 = 500톤
      const plannedRube = planned * rubePerTruck; // 예: 20대 × 15루베 = 300㎥

      const outTons = completed * tonPerTruck;
      const outRube = completed * rubePerTruck;
      const movingRube = activeMoving * rubePerTruck;
      const shortageRube = shortageCount * rubePerTruck;
      const rubeRatio = completedRatio; // 1번 그래프 완료율(%)과 100% 일치 (최대 100%)
      const isOverVolume = false;
      const overRubeAmount = 0;

      // 1번 그래프는 배차 부족(shortageCount > 0)이 있을 때 위험(빨간색)이고,
      // 2번 현장의 검수 지연(hasWarning)도 stage 0~9 동안 충분히 길게 유지되며 외곽선이 노란색으로 표시됨!
      const hasCritical = emergencySimMode && shortageCount > 0;
      const hasWarning =
        emergencySimMode && activeMoving > 0 && site.role === "WARNING" && stage <= 9;

      const isLoadingStopped = emergencySimMode && idx === 0;
      const currentHourlyRate = isLoadingStopped ? 0 : 4;
      const stoppedMinutes = isLoadingStopped ? 65 : 0;

      return {
        id: site.id,
        name: site.name,
        palette,
        planned,
        matchedTotal,
        shortageCount,
        shortageRatio,
        completed,
        activeMoving,
        remaining,
        completedRatio,
        activeRatio,
        plannedTons,
        plannedRube,
        outTons,
        outRube,
        movingRube,
        shortageRube,
        rubePerTruck,
        rubeRatio,
        isOverVolume,
        overRubeAmount,
        isLoadingStopped,
        currentHourlyRate,
        stoppedMinutes,
        hasCritical,
        hasWarning,
        divertCnt,
        matchRejCnt,
        delayCnt,
        siteEvents,
      };
    });
  }, [showcaseSites, anomalyEvents, emergencySimMode, slowStep]);

  // 3번 그래프 전용: 실제 현재 시각(HH:MM:SS)의 흐름에 따라 오른쪽에서 왼쪽으로 흘러가는 시계열 히스토리
  // 이미 찍힌 과거 데이터 점은 절대 위아래로 출렁거리지 않고 고정된 채 시간 축을 따라 왼쪽으로 이동함!
  useEffect(() => {
    const formatTime = (d: Date) => {
      const hh = String(d.getHours()).padStart(2, "0");
      const mi = String(d.getMinutes()).padStart(2, "0");
      const ss = String(d.getSeconds()).padStart(2, "0");
      return `${hh}:${mi}:${ss}`;
    };

    setTimeSeriesHistory((prev) => {
      const now = new Date();
      if (prev.length === 0 || prev[0].values.length !== showcaseSites.length) {
        // 초기 20개 시점 생성 (과거 -> 현재 순으로 고정된 이력: 1번 현장은 잘 나가다가 최근 구간부터 0대로 급락해 멈춘 모습)
        const initList: Array<{ timeLabel: string; values: number[] }> = [];
        for (let i = 19; i >= 0; i--) {
          const tDate = new Date(now.getTime() - i * 1000);
          const vals = showcaseSites.map((_, sIdx) => {
            if (emergencySimMode && sIdx === 0) {
              // 과거(i >= 10)에는 시간당 5대씩 나가다가 i < 10 부터 0대로 급락 후 현재까지 0대 유지!
              return i >= 12 ? 5 : i === 11 ? 3 : i === 10 ? 1 : 0;
            }
            return sIdx === 1 ? 4 : 5;
          });
          initList.push({ timeLabel: formatTime(tDate), values: vals });
        }
        return initList;
      }

      // 매 1초마다 현재 시각의 새로운 점 1개를 맨 오른쪽에 추가하고 가장 오래된 왼쪽 점 1개를 밀어냄
      const newValues = showcaseSites.map((_, sIdx) => {
        if (emergencySimMode && sIdx === 0) return 0; // 상차 중단 현장은 현재 0대/시 유지
        return sIdx === 1 ? 4 : 5;
      });

      const next = [...prev.slice(1), { timeLabel: formatTime(now), values: newValues }];
      return next;
    });
  }, [tick, showcaseSites, emergencySimMode]);

  // 4번째 그래프 전용: 기사별 실시간 움직임 및 위치/정차 이상 감지 분포도 포인트
  const distributionDots = useMemo(() => {
    const primarySite = showcaseSites[0]?.name || "등록 현장";
    const secondarySite = showcaseSites[1]?.name || primarySite;

    const dots: Array<{
      id: string;
      driverName: string;
      carPlate: string;
      phone: string;
      siteName: string;
      xPct: number;
      yPct: number;
      isCritical: boolean;
      isWarning: boolean;
      label: string;
      color: string;
      statusBadge: string;
      lastLocation: string;
      stoppedDuration: string;
      reason: string;
    }> = [];

    // 1) 상단 긴급 이상 감지 기사 (멈춘 지점과 시간에 고정, 위아래 출렁거림 제거!)
    // 1) 반복 정차(계단식 누적 상승) 및 장기 미이동/신호끊김 실시간 움직임 시연
    if (emergencySimMode && showcaseSites.length > 0) {
      // [케이스 1: 반복 정차(30분 쉬고 이동 후 또 30분 쉬기) 계단식 누적 시연 — 최동수 기사]
      // 24초 주기: 0분 바닥 주행(0~3초) -> 30% 지점 1차 30분 정차(4~8초) -> 30분 유지한 채 55%로 이동(9~12초) -> 55% 지점 2차 정차로 60분 주의선 돌파!(13~23초)
      const stairPhase = tick % 24;
      let stairX = 38;
      let stairY = 14;
      let stairMins = 0;
      if (stairPhase <= 3) {
        stairX = 16 + stairPhase * 7;
        stairY = 14;
        stairMins = 0;
      } else if (stairPhase <= 8) {
        stairX = 38;
        const p = (stairPhase - 3) / 5;
        stairY = Math.round(14 + p * 20); // 0분 -> 30분 상승
        stairMins = Math.round(p * 30);
      } else if (stairPhase <= 12) {
        const p = (stairPhase - 8) / 4;
        stairX = Math.round(38 + p * 20); // 30% -> 55% 수평 이동 (Y축은 30분 그대로 유지!)
        stairY = 34;
        stairMins = 30;
      } else {
        stairX = 58;
        const p = Math.min(1, (stairPhase - 12) / 5);
        stairY = Math.round(34 + p * 22); // 30분 -> 75분 (60분 주의선 돌파!)
        stairMins = Math.round(30 + p * 45);
      }
      const stairIsWarning = stairMins >= 60;

      // [케이스 2: 한 지점에서 장기 정차/신호끊김 — 박민수 기사]
      const stopPhase = (tick + 10) % 24;
      const stopProgress = Math.min(1, stopPhase / 12);
      const parkMins = Math.round(45 + stopProgress * 97); // 45분 -> 142분 상승
      const parkY = Math.round(38 + stopProgress * 48); // 주의 -> 120분+ 이상감지 구역 상승
      const parkIsCritical = parkMins >= 120;
      const parkIsWarning = parkMins >= 60 && !parkIsCritical;

      dots.push(
        {
          id: "drv-anom-signal-lost",
          driverName: "박민수 기사",
          carPlate: "경기 82바 4519",
          phone: "010-4821-4519",
          siteName: primarySite,
          xPct: 35,
          yPct: parkY,
          isCritical: parkIsCritical,
          isWarning: parkIsWarning,
          label: parkIsCritical ? `박민수 (${parkMins}분 신호끊김)` : `박민수 (${parkMins}분 미이동)`,
          color: parkIsCritical ? "#f43f5e" : parkIsWarning ? "#fbbf24" : "#38bdf8",
          statusBadge: parkIsCritical
            ? `이상 감지 (이동률 32% 지점 · ${parkMins}분 신호 끊김)`
            : `주의 감지 (이동률 32% 지점 · ${parkMins}분 미이동)`,
          lastLocation: "올림픽대로 김포 방향 개화터널 인근 (목적지까지 이동률 32% 지점)",
          stoppedDuration: `${parkMins}분째 위치 신호 미수신 (기준 120분 초과)`,
          reason:
            "현장 출발 후 목적지까지 32% 이동한 지점에서 차량 단말기 위치 신호가 장시간 끊겨 이상 감지 기준(120분)을 초과했습니다.",
        },
        {
          id: "drv-anom-stair-repeat",
          driverName: "최동수 기사",
          carPlate: "인천 88사 3321",
          phone: "010-5519-3321",
          siteName: primarySite,
          xPct: stairX,
          yPct: stairY,
          isCritical: false,
          isWarning: stairIsWarning,
          label: stairIsWarning
            ? `최동수 (누적 ${stairMins}분 반복정차)`
            : stairMins > 0
            ? `최동수 (누적 ${stairMins}분)`
            : "최동수 (정상 주행)",
          color: stairIsWarning ? "#fbbf24" : "#38bdf8",
          statusBadge: stairIsWarning
            ? `주의 감지 (반복 정차 누적 ${stairMins}분 · 60분 기준 초과)`
            : `운행 중 (10분 이상 정차 누적 ${stairMins}분)`,
          lastLocation: "강변북로 가양대교 북단 진입로 (반복 정차 누적 감지 중)",
          stoppedDuration: `1회전 내 10분 이상 정차 누적 ${stairMins}분 (30분 정차 후 이동, 재정차 감지)`,
          reason:
            "10분 미만 신호대기는 제외하고, 30분 정차 후 이동했다가 다시 정차하는 반복 휴식 패턴을 누적 합산하여 60분 주의 기준을 초과했습니다.",
        },
        {
          id: "drv-anom-slow-delay-2",
          driverName: "이영호 기사",
          carPlate: "서울 86아 9012",
          phone: "010-7392-9012",
          siteName: secondarySite,
          xPct: 72,
          yPct: 78,
          isCritical: true,
          isWarning: false,
          label: "이영호 (128분 미이동)",
          color: "#f43f5e",
          statusBadge: "이상 감지 (이동률 72% 지점 · 120분 이상 미이동 고장 의심)",
          lastLocation: "수도권제1순환고속도로 자유로 분기점 1.2km 전방 (목적지까지 이동률 72% 지점)",
          stoppedDuration: "128분째 동일 지점 미이동 정차 중 (기준 120분 초과)",
          reason:
            "목적지까지 72% 이동한 도로 상 동일 위치에서 128분 동안 전혀 움직임이 없어 이상 감지 기준(120분)을 초과했습니다.",
        }
      );
    }

    // 2) 하단 정상 주행 중인 기사들 (10분 미만 신호대기는 무시되므로 바닥 0분 라인을 따라 0% -> 100% 수평 주행!)
    const normalDrivers = [
      { name: "김철수 기사", plate: "경기 80바 4531", phone: "010-3321-4531", loc: "영종대교 북단 정상 주행 중" },
      { name: "정우성 기사", plate: "서울 81가 1120", phone: "010-8812-1120", loc: "김포한강로 시속 65km 주행 중" },
      { name: "강호동 기사", plate: "경기 85자 7781", phone: "010-9102-7781", loc: "인천공항고속도로 정상 주행 중" },
      { name: "유재석 기사", plate: "인천 89바 6042", phone: "010-2219-6042", loc: "서부간선도로 정상 이동 중" },
      { name: "손흥민 기사", plate: "경기 83아 5509", phone: "010-6671-5509", loc: "제2자유로 시속 70km 주행 중" },
      { name: "조규성 기사", plate: "서울 87사 2098", phone: "010-4409-2098", loc: "외곽순환도로 정상 주행 중" },
    ];

    sitesTelemetry.forEach((site, sIdx) => {
      normalDrivers.forEach((drv, i) => {
        const progressPct = Math.round(((sIdx * 17 + i * 15 + tick * 1.5) % 94) + 3);
        const movingX = 14 + (progressPct / 100) * 80;
        const fixedY = 12 + (i % 2) * 2.5; // 바닥 0분 라인에 깔끔하게 정렬!

        dots.push({
          id: `norm-${site.id}-${i}`,
          driverName: drv.name,
          carPlate: drv.plate,
          phone: drv.phone,
          siteName: site.name,
          xPct: movingX,
          yPct: fixedY,
          isCritical: false,
          isWarning: false,
          label: `${drv.name} (${drv.plate}) - 이동률 ${progressPct}% 정상 주행중`,
          color: site.palette.main,
          statusBadge: `정상 이동 운행 중 (목적지 이동률 ${progressPct}%)`,
          lastLocation: `${drv.loc} (현재 이동률 ${progressPct}% 구간)`,
          stoppedDuration: "미이동 0분 (실시간 정상 주행 중)",
          reason: "현재 위치 신호가 정상 수신되고 있으며 미이동 시간 없이 목적지를 향해 원활하게 주행 중입니다.",
        });
      });
    });

    return dots;
  }, [showcaseSites, sitesTelemetry, emergencySimMode, tick]);

  const openSiteAnomalyDetail = (siteName: string, focused?: AnomalyEventDetail) => {
    const eventsForSite = anomalyEvents.filter((e) => e.siteName === siteName);
    setSelectedDetailModal({
      siteName,
      events: eventsForSite,
      focusedEvent: focused || eventsForSite[0],
    });
  };

  // 현재 선택된 단일 현장(또는 전체) 필터링된 현장 리스트
  const activeSelectedSiteName = useMemo(() => {
    if (selectedSiteFilter === "ALL") return "ALL";
    if (selectedSiteFilter === "FIRST") return showcaseSites[0]?.name || "ALL";
    const exists = showcaseSites.some((s) => s.name === selectedSiteFilter);
    return exists ? selectedSiteFilter : showcaseSites[0]?.name || "ALL";
  }, [selectedSiteFilter, showcaseSites]);

  const visibleSitesTelemetry = useMemo(() => {
    if (activeSelectedSiteName === "ALL") return sitesTelemetry;
    const filtered = sitesTelemetry.filter((s) => s.name === activeSelectedSiteName);
    return filtered.length > 0 ? filtered : sitesTelemetry;
  }, [sitesTelemetry, activeSelectedSiteName]);

  // 1번 그래프 표시용: 단일 현장 선택 시 해당 현장에 연결된 [하차지별] 3개 노선으로 쪼개서 보여줌 (합계는 현장 총 대수와 100% 일치!)
  const chart1Items = useMemo(() => {
    if (activeSelectedSiteName === "ALL" || visibleSitesTelemetry.length === 0) {
      return visibleSitesTelemetry;
    }
    const s = visibleSitesTelemetry[0];
    const dropNames = [
      registeredDropoffList[0]?.name || "김포 제1 사토장",
      registeredDropoffList[1]?.name || "파주 제2 매립지",
      registeredDropoffList[2]?.name || "인천 제3 골재장",
    ];
    // 목표 대수 분할 (합계 = s.planned)
    const p1 = Math.round(s.planned * 0.45);
    const p2 = Math.round(s.planned * 0.35);
    const p3 = Math.max(1, s.planned - p1 - p2);

    // 부족 대수 분할 (합계 = s.shortageCount)
    const sh1 = Math.ceil(s.shortageCount * 0.5);
    const sh2 = s.shortageCount - sh1;
    const sh3 = 0;

    // 완료 대수 분할 (합계 = s.completed)
    const c1 = Math.min(p1 - sh1, Math.round(s.completed * 0.45));
    const c2 = Math.min(p2 - sh2, Math.round(s.completed * 0.35));
    const c3 = Math.max(0, s.completed - c1 - c2);

    // 현재 운행 대수 분할 (합계 = s.activeMoving)
    const a1 = Math.max(0, p1 - sh1 - c1);
    const a2 = Math.max(0, p2 - sh2 - c2);
    const a3 = Math.max(0, s.activeMoving - a1 - a2);

    const splits = [
      { name: dropNames[0], planned: p1, shortage: sh1, completed: c1, active: a1, divert: s.divertCnt, delay: 0 },
      { name: dropNames[1], planned: p2, shortage: sh2, completed: c2, active: a2, divert: 0, delay: 1 },
      { name: dropNames[2], planned: p3, shortage: sh3, completed: c3, active: a3, divert: 0, delay: 0 },
    ];

    return splits.map((sp, idx) => {
      const matchedTotal = Math.max(1, sp.planned - sp.shortage);
      const completedRatio = Math.round((sp.completed / Math.max(1, sp.planned)) * 100);
      const activeRatio = Math.round((sp.active / Math.max(1, sp.planned)) * 100);
      const shortageRatio = Math.round((sp.shortage / Math.max(1, sp.planned)) * 100);
      const hasCritical = emergencySimMode && sp.shortage > 0;
      const hasWarning = emergencySimMode && sp.active > 0 && sp.delay > 0;

      return {
        ...s,
        id: `${s.id}-drop-${idx}`,
        name: sp.name,
        targetSiteName: s.name,
        planned: sp.planned,
        matchedTotal,
        shortageCount: sp.shortage,
        shortageRatio,
        completed: sp.completed,
        activeMoving: sp.active,
        completedRatio,
        activeRatio,
        divertCnt: sp.divert,
        delayCnt: sp.delay,
        hasCritical,
        hasWarning,
      };
    });
  }, [activeSelectedSiteName, visibleSitesTelemetry, registeredDropoffList, emergencySimMode]);

  // 2번 그래프 표시용: 단일 현장 선택 시 총 반출량을 [토사 종류별(양질토 · 풍화암 · 암버럭)] 3개 기둥으로 분할 (합계 루베 = 현장 총 루베와 100% 일치!)
  const chart2Items = useMemo(() => {
    if (activeSelectedSiteName === "ALL" || visibleSitesTelemetry.length === 0) {
      return visibleSitesTelemetry;
    }
    const s = visibleSitesTelemetry[0];
    const p1 = Math.round(s.planned * 0.5);
    const p2 = Math.round(s.planned * 0.3);
    const p3 = Math.max(1, s.planned - p1 - p2);

    const c1 = Math.min(p1, Math.round(s.completed * 0.5));
    const c2 = Math.min(p2, Math.round(s.completed * 0.3));
    const c3 = Math.max(0, s.completed - c1 - c2);

    const soilSplits = [
      { label: "양질토사", plannedTrucks: p1, completedTrucks: c1 },
      { label: "풍화암 토사", plannedTrucks: p2, completedTrucks: c2 },
      { label: "암버럭", plannedTrucks: p3, completedTrucks: c3 },
    ];

    return soilSplits.map((sp, idx) => {
      const plannedRube = sp.plannedTrucks * 15;
      const plannedTons = sp.plannedTrucks * 25;
      const outRube = sp.completedTrucks * 15;
      const outTons = sp.completedTrucks * 25;
      const rubeRatio = Math.round((outRube / Math.max(1, plannedRube)) * 100);
      return {
        ...s,
        id: `${s.id}-soil-${idx}`,
        name: sp.label,
        targetSiteName: s.name,
        plannedRube,
        plannedTons,
        outRube,
        outTons,
        rubeRatio,
      };
    });
  }, [activeSelectedSiteName, visibleSitesTelemetry]);

  const visibleDistributionDots = useMemo(() => {
    if (activeSelectedSiteName === "ALL") return distributionDots;
    return distributionDots.filter((d) => d.siteName === activeSelectedSiteName);
  }, [distributionDots, activeSelectedSiteName]);

  const globalCounts = useMemo(() => {
    // 현재 선택된 현장(1개 현장 또는 전체) 기준으로 하단 그래프와 100% 동일하게 실시간 변동!
    const targetSites = visibleSitesTelemetry;
    const totalDiverts = targetSites.reduce(
      (acc, s) => acc + (s.activeMoving > 0 && s.shortageCount > 0 ? s.divertCnt : 0),
      0
    );
    const totalMatchRej = 0;
    const totalDelays = targetSites.reduce(
      (acc, s) => acc + (s.activeMoving > 0 && s.hasWarning ? s.delayCnt : 0),
      0
    );

    const activeSiteCount = targetSites.length;

    // 선택된 현장에 연결된 하차지 수
    const connectedDropoffNames = new Set<string>();
    dispatchRequestList.forEach((d) => {
      if (activeSelectedSiteName === "ALL" || d?.siteName === activeSelectedSiteName) {
        if (d?.dropoffName) connectedDropoffNames.add(d.dropoffName);
      }
    });
    if (connectedDropoffNames.size === 0) {
      registeredDropoffList.slice(0, activeSelectedSiteName === "ALL" ? 5 : 2).forEach((d) => {
        if (d?.name) connectedDropoffNames.add(d.name);
      });
    }
    const connectedDropoffCount = Math.max(
      connectedDropoffNames.size,
      activeSiteCount > 0 ? (activeSelectedSiteName === "ALL" ? 3 : 2) : 0
    );

    // 선택된 현장의 목표 대수, 현재 운행중, 완료건, 미배차 부족, 이상감지(회차+지연) 실시간 합산
    const totalPlannedTrucks = targetSites.reduce((acc, s) => acc + s.planned, 0);
    const totalActiveMovingTrucks = targetSites.reduce((acc, s) => acc + s.activeMoving, 0);
    const totalCompletedTrucks = targetSites.reduce((acc, s) => acc + s.completed, 0);
    const totalNormalOperationCount = totalActiveMovingTrucks + totalCompletedTrucks;
    const totalShortageTrucks = targetSites.reduce((acc, s) => acc + s.shortageCount, 0);
    const totalAnomalyTrucks = totalDiverts + totalDelays;

    return {
      totalDiverts,
      totalMatchRej,
      totalDelays,
      totalAnomalyTrucks,
      activeSiteCount,
      connectedDropoffCount,
      totalPlannedTrucks,
      totalActiveMovingTrucks,
      totalCompletedTrucks,
      totalNormalOperationCount,
      totalShortageTrucks,
    };
  }, [visibleSitesTelemetry, activeSelectedSiteName, dispatchRequestList, registeredDropoffList]);

  return (
    <div className="w-screen h-screen bg-slate-50 text-slate-800 flex flex-col overflow-hidden select-none font-sans">
      <style jsx>{`
        @keyframes jenniferSweepX {
          0% {
            left: 0%;
          }
          100% {
            left: 100%;
          }
        }
        @keyframes jenniferPulseRing {
          0% {
            transform: scale(0.85);
            opacity: 0.95;
          }
          100% {
            transform: scale(2.6);
            opacity: 0;
          }
        }
        @keyframes jenniferSpinCw {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes jenniferSpinCcw {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }
        @keyframes jenniferEnergyUp {
          0% {
            background-position: 0% 100%;
          }
          100% {
            background-position: 0% -100%;
          }
        }
        @keyframes jenniferFlowIn {
          0% {
            left: 0%;
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            left: 100%;
            opacity: 0;
          }
        }
        @keyframes jenniferFlowOut {
          0% {
            left: 0%;
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            left: 100%;
            opacity: 0;
          }
        }
        .jennifer-speed-in {
          animation: jenniferFlowIn 2.2s linear infinite;
        }
        .jennifer-speed-out {
          animation: jenniferFlowOut 2.2s linear infinite;
        }
        .jennifer-x-radar {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 56px;
          background: linear-gradient(90deg, transparent, rgba(34, 211, 238, 0.16), rgba(244, 63, 94, 0.42));
          border-right: 2px solid #f43f5e;
          animation: jenniferSweepX 3.4s linear infinite;
        }
        .jennifer-ping-ring {
          animation: jenniferPulseRing 1.2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .jennifer-spin-slow {
          animation: jenniferSpinCw 6s linear infinite;
        }
        .jennifer-spin-beam {
          animation: jenniferSpinCw 2.8s linear infinite;
        }
        .jennifer-spin-reverse {
          animation: jenniferSpinCcw 9s linear infinite;
        }
        .jennifer-bar-energy-cyan {
          background: linear-gradient(180deg, #67e8f9 0%, #06b6d4 40%, #0284c7 80%, #67e8f9 100%);
          background-size: 100% 200%;
          animation: jenniferEnergyUp 1.4s linear infinite;
        }
        .jennifer-bar-energy-emerald {
          background: linear-gradient(180deg, #6ee7b7 0%, #10b981 45%, #047857 85%, #6ee7b7 100%);
          background-size: 100% 200%;
          animation: jenniferEnergyUp 1.8s linear infinite;
        }
        .jennifer-bar-energy-rose {
          background: linear-gradient(180deg, #fde047 0%, #f43f5e 50%, #be123c 90%, #fde047 100%);
          background-size: 100% 200%;
          animation: jenniferEnergyUp 0.9s linear infinite;
        }
      `}</style>

      {/* ═══════════════════════════════════════════════════════════════════════════
          1. 최상단 현장 중심 관제 상태 바
         ═══════════════════════════════════════════════════════════════════════════ */}
      <header className="h-11 sm:h-12 shrink-0 bg-white border-b border-slate-200 shadow-xs px-3 sm:px-3.5 flex items-center justify-between gap-2 z-20 overflow-hidden">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleOpenSidebarDrawer}
            className="hidden md:inline-flex p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-cyan-400 border border-slate-200 shrink-0"
            title="메뉴 열기"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
            </span>
            <span className="text-xs font-black tracking-wide text-slate-900 truncate">
              덤프링 <span className="text-cyan-500">실시간 현장 상황판</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 pl-2.5 border-l border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setSelectedSiteFilter("ALL")}
              className={`px-2.5 py-1 rounded-lg border text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                activeSelectedSiteName === "ALL"
                  ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                  : "bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900"
              }`}
            >
              전체 현장 ({sitesTelemetry.length})
            </button>
            {sitesTelemetry.map((s) => {
              const isSelected = activeSelectedSiteName === s.name;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSiteFilter(s.name)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                    isSelected
                      ? "bg-cyan-50 text-cyan-800 border-2 border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.4)]"
                      : s.hasCritical
                      ? "bg-rose-600 text-white border-rose-300 animate-pulse"
                      : s.hasWarning
                      ? "bg-amber-50 border-amber-400 text-amber-800"
                      : "bg-slate-100 border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.hasCritical ? "#f43f5e" : s.palette.main }}
                  />
                  <span className="whitespace-nowrap">{s.name}</span>
                  {s.hasCritical && (
                    <span className="px-1.5 py-0.2 rounded bg-rose-50 text-rose-800 text-[10px] whitespace-nowrap shrink-0">
                      회차 {s.divertCnt} · 미배차 {s.shortageCount}대
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setEmergencySimMode((prev) => !prev)}
            className={`hidden md:flex px-2.5 py-1 rounded-lg border text-[11px] font-black items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              emergencySimMode
                ? "bg-rose-50 text-rose-800 border-rose-500/80 shadow-[0_0_12px_rgba(244,63,94,0.35)]"
                : "bg-slate-100 text-slate-500 border-slate-200"
            }`}
          >
            <Radio className={`w-3.5 h-3.5 shrink-0 ${emergencySimMode ? "text-rose-400 animate-pulse" : ""}`} />
            <span className="whitespace-nowrap">시연 {emergencySimMode ? "켜짐" : "꺼짐"}</span>
          </button>

          <div
            className={`px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-black flex items-center gap-1 whitespace-nowrap shrink-0 ${
              globalCounts.totalDiverts > 0
                ? "bg-rose-600 text-white border-rose-300 animate-pulse"
                : "bg-slate-100 text-slate-500 border-slate-200"
            }`}
          >
            <span>회차 {globalCounts.totalDiverts}건</span>
          </div>

          <div
            className={`hidden md:flex px-2.5 py-1 rounded-lg border text-xs font-black items-center gap-1 whitespace-nowrap shrink-0 ${
              globalCounts.totalDelays > 0
                ? "bg-amber-50 text-amber-800 border-amber-500/70"
                : "bg-slate-100 text-slate-500 border-slate-200"
            }`}
          >
            <span>검수지연 {globalCounts.totalDelays}건</span>
          </div>

          <div className="hidden md:flex px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xs text-cyan-700 items-center gap-1.5 whitespace-nowrap shrink-0">
            <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{clockText}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleBrowserFullscreen}
            className="hidden md:inline-flex p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-cyan-700 border border-slate-200 shrink-0"
          >
            {isBrowserFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════════════════
          1-B. 최상단 4열 대형 실시간 KPI 요약 카드 (첨부 이미지 스타일 — 한눈에 들어오는 대형 숫자 + 아이콘)
         ═══════════════════════════════════════════════════════════════════════════ */}
      <div className="shrink-0 bg-slate-50 border-b border-slate-200 px-4 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3.5 z-10">
        {/* 1) 금일 배차 목표 */}
        <div className="rounded-2xl bg-white border border-slate-200 px-4 sm:px-5 py-4 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm font-extrabold text-slate-500 block truncate">
              {activeSelectedSiteName === "ALL" ? "전체 배차 목표" : `[${activeSelectedSiteName}] 배차 목표`}
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl font-black text-slate-900 tracking-tight">{globalCounts.totalPlannedTrucks}</strong>
              <span className="text-base font-bold text-slate-600">대</span>
            </div>
            <span className="text-xs font-bold text-slate-500 mt-1 block">
              확보 {Math.max(0, globalCounts.totalPlannedTrucks - globalCounts.totalShortageTrucks)}대 ·{" "}
              <span className={globalCounts.totalShortageTrucks > 0 ? "text-rose-500" : "text-emerald-600"}>
                미배차 {globalCounts.totalShortageTrucks}대
              </span>
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <Truck className="w-6 h-6 sm:w-7 sm:h-7 text-blue-500" />
          </div>
        </div>

        {/* 2) 실시간 운행 중 */}
        <div className="rounded-2xl bg-white border border-cyan-500/35 px-4 sm:px-5 py-4 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm font-extrabold text-slate-500 block truncate">실시간 운행 덤프트럭</span>
            <div className="mt-1.5 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl font-black text-cyan-700 tracking-tight">{globalCounts.totalActiveMovingTrucks}</strong>
              <span className="text-base font-bold text-cyan-700/80">대</span>
            </div>
            <span className="text-xs font-bold text-cyan-600 mt-1 block">
              가동률{" "}
              {Math.round(
                (globalCounts.totalActiveMovingTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100
              )}
              % · 연결 하차지 {globalCounts.connectedDropoffCount}개소
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center justify-center shrink-0">
            <Activity className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-600" />
          </div>
        </div>

        {/* 3) 금일 반출 완료 */}
        <div className="rounded-2xl bg-white border border-emerald-500/35 px-4 sm:px-5 py-4 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm font-extrabold text-slate-500 block truncate">금일 반출 완료</span>
            <div className="mt-1.5 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl font-black text-emerald-600 tracking-tight">{globalCounts.totalCompletedTrucks}</strong>
              <span className="text-base font-bold text-emerald-700/80">대</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 mt-1 block">
              누적 {(globalCounts.totalCompletedTrucks * 15).toLocaleString()}㎥ · 달성률{" "}
              {Math.round((globalCounts.totalCompletedTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100)}%
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600" />
          </div>
        </div>

        {/* 4) 실시간 이상 감지 */}
        <div
          className={`rounded-2xl px-4 sm:px-5 py-4 flex items-center justify-between gap-2 shadow-sm border transition-colors duration-500 ${
            globalCounts.totalAnomalyTrucks > 0
              ? "bg-rose-50 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.18)]"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="min-w-0">
            <span className="text-sm font-extrabold text-slate-600 block truncate">실시간 이상 감지</span>
            <div className="mt-1.5 flex items-baseline gap-1.5 font-mono">
              <strong
                className={`text-4xl font-black tracking-tight ${
                  globalCounts.totalAnomalyTrucks > 0 ? "text-rose-600 animate-pulse" : "text-slate-500"
                }`}
              >
                {globalCounts.totalAnomalyTrucks}
              </strong>
              <span className="text-base font-bold text-slate-600">건</span>
            </div>
            <span className="text-xs font-bold text-amber-700 mt-1 block">
              회차 {globalCounts.totalDiverts}건 · 검수지연 {globalCounts.totalDelays}건
            </span>
          </div>
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
              globalCounts.totalAnomalyTrucks > 0
                ? "bg-rose-100 border-rose-300 text-rose-600 animate-pulse"
                : "bg-slate-100 border-slate-200 text-slate-500"
            }`}
          >
            <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════════
          1-C. 제니퍼(JENNIFER 5) 최상단 시그니처 스피드바
               (현장 진입 -> 현장 출발(운행) -> 하차 검수중 -> 이상 감지 -> 완료 시 우측 배출 소멸)
         ═══════════════════════════════════════════════════════════════════════════ */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 py-1.5 flex flex-col gap-1 z-10 overflow-hidden">
        {/* 상단 미니 범례 */}
        <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-bold">
          <span className="hidden sm:inline text-slate-500">실시간 현장 ➔ 하차지 전체 운행 흐름 (완료 차량은 우측으로 배출)</span>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="flex items-center gap-1 text-blue-500 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-blue-400" /> 현장 진입(상차)
            </span>
            <span className="flex items-center gap-1 text-emerald-600 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> 운행 · 검수중
            </span>
            <span className="flex items-center gap-1 text-amber-500 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> 주의(지연)
            </span>
            <span className="flex items-center gap-1 text-rose-500 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> 이상 감지
            </span>
          </div>
        </div>

        {(() => {
          const cycle = tick % 12;
          const wave = [0, 2, 3, 5, 6, 4, 2, 1, 3, 4, 5, 2][cycle];

          // 4색 구간별 대수 (파랑: 현장진입, 초록: 현장출발/운행, 노랑: 하차검수중, 빨강: 이상감지)
          const blueCnt = Math.max(2, Math.round(globalCounts.totalActiveMovingTrucks * 0.25) + Math.floor(wave / 2));
          const greenCnt = Math.max(4, Math.round(globalCounts.totalActiveMovingTrucks * 0.5) + wave);
          const orangeCnt = Math.max(1, Math.round(globalCounts.totalActiveMovingTrucks * 0.25) + (cycle % 3));
          const redCnt = Math.max(0, globalCounts.totalAnomalyTrucks > 0 ? globalCounts.totalAnomalyTrucks : 0);
          const totalActive = blueCnt + greenCnt + orangeCnt + redCnt;

          const segments = [
            { key: "blue", count: blueCnt, rings: Math.min(14, Math.max(4, blueCnt * 2)), border: "border-blue-400 bg-blue-500/30", text: "text-blue-400" },
            { key: "green", count: greenCnt, rings: Math.min(18, Math.max(6, greenCnt)), border: "border-emerald-400 bg-emerald-500/30", text: "text-emerald-600" },
            { key: "orange", count: orangeCnt, rings: Math.min(12, Math.max(3, orangeCnt * 2)), border: "border-amber-400 bg-amber-500/35", text: "text-amber-400" },
            ...(redCnt > 0
              ? [{ key: "red", count: redCnt, rings: Math.min(10, Math.max(3, redCnt * 2)), border: "border-rose-400 bg-rose-500/40 shadow-[0_0_6px_rgba(244,63,94,0.6)]", text: "text-rose-400" }]
              : []),
          ];

          const inRate = (12.4 + wave * 0.6).toFixed(1);
          const outRate = (11.8 + wave * 0.5).toFixed(1);

          return (
            <div className="w-full h-16 pt-2 flex items-center justify-center relative overflow-visible">
              {/* 좌측 유입 레인 + 현장 진입 속도 */}
              <div className="flex flex-1 h-full relative overflow-hidden items-center">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-blue-500/20 via-blue-400/50 to-blue-400/80" />
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={`in-pulse-${i}`}
                    style={{ animationDelay: `${-(i * 0.55)}s` }}
                    className="jennifer-speed-in absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-2 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-blue-500 shadow-[0_0_10px_#38bdf8]"
                  />
                ))}
                <div className="hidden sm:flex relative z-10 bg-white/95 pr-2.5 flex-col">
                  <span className="text-[10px] font-bold text-slate-500">현장 진입</span>
                  <strong className="text-sm font-mono font-black text-sky-700">{inRate} 대/시</strong>
                </div>
              </div>

              {/* 중앙 4색 원통형 링 튜브 (동그라미가 좌/우 선 정중앙에 딱 맞춰지도록 items-center + 숫자는 absolute 상단 배치) */}
              <div className="relative shrink-0 h-full flex items-center px-2 transition-all duration-700">
                <div className="flex items-center">
                  {segments.map((seg, sIdx) => (
                    <div key={seg.key} className="relative flex items-center justify-center">
                      {/* 각 색상 구간 상단 대수 숫자 (원통 정중앙 정렬에 영향 없도록 absolute) */}
                      <span
                        className={`absolute -top-4 left-1/2 -translate-x-1/2 text-xs font-mono font-black leading-none ${seg.text}`}
                      >
                        {seg.count}
                      </span>
                      <div className="flex items-center h-9">
                        {Array.from({ length: seg.rings }).map((_, rIdx) => (
                          <span
                            key={`${seg.key}-${rIdx}`}
                            style={{ marginLeft: sIdx === 0 && rIdx === 0 ? 0 : "-6px" }}
                            className={`inline-block w-4 h-9 rounded-full border-2 transition-all duration-500 ${seg.border}`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 원통 우측 끝 대형 총합 숫자 (현재 파이프라인 내 진행 차량 총합) */}
                <div className="ml-2 flex items-baseline gap-0.5">
                  <strong className="text-2xl font-mono font-black text-slate-900">
                    {totalActive}
                  </strong>
                  <span className="text-xs font-bold text-slate-500">대</span>
                </div>
              </div>

              {/* 우측 배출 레인 + 검수 완료 배출 속도 */}
              <div className="flex flex-1 h-full relative overflow-hidden items-center justify-end">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-emerald-400/80 via-cyan-400/50 to-emerald-500/20" />
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={`out-pulse-${i}`}
                    style={{ animationDelay: `${-(i * 0.55 + 0.25)}s` }}
                    className="jennifer-speed-out absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-2 rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-transparent shadow-[0_0_10px_#34d399]"
                  />
                ))}
                <div className="hidden sm:flex relative z-10 bg-white/95 pl-2.5 flex-col text-right">
                  <span className="text-[10px] font-bold text-slate-500">완료 배출</span>
                  <strong className="text-sm font-mono font-black text-emerald-600">{outRate} 대/시</strong>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════════
          2. 메인 9종 그래프 쇼케이스 그리드 (3열 × 3행 스크롤 지원 — 1카드 1그래프 유형)
         ═══════════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 grid grid-cols-12 auto-rows-[275px] gap-2.5 p-2.5 overflow-y-auto min-h-0">
        {/* ─────────────────────────────────────────────────────────────────────────
            [1번 카드 — 누적 막대 그래프 (Stacked Bar)]
            목표 대수(100%) 대비 완료 · 운행중 · 회차/지연 · 미배차를 하나의 막대기로 표현
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <BarChart3 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">배차 진행 구성 (단일 누적 막대)</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 border border-cyan-500/40 text-[9.5px] font-bold shrink-0">
              누적 막대
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 text-[9.5px] font-bold mt-1 shrink-0 whitespace-nowrap">
            <span className="flex items-center gap-1 text-emerald-600">
              <span className="w-2 h-2 rounded-xs bg-emerald-400" /> 완료
            </span>
            <span className="flex items-center gap-1 text-cyan-700">
              <span className="w-2 h-2 rounded-xs bg-cyan-400" /> 운행중
            </span>
            <span className="flex items-center gap-1 text-rose-400">
              <span className="w-2 h-2 rounded-xs bg-rose-500" /> 미배차·회차
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 px-3 py-2 flex items-end justify-around gap-3 overflow-hidden min-h-0">
            {chart1Items.map((site: any) => {
              const total = Math.max(1, site.planned);
              const compPct = Math.round((site.completed / total) * 100);
              const actPct = Math.round((site.activeMoving / total) * 100);
              const shortPct = Math.max(0, 100 - compPct - actPct);

              return (
                <button
                  key={`stack-${site.id}`}
                  type="button"
                  onClick={() => openSiteAnomalyDetail(site.targetSiteName || site.name)}
                  className="flex-1 max-w-[110px] min-w-0 h-full flex flex-col items-center justify-between group cursor-pointer focus:outline-none"
                >
                  <span className="text-[10px] font-mono font-black text-slate-600 whitespace-nowrap shrink-0">
                    목표 {site.planned}대
                  </span>

                  {/* 단일 누적 막대기 (위: 미배차/회차 점멸, 중: 운행중 청록, 아래: 완료 초록) */}
                  <div
                    className={`w-10 flex-1 my-1 rounded-lg bg-slate-100 border-2 p-0.5 flex flex-col justify-end overflow-hidden transition-all duration-700 ${
                      site.shortageCount > 0
                        ? "border-rose-500/80 shadow-[0_0_12px_rgba(244,63,94,0.3)]"
                        : site.hasWarning
                        ? "border-amber-400/80"
                        : "border-slate-300"
                    }`}
                  >
                    {shortPct > 0 && (
                      <div
                        className="w-full jennifer-bar-energy-rose animate-pulse transition-all duration-1000"
                        style={{ height: `${shortPct}%` }}
                        title={`미배차/부족 ${site.shortageCount}대`}
                      />
                    )}
                    {actPct > 0 && (
                      <div
                        className="w-full jennifer-bar-energy-cyan transition-all duration-1000"
                        style={{ height: `${actPct}%` }}
                        title={`운행중 ${site.activeMoving}대`}
                      />
                    )}
                    {compPct > 0 && (
                      <div
                        className="w-full jennifer-bar-energy-emerald transition-all duration-1000"
                        style={{ height: `${compPct}%` }}
                        title={`완료 ${site.completed}대`}
                      />
                    )}
                  </div>

                  <span className="text-[10.5px] font-black text-slate-700 truncate max-w-full shrink-0">
                    {site.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [2번 카드 — 시간대별 전체 토사 반출량 세로 막대 그래프 (Hourly Bar)]
            하차지/토사 구분 없이 전체 기준 시간당 토사 반출량(㎥) 흐름
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <BarChart3 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">시간대별 전체 토사 반출량 (㎥)</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-500/40 text-[9.5px] font-bold shrink-0">
              시간별 막대
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 text-[9.5px] font-bold mt-1 shrink-0 whitespace-nowrap">
            <span className="flex items-center gap-1 text-emerald-600">
              <span className="w-2 h-2 rounded-xs bg-emerald-400" /> 반출 실적(㎥)
            </span>
            <span className="flex items-center gap-1 text-slate-500">
              <span className="w-2 h-2 rounded-xs bg-slate-700" /> 예정 시간대
            </span>
          </div>

          <div className="relative flex-1 mt-1 rounded-lg bg-slate-50/80 border border-slate-200 overflow-hidden min-h-0 flex flex-col justify-between">
            {(() => {
              const hourlyTotal = [
                { h: "08", v: 30, done: true },
                { h: "09", v: 60, done: true },
                { h: "10", v: 90, done: true },
                { h: "11", v: 75, done: true },
                { h: "12", v: 15, done: true },
                { h: "13", v: 90, done: true },
                { h: "14", v: 120, done: true, peak: true },
                { h: "15", v: 75, done: true },
                { h: "16", v: 60, done: false },
                { h: "17", v: 30, done: false },
              ];
              const maxV = 120;

              return (
                <>
                  <div className="relative flex-1 flex items-end justify-around gap-1.5 px-3 pt-5 pb-1 min-h-0">
                    <div className="absolute inset-x-0 top-[35%] border-b border-dotted border-slate-200 pointer-events-none" />
                    <div className="absolute inset-x-0 top-[68%] border-b border-dotted border-slate-200 pointer-events-none" />

                    {hourlyTotal.map((item) => {
                      const hPct = Math.max(10, Math.round((item.v / maxV) * 92));
                      return (
                        <div key={item.h} className="flex-1 h-full flex flex-col items-center justify-end min-w-0">
                          <span
                            className={`text-[9px] font-mono font-black mb-0.5 whitespace-nowrap ${
                              item.peak
                                ? "text-cyan-700"
                                : item.done
                                ? "text-emerald-600/90"
                                : "text-slate-600"
                            }`}
                          >
                            {item.v}
                          </span>
                          <div
                            className={`w-full max-w-[18px] rounded-t-sm transition-all duration-700 ${
                              item.peak
                                ? "bg-gradient-to-t from-emerald-500 to-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                                : item.done
                                ? "bg-gradient-to-t from-emerald-600 to-emerald-400"
                                : "bg-slate-800/80 border border-slate-300/60"
                            }`}
                            style={{ height: `${hPct}%` }}
                            title={`${item.h}시 전체 반출 ${item.v}㎥`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="h-6 bg-white border-t border-slate-200 px-3 flex items-center justify-around font-mono text-[9px] text-slate-500 shrink-0">
                    {hourlyTotal.map((item) => (
                      <span key={`lbl-${item.h}`} className={item.peak ? "text-cyan-700 font-black" : ""}>
                        {item.h}시
                      </span>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [3번 카드 — 도넛(원형) 차트 (Donut Chart)]
            토사 종류별 반출 비중 + 중앙 달성률(%) 표시
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <PieChart className="w-4 h-4 text-violet-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">토사 종류별 반출 비중</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-500/40 text-[9.5px] font-bold shrink-0">
              비율 도넛
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 px-4 py-2 flex items-center justify-center gap-6 overflow-hidden min-h-0">
            {(() => {
              const totalRube = chart2Items.reduce((acc: number, x: any) => acc + x.plannedRube, 0) || 1;
              const colors = ["#22d3ee", "#34d399", "#a78bfa", "#fbbf24"];
              const radius = 38;
              const circumference = 2 * Math.PI * radius;
              let cumulativeOffset = 0;
              const achieveRate = Math.round(
                (globalCounts.totalCompletedTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100
              );

              return (
                <>
                  <div className="relative h-[92%] aspect-square shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="13" />
                      {chart2Items.map((item: any, i: number) => {
                        const pct = item.plannedRube / totalRube;
                        const dash = pct * circumference;
                        const offset = -cumulativeOffset;
                        cumulativeOffset += dash;
                        return (
                          <circle
                            key={`donut-${item.id}`}
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke={colors[i % colors.length]}
                            strokeWidth="13"
                            strokeDasharray={`${dash} ${circumference}`}
                            strokeDashoffset={offset}
                            className="transition-all duration-1000"
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-xs font-bold text-slate-500">달성률</span>
                      <strong className="text-3xl font-mono font-black text-slate-900">{achieveRate}%</strong>
                    </div>
                  </div>

                  <div className="w-44 shrink-0 space-y-3">
                    {chart2Items.map((item: any, i: number) => {
                      const sharePct = Math.round((item.plannedRube / totalRube) * 100);
                      return (
                        <div key={`legend-${item.id}`} className="flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: colors[i % colors.length] }}
                            />
                            <span className="font-black text-slate-700 truncate">{item.name}</span>
                          </div>
                          <span className="font-mono font-black text-slate-900 shrink-0">
                            {sharePct}% <span className="text-[10.5px] text-slate-500">({item.outRube}㎥)</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [4번 카드 — 반원형 계기판 게이지 (Gauge)]
            현장 전체 반출 달성률 & 배차 확보율 속도계 스타일 게이지
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <Gauge className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">반출 달성률 & 배차 확보율 게이지</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-500/40 text-[9.5px] font-bold shrink-0">
              속도계 게이지
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 px-3 py-2 flex items-center justify-around gap-2 overflow-hidden min-h-0">
            {(() => {
              const achievePct = Math.round(
                (globalCounts.totalCompletedTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100
              );
              const matchPct = Math.round(
                ((globalCounts.totalPlannedTrucks - globalCounts.totalShortageTrucks) /
                  Math.max(1, globalCounts.totalPlannedTrucks)) *
                  100
              );
              const semiLen = Math.PI * 38; // 반원 둘레 (~119.4)
              const gauges = [
                { label: "반출 달성률", pct: achievePct, color: "#34d399", sub: `${globalCounts.totalCompletedTrucks}/${globalCounts.totalPlannedTrucks}대` },
                { label: "배차 확보율", pct: matchPct, color: "#22d3ee", sub: `미배차 ${globalCounts.totalShortageTrucks}대` },
              ];

              return gauges.map((g) => (
                <div key={g.label} className="flex-1 h-full flex flex-col items-center justify-center min-w-0 px-1">
                  <div className="relative w-full h-36 flex items-end justify-center">
                    <svg className="w-full h-full" viewBox="0 0 100 58">
                      <path
                        d="M 8 52 A 42 42 0 0 1 92 52"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 8 52 A 42 42 0 0 1 92 52"
                        fill="none"
                        stroke={g.color}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={`${(g.pct / 100) * (Math.PI * 42)} ${Math.PI * 42}`}
                        className="transition-all duration-1000"
                      />
                    </svg>
                    <div className="absolute bottom-1 flex flex-col items-center">
                      <strong className="text-3xl font-mono font-black text-slate-900">{g.pct}%</strong>
                    </div>
                  </div>
                  <span className="text-xs font-black text-slate-700 mt-1">{g.label}</span>
                  <span className="text-[11px] font-mono text-slate-500">{g.sub}</span>
                </div>
              ));
            })()}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [5번 카드 — 시간대별 토사 종류별 반출량 멀티 선형 그래프 (Multi-Line Chart)]
            08시 ~ 17시 시간당 양질토사 · 풍화암 · 암버럭 반출량(㎥) 선형 추이
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <TrendingUp className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">시간대별 토사 종류별 반출량 (㎥)</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-500/40 text-[9.5px] font-bold shrink-0">
              멀티 선형
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 text-[9.5px] font-bold mt-1 shrink-0 whitespace-nowrap">
            <span className="flex items-center gap-1 text-cyan-700">
              <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" /> 양질토사
            </span>
            <span className="flex items-center gap-1 text-emerald-600">
              <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> 풍화암
            </span>
            <span className="flex items-center gap-1 text-violet-400">
              <span className="w-2.5 h-0.5 bg-violet-400 inline-block" /> 암버럭
            </span>
          </div>

          <div className="relative flex-1 mt-1 rounded-lg bg-slate-50/80 border border-slate-200 overflow-hidden min-h-0 flex flex-col justify-between">
            {(() => {
              // 08시~17시 시간당 토사별 반출 루베(㎥) 추이 (1대 = 15㎥ 기준)
              const series = [
                {
                  name: "양질토사",
                  color: "#22d3ee",
                  vals: [15, 30, 45, 30, 15, 45, 60, 45, 30, 15],
                },
                {
                  name: "풍화암",
                  color: "#34d399",
                  vals: [15, 15, 30, 30, 0, 30, 30, 15, 15, 15],
                },
                {
                  name: "암버럭",
                  color: "#a78bfa",
                  vals: [0, 15, 15, 15, 0, 15, 30, 15, 15, 0],
                },
              ];
              const maxVal = 60;
              const toPoly = (vals: number[]) =>
                vals
                  .map((v, i) => {
                    const x = (i / (vals.length - 1)) * 90 + 5;
                    const y = 90 - (v / maxVal) * 76;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(" ");

              return (
                <>
                  <div className="relative flex-1 w-full min-h-0 flex">
                    {/* 좌측 Y축 눈금 (시간당 루베 ㎥) */}
                    <div className="w-9 shrink-0 border-r border-slate-200 bg-slate-100/90 flex flex-col justify-between py-2 pr-1 text-right font-mono text-[8.5px] text-slate-500 pointer-events-none">
                      <span>60㎥</span>
                      <span>45㎥</span>
                      <span>30㎥</span>
                      <span>15㎥</span>
                      <span>0</span>
                    </div>

                    <div className="relative flex-1 h-full">
                      <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <line x1="0" y1="20" x2="100" y2="20" stroke="#e2e8f0" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="55" x2="100" y2="55" stroke="#e2e8f0" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="90" x2="100" y2="90" stroke="#e2e8f0" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />

                        {series.map((s) => (
                          <polyline
                            key={s.name}
                            fill="none"
                            stroke={s.color}
                            strokeWidth="2.2"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                            points={toPoly(s.vals)}
                          />
                        ))}
                      </svg>
                    </div>
                  </div>
                  <div className="h-6 bg-white border-t border-slate-200 pl-10 pr-3 flex items-center justify-between font-mono text-[9px] text-slate-500 shrink-0">
                    <span>08시</span>
                    <span>10시</span>
                    <span>12시</span>
                    <span>14시</span>
                    <span>16시</span>
                    <span className="text-cyan-700 font-bold">17시</span>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [6번 카드 — 실시간 이상 감지 분포도 (Scatter Plot)]
            기사별 이동률(X축) 대비 미이동 시간(Y축) 이상 감지 분포도
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden relative min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">
                기사 이동률 대비 미이동 이상 감지
              </span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-500/40 text-[9.5px] font-bold shrink-0">
              레이더 분포도
            </span>
          </div>

          <div className="relative flex-1 my-1.5 rounded-lg bg-slate-50/80 border border-slate-200 overflow-hidden">
            {/* 좌측 Y축 (미이동 경과 시간 눈금 바) */}
            <div className="absolute left-0 top-0 bottom-6 w-14 bg-white border-r border-slate-200 z-20 flex flex-col justify-between py-2 px-1 text-right font-mono text-[9.5px] pointer-events-none">
              <span className="text-rose-400 font-black">180분</span>
              <span className="text-rose-400 font-black bg-rose-50/80 px-1 rounded border border-rose-500/50">
                120분
              </span>
              <span className="text-amber-700 font-black bg-amber-50/80 px-1 rounded border border-amber-500/50">
                60분
              </span>
              <span className="text-cyan-400 font-bold">30분</span>
              <span className="text-emerald-600 font-bold">0분</span>
            </div>

            {/* 1) Y축 120분 이상: 이상 감지 구역 & 120분 기준선 */}
            <div className="absolute left-14 right-0 top-0 h-[32%] bg-gradient-to-b from-rose-950/35 to-rose-950/10 border-b border-dashed border-rose-500/80 px-2.5 py-1 flex items-start justify-end pointer-events-none z-10">
              <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-500/60 text-rose-700 font-mono text-[9px] font-bold">
                120분+ 이상감지 구역
              </span>
            </div>

            {/* 2) Y축 60분 ~ 120분: 주의 감지 구역 & 60분 기준선 */}
            <div className="absolute left-14 right-0 top-[32%] h-[24%] bg-gradient-to-b from-amber-950/20 to-amber-950/5 border-b border-dashed border-amber-400/70 px-2.5 py-1 flex items-start justify-end pointer-events-none z-10">
              <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-500/50 text-amber-700 font-mono text-[9px] font-bold">
                60분+ 주의 구역
              </span>
            </div>

            {/* 3) Y축 30분 보조선 */}
            <div className="absolute left-14 right-0 bottom-[24%] border-b border-dotted border-slate-200 px-2.5 flex justify-end pointer-events-none">
              <span className="text-[8.5px] font-bold text-slate-600 -mt-3.5">
                60분 미만 정상 주행
              </span>
            </div>

            {/* 하단 X축 (목적지까지의 이동률 0% ~ 100% 눈금 바) */}
            <div className="absolute left-14 right-0 bottom-0 h-6 bg-white border-t border-slate-200 px-3 flex items-center justify-between font-mono text-[9.5px] text-slate-500 z-20 pointer-events-none">
              <span className="text-cyan-400 font-bold">0% (출발)</span>
              <span>25%</span>
              <span>50% (주행)</span>
              <span>75%</span>
              <span className="text-emerald-600 font-bold">100% (도착) ➔</span>
            </div>

            <div className="jennifer-x-radar pointer-events-none" />

            {visibleDistributionDots.map((dot) => {
              const placeLabelLeft = dot.xPct > 58;
              return (
                <button
                  key={dot.id}
                  type="button"
                  onClick={() =>
                    setSelectedDriverModal({
                      driverName: dot.driverName,
                      carPlate: dot.carPlate,
                      phone: dot.phone,
                      siteName: dot.siteName,
                      statusType: dot.isCritical ? "CRITICAL" : dot.isWarning ? "WARNING" : "NORMAL",
                      statusBadge: dot.statusBadge,
                      lastLocation: dot.lastLocation,
                      stoppedDuration: dot.stoppedDuration,
                      reason: dot.reason,
                    })
                  }
                  style={{ left: `${dot.xPct}%`, bottom: `${dot.yPct}%` }}
                  className="absolute -translate-x-1/2 translate-y-1/2 cursor-pointer group focus:outline-none transition-all duration-500 z-20"
                >
                  {dot.isCritical ? (
                    <div className={`relative flex items-center ${placeLabelLeft ? "flex-row-reverse" : ""}`}>
                      <span className="relative flex items-center justify-center shrink-0">
                        <span className="jennifer-ping-ring absolute w-7 h-7 rounded-full bg-rose-500/80 border border-rose-300" />
                        <span
                          className="jennifer-ping-ring absolute w-10 h-10 rounded-full border border-rose-400/70"
                          style={{ animationDelay: "0.4s" }}
                        />
                        <span className="relative w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-[0_0_16px_#f43f5e] shrink-0" />
                      </span>
                      <span
                        className={`${
                          placeLabelLeft ? "mr-2" : "ml-2"
                        } px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black whitespace-nowrap shadow-[0_0_12px_#f43f5e] border border-rose-300 animate-pulse`}
                      >
                        {dot.label}
                      </span>
                    </div>
                  ) : dot.isWarning ? (
                    <div className={`relative flex items-center ${placeLabelLeft ? "flex-row-reverse" : ""}`}>
                      <span className="relative flex items-center justify-center shrink-0">
                        <span className="jennifer-ping-ring absolute w-6 h-6 rounded-full bg-amber-400/60" />
                        <span className="relative w-3 h-3 rounded-sm rotate-45 bg-amber-400 border border-white shadow-[0_0_10px_#fbbf24] shrink-0" />
                      </span>
                      <span
                        className={`${
                          placeLabelLeft ? "mr-2" : "ml-2"
                        } px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-400 text-[9.5px] font-black whitespace-nowrap animate-pulse`}
                      >
                        {dot.label}
                      </span>
                    </div>
                  ) : (
                    <span
                      className="block w-2.5 h-2.5 rounded-sm rotate-45 border border-white/50 transition-transform group-hover:scale-150"
                      style={{
                        backgroundColor: dot.color,
                        boxShadow: `0 0 10px ${dot.color}`,
                      }}
                      title={dot.label}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [7번 카드 — 가로 막대 그래프 (Horizontal Bar)]
            연결된 하차지별 금일 반출 토사량(루베 ㎥) 및 진행 현황
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <BarChart3 className="w-4 h-4 text-teal-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">하차지별 금일 반출 토사량 (루베 ㎥)</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-500/40 text-[9.5px] font-bold shrink-0">
              가로 막대
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 px-3 py-3 flex flex-col justify-around gap-2.5 overflow-hidden min-h-0">
            {chart1Items.map((item: any, idx: number) => {
              const outRube = item.completed * 15;
              const planRube = item.planned * 15;
              const pct = Math.min(100, Math.round((outRube / Math.max(1, planRube)) * 100));
              const barGrads = [
                "from-emerald-500 to-teal-300",
                "from-cyan-500 to-sky-300",
                "from-indigo-500 to-violet-400",
              ];
              return (
                <div key={`hbar-${item.id}`} className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-black text-slate-700 truncate">{item.name}</span>
                    <span className="font-mono font-black text-teal-700 shrink-0">
                      {outRube}㎥ <span className="text-slate-500 text-[9.5px]">/ {planRube}㎥ ({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-4 rounded-md bg-slate-100 border border-slate-200 overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-sm bg-gradient-to-r ${barGrads[idx % barGrads.length]} transition-all duration-1000`}
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [8번 카드 — 시간대 × 하차지 혼잡도 히트맵 (Heatmap Matrix)]
            어느 시간대에 어느 하차지로 차량이 집중되는지 색상 농도로 표현
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <Activity className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">시간대 × 하차지 반입 혼잡도</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-500/40 text-[9.5px] font-bold shrink-0">
              혼잡도 히트맵
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 p-2.5 flex flex-col justify-between overflow-hidden min-h-0">
            <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] text-slate-500 shrink-0">
              <span className="text-left pl-1">하차지</span>
              <span>09시</span>
              <span>10시</span>
              <span>11시</span>
              <span>13시</span>
              <span>14시</span>
              <span>15시</span>
            </div>

            <div className="flex-1 flex flex-col justify-around gap-1.5 my-1 min-h-0">
              {[
                { name: "제1사토장", vals: [2, 4, 5, 3, 6, 4] },
                { name: "제2매립지", vals: [1, 3, 2, 5, 4, 2] },
                { name: "제3골재장", vals: [2, 2, 4, 2, 3, 1] },
              ].map((row) => (
                <div key={row.name} className="grid grid-cols-7 gap-1 items-center flex-1">
                  <span className="text-[10px] font-bold text-slate-700 truncate pr-1">{row.name}</span>
                  {row.vals.map((v, idx) => {
                    const cellStyle =
                      v >= 5
                        ? "bg-rose-500/80 text-slate-900 border-rose-400/70"
                        : v >= 3
                        ? "bg-amber-500/60 text-amber-100 border-amber-400/50"
                        : "bg-cyan-900/60 text-cyan-800 border-cyan-500/30";
                    return (
                      <div
                        key={`${row.name}-${idx}`}
                        className={`h-full min-h-[26px] rounded-md border flex items-center justify-center font-mono text-[10px] font-black ${cellStyle}`}
                      >
                        {v}대
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 text-[9px] font-bold text-slate-500 shrink-0">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-cyan-800" /> 원활(1~2대)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-amber-500/70" /> 보통(3~4대)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-rose-500/80" /> 혼잡(5대+)</span>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────────────
            [9번 카드 — 5각형 종합 운영 레이더(거미줄) 차트 (Radar Chart)]
            배차속도 · 반입성공률 · 차량회전율 · 검수신속도 · 계획달성률 종합 평가
           ───────────────────────────────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 row-span-1 rounded-xl bg-white shadow-xs border border-slate-200 p-3 flex flex-col justify-between overflow-hidden min-h-0">
          <div className="flex items-center justify-between gap-2 shrink-0 whitespace-nowrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <Radar className="w-4 h-4 text-fuchsia-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 truncate">현장 운영 5대 종합 지표</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-500/40 text-[9.5px] font-bold shrink-0">
              레이더 차트
            </span>
          </div>

          <div className="relative flex-1 mt-1.5 rounded-lg bg-slate-50/80 border border-slate-200 p-2 flex items-center justify-center overflow-hidden min-h-0">
            {(() => {
              const cx = 100;
              const cy = 92;
              const maxR = 64;
              const metrics = [
                { label: "배차속도", score: 0.88 },
                { label: "반입성공", score: 0.92 },
                { label: "회전율", score: 0.78 },
                { label: "검수신속", score: 0.72 },
                { label: "달성률", score: Math.max(0.4, globalCounts.totalCompletedTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) },
              ];
              const getPoint = (idx: number, ratio: number) => {
                const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 5;
                return {
                  x: cx + Math.cos(angle) * maxR * ratio,
                  y: cy + Math.sin(angle) * maxR * ratio,
                };
              };
              const dataPoly = metrics
                .map((m, i) => {
                  const pt = getPoint(i, m.score);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(" ");

              return (
                <svg className="h-full max-h-[210px] w-auto" viewBox="0 0 200 185">
                  {[0.33, 0.66, 1].map((ring) => (
                    <polygon
                      key={ring}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      points={metrics
                        .map((_, i) => {
                          const pt = getPoint(i, ring);
                          return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                        })
                        .join(" ")}
                    />
                  ))}
                  {metrics.map((_, i) => {
                    const pt = getPoint(i, 1);
                    return <line key={`axis-${i}`} x1={cx} y1={cy} x2={pt.x} y2={pt.y} stroke="#e2e8f0" strokeWidth="1" />;
                  })}
                  <polygon
                    points={dataPoly}
                    fill="rgba(217, 70, 239, 0.25)"
                    stroke="#e879f9"
                    strokeWidth="2.2"
                  />
                  {metrics.map((m, i) => {
                    const pt = getPoint(i, m.score);
                    const lbl = getPoint(i, 1.24);
                    return (
                      <g key={m.label}>
                        <circle cx={pt.x} cy={pt.y} r="3.5" fill="#f0abfc" stroke="#ffffff" strokeWidth="1" />
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#334155"
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              );
            })()}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════════
          3-A. 4번째 그래프(기사 움직임 이상 감지 점) 클릭 시 열리는 [기사 실시간 상태 상세 팝업]
         ═══════════════════════════════════════════════════════════════════════════ */}
      {selectedDriverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setSelectedDriverModal(null)}
          />
          <div
            className={`relative z-10 w-full max-w-lg rounded-2xl bg-white border-2 p-6 text-slate-800 space-y-4 animate-fadeIn ${
              selectedDriverModal.statusType === "CRITICAL"
                ? "border-rose-500 shadow-[0_0_40px_rgba(244,63,94,0.4)]"
                : selectedDriverModal.statusType === "WARNING"
                ? "border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.3)]"
                : "border-cyan-500/70"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl border ${
                    selectedDriverModal.statusType === "CRITICAL"
                      ? "bg-rose-600/20 border-rose-500/50 text-rose-400"
                      : selectedDriverModal.statusType === "WARNING"
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-700"
                      : "bg-cyan-500/20 border-cyan-400/50 text-cyan-700"
                  }`}
                >
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {selectedDriverModal.driverName} ({selectedDriverModal.carPlate}) 움직임 감지 상세
                  </h3>
                  <p className="text-xs text-slate-500">
                    출발 현장: <strong className="text-cyan-700">{selectedDriverModal.siteName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDriverModal(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 border border-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 border border-slate-200">
                <span className="text-xs font-bold text-slate-500">현재 감지 상태</span>
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-black ${
                    selectedDriverModal.statusType === "CRITICAL"
                      ? "bg-rose-600 text-white"
                      : selectedDriverModal.statusType === "WARNING"
                      ? "bg-amber-500/30 text-amber-800 border border-amber-400"
                      : "bg-emerald-500/20 text-emerald-700 border border-emerald-500/40"
                  }`}
                >
                  {selectedDriverModal.statusBadge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">기사명 / 차량번호</span>
                  <strong className="text-slate-900 font-extrabold">
                    {selectedDriverModal.driverName} ({selectedDriverModal.carPlate})
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">기사 비상 연락처</span>
                  <strong className="text-cyan-700 font-mono font-extrabold">
                    {selectedDriverModal.phone}
                  </strong>
                </div>
                <div className="col-span-2 pt-1.5 border-t border-slate-200">
                  <span className="text-slate-500 block text-[10px]">마지막 확인 위치</span>
                  <strong className="text-slate-700">{selectedDriverModal.lastLocation}</strong>
                </div>
                <div className="col-span-2 pt-1.5 border-t border-slate-200">
                  <span className="text-slate-500 block text-[10px]">미이동 / 신호 끊김 경과 시간</span>
                  <strong
                    className={
                      selectedDriverModal.statusType === "CRITICAL"
                        ? "text-rose-400 font-black"
                        : "text-amber-700 font-bold"
                    }
                  >
                    {selectedDriverModal.stoppedDuration}
                  </strong>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-rose-400 mr-1.5">[이상 감지 사유]</strong>
                {selectedDriverModal.reason}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════════
          3. 현장 이상 징후 클릭 시에만 열리는 [긴급 운행 이상 상세 조회 모달]
         ═══════════════════════════════════════════════════════════════════════════ */}
      {selectedDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setSelectedDetailModal(null)}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border-2 border-rose-500/80 shadow-[0_0_40px_rgba(244,63,94,0.35)] p-6 text-slate-800 space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600/20 border border-rose-500/50 text-rose-400">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    [{selectedDetailModal.siteName}] 실시간 운행 이상 감지 상세 내역
                  </h3>
                  <p className="text-xs text-slate-500">
                    해당 현장에서 실시간 감지된 반입 거부(회차) 및 하차지 검수 지연 건의 상세 사유입니다.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailModal(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 border border-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedDetailModal.events.length > 0 ? (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {selectedDetailModal.events.map((ev) => {
                  const isFocused = selectedDetailModal.focusedEvent?.id === ev.id;
                  return (
                    <div
                      key={ev.id}
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        ev.severity === "CRITICAL"
                          ? isFocused
                            ? "bg-rose-50 border-2 border-rose-400"
                            : "bg-rose-50/90 border-rose-500/60"
                          : "bg-amber-50/30 border-amber-500/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs font-black ${
                              ev.severity === "CRITICAL"
                                ? "bg-rose-600 text-white"
                                : "bg-amber-500/30 text-amber-800 border border-amber-400"
                            }`}
                          >
                            {ev.categoryLabel}
                          </span>
                          <span className="text-sm font-black text-slate-900">{ev.title}</span>
                        </div>
                        <span className="text-xs font-mono text-slate-500">{ev.detectedTime}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px]">발생 하차지</span>
                          <strong className="text-cyan-700 font-extrabold">{ev.dropoffName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">관련 오더/송장</span>
                          <strong className="text-slate-900 font-mono">{ev.orderNo}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">반출 토사</span>
                          <strong className="text-slate-700">{ev.soilType}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">대상 차량/물량</span>
                          <strong className="text-amber-700">{ev.truckOrCount}</strong>
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                        <strong className="text-rose-400 mr-1.5">[상세 사유]</strong>
                        {ev.reason}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDetailModal(null);
                            if (setActivePath) setActivePath(ev.targetPath);
                          }}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-slate-900 text-xs font-black flex items-center gap-1.5 shadow-lg"
                        >
                          <span>해당 배차 관리 화면으로 이동하여 조치하기</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center space-y-2">
                <p className="text-base font-black text-emerald-600">
                  현재 [{selectedDetailModal.siteName}] 현장은 긴급 이상 징후 없이 정상 반출 중입니다.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
