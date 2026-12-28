import React from "react";
import { Actor } from "@/types/actor";
import { getTranslations, getLocale } from "next-intl/server";
import { BookOpen, CheckCircle2, MapPin, Sparkles } from "lucide-react";

interface ActorOverviewProps {
  actor: Actor;
}

export async function ActorOverview({ actor }: ActorOverviewProps) {
  const [t, locale] = await Promise.all([
    getTranslations("actor"),
    getLocale(),
  ]);

  const bioText = actor.biography[locale] || actor.biography.en || "";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Biography Card (Server Rendered) */}
      <div className="lg:col-span-2 bg-cine-900/80 border border-cine-border/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-cine-border/60 pb-3">
          <BookOpen className="w-5 h-5 text-cine-accent-purple" />
          <h2 className="text-xl font-bold text-white tracking-tight">
            {t("biography")}
          </h2>
        </div>

        <p className="text-slate-300 leading-relaxed text-sm sm:text-base font-normal">
          {bioText}
        </p>

        {actor.placeOfBirth && (
          <div className="pt-3 border-t border-cine-border/50 flex items-center gap-2 text-xs text-slate-400">
            <MapPin className="w-4 h-4 text-cine-accent-cyan" />
            <span>
              {t("bornIn")}: <strong className="text-slate-200">{actor.placeOfBirth}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Career Highlights (Server Rendered) */}
      <div className="bg-cine-900/80 border border-cine-border/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-cine-border/60 pb-3">
          <Sparkles className="w-5 h-5 text-cine-accent-gold" />
          <h2 className="text-xl font-bold text-white tracking-tight">
            Key Highlights
          </h2>
        </div>

        <ul className="space-y-3">
          {actor.careerHighlights.map((highlight, index) => (
            <li
              key={index}
              className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"
            >
              <CheckCircle2 className="w-4 h-4 text-cine-accent-cyan flex-shrink-0 mt-0.5" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
