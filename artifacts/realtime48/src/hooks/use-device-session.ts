import { useEffect, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import { releaseToken } from "@workspace/api-client-react";

export function useDeviceSession() {
  // Generate and persist a unique device ID
  const deviceId = useMemo(() => {
    let id = localStorage.getItem("realtime48_deviceId");
    if (!id) {
      id = uuidv4();
      localStorage.setItem("realtime48_deviceId", id);
    }
    return id;
  }, []);

  // Handle browser close / tab close to release token
  useEffect(() => {
    const handleBeforeUnload = () => {
      const activeToken = sessionStorage.getItem("realtime48_activeToken");
      if (activeToken) {
        // Use sendBeacon for reliable delivery during unload if available
        const payload = JSON.stringify({ tokenCode: activeToken, deviceId });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/access/release', payload);
        } else {
          // Fallback
          releaseToken({ tokenCode: activeToken, deviceId }).catch(() => {});
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [deviceId]);

  return deviceId;
}
