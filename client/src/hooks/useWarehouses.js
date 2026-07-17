import { useQuery } from "@tanstack/react-query";
import { fetchWarehouses } from "../api/warehouseApi";

export function useWarehousesQuery() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: fetchWarehouses,
    staleTime: 5 * 60 * 1000,
  });
}