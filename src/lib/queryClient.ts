import { QueryClient } from "@tanstack/react-query"
import { ApiError } from "@/lib/fetchApi"

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422])

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          (NON_RETRYABLE_STATUSES.has(error.status) || error.status === 0)
        ) {
          return false
        }
        return failureCount < 1
      },
    },
    mutations: {
      retry: false,
    },
  },
})
