import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setUnauthorizedHandler } from '../services/api';
import { DEMO_USERS } from '../services/mockData';

const AuthContext = createContext(null);

const DEMO_SESSION_KEY = 'campushire_day2_demo_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear client state even if backend is offline or session already expired
    } finally {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((error) => {
      const requestUrl = error?.config?.url || '';
      // Do not clear an active demo session on initial /auth/me probe or failed login attempts
      if (requestUrl.includes('/auth/me') || requestUrl.includes('/auth/login')) {
        return;
      }
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function hydrateSession() {
      try {
        try {
          const { data } = await api.get('/auth/me', { timeout: 3000 });
          if (isMounted && data?.user) {
            sessionStorage.removeItem(DEMO_SESSION_KEY);
            setUser(data.user);
            return;
          }
        } catch {
          // Not authenticated via httpOnly cookie; fall back only if explicit demo role was chosen
        }

        const savedDemo = sessionStorage.getItem(DEMO_SESSION_KEY);
        if (savedDemo && isMounted) {
          const parsed = JSON.parse(savedDemo);
          if (parsed && parsed.role) {
            setUser(parsed);
          }
        }
      } catch {
        sessionStorage.removeItem(DEMO_SESSION_KEY);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const loginAsDemoRole = useCallback((role) => {
    if (role !== 'student' && role !== 'admin') {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
      return null;
    }

    const demoUser = { ...DEMO_USERS[role] };
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    return demoUser;
  }, []);

  const loginWithForm = useCallback(async ({ email, password }) => {
    const { data } = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });

    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setUser(data.user);
    return data.user;
  }, []);

  const registerWithForm = useCallback(async ({ name, email, password }) => {
    const { data } = await api.post('/auth/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setUser(data.user);
    return data.user;
  }, []);

  const value = {
    user,
    loading,
    loginAsDemoRole,
    loginWithForm,
    registerWithForm,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
