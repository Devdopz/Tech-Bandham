import type { AuthResponse, AuthUser } from "@/types";

const TOKEN_STORAGE_KEY = "techbandham.token";
const USER_STORAGE_KEY = "techbandham.user";

const isBrowser = () => typeof window !== "undefined";

export const getStoredToken = () => {
  if (!isBrowser()) {
    return null;
  }

  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
};

export const getStoredUser = (): AuthUser | null => {
  if (!isBrowser()) {
    return null;
  }

  const value = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as AuthUser;
  } catch {
    return null;
  }
};

export const setAuthSession = (response: AuthResponse) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
};

export const clearAuthSession = () => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
};
