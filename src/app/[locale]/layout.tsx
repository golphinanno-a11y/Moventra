import React from "react";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import { routing } from "@/i18n/routing";
import { getMessages, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { ToastProvider } from "@/components/common/ToastProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeModeSchema } from "@/lib/theme/schema";
import { WebVitals } from "@/components/telemetry/WebVitals";

const BackToTop = dynamic(
  () => import("@/components/common/BackToTop").then((m) => m.BackToTop),
  { ssr: false }
);

const CommandPalette = dynamic(
  () => import("@/components/common/CommandPalette").then((m) => m.CommandPalette),
  { ssr: false }
);

const CustomCursor = dynamic(
  () => import("@/components/common/CustomCursor").then((m) => m.CustomCursor),
  { ssr: false }
);

export const metadata = {
  title: "Moventra – Advanced Actor Profile & Filmography Explorer",
  description:
    "Explore cinema legends, deep-dive into filmographies with instant faceted filters, awards milestones, and intelligent talent recommendations.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: {
    locale: string;
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(params.locale as any)) {
    notFound();
  }

  setRequestLocale(params.locale);

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();
  const cookieTheme = cookies().get("cineverse-theme")?.value;
  const parsedMode = ThemeModeSchema.safeParse(cookieTheme);
  const initialMode = parsedMode.success ? parsedMode.data : "auto";
  const nonce = headers().get("x-nonce") ?? undefined;

  return (
    <ThemeProvider initialMode={initialMode} nonce={nonce}>
      <QueryProvider>
        <NextIntlClientProvider messages={messages} locale={params.locale}>
          <ToastProvider>
            <CustomCursor />
            <CommandPalette />
            <WebVitals />
            <Navbar />
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
              {children}
            </main>
            <Footer />
            <BackToTop />
          </ToastProvider>
        </NextIntlClientProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
