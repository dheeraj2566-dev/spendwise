import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem("spendwiseToken");
    if (!token) {
      setLoading(false);
      return;
    }
    authApi.current()
      .then(({ data }) => setUser(data.data))
      .catch(() => {
        window.localStorage.removeItem("spendwiseToken");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(async (method, credentials) => {
    const { data } = await method(credentials);
    window.localStorage.setItem("spendwiseToken", data.data.token);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const login = useCallback((credentials) => authenticate(authApi.login, credentials), [authenticate]);
  const register = useCallback((credentials) => authenticate(authApi.register, credentials), [authenticate]);
  const logout = useCallback(() => {
    window.localStorage.removeItem("spendwiseToken");
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
