import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { SignedImage } from "@/components/common/SignedImage";
import { getTranslations } from "next-intl/server";
import { Users, ArrowRight } from "lucide-react";

interface SimilarActorsPanelProps {
  similarActors: Actor[];
}

export async function SimilarActorsPanel({
  similarActors,
}: SimilarActorsPanelProps) {
  const t = await getTranslations("similar");

  if (!similarActors || similarActors.length === 0) {
    return null;
  }

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-cine-border/60 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-cine-accent-purple" />
          <h3 className="text-xl font-bold text-white tracking-tight">
            {t("title")}
          </h3>
        </div>
        <span className="text-xs text-slate-400 hidden sm:inline">
          {t("subtitle")}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {similarActors.map((actor) => (
          <Link
            key={actor.id}
            href={`/actors/${actor.slug}`}
            className="group flex items-center gap-3.5 p-3 rounded-xl bg-card-gradient border border-cine-border/70 hover:border-cine-accent-purple/80 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)]"
          >
            <div className="relative w-14 h-16 rounded-lg overflow-hidden border border-cine-border flex-shrink-0 bg-cine-950">
              <SignedImage
                src={actor.profileImage}
                alt={actor.name}
                width={56}
                height={64}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-white group-hover:text-cine-accent-cyan transition-colors truncate">
                {actor.name}
              </h4>
              <p className="text-xs text-slate-400 truncate">
                {actor.nationality} • {actor.yearsActive}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cine-accent-purple group-hover:underline mt-1">
                {t("viewProfile")}
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
