"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";
import { ThemeMode, ThemeModeSchema } from "@/lib/theme/schema";
import {
  loadThemeChunk,
  registerRouteThemeOverride,
  ResolvedTheme,
  resolveRouteThemeOverride,
  resolveThemePreference,
  RouteThemeRule,
} from "@/lib/theme/theme-api";

export type { ResolvedTheme, RouteThemeRule };

type ThemeContextValue = {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  routeOverride: ResolvedTheme | null;
  effectiveTheme: ResolvedTheme;
  nonce?: string;
  setMode: (mode: ThemeMode) => void;
  setRouteOverride: (theme: ResolvedTheme | null) => void;
  registerRouteOverride: (rule: RouteThemeRule) => () => void;
};

const STORAGE_KEY = "cineverse.theme";
const COOKIE_KEY = "cineverse-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

const CROSSFADE_BG: Record<ResolvedTheme, string> = {
  dark: "#080808",
  light: "#F8FAFC",
  "high-contrast": "#000000",
};

function saveThemeCookie(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_KEY}=${mode}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

export function ThemeProvider({
  initialMode,
  nonce,
  children,
}: {
  initialMode: ThemeMode;
  nonce?: string;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const prefersReducedMotion = useReducedMotion();
  const [mode, updateMode] = useState<ThemeMode>(initialMode);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveThemePreference(initialMode)
  );
  const [manualOverride, setManualOverride] = useState<ResolvedTheme | null>(null);
  const [overrideVersion, setOverrideVersion] = useState(0);
  const [transitionKey, setTransitionKey] = useState(0);
  const userChangedMode = useRef(false);
  const prevResolvedRef = useRef<ResolvedTheme | null>(null);

  const routeOverride = useMemo(() => {
    void overrideVersion;
    return manualOverride ?? resolveRouteThemeOverride(pathname);
  }, [manualOverride, overrideVersion, pathname]);

  const effectiveTheme: ResolvedTheme =
    resolvedTheme === "high-contrast"
      ? "high-contrast"
      : routeOverride ?? resolvedTheme;

  const setMode = useCallback((next: ThemeMode) => {
    userChangedMode.current = true;
    updateMode(next);
    setTransitionKey((count) => count + 1);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      console.warn("Could not save the theme preference locally.", error);
    }
    saveThemeCookie(next);

    // Sync preference with server session
    fetch("/api/preferences/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    })
      .then((response) => {
        if (response.status === 401) return;
        if (!response.ok) {
          throw new Error(`Theme preference sync failed (${response.status}).`);
        }
      })
      .catch((error: unknown) =>
        console.warn("Could not sync the theme preference to the server.", error)
      );
  }, []);

  const registerRouteOverride = useCallback((rule: RouteThemeRule) => {
    const unregister = registerRouteThemeOverride(rule);
    setOverrideVersion((v) => v + 1);
    return () => {
      unregister();
      setOverrideVersion((v) => v + 1);
    };
  }, []);

  // Listen to cross-tab storage changes
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        const parsed = ThemeModeSchema.safeParse(e.newValue);
        if (parsed.success && parsed.data !== mode) {
          updateMode(parsed.data);
          saveThemeCookie(parsed.data);
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [mode]);

  // Initial read from localStorage if different from SSR
  useEffect(() => {
    const stored = ThemeModeSchema.safeParse(localStorage.getItem(STORAGE_KEY));
    if (!userChangedMode.current && stored.success && stored.data !== initialMode) {
      updateMode(stored.data);
      saveThemeCookie(stored.data);
    }
  }, [initialMode]);

  // Sync with authenticated server preference
  useEffect(() => {
    fetch("/api/preferences/theme", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (typeof payload === "object" && payload !== null && "theme" in payload) {
          const preferred = ThemeModeSchema.safeParse(payload.theme);
          if (preferred.success && !userChangedMode.current) {
            updateMode(preferred.data);
            try {
              localStorage.setItem(STORAGE_KEY, preferred.data);
            } catch (error) {
              console.warn("Could not save the account theme preference locally.", error);
            }
            saveThemeCookie(preferred.data);
          }
        }
      })
      .catch((error: unknown) =>
        console.warn("Could not load the account theme preference.", error)
      );
  }, []);

  // Apply resolved theme attribute + class to HTML, load lazy chunk, and watch OS media queries
  useEffect(() => {
    const applyTheme = () => {
      const prefersContrast = window.matchMedia("(prefers-contrast: more)").matches;
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const resolved = resolveThemePreference(mode, { prefersDark, prefersContrast });

      if (prevResolvedRef.current && prevResolvedRef.current !== resolved) {
        setTransitionKey((count) => count + 1);
      }
      prevResolvedRef.current = resolved;

      setResolvedTheme(resolved);
      const root = document.documentElement;
      root.dataset.theme = mode;
      root.dataset.resolvedTheme = resolved;
      if (routeOverride) {
        root.dataset.routeTheme = routeOverride;
      } else {
        delete root.dataset.routeTheme;
      }
      root.classList.remove("theme-dark", "theme-light", "theme-high-contrast");
      root.classList.add(`theme-${resolved}`);

      void loadThemeChunk(resolved);
      if (routeOverride && routeOverride !== resolved) {
        void loadThemeChunk(routeOverride);
      }
    };

    applyTheme();

    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const contrast = window.matchMedia("(prefers-contrast: more)");

    colorScheme.addEventListener("change", applyTheme);
    contrast.addEventListener("change", applyTheme);
    return () => {
      colorScheme.removeEventListener("change", applyTheme);
      contrast.removeEventListener("change", applyTheme);
    };
  }, [mode, routeOverride]);

  const value = useMemo(
    () => ({
      mode,
      resolvedTheme,
      routeOverride,
      effectiveTheme,
      nonce,
      setMode,
      setRouteOverride: setManualOverride,
      registerRouteOverride,
    }),
    [mode, resolvedTheme, routeOverride, effectiveTheme, nonce, setMode, registerRouteOverride]
  );

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <ThemeContext.Provider value={value}>
          {children}
          {!prefersReducedMotion && transitionKey > 0 && (
            <AnimatePresence>
              <m.div
                key={transitionKey}
                aria-hidden="true"
                initial={{ opacity: 0.16, backgroundColor: CROSSFADE_BG[resolvedTheme] }}
                animate={{ opacity: 0, backgroundColor: CROSSFADE_BG[resolvedTheme] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none fixed inset-0 z-[9998]"
              />
            </AnimatePresence>
          )}
        </ThemeContext.Provider>
      </LazyMotion>
    </MotionConfig>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used within ThemeProvider.");
  return value;
}

export function useRouteThemeOverride(theme: ResolvedTheme | null): void {
  const { setRouteOverride } = useTheme();
  useEffect(() => {
    setRouteOverride(theme);
    return () => setRouteOverride(null);
  }, [setRouteOverride, theme]);
}

export function RouteThemeOverride({
  theme,
  className,
  children,
}: {
  theme: ResolvedTheme;
  className?: string;
  children: ReactNode;
}) {
  useRouteThemeOverride(theme);
  return (
    <div data-theme-override={theme} className={className}>
      {children}
    </div>
  );
}
