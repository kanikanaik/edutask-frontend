import { useAuth } from "@/app/context/AuthContext";
import { useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface ApiOptions extends RequestInit {
  skipAuth?: boolean;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export function useApi() {
  const { getIdToken } = useAuth();

  const fetchApi = useCallback(
    async <T = unknown>(
      endpoint: string,
      options: ApiOptions = {}
    ): Promise<ApiResponse<T>> => {
      const { skipAuth = false, headers = {}, ...rest } = options;

      try {
        const requestHeaders: Record<string, string> = {
          "Content-Type": "application/json",
          ...(headers as Record<string, string>),
        };

        // Add authorization header if not skipped
        if (!skipAuth) {
          const token = await getIdToken();
          if (token) {
            requestHeaders["Authorization"] = `Bearer ${token}`;
          }
        }

        const response = await fetch(`${API_URL}${endpoint}`, {
          headers: requestHeaders,
          ...rest,
        });

        const data = await response.json();
        
        // Log non-success responses for debugging
        if (!data.success) {
          console.error(`API request failed: ${endpoint}`, data);
        }
        
        return data as ApiResponse<T>;
      } catch (error) {
        console.error("API Error:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "An error occurred",
        };
      }
    },
    [getIdToken]
  );

  // Convenience methods
  const get = useCallback(
    <T = unknown>(endpoint: string, options?: ApiOptions) =>
      fetchApi<T>(endpoint, { method: "GET", ...options }),
    [fetchApi]
  );

  const post = useCallback(
    <T = unknown>(endpoint: string, body?: unknown, options?: ApiOptions) =>
      fetchApi<T>(endpoint, {
        method: "POST",
        body: body ? JSON.stringify(body) : undefined,
        ...options,
      }),
    [fetchApi]
  );

  const put = useCallback(
    <T = unknown>(endpoint: string, body?: unknown, options?: ApiOptions) =>
      fetchApi<T>(endpoint, {
        method: "PUT",
        body: body ? JSON.stringify(body) : undefined,
        ...options,
      }),
    [fetchApi]
  );

  const del = useCallback(
    <T = unknown>(endpoint: string, options?: ApiOptions) =>
      fetchApi<T>(endpoint, { method: "DELETE", ...options }),
    [fetchApi]
  );

  return { fetchApi, get, post, put, del };
}

export default useApi;
