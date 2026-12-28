import { ThemeMode } from "@/lib/theme/schema";

export type ResolvedTheme = "light" | "dark" | "high-contrast";

export interface RouteThemeRule {
  id: string;
  pattern: RegExp | string;
  theme: ResolvedTheme;
  description?: string;
}

const DEFAULT_ROUTE_RULES: RouteThemeRule[] = [
  {
    id: "trailers-experience",
    pattern: /^\/(?:en|ta|hi)\/experience(?:\/|$)/,
    theme: "dark",
    description: "3D cinema and trailer spotlight stage defaults to dark mode.",
  },
  {
    id: "movie-trailers-detail",
    pattern: /^\/(?:en|ta|hi)\/movies\/[^/]+$/,
    theme: "dark",
    description: "Movie detail trailer showcase defaults to dark cinema mode.",
  },
  {
    id: "architecture-docs",
    pattern: /^\/(?:en|ta|hi)\/docs(?:\/|$)/,
    theme: "light",
    description: "Documentation pages default to light high-readability mode.",
  },
];

const routeOverrides: RouteThemeRule[] = [...DEFAULT_ROUTE_RULES];
const loadedThemeChunks = new Set<ResolvedTheme>();
const pendingChunkLoads = new Map<ResolvedTheme, Promise<void>>();

export function registerRouteThemeOverride(rule: RouteThemeRule): () => void {
  const existingIndex = routeOverrides.findIndex((item) => item.id === rule.id);
  if (existingIndex >= 0) {
    routeOverrides[existingIndex] = rule;
  } else {
    routeOverrides.push(rule);
  }
  return () => unregisterRouteThemeOverride(rule.id);
}

export function unregisterRouteThemeOverride(id: string): void {
  const index = routeOverrides.findIndex((item) => item.id === id);
  if (index >= 0) {
    routeOverrides.splice(index, 1);
  }
}

export function getRouteThemeOverrides(): RouteThemeRule[] {
  return [...routeOverrides];
}

export function resolveRouteThemeOverride(pathname: string): ResolvedTheme | null {
  for (const rule of routeOverrides) {
    if (typeof rule.pattern === "string") {
      if (pathname === rule.pattern || pathname.startsWith(`${rule.pattern}/`)) {
        return rule.theme;
      }
    } else if (rule.pattern.test(pathname)) {
      return rule.theme;
    }
  }
  return null;
}

export function resolveThemePreference(
  mode: ThemeMode,
  options?: { prefersDark?: boolean; prefersContrast?: boolean }
): ResolvedTheme {
  if (mode === "high-contrast") return "high-contrast";
  if (mode === "light") return "light";
  if (mode === "dark") return "dark";
  if (options?.prefersContrast) return "high-contrast";
  if (options?.prefersDark === false) return "light";
  return "dark";
}

export function getLoadedThemeChunks(): ResolvedTheme[] {
  return Array.from(loadedThemeChunks);
}

export async function loadThemeChunk(theme: ResolvedTheme): Promise<void> {
  if (typeof window === "undefined") return;
  if (loadedThemeChunks.has(theme)) return;

  const existing = pendingChunkLoads.get(theme);
  if (existing) return existing;

  const loadPromise = (async () => {
    try {
      if (theme === "light") {
        await import("./chunks/light.css");
      } else if (theme === "high-contrast") {
        await import("./chunks/high-contrast.css");
      } else {
        await import("./chunks/dark.css");
      }
      loadedThemeChunks.add(theme);
      document.documentElement.dataset.themeChunks = Array.from(loadedThemeChunks).join(",");
    } finally {
      pendingChunkLoads.delete(theme);
    }
  })();

  pendingChunkLoads.set(theme, loadPromise);
  return loadPromise;
}
