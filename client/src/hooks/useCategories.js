import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "../api/categoryApi";

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000, // categories barely change — cache for 5 minutes
  });
}