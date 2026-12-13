import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loginUser, registerUser } from '../api/auth';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/client';
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../api/types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Safely reads persisted auth state from localStorage on initial page load.
 * Clears corrupted entries instead of crashing the app.
 */
function loadStoredAuth(): { token: string | null; user: AuthUser | null } {
  const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);
  const savedUser = localStorage.getItem(AUTH_USER_KEY);

  if (!savedToken || !savedUser) {
    return { token: null, user: null };
  }

  try {
    const parsedUser = JSON.parse(savedUser) as AuthUser;
    if (!parsedUser?.id || !parsedUser?.email || !parsedUser?.role) {
      throw new Error('Incomplete user data');
    }
    return { token: savedToken, user: parsedUser };
  } catch {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    return { token: null, user: null };
  }
}

/**
 * Holds authentication state (user, JWT token, role) and exposes login/register/logout actions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<{
    token: string | null;
    user: AuthUser | null;
  }>(() => loadStoredAuth());

  const persistAuth = useCallback((response: AuthResponse) => {
    localStorage.setItem(AUTH_TOKEN_KEY, response.accessToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(response.user));
    setAuth({ token: response.accessToken, user: response.user });
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await loginUser(payload);
      persistAuth(response);
    },
    [persistAuth],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await registerUser(payload);
      persistAuth(response);
    },
    [persistAuth],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setAuth({ token: null, user: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth.user,
      token: auth.token,
      isAuthenticated: Boolean(auth.token && auth.user),
      isAdmin: auth.user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [auth, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access auth state and actions inside components wrapped by AuthProvider.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
