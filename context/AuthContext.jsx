"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { DEMO_USERS } from "@/lib/mockData";

// MOCK authentication: data lives in the browser (localStorage).
// Passwords are stored as plain text ONLY because this is a fake login for the
// frontend phase. The real backend must hash passwords.

const AuthContext = createContext(null);
const USERS_KEY = "avash_users";
const SESSION_KEY = "avash_session";

// Demo users always exist. Saved users (people who registered) are added after them.
function readUsers() {
  let saved = [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {}
  const extra = saved.filter((u) => !DEMO_USERS.some((d) => d.phone === u.phone));
  return [...DEMO_USERS, ...extra];
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {}
}

function withoutPassword(u) {
  const safe = { ...u };
  delete safe.password;
  return safe;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we have checked localStorage

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) setUser(JSON.parse(saved));
    } catch {}
    setLoading(false);
  }, []);

  function login(phone, password) {
    const found = readUsers().find((u) => u.phone === phone && u.password === password);
    if (!found) return { ok: false, error: "Wrong phone number or password" };
    const safe = withoutPassword(found);
    setUser(safe);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
    } catch {}
    return { ok: true, user: safe };
  }

  function register(data) {
    const users = readUsers();
    if (users.some((u) => u.phone === data.phone)) {
      return { ok: false, error: "This phone number is already registered" };
    }
    // Public registration always creates a STUDENT account
    saveUsers([...users, { id: Date.now(), role: "student", ...data }]);
    return login(data.phone, data.password);
  }

  function logout() {
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Usage: const { user, login, logout } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}