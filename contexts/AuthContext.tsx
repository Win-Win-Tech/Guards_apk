import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { getAuthData, setAuthData, clearAuthData, AuthData, setSessionItem } from '../utils/session';
import httpClient, { registerLogoutCallback, setCachedToken } from '../api/httpClient';

export interface AuthContextType {
  auth: AuthData | null;
  login: (data: AuthData) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
  role?: string;
  name?: string;
  email?: string;
  userId?: string | number;
  locationId?: string | number;
  location?: string;
  isSuperAdmin?: boolean;
  isAdmin?: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }): React.ReactElement => {
  const [auth, setAuth] = useState<AuthData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const authData = await getAuthData();
        setAuth(authData);

        // Ensure legacy/session-compatible individual keys exist for components that read them
        if (authData) {
          try {
            const uid = authData.user_id ?? authData.userId ?? authData.id ?? authData.user?.id ?? authData.user?.user_id;
            if (uid) await setSessionItem('userId', String(uid));
            if (authData.role) await setSessionItem('role', String(authData.role));
            const tokenVal = authData.token ?? authData.access ?? null;
            if (tokenVal) await setSessionItem('token', String(tokenVal));
          } catch (e) {
            console.warn('AuthContext: failed to persist individual session items from auth blob', e);
          }
        }
      } catch (error) {
        console.error('Error loading auth data:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (data: AuthData) => {
    try {
      console.log('AuthContext.login called with:', data);

      // Normalize token/access into consistent fields to avoid missing-token issues
      const normalizedToken = (data?.token ?? data?.access ?? null) as string | null;
      const normalized: AuthData = {
        ...data,
        token: normalizedToken ?? null,
        access: normalizedToken ?? null,
      };

      // Persist normalized object
      await setAuthData(normalized);

      // Persist individual items for compatibility
      const uid = normalized.user_id || normalized.userId || normalized.id || normalized.user?.id || normalized.user?.user_id;
      if (uid) await setSessionItem('userId', String(uid));
      if (normalized.role) await setSessionItem('role', normalized.role);
      if (normalized.token) await setSessionItem('token', normalized.token);

      // verify persistence immediately for debugging
      try {
        const stored = await getAuthData();
        console.log('AuthContext: stored auth after setAuthData:', stored);
      } catch (readErr) {
        console.warn('AuthContext: failed to read back stored auth after setAuthData', readErr);
      }

      // update in-memory state with normalized object
      setAuth(normalized);

      // Set cached token for httpClient interceptor (synchronous, immediate effect)
      if (normalizedToken) {
        setCachedToken(normalizedToken);
      }
    } catch (e) {
      console.error('AuthContext: setAuthData failed', e);
    }
  };

  const logout = async () => {
    await clearAuthData();
    setAuth(null);
    setCachedToken(null); // Clear cached token on logout
  };

  // Keep http client token cache in sync with auth
  useEffect(() => {
    const tokenVal = (auth?.token ?? auth?.access) as string | undefined | null;
    if (tokenVal) {
      setCachedToken(tokenVal);
    } else {
      setCachedToken(null);
    }
  }, [auth]);

  // Register logout callback with httpClient to handle 401s
  useEffect(() => {
    registerLogoutCallback(() => {
      setAuth(null);
    });
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      auth,
      login,
      logout,
      isAuthenticated: Boolean(auth?.token ?? auth?.access),
      loading,
      role: auth?.role,
      name: auth?.name,
      email: auth?.email,
      userId: auth?.user_id ?? auth?.userId ?? auth?.id ?? auth?.user?.id ?? auth?.user?.user_id,
      locationId: auth?.location_id ?? auth?.location,
      location: auth?.location,
      isSuperAdmin: Boolean(auth?.is_superuser || auth?.isSuperAdmin || (auth?.role && String(auth.role).toLowerCase() === 'superadmin')),
      isAdmin: Boolean(
        auth?.is_superuser ||
        auth?.isSuperAdmin ||
        (auth?.role && String(auth.role).toLowerCase() === 'superadmin') ||
        (auth?.role && String(auth.role).toLowerCase() === 'admin')
      ),
    }),
    [auth, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};
