"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { api, getTokens, setTokens, clearTokens, LOGOUT_EVENT } from "@/lib/api";

// Real authentication against the Django backend.
// The login and register pages call login() / register(); every other page reads `user`.
// After login the tokens are kept in localStorage, so a page reload keeps you logged in.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If there is a saved token we must ask the server who we are, so start in "loading"
  const [loading, setLoading] = useState(() => typeof window !== "undefined" && Boolean(getTokens()));

  useEffect(() => {
    if (!getTokens()) return;
    api
      .get("/auth/me/")
      .then(setUser)
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, []);

  // lib/api.js fires this when the session has fully expired
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  async function login(phone, password) {
    try {
      const data = await api.post("/auth/login/", { phone, password }, { auth: false });
      setTokens({ access: data.access, refresh: data.refresh });
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  // data = { name, phone, password, batch }  (public sign-up always creates a student)
  async function register(data) {
    try {
      const res = await api.post("/auth/register/", data, { auth: false });
      setTokens({ access: res.access, refresh: res.refresh });
      setUser(res.user);
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err.message, fields: err.fields };
    }
  }

  function logout() {
    clearTokens();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

// Usage: const { user, login, logout } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
