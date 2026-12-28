import React from "react";
import { SocialLinks } from "@/types/actor";
import { getTranslations } from "next-intl/server";
import { Globe, ExternalLink, ShieldCheck } from "lucide-react";

interface SocialLinksPanelProps {
  socialLinks: SocialLinks;
  actorName: string;
}

export async function SocialLinksPanel({
  socialLinks,
  actorName,
}: SocialLinksPanelProps) {
  const t = await getTranslations("social");

  const links = [
    {
      name: "Filmography Profile",
      url: socialLinks.imdb,
      color: "hover:border-[#E50914] hover:text-[#FF3030]",
      badge: "Verified Industry Profile",
    },
    {
      name: "Wikipedia Article",
      url: socialLinks.wikipedia,
      color: "hover:border-slate-300 hover:text-slate-100",
      badge: "Encyclopedia",
    },
    {
      name: "Instagram",
      url: socialLinks.instagram,
      color: "hover:border-pink-500 hover:text-pink-400",
      badge: "Official Social",
    },
    {
      name: "X (Twitter)",
      url: socialLinks.twitter,
      color: "hover:border-cyan-400 hover:text-cyan-300",
      badge: "Official Feed",
    },
  ].filter((item) => Boolean(item.url));

  return (
    <div
      aria-label={`${actorName} social profiles`}
      className="bg-cine-900/80 border border-cine-border/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-4"
    >
      <div className="flex items-center gap-2 border-b border-cine-border/60 pb-3">
        <Globe className="w-5 h-5 text-cine-accent-cyan" />
        <h3 className="text-xl font-bold text-white tracking-tight">
          {t("title")}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {links.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center justify-between p-3.5 rounded-xl bg-cine-850/80 border border-cine-border/70 ${link.color} transition-all hover:-translate-y-0.5 group`}
          >
            <div className="space-y-0.5">
              <span className="text-sm font-semibold text-white group-hover:text-cine-accent-cyan transition-colors flex items-center gap-1.5">
                {link.name}
                <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
              </span>
              <span className="text-[11px] text-slate-400 block">
                {link.badge}
              </span>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </a>
        ))}
      </div>
    </div>
  );
}
