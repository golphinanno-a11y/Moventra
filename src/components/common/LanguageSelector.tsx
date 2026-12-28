"use client";

import React, { useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter, Locale } from "@/i18n/routing";
import { Globe } from "lucide-react";

export function LanguageSelector() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const languages = [
    { code: "en" as Locale, label: "English", native: "English" },
    { code: "ta" as Locale, label: "Tamil", native: "தமிழ்" },
    { code: "hi" as Locale, label: "Hindi", native: "हिन्दी" },
  ];

  const handleLanguageChange = (newLocale: Locale) => {
    startTransition(() => {
      router.replace(pathname, { locale: newLocale });
    });
  };

  return (
    <div className="relative inline-flex items-center">
      <div className="flex items-center space-x-1.5 bg-cine-850/80 border border-cine-border/80 px-2.5 py-1.5 rounded-full text-xs text-slate-300 shadow-sm backdrop-blur-md">
        <Globe className={`w-3.5 h-3.5 text-cine-accent-cyan ${isPending ? "animate-spin" : ""}`} />
        <select
          value={locale}
          aria-label="Select Language"
          disabled={isPending}
          onChange={(e) => handleLanguageChange(e.target.value as Locale)}
          className="bg-transparent text-slate-200 text-xs font-medium cursor-pointer focus:outline-none appearance-none pr-1"
        >
          {languages.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              className="bg-cine-900 text-slate-200 py-1"
            >
              {lang.native} ({lang.code.toUpperCase()})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
