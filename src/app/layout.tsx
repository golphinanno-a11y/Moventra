import "./globals.css";
import React from "react";
import { cookies, headers } from "next/headers";
import { ThemeModeSchema } from "@/lib/theme/schema";
import {
  resolveRouteThemeOverride,
  resolveThemePreference,
} from "@/lib/theme/theme-api";

const CRITICAL_THEME_CSS = `
html.theme-dark { --bg-primary: #080808; --text-primary: #FFFFFF; color-scheme: dark; }
html.theme-light { --bg-primary: #F8FAFC; --text-primary: #0F172A; color-scheme: light; }
html.theme-high-contrast { --bg-primary: #000000; --text-primary: #FFFFFF; --accent-primary: #FFFF00; color-scheme: dark; }
`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerList = headers();
  const nonce = headerList.get("x-nonce") ?? undefined;
  const pathname = headerList.get("x-pathname") ?? "";
  const cookieTheme = cookies().get("cineverse-theme")?.value;
  const parsedMode = ThemeModeSchema.safeParse(cookieTheme);
  const initialMode = parsedMode.success ? parsedMode.data : "auto";
  const initialResolved = resolveThemePreference(initialMode);
  const routeOverride = resolveRouteThemeOverride(pathname);
  const htmlClass = `theme-${initialResolved}${
    routeOverride ? ` theme-route-${routeOverride}` : ""
  }`;

  return (
    <html
      lang="en"
      className={htmlClass}
      data-theme={initialMode}
      data-resolved-theme={initialResolved}
      data-route-theme={routeOverride ?? undefined}
      suppressHydrationWarning
    >
      <head>
        <style
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: CRITICAL_THEME_CSS }}
        />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem("cineverse.theme");
                  var cookieMatch = document.cookie.match(/(?:^|;\\s*)cineverse-theme=([^;]+)/);
                  var cookieMode = cookieMatch ? decodeURIComponent(cookieMatch[1]) : null;
                  var mode = stored || cookieMode || ${JSON.stringify(initialMode)};
                  var contrast = mode === "high-contrast" || (mode === "auto" && window.matchMedia("(prefers-contrast: more)").matches);
                  var dark = mode === "dark" || (mode === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
                  var resolved = contrast ? "high-contrast" : (dark ? "dark" : (mode === "light" ? "light" : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")));
                  var root = document.documentElement;
                  root.dataset.theme = mode;
                  root.dataset.resolvedTheme = resolved;
                  root.classList.remove("theme-dark", "theme-light", "theme-high-contrast");
                  root.classList.add("theme-" + resolved);
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-[var(--bg-primary,#080808)] text-[var(--text-primary,#FFFFFF)] min-h-screen flex flex-col font-sans selection:bg-[#E50914] selection:text-white transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
