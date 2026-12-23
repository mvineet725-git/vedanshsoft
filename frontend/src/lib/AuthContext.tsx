import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, authStorage, ApiError, endSession, setSessionEndedHandler } from "./api";

interface AuthUser {
  email: string;
  displayName?: string;
  roles: string[];
  /** An administrator chose the password, so the user must choose their own first. */
  mustChangePassword: boolean;
}

/** What the API answers after a sign-in and after a change of the password. */
export interface Session extends AuthUser {
  token: string;
  expiresAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /** The API did not answer, so we do not know yet whether the saved session is still good. */
  isUnreachable: boolean;
  retry: () => void;
  login: (email: string, password: string) => Promise<void>;
  startSession: (session: Session) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const toUser = ({ email, displayName, roles, mustChangePassword }: AuthUser): AuthUser => ({ email, displayName, roles, mustChangePassword });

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
      .then((data) => setUser(toUser(data)))
      // An ended session (401) is handled in api.ts. Anything else may pass, so keep the session.
      .catch((error) => setIsUnreachable(!(error instanceof ApiError && error.status === 401)))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setSessionEndedHandler(() => setUser(null));
    restoreSession();
    return () => setSessionEndedHandler(null);
  }, [restoreSession]);

  const startSession = useCallback((session: Session) => {
    authStorage.setToken(session.token);
    setUser(toUser(session));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => startSession(await api.post<Session>("/api/auth/login", { email, password })),
    [startSession]
  );

  const logout = useCallback(() => {
    endSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isUnreachable, retry: restoreSession, login, startSession, logout }),
    [user, isLoading, isUnreachable, restoreSession, login, startSession, logout]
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
