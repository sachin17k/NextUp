import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { api, ApiError, tokenStorage } from "../api/client";
import type { User } from "../types";

interface LoginResult {
  user: User;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.getAccess()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.get<User>("/auth/me/");
      setUser(me);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        tokenStorage.clear();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (username: string, password: string): Promise<LoginResult> => {
    const res = await api.post<{ access: string; refresh: string; user: User }>(
      "/auth/login/",
      { username, password },
      false
    );
    tokenStorage.setTokens(res.access, res.refresh);
    setUser(res.user);
    return { user: res.user };
  };

  const logout = async () => {
    const refresh = tokenStorage.getRefresh();
    try {
      if (tokenStorage.getAccess()) {
        await api.post("/auth/logout/", { refresh });
      }
    } catch {
      // ignore logout network errors
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
