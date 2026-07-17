import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { fetchProducts, createProduct } from "../api/productApi";

export function useProductsQuery(params) {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => fetchProducts(params),
    keepPreviousData: true, // avoids a flash of "loading" when just changing page/filter
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      // Invalidates any cached ["products", ...] query so the list refetches with the new item
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product created");
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create product");
    },
  });
}                  