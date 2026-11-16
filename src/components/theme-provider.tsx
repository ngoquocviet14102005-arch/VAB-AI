"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition
} from "react";
export { getThemeInlineScript } from "./theme-script";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function isValidTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribeSystemTheme(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  if (mql.addEventListener) {
    mql.addEventListener("change", callback);
    return () => mql.removeEventListener("change", callback);
  }
  mql.addListener(callback);
  return () => mql.removeListener(callback);
}

function getSystemThemeSnapshot(): ResolvedTheme {
  return getSystemTheme();
}

function getSystemThemeServerSnapshot(): ResolvedTheme {
  return "light";
}

function applyThemeToDOM(resolved: ResolvedTheme, explicitTheme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.setAttribute("data-theme", resolved);
  root.setAttribute("data-color-scheme", explicitTheme);
}

function persistTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  // 1. Write Cookie for Server-Side Rendering (SSR) anti-FOUC
  try {
    document.cookie = `vab_theme=${encodeURIComponent(theme)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Cookie blocked by browser environment
  }

  // 2. Write LocalStorage for cross-tab synchronization
  try {
    localStorage.setItem("vab_theme", theme);
  } catch {
    // LocalStorage blocked (e.g. strict private mode)
  }
}

function getClientCookieTheme(): Theme | null {
  if (typeof document === "undefined") return null;
  try {
    const cookies = document.cookie ? document.cookie.split(";") : [];
    for (const item of cookies) {
      const [k, ...v] = item.trim().split("=");
      if (k === "vab_theme" && v.length > 0) {
        try {
          const val = decodeURIComponent(v.join("="));
          if (isValidTheme(val)) return val;
        } catch {
          // Malformed URI encoding
        }
      }
    }
  } catch {
    // Cookie access blocked
  }
  return null;
}

function getClientStorageTheme(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem("vab_theme");
    if (isValidTheme(val)) return val;
  } catch {
    // Storage access blocked
  }
  return null;
}

export function ThemeProvider({
  children,
  initialTheme = "system"
}: {
  children: React.ReactNode;
  initialTheme?: Theme;
}) {
  // During SSR and initial client hydration, initialize strictly from initialTheme
  // to guarantee 100% server-client markup consistency and eliminate hydration mismatches.
  const [theme, setThemeState] = useState<Theme>(() => {
    if (isValidTheme(initialTheme)) return initialTheme;
    return "system";
  });

  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getSystemThemeServerSnapshot
  );

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;
  const [, startTransition] = useTransition();
  const [reconciled, setReconciled] = useState(false);

  // Reconcile client-side preference after initial hydration.
  // Cookie preference takes precedence; fallback to localStorage if no cookie exists.
  useEffect(() => {
    const c = getClientCookieTheme();
    const l = getClientStorageTheme();
    const effective = c || l;

    // Synchronize storage persistence during initial preference restoration only
    if (c && l !== c) {
      try {
        localStorage.setItem("vab_theme", c);
      } catch {
        // Storage access blocked
      }
    } else if (!c && l) {
      try {
        document.cookie = `vab_theme=${encodeURIComponent(l)}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {
        // Cookie access blocked
      }
    }

    if (effective && effective !== initialTheme) {
      startTransition(() => {
        setThemeState(effective);
        setReconciled(true);
      });
    } else {
      startTransition(() => {
        setReconciled(true);
      });
    }
  }, [initialTheme]);

  // Apply theme to DOM on state change.
  // Fully idempotent and resilient against React StrictMode effect replay / remount.
  useEffect(() => {
    // 1. During initial mount, do not write SSR theme to DOM before initial reconciliation commits.
    if (!reconciled) {
      return;
    }

    // 2. If theme is "system", check if client matchMedia snapshot differs from resolvedTheme.
    // In initial hydration, resolvedTheme is server snapshot "light". If OS is dark,
    // bootstrap script already set DOM to dark. Do not revert DOM to light before client snapshot settles.
    if (theme === "system") {
      const clientSysTheme = getSystemThemeSnapshot();
      if (clientSysTheme !== resolvedTheme) {
        return;
      }
    }

    applyThemeToDOM(resolvedTheme, theme);
  }, [reconciled, resolvedTheme, theme]);

  // Signal hydration completion for instrumentation and assertion checks
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as {
        __vabThemeHydrated?: { theme: Theme; resolvedTheme: ResolvedTheme; t: number };
      }).__vabThemeHydrated = {
        theme,
        resolvedTheme,
        t: performance.now()
      };
    }
  }, [resolvedTheme, theme]);

  // Synchronize theme across multiple browser tabs via storage events
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === "vab_theme" && isValidTheme(event.newValue)) {
        const next = event.newValue;
        startTransition(() => {
          setThemeState(next);
        });
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setTheme = (newTheme: Theme) => {
    if (!isValidTheme(newTheme)) return;
    startTransition(() => {
      setReconciled(true);
      setThemeState(newTheme);
      persistTheme(newTheme);
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
