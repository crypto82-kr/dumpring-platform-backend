// Flutter WebView <-> Next.js (dumpring_web) JavaScript Bridge Utility

export interface NativeBridgeResponse<T = any> {
  requestId?: string;
  action: string;
  ok: boolean;
  data?: T;
  error?: string;
}

declare global {
  interface Window {
    DumpringBridge?: {
      postMessage: (message: string) => void;
    };
    onDumpringNativeCallback?: (payload: NativeBridgeResponse) => void;
  }
}

type PendingResolver = {
  resolve: (value: NativeBridgeResponse) => void;
  reject: (reason?: any) => void;
};

const pendingRequests = new Map<string, PendingResolver>();

if (typeof window !== "undefined") {
  window.onDumpringNativeCallback = (payload: NativeBridgeResponse) => {
    if (payload?.requestId && pendingRequests.has(payload.requestId)) {
      const resolver = pendingRequests.get(payload.requestId)!;
      pendingRequests.delete(payload.requestId);
      resolver.resolve(payload);
    }
    window.dispatchEvent(new CustomEvent("dumpring:native-callback", { detail: payload }));
  };
}

/**
 * 현재 페이지가 Flutter 네이티브 WebView 껍데기 앱 안에서 실행 중인지 판별합니다.
 */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  if (window.DumpringBridge) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("app") === "1") {
      sessionStorage.setItem("dumpring_native_app", "1");
      return true;
    }
    return sessionStorage.getItem("dumpring_native_app") === "1";
  } catch {
    return false;
  }
}

/**
 * Flutter 네이티브 브리지로 액션 요청을 전송합니다.
 * 브리지가 없는 일반 브라우저에서는 { ok: false }를 반환합니다.
 */
export function callNativeBridge<T = any>(
  action: string,
  payload: Record<string, any> = {},
  timeoutMs = 120000
): Promise<NativeBridgeResponse<T>> {
  if (typeof window === "undefined" || !window.DumpringBridge) {
    return Promise.resolve({
      action,
      ok: false,
      error: "네이티브 앱 환경이 아닙니다.",
    });
  }

  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (pendingRequests.has(requestId)) {
        pendingRequests.delete(requestId);
        resolve({ requestId, action, ok: false, error: "네이티브 응답 시간 초과" });
      }
    }, timeoutMs);

    pendingRequests.set(requestId, {
      resolve: (res) => {
        window.clearTimeout(timer);
        resolve(res);
      },
      reject: (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    });

    try {
      window.DumpringBridge!.postMessage(
        JSON.stringify({
          requestId,
          action,
          payload,
        })
      );
    } catch (e: any) {
      window.clearTimeout(timer);
      pendingRequests.delete(requestId);
      resolve({
        requestId,
        action,
        ok: false,
        error: e?.message || "브리지 호출 실패",
      });
    }
  });
}

export function syncAuthToNative(token: string, userData: any) {
  if (!isNativeApp()) return;
  void callNativeBridge("SYNC_AUTH", { token, user: userData }, 5000);
}

export function logoutNative() {
  if (!isNativeApp()) return;
  void callNativeBridge("LOGOUT", {}, 5000);
}
