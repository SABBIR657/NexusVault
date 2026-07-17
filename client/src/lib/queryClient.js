import { QueryClient } from "@tanstack/react-query";

// Centralized config: failed requests retry once, and data is considered
// "fresh" for 30s so switching between pages doesn't re-fetch unnecessarily.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});