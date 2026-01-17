import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const useSocket = (onOrderUpdated: (order: any) => void, onShipmentUpdated: (payload: any) => void) => {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on("order.updated", onOrderUpdated);
    socketRef.current.on("shipment.updated", onShipmentUpdated);

    return () => {
      socketRef.current?.disconnect();
    };
  }, [onOrderUpdated, onShipmentUpdated]);

  return socketRef.current;
};
