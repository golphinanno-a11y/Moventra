import React from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Clapperboard, Sparkles, Shield, Cpu, Zap, Heart } from "lucide-react";

export function Footer() {
  const t = useTranslations("footer");
  const c = useTranslations("common");

  return (
    <footer className="w-full border-t border-[#303030] bg-[#080808] text-[#B3B3B3] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#B20710] to-[#E50914] p-0.5 shadow-[0_0_15px_rgba(229,9,20,0.5)]">
                <div className="w-full h-full bg-[#080808] rounded-[7px] flex items-center justify-center">
                  <Clapperboard className="w-4 h-4 text-[#E50914]" />
                </div>
              </div>
              <span className="text-lg font-bold text-white tracking-tight">
                Mov<span className="text-[#E50914]">entra</span>
              </span>
            </div>
            <p className="text-sm text-[#B3B3B3] max-w-md leading-relaxed">
              {t("tagline")}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-[#303030] text-[11px] font-medium text-[#B3B3B3]">
                <Zap className="w-3 h-3 text-[#FF3030]" /> Next.js 14 RSC
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-[#303030] text-[11px] font-medium text-[#B3B3B3]">
                <Cpu className="w-3 h-3 text-[#FF3030]" /> TanStack Virtual
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-[#303030] text-[11px] font-medium text-[#B3B3B3]">
                <Shield className="w-3 h-3 text-[#E50914]" /> Secure ISR
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4">
              {t("quickLinks")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-[#FF3030] transition-colors">
                  {c("home")}
                </Link>
              </li>
              <li>
                <Link href="/actors" className="hover:text-[#FF3030] transition-colors">
                  {c("actors")} Directory
                </Link>
              </li>
              <li>
                <Link href="/actors/cillian-murphy" className="hover:text-[#FF3030] transition-colors">
                  Cillian Murphy Profile
                </Link>
              </li>
              <li>
                <Link href="/actors/kamal-haasan" className="hover:text-[#FF3030] transition-colors">
                  Kamal Haasan (கமல்ஹாசன்)
                </Link>
              </li>
              <li>
                <Link href="/actors/shah-rukh-khan" className="hover:text-[#FF3030] transition-colors">
                  Shah Rukh Khan (शाहरुख़ ख़ान)
                </Link>
              </li>
            </ul>
          </div>

          {/* Technology & Architecture */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-4">
              Architecture
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Parallel Routes (@awards, @social, @similar)
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                On-Demand ISR with Secret Tokens
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                next-intl (en, ta, hi)
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E50914]" />
                Schema.org Person JSON-LD
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-cine-border/50 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>{t("legal")}</p>
          <p>{t("builtWith")}</p>
        </div>
      </div>
    </footer>
  );
}

