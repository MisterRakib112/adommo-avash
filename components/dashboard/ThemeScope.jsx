"use client";
import { createContext, useContext, useSyncExternalStore } from "react";

// Dark/light choice for a dashboard. The wrapper div carries data-theme, so every token inside follows it.
// The choice lives in localStorage; the inline script applies it on a full page load before the first paint.
const KEY = "dashboard-theme";
const listeners = new Set();
const ThemeContext = createContext(null);

function subscribe(listener) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // another tab switched
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function save(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  listeners.forEach((l) => l());
}

// null inside a dashboard without a theme switch
export function useTheme() {
  return useContext(ThemeContext);
}

export default function ThemeScope({ fallback, children, ...rest }) {
  const stored = useSyncExternalStore(subscribe, read, () => null);
  const theme = stored === "dark" || stored === "light" ? stored : fallback;
  const toggle = () => save(theme === "dark" ? "light" : "dark");

  return (
    <ThemeContext value={{ theme, toggle }}>
      {/* suppressHydrationWarning: the script may have changed data-theme before React hydrates */}
      <div data-theme={theme} suppressHydrationWarning {...rest}>
        <script
          // text/plain on the client: React warns about creating script tags, and it only has to run once, from the HTML
          type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("${KEY}");if(t==="dark"||t==="light")document.currentScript.parentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        {children}
      </div>
    </ThemeContext>
  );
}
