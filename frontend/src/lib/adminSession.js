"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { apiRequest } from "./api";

// The admin token lives in sessionStorage: closing the tab logs the admin out.

const TOKEN_KEY = "arenabuzz-admin-token";
const listeners = new Set();

const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function saveToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
  notify();
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
  notify();
}

// undefined while the page is still loading, null when logged out.
export function useAdminToken() {
  return useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(TOKEN_KEY),
    () => undefined,
  );
}

// Sends admin requests with the token. Goes to the login page when logged out.
export function useAdminApi() {
  const token = useAdminToken();
  const router = useRouter();

  useEffect(() => {
    if (token === null) router.replace("/admin/login");
  }, [token, router]);

  const request = useCallback(
    async (path, options = {}) => {
      try {
        return await apiRequest(path, { ...options, token });
      } catch (error) {
        if (error.status === 401) clearToken();
        throw error;
      }
    },
    [token],
  );

  return { token, request };
}
