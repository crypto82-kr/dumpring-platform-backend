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
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Map as MapIcon,
} from "lucide-react";
import { SiteLiveControlMap } from "./SiteLiveControlMap";

const CHART_WIDGETS = [
  { id: "stacked_bar", label: "배차 진행 구성", typeLabel: "누적 막대" },
  { id: "hourly_bar", label: "시간대별 토사 반출량", typeLabel: "세로 막대" },
  { id: "soil_donut", label: "토사 종류별 반출 비율", typeLabel: "도넛 차트" },
  { id: "gauges", label: "달성률 · 배차 매칭률", typeLabel: "게이지" },
  { id: "multi_line", label: "시간대별 토사 반출 추이", typeLabel: "멀티 선형" },
  { id: "scatter_radar", label: "기사 이동 이상 감지", typeLabel: "분포도" },
  { id: "dropoff_hbar", label: "하차지별 금일 반출량", typeLabel: "가로 막대" },
  { id: "congestion_heatmap", label: "시간대별 하차지 혼잡도", typeLabel: "히트맵" },
] as const;

const MAX_VISIBLE_CHARTS = 4;
const SLOT_POSITION_LABELS = ["1 · 좌상", "2 · 우상", "3 · 좌하", "4 · 우하"];
const MAP_SLOT_POSITION_LABELS = ["1 · 우상", "2 · 우하"];
const DEFAULT_CHART_IDS = ["stacked_bar", "hourly_bar", "soil_donut", "scatter_radar"];
const CHART_STORAGE_KEY = "dumpring_site_visible_charts_v2";
const LAYOUT_MODE_STORAGE_KEY = "dumpring_site_layout_mode_v1";
type DashboardLayoutMode = "CHARTS_ONLY" | "MAP_AND_CHARTS";

function renderChartThumbnail(id: string) {
  switch (id) {
    case "stacked_bar":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <rect x="3" y="10" width="22" height="12" rx="2" fill="#10b981" />
          <rect x="26" y="10" width="14" height="12" rx="2" fill="#06b6d4" />
          <rect x="41" y="10" width="7" height="12" rx="2" fill="#f59e0b" />
          <rect x="49" y="10" width="4" height="12" rx="2" fill="#f43f5e" />
        </svg>
      );
    case "hourly_bar":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <rect x="5" y="18" width="6" height="10" rx="1.5" fill="#38bdf8" />
          <rect x="14" y="12" width="6" height="16" rx="1.5" fill="#0ea5e9" />
          <rect x="23" y="6" width="6" height="22" rx="1.5" fill="#0284c7" />
          <rect x="32" y="10" width="6" height="18" rx="1.5" fill="#0ea5e9" />
          <rect x="41" y="15" width="6" height="13" rx="1.5" fill="#38bdf8" />
        </svg>
      );
    case "soil_donut":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <circle cx="28" cy="16" r="11" fill="none" stroke="#e2e8f0" strokeWidth="5" />
          <circle cx="28" cy="16" r="11" fill="none" stroke="#10b981" strokeWidth="5" strokeDasharray="28 69" strokeDashoffset="0" />
          <circle cx="28" cy="16" r="11" fill="none" stroke="#3b82f6" strokeWidth="5" strokeDasharray="20 69" strokeDashoffset="-28" />
          <circle cx="28" cy="16" r="11" fill="none" stroke="#f59e0b" strokeWidth="5" strokeDasharray="14 69" strokeDashoffset="-48" />
        </svg>
      );
    case "gauges":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <path d="M 8 24 A 10 10 0 0 1 26 24" fill="none" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 8 24 A 10 10 0 0 1 22 15" fill="none" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 30 24 A 10 10 0 0 1 48 24" fill="none" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 30 24 A 10 10 0 0 1 45 16" fill="none" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case "multi_line":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <polyline points="4,24 16,18 28,20 40,10 52,12" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="4,26 16,22 28,14 40,16 52,8" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="4,28 16,25 28,24 40,21 52,18" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "scatter_radar":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <line x1="6" y1="27" x2="50" y2="27" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="14" cy="24" r="2.5" fill="#10b981" />
          <circle cx="24" cy="24" r="2.5" fill="#10b981" />
          <circle cx="34" cy="17" r="2.5" fill="#f59e0b" />
          <circle cx="43" cy="9" r="3" fill="#f43f5e" />
          <circle cx="19" cy="14" r="2.5" fill="#f59e0b" />
        </svg>
      );
    case "dropoff_hbar":
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <rect x="6" y="5" width="42" height="5" rx="2" fill="#06b6d4" />
          <rect x="6" y="13.5" width="32" height="5" rx="2" fill="#3b82f6" />
          <rect x="6" y="22" width="22" height="5" rx="2" fill="#6366f1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 56 32" className="w-14 h-8 shrink-0">
          <rect x="6" y="5" width="9" height="6" rx="1" fill="#bae6fd" />
          <rect x="17" y="5" width="9" height="6" rx="1" fill="#38bdf8" />
          <rect x="28" y="5" width="9" height="6" rx="1" fill="#0284c7" />
          <rect x="39" y="5" width="9" height="6" rx="1" fill="#f59e0b" />
          <rect x="6" y="13" width="9" height="6" rx="1" fill="#38bdf8" />
          <rect x="17" y="13" width="9" height="6" rx="1" fill="#f59e0b" />
          <rect x="28" y="13" width="9" height="6" rx="1" fill="#f43f5e" />
          <rect x="39" y="13" width="9" height="6" rx="1" fill="#0284c7" />
          <rect x="6" y="21" width="9" height="6" rx="1" fill="#e0f2fe" />
          <rect x="17" y="21" width="9" height="6" rx="1" fill="#bae6fd" />
          <rect x="28" y="21" width="9" height="6" rx="1" fill="#38bdf8" />
          <rect x="39" y="21" width="9" height="6" rx="1" fill="#0284c7" />
        </svg>
      );
  }
}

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
  const [isWidgetSettingsOpen, setIsWidgetSettingsOpen] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<DashboardLayoutMode>(() => {
    if (typeof window === "undefined") return "CHARTS_ONLY";
    try {
      const saved = localStorage.getItem(LAYOUT_MODE_STORAGE_KEY);
      if (saved === "MAP_AND_CHARTS" || saved === "CHARTS_ONLY") return saved;
    } catch {
      // ignore storage errors
    }
    return "CHARTS_ONLY";
  });

  const handleChangeLayoutMode = (mode: DashboardLayoutMode) => {
    setLayoutMode(mode);
    try {
      localStorage.setItem(LAYOUT_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  const maxAllowedCharts = layoutMode === "MAP_AND_CHARTS" ? 2 : MAX_VISIBLE_CHARTS;
  const activeSlotLabels = layoutMode === "MAP_AND_CHARTS" ? MAP_SLOT_POSITION_LABELS : SLOT_POSITION_LABELS;

  const [visibleCharts, setVisibleCharts] = useState<string[]>(() => {
    if (typeof window === "undefined") return [...DEFAULT_CHART_IDS];
    try {
      const saved = localStorage.getItem(CHART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, MAX_VISIBLE_CHARTS);
      }
    } catch {
      // ignore storage errors
    }
    return [...DEFAULT_CHART_IDS];
  });

  const activeVisibleCharts = visibleCharts.slice(0, maxAllowedCharts);

  const saveVisibleCharts = (next: string[]) => {
    try {
      localStorage.setItem(CHART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleChartWidget = (id: string) => {
    setVisibleCharts((prev) => {
      const currentActive = prev.slice(0, maxAllowedCharts);
      if (currentActive.includes(id)) {
        const next = currentActive.filter((item) => item !== id);
        saveVisibleCharts(next);
        return next;
      }
      if (currentActive.length >= maxAllowedCharts) {
        return currentActive;
      }
      const next = [...currentActive, id];
      saveVisibleCharts(next);
      return next;
    });
  };

  const handleMoveChartWidget = (id: string, direction: -1 | 1) => {
    setVisibleCharts((prev) => {
      const currentActive = prev.slice(0, maxAllowedCharts);
      const idx = currentActive.indexOf(id);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= currentActive.length) return currentActive;
      const next = [...currentActive];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      saveVisibleCharts(next);
      return next;
    });
  };

  const handleResetChartWidgets = () => {
    const defaults = DEFAULT_CHART_IDS.slice(0, maxAllowedCharts);
    setVisibleCharts(defaults);
    saveVisibleCharts(defaults);
  };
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
    <>
      {/* ==================== 모바일 전용 현장 홈 (Flutter 디자인 규격) ==================== */}
      <div className="md:hidden p-5 space-y-4 bg-[#F9FAFB] text-[#101828] min-h-screen">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[#101828]">현장 통합 관제</h2>
            <p className="text-[12px] text-[#475467] mt-0.5">금일 배차 현황 및 반출 실적을 확인합니다.</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#12B76A]/10 text-[#12B76A]">
            실시간 연동
          </span>
        </div>

        {/* 2x2 KPI 카드 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="dr-card">
            <div className="text-[12px] font-semibold text-[#475467]">가동 현장</div>
            <div className="text-[22px] font-black text-[#101828] mt-1">{globalCounts.activeSiteCount} 곳</div>
          </div>
          <div className="dr-card">
            <div className="text-[12px] font-semibold text-[#475467]">목표 투입 차량</div>
            <div className="text-[22px] font-black text-[#465FFF] mt-1">{globalCounts.totalPlannedTrucks} 대</div>
          </div>
          <div className="dr-card">
            <div className="text-[12px] font-semibold text-[#475467]">정상 운행·완료</div>
            <div className="text-[22px] font-black text-[#12B76A] mt-1">{globalCounts.totalNormalOperationCount} 건</div>
          </div>
          <div className="dr-card">
            <div className="text-[12px] font-semibold text-[#475467]">배차 부족</div>
            <div className="text-[22px] font-black text-[#F04438] mt-1">{globalCounts.totalShortageTrucks} 대</div>
          </div>
        </div>

        {/* 빠른 메뉴 버튼 */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setActivePath && setActivePath("/site/dispatch-request")}
            className="dr-btn-primary text-center"
          >
            배차 요청하기
          </button>
          <button
            type="button"
            onClick={() => setActivePath && setActivePath("/site/dispatch")}
            className="py-3 px-4 rounded-[10px] bg-white border border-[#D0D5DD] text-[14px] font-bold text-[#101828] active:scale-[0.98]"
          >
            배차 현황 보기
          </button>
        </div>

        {/* 현장별 요약 카드 */}
        <div className="space-y-2.5">
          <h3 className="text-[14px] font-bold text-[#101828]">현장별 운행 현황 ({sitesTelemetry.length})</h3>
          {sitesTelemetry.length === 0 ? (
            <div className="dr-card text-center text-[12px] text-[#475467] py-6">
              등록된 현장 데이터가 없습니다.
            </div>
          ) : (
            sitesTelemetry.map((s) => (
              <div
                key={s.id}
                onClick={() => setActivePath && setActivePath("/site/dispatch")}
                className="dr-card space-y-2 cursor-pointer active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-bold text-[#101828]">{s.name}</div>
                    <div className="text-[12px] text-[#475467]">부족 {s.shortageCount}대 · 매칭 {s.matchedTotal}건</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#465FFF]/10 text-[#465FFF] shrink-0">
                    진행 {s.planned > 0 ? Math.min(100, Math.round(((s.completed + s.activeMoving) / s.planned) * 100)) : 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#E4E7EC]">
                  <span className="text-[#475467]">배정 {s.planned}대</span>
                  <span className="font-bold text-[#12B76A]">운행 {s.activeMoving} · 완료 {s.completed}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ==================== PC 전용 JENNIFER 풀스크린 관제 월보드 ==================== */}
      <div className="hidden md:flex w-screen h-screen bg-slate-50 text-slate-800 flex-col overflow-hidden select-none font-sans">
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

          {/* 현장 선택 간소화: 다중 현장(관리자)은 드롭다운, 단일 현장(담당자)은 고정 뱃지 */}
          {sitesTelemetry.length > 1 ? (
            <div className="flex items-center pl-2 sm:pl-2.5 border-l border-slate-200 min-w-0">
              <select
                value={activeSelectedSiteName}
                onChange={(e) => setSelectedSiteFilter(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/70 border border-slate-300 text-xs font-black text-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer max-w-[160px] sm:max-w-[220px] truncate"
                aria-label="관제 현장 선택"
              >
                <option value="ALL">전체 현장 ({sitesTelemetry.length}곳)</option>
                {sitesTelemetry.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : sitesTelemetry.length === 1 ? (
            <div className="hidden sm:flex items-center gap-1.5 pl-2.5 border-l border-slate-200">
              <span className="px-2.5 py-1 rounded-lg bg-cyan-50 border border-cyan-300 text-xs font-black text-cyan-900 whitespace-nowrap">
                {sitesTelemetry[0].name}
              </span>
            </div>
          ) : null}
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

          <div className="hidden md:flex px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xs text-cyan-700 items-center gap-1.5 whitespace-nowrap shrink-0">
            <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{clockText}</span>
          </div>

          <button
            type="button"
            onClick={() => setIsWidgetSettingsOpen(true)}
            className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-black flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            title="표시할 그래프 선택"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
            <span>그래프 설정</span>
          </button>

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
      <div className="shrink-0 bg-slate-50 border-b border-slate-200 px-4 py-3.5 lg:px-5 lg:py-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4 z-10">
        {/* 1) 금일 배차 목표 */}
        <div className="rounded-2xl bg-white border border-slate-200 px-4 sm:px-5 py-4 lg:px-6 lg:py-5 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm lg:text-base font-extrabold text-slate-500 block truncate">
              {activeSelectedSiteName === "ALL" ? "전체 배차 목표" : `[${activeSelectedSiteName}] 배차 목표`}
            </span>
            <div className="mt-1.5 lg:mt-2 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">{globalCounts.totalPlannedTrucks}</strong>
              <span className="text-base lg:text-lg font-bold text-slate-600">대</span>
            </div>
            <span className="text-xs lg:text-sm font-bold text-slate-500 mt-1.5 block">
              확보 {Math.max(0, globalCounts.totalPlannedTrucks - globalCounts.totalShortageTrucks)}대 ·{" "}
              <span className={globalCounts.totalShortageTrucks > 0 ? "text-rose-500" : "text-emerald-600"}>
                미배차 {globalCounts.totalShortageTrucks}대
              </span>
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <Truck className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-blue-500" />
          </div>
        </div>

        {/* 2) 실시간 운행 중 */}
        <div className="rounded-2xl bg-white border border-cyan-500/35 px-4 sm:px-5 py-4 lg:px-6 lg:py-5 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm lg:text-base font-extrabold text-slate-500 block truncate">실시간 운행 덤프트럭</span>
            <div className="mt-1.5 lg:mt-2 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl lg:text-5xl font-black text-cyan-700 tracking-tight">{globalCounts.totalActiveMovingTrucks}</strong>
              <span className="text-base lg:text-lg font-bold text-cyan-700/80">대</span>
            </div>
            <span className="text-xs lg:text-sm font-bold text-cyan-600 mt-1.5 block">
              가동률{" "}
              {Math.round(
                (globalCounts.totalActiveMovingTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100
              )}
              % · 연결 하차지 {globalCounts.connectedDropoffCount}개소
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center justify-center shrink-0">
            <Activity className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-cyan-600" />
          </div>
        </div>

        {/* 3) 금일 반출 완료 */}
        <div className="rounded-2xl bg-white border border-emerald-500/35 px-4 sm:px-5 py-4 lg:px-6 lg:py-5 flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <span className="text-sm lg:text-base font-extrabold text-slate-500 block truncate">금일 반출 완료</span>
            <div className="mt-1.5 lg:mt-2 flex items-baseline gap-1.5 font-mono">
              <strong className="text-4xl lg:text-5xl font-black text-emerald-600 tracking-tight">{globalCounts.totalCompletedTrucks}</strong>
              <span className="text-base lg:text-lg font-bold text-emerald-700/80">대</span>
            </div>
            <span className="text-xs lg:text-sm font-bold text-emerald-600 mt-1.5 block">
              누적 {(globalCounts.totalCompletedTrucks * 15).toLocaleString()}㎥ · 달성률{" "}
              {Math.round((globalCounts.totalCompletedTrucks / Math.max(1, globalCounts.totalPlannedTrucks)) * 100)}%
            </span>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-emerald-600" />
          </div>
        </div>

        {/* 4) 실시간 이상 감지 */}
        <div
          className={`rounded-2xl px-4 sm:px-5 py-4 lg:px-6 lg:py-5 flex items-center justify-between gap-2 shadow-sm border transition-colors duration-500 ${
            globalCounts.totalAnomalyTrucks > 0
              ? "bg-rose-50 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.18)]"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="min-w-0">
            <span className="text-sm lg:text-base font-extrabold text-slate-600 block truncate">실시간 이상 감지</span>
            <div className="mt-1.5 lg:mt-2 flex items-baseline gap-1.5 font-mono">
              <strong
                className={`text-4xl lg:text-5xl font-black tracking-tight ${
                  globalCounts.totalAnomalyTrucks > 0 ? "text-rose-600 animate-pulse" : "text-slate-500"
                }`}
              >
                {globalCounts.totalAnomalyTrucks}
              </strong>
              <span className="text-base lg:text-lg font-bold text-slate-600">건</span>
            </div>
            <span className="text-xs lg:text-sm font-bold text-amber-700 mt-1.5 block">
              회차 {globalCounts.totalDiverts}건 · 검수지연 {globalCounts.totalDelays}건
            </span>
          </div>
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center shrink-0 border ${
              globalCounts.totalAnomalyTrucks > 0
                ? "bg-rose-100 border-rose-300 text-rose-600 animate-pulse"
                : "bg-slate-100 border-slate-200 text-slate-500"
            }`}
          >
            <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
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
          2. 메인 한 화면 그리드 (그래프 전용 2×2 또는 지도+그래프 관제형)
         ═══════════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 grid grid-cols-12 auto-rows-[300px] lg:auto-rows-fr lg:grid-rows-2 gap-3.5 p-3.5 overflow-y-auto lg:overflow-hidden min-h-0">
        {/* 지도 + 그래프 (관제형) 모드: 좌측 대형 실시간 현장·하차지·기사 관제 지도 (7칸 × 2행) */}
        {layoutMode === "MAP_AND_CHARTS" && (() => {
          const focusedSite =
            (activeSelectedSiteName !== "ALL"
              ? sitesTelemetry.find((s) => s.name === activeSelectedSiteName)
              : sitesTelemetry[0]) || sitesTelemetry[0];
          const rawSite = (registeredSiteList || []).find(
            (s: any) => (s.name || s.site_name) === focusedSite?.name
          );
          const baseLat = Number(rawSite?.latitude || rawSite?.lat || 37.5012);
          const baseLng = Number(rawSite?.longitude || rawSite?.lng || 127.0016);

          const realDropoffs = (registeredDropoffList || [])
            .filter((d: any) => d && (d.latitude || d.lat) && (d.longitude || d.lng))
            .map((d: any, idx: number) => ({
              id: d.id ?? `do-${idx}`,
              name: d.name || d.dropoff_name || `하차지 #${d.id ?? idx + 1}`,
              address: d.address || "",
              lat: Number(d.latitude || d.lat),
              lng: Number(d.longitude || d.lng),
            }));

          const mapDropoffs =
            realDropoffs.length > 0
              ? realDropoffs
              : emergencySimMode
              ? [
                  { id: "sim-d1", name: "구리 벌크 매립지", lat: baseLat + 0.024, lng: baseLng + 0.038 },
                  { id: "sim-d2", name: "서울 오류 하차지", lat: baseLat - 0.018, lng: baseLng + 0.031 },
                  { id: "sim-d3", name: "포천 사토 매립지", lat: baseLat + 0.011, lng: baseLng - 0.034 },
                ]
              : [];

          const realDrivers = (focusedSite ? [focusedSite] : sitesTelemetry)
            .flatMap((s) =>
              (s.siteEvents || [])
                .filter((ev: any) => typeof ev.lat === "number" && typeof ev.lng === "number")
                .map((ev: any, idx: number) => ({
                  id: `${s.id}-${ev.id || idx}`,
                  name: ev.driverName || `기사 ${idx + 1}`,
                  carNumber: ev.truckNo || "",
                  status: (ev.severity === "CRITICAL" ? "CRITICAL" : ev.severity === "WARNING" ? "WARNING" : "NORMAL") as "NORMAL" | "WARNING" | "CRITICAL",
                  statusLabel: ev.categoryLabel || "정상 운행",
                  progressPct: 0,
                  dropoffName: ev.dropoffName || "",
                  lat: ev.lat,
                  lng: ev.lng,
                }))
            );

          const liveDrivers =
            realDrivers.length > 0
              ? realDrivers
              : emergencySimMode && mapDropoffs.length > 0
              ? [
                  { name: "이길우", carNumber: "245나3835", status: "NORMAL" as const, statusLabel: "정상 운행", targetIdx: 0, phase: 0.2 },
                  { name: "김철수", carNumber: "81가4920", status: "NORMAL" as const, statusLabel: "정상 운행", targetIdx: 1, phase: 0.55 },
                  { name: "박영호", carNumber: "92다1104", status: "WARNING" as const, statusLabel: "검수 지연", targetIdx: 2, phase: 0.72 },
                  { name: "최민수", carNumber: "77라2019", status: "CRITICAL" as const, statusLabel: "이상 감지", targetIdx: 0, phase: 0.45 },
                ].map((sim, idx) => {
                  const target = mapDropoffs[sim.targetIdx % mapDropoffs.length];
                  const t = sim.status === "CRITICAL" ? sim.phase : ((sim.phase + (tick % 20) * 0.03) % 0.84) + 0.08;
                  const curveOffset = Math.sin(t * Math.PI) * (idx % 2 === 0 ? 0.005 : -0.005);
                  return {
                    id: `sim-drv-${idx}`,
                    name: sim.name,
                    carNumber: sim.carNumber,
                    status: sim.status,
                    statusLabel: sim.statusLabel,
                    progressPct: Math.round(t * 100),
                    dropoffName: target.name,
                    lat: baseLat + (target.lat - baseLat) * t + curveOffset,
                    lng: baseLng + (target.lng - baseLng) * t - curveOffset * 0.7,
                  };
                })
              : [];

          return (
            <div style={{ order: -1 }} className="col-span-12 lg:col-span-7 lg:row-span-2 min-h-[340px] lg:min-h-0">
              <SiteLiveControlMap
                siteName={focusedSite?.name || "대표 현장"}
                siteAddress={rawSite?.address || ""}
                siteLat={baseLat}
                siteLng={baseLng}
                dropoffs={mapDropoffs}
                drivers={liveDrivers}
                tick={tick}
              />
            </div>
          );
        })()}
        {/* ─────────────────────────────────────────────────────────────────────────
            [1번 카드 — 누적 막대 그래프 (Stacked Bar)]
            목표 대수(100%) 대비 완료 · 운행중 · 회차/지연 · 미배차를 하나의 막대기로 표현
           ───────────────────────────────────────────────────────────────────────── */}
        <div style={{ order: activeVisibleCharts.indexOf("stacked_bar") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("stacked_bar") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("hourly_bar") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("hourly_bar") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("soil_donut") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("soil_donut") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("gauges") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("gauges") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("multi_line") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("multi_line") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("scatter_radar") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("scatter_radar") ? "flex" : "hidden"} flex-col justify-between overflow-hidden relative min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("dropoff_hbar") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("dropoff_hbar") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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
        <div style={{ order: activeVisibleCharts.indexOf("congestion_heatmap") }} className={`col-span-12 ${layoutMode === "MAP_AND_CHARTS" ? "lg:col-span-5" : "lg:col-span-6"} row-span-1 rounded-2xl bg-white shadow-xs border border-slate-200 p-4 ${activeVisibleCharts.includes("congestion_heatmap") ? "flex" : "hidden"} flex-col justify-between overflow-hidden min-h-0`}>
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

      </div>

      {/* ═══════════════════════════════════════════════════════════════════════════
          3-0. 그래프 표시 설정 모달 (한 화면 2×2 최대 4개 선택 + 미니 미리보기 + 순서 변경)
         ═══════════════════════════════════════════════════════════════════════════ */}
      {isWidgetSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setIsWidgetSettingsOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-cyan-600" />
                <h3 className="text-sm font-black text-slate-900">대시보드 화면 배치 설정</h3>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                  activeVisibleCharts.length === maxAllowedCharts
                    ? "bg-cyan-100 text-cyan-800"
                    : "bg-amber-100 text-amber-800"
                }`}>
                  {activeVisibleCharts.length} / {maxAllowedCharts}개 선택
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsWidgetSettingsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              {/* 0) 화면 배치 방식 선택 (그래프 전용 vs 지도 + 그래프) */}
              <div className="space-y-2">
                <span className="text-xs font-black text-slate-800 block">화면 배치 방식</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleChangeLayoutMode("CHARTS_ONLY")}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      layoutMode === "CHARTS_ONLY"
                        ? "bg-cyan-50 border-cyan-500 ring-1 ring-cyan-400 text-slate-900"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-cyan-100/80 text-cyan-700 shrink-0">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black">그래프 전용 (2×2)</div>
                      <div className="text-[10px] font-semibold text-slate-500">한 화면에 그래프 최대 4개</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChangeLayoutMode("MAP_AND_CHARTS")}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      layoutMode === "MAP_AND_CHARTS"
                        ? "bg-emerald-50 border-emerald-500 ring-1 ring-emerald-400 text-slate-900"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-emerald-100/80 text-emerald-700 shrink-0">
                      <MapIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black">지도 + 그래프 (관제형)</div>
                      <div className="text-[10px] font-semibold text-slate-500">좌측 대형 지도 + 우측 그래프 2개</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 1) 현재 배치 순서 (슬롯 + 위/아래 순서 이동) */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">
                    현재 화면 배치 순서 (최대 {maxAllowedCharts}개)
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">↑ / ↓ 버튼으로 위치 변경</span>
                </div>
                {activeVisibleCharts.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400 font-bold">
                    아래 목록에서 표시할 그래프를 최대 {maxAllowedCharts}개까지 선택해 주세요.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeVisibleCharts.map((id, idx) => {
                      const widget = CHART_WIDGETS.find((w) => w.id === id);
                      if (!widget) return null;
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-cyan-50/80 border border-cyan-300"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 rounded-md bg-cyan-600 text-white text-[10px] font-black whitespace-nowrap shrink-0">
                              {activeSlotLabels[idx] || `${idx + 1}번`}
                            </span>
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {widget.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveChartWidget(id, -1)}
                              className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                              title="앞으로 이동"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeVisibleCharts.length - 1}
                              onClick={() => handleMoveChartWidget(id, 1)}
                              className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                              title="뒤로 이동"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleChartWidget(id)}
                              className="p-1 rounded-md bg-white border border-rose-200 text-rose-500 hover:bg-rose-50"
                              title="제외"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2) 전체 8종 그래프 모양 미리보기 선택 */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">전체 그래프 선택 (최대 {maxAllowedCharts}개)</span>
                  {activeVisibleCharts.length >= maxAllowedCharts && (
                    <span className="text-[11px] font-bold text-amber-600">
                      다른 그래프를 넣으려면 기존 항목을 먼저 해제하세요
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CHART_WIDGETS.map((widget) => {
                    const slotIdx = activeVisibleCharts.indexOf(widget.id);
                    const isOn = slotIdx !== -1;
                    const isMaxed = !isOn && activeVisibleCharts.length >= maxAllowedCharts;
                    return (
                      <button
                        key={widget.id}
                        type="button"
                        disabled={isMaxed}
                        onClick={() => handleToggleChartWidget(widget.id)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                          isOn
                            ? "bg-cyan-50/70 border-cyan-400 ring-1 ring-cyan-300"
                            : isMaxed
                            ? "bg-slate-50 border-slate-200 opacity-45 cursor-not-allowed"
                            : "bg-white border-slate-200 hover:border-cyan-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-1 shrink-0">
                          {renderChartThumbnail(widget.id)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-slate-900 truncate">{widget.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-bold text-slate-500">{widget.typeLabel}</span>
                            {isOn && (
                              <span className="px-1.5 py-0.2 rounded bg-cyan-600 text-white text-[9.5px] font-black">
                                {activeSlotLabels[slotIdx]}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetChartWidgets}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              >
                기본 {maxAllowedCharts}개 복원
              </button>
              <button
                type="button"
                onClick={() => setIsWidgetSettingsOpen(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-black bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                적용 완료
              </button>
            </div>
          </div>
        </div>
      )}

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
    </>
  );
}
