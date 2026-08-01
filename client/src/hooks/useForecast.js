import { useQuery } from "@tanstack/react-query";
import { fetchForecast } from "../api/forecastApi";

export function useForecastQuery(productId, horizon = 7) {
  return useQuery({
    queryKey: ["forecast", productId, horizon],
    queryFn: () => fetchForecast(productId, horizon),
    enabled: !!productId, // don't fire until a product is actually selected
    staleTime: 5 * 60 * 1000,
  });
}