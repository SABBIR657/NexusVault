import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { socket } from "../lib/socket";

// Connects once, listens for live stock changes, and invalidates the
// cached "stock" query so every open tab/page reflects the change without a manual refresh.
export default function useStockSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    socket.connect();

    const handleStockUpdate = (payload) => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      const verb = payload.type === "stock_in" ? "added to" : payload.type === "stock_out" ? "removed from" : "transferred in";
      toast(`Stock ${verb} warehouse (qty: ${payload.quantity})`, { icon: "📦" });
    };

    socket.on("stockUpdated", handleStockUpdate);

    return () => {
      socket.off("stockUpdated", handleStockUpdate);
      socket.disconnect();
    };
  }, [queryClient]);
}