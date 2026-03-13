import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetChatMessagesQueryKey } from "@workspace/api-client-react";

export function useChatWebsocket() {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Determine WS URL based on current host
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const connect = () => {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onmessage = () => {
        // Any message from websocket triggers a refetch of chat state to keep it simple and robust
        queryClient.invalidateQueries({ queryKey: getGetChatMessagesQueryKey() });
      };

      wsRef.current.onclose = () => {
        // Attempt to reconnect after a delay
        setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [queryClient]);
}
