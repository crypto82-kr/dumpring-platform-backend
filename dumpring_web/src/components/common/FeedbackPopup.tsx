"use client";

import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface FeedbackMessage {
  type: "success" | "error" | "info";
  text: string;
}

interface FeedbackPopupProps {
  feedback: FeedbackMessage | null;
  onClose: () => void;
}

/**
 * 모바일/웹 공용 중앙 팝업 알림 (상단 영역을 밀어내지 않고 오버레이 팝업으로 표시)
 */
export function FeedbackPopup({ feedback, onClose }: FeedbackPopupProps) {
  useEffect(() => {
    if (!feedback) return;
    if (feedback.type === "success" || feedback.type === "info") {
      const timer = window.setTimeout(onClose, 2600);
      return () => window.clearTimeout(timer);
    }
  }, [feedback, onClose]);

  if (!feedback) return null;

  const isSuccess = feedback.type === "success";
  const isError = feedback.type === "error";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 backdrop-blur-xs p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-[16px] bg-white dark:bg-gray-900 border border-[#E4E7EC] dark:border-gray-700 p-5 space-y-4 shadow-xl animate-fadeIn text-center"
      >
        <div className="flex justify-end -mt-1 -mr-1">
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#98A2B3] hover:text-[#101828]"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5 -mt-3">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              isSuccess
                ? "bg-[#12B76A]/10 text-[#12B76A]"
                : isError
                ? "bg-[#F04438]/10 text-[#F04438]"
                : "bg-[#465FFF]/10 text-[#465FFF]"
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : isError ? (
              <AlertCircle className="w-6 h-6" />
            ) : (
              <Info className="w-6 h-6" />
            )}
          </div>
          <p className="text-[14px] font-bold text-[#101828] dark:text-white leading-snug break-keep">
            {feedback.text}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full dr-btn-primary py-2.5 text-[13px]"
        >
          확인
        </button>
      </div>
    </div>
  );
}
