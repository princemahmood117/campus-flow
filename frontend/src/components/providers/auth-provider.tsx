"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { refreshAccessToken } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { useAuthStore } from "@/store/auth-store";

// Restores the session on page load using the httpOnly refresh cookie
export function AuthProvider({ children }: { children: ReactNode }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      const token = await refreshAccessToken();
      if (!token) {
        useAuthStore.getState().clear();
        return;
      }
      try {
        const { data } = await authApi.me();
        useAuthStore.getState().setSession(data, token);
      } catch {
        useAuthStore.getState().clear();
      }
    })();
  }, []);

  return <>{children}</>;
}