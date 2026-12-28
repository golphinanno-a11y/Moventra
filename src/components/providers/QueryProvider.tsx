"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
            retry: (count, error) => {
              const err = error as Error & { status?: number; skipQueryRetry?: boolean };
              if (err.skipQueryRetry) return false;
              const status = err.status;
              return count < 3 && (status === undefined || status === 429 || status >= 500);
            },
            retryDelay: (attempt) =>
              Math.min(1000 * 2 ** attempt + Math.random() * 500, 10_000),
          },
        },
      })
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
