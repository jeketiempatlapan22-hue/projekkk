import { useEffect, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import { releaseToken } from "@workspace/api-client-react";

export function useDeviceSession() {
  const deviceId = useMemo(() => {
    let id = localStorage.getItem("realtime48_deviceId");
    if (!id) {
      id = uuidv4();
      localStorage.setItem("realtime48_deviceId", id);
    }
    return id;
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      const activeToken = sessionStorage.getItem("realtime48_activeToken");
      if (activeToken) {
        const body = JSON.stringify({ tokenCode: activeToken, deviceId });
        const blob = new Blob([body], { type: "application/json" });
        if (navigator.sendBeacon) {
          navigator.sendBeacon("/api/access/release", blob);
        } else {
          releaseToken({ tokenCode: activeToken, deviceId }).catch(() => {});
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [deviceId]);

  return deviceId;
}
