import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, authStorage, ApiError, setSessionEndedHandler } from "./api";

interface AuthUser {
  email: string;
  displayName?: string;
  roles: string[];
}

interface LoginResponse {
  token: string;
  expiresAt: string;
  email: string;
  displayName?: string;
  roles: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /** The API did not answer, so we do not know yet whether the saved session is still good. */
  isUnreachable: boolean;
  retry: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnreachable, setIsUnreachable] = useState(false);

  const restoreSession = useCallback(() => {
    const token = authStorage.getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsUnreachable(false);
    api
      .get<AuthUser>("/api/auth/me", true)
      .then((data) => setUser({ email: data.email, displayName: data.displayName, roles: data.roles }))
      // An ended session (401) is handled in api.ts. Anything else may pass, so keep the session.
      .catch((error) => setIsUnreachable(!(error instanceof ApiError && error.status === 401)))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setSessionEndedHandler(() => setUser(null));
    restoreSession();
    return () => setSessionEndedHandler(null);
  }, [restoreSession]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post<LoginResponse>("/api/auth/login", { email, password });
    authStorage.setToken(response.token);
    setUser({ email: response.email, displayName: response.displayName, roles: response.roles });
  }, []);

  const logout = useCallback(() => {
    authStorage.clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isUnreachable, retry: restoreSession, login, logout }),
    [user, isLoading, isUnreachable, restoreSession, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

export { ApiError };
