import { useQuery } from "@tanstack/react-query";
import { fetchStock } from "../api/stockApi";

export function useStockQuery(params) {
  return useQuery({
    queryKey: ["stock", params],
    queryFn: () => fetchStock(params),
    keepPreviousData: true,
  });
}