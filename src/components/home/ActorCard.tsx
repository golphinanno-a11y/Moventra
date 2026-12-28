"use client";

import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { Award, Film, ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";

interface ActorCardProps {
  actor: Actor;
  featured?: boolean;
}

export function ActorCard({ actor, featured }: ActorCardProps) {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const nativeName =
    actor.alternateNames[locale] ||
    actor.alternateNames.native ||
    actor.alternateNames.original;

  const wonAwards = actor.awards.filter((a) => a.status === "Won").length;
  const topMovie = actor.credits[0];

  return (
    <motion.div
      whileHover={
        reducedMotion
          ? {}
          : {
              y: -8,
              scale: 1.025,
              transition: { type: "spring", stiffness: 350, damping: 22 },
            }
      }
      className={`h-full ${featured ? "sm:col-span-2" : ""}`}
    >
      <Link
        href={`/actors/${actor.slug}`}
        className={`group relative h-full bg-[#1A1A1A] border border-[#303030] hover:border-[#E50914] rounded-2xl overflow-hidden shadow-lg transition-all duration-300 hover:shadow-[0_0_24px_rgba(229,9,20,0.45)] flex flex-col ${
          featured ? "sm:flex-row" : ""
        }`}
      >
        {/* Actor Image Container with Cinematic Zoom */}
        <div
          data-cinema-surface="dark"
          className={`relative overflow-hidden bg-[#080808] flex-shrink-0 ${
            featured
              ? "aspect-[4/3] sm:aspect-auto sm:w-2/5 sm:h-auto"
              : "aspect-[3/4] w-full"
          }`}
        >
          <img
            src={actor.profileImage}
            alt={actor.name}
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-85" />

          {/* Top Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#080808]/85 border border-[#303030] text-[#FF3030] backdrop-blur-md shadow-sm">
              {actor.nationality}
            </span>
            {wonAwards > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#080808]/85 border border-[#E50914]/50 text-[#FF3030] backdrop-blur-md flex items-center gap-1 shadow-sm">
                <Award className="w-3 h-3 fill-[#E50914] text-[#E50914]" />
                {wonAwards} Wins
              </span>
            )}
          </div>
        </div>

        {/* Content with Upward Slide Effect */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 transition-transform duration-300 group-hover:-translate-y-0.5">
          <div>
            {nativeName && nativeName !== actor.name && (
              <p className="text-xs text-[#FF3030] font-medium mb-1 truncate">
                {nativeName}
              </p>
            )}

            <h3 className="text-lg font-bold text-white group-hover:text-[#FF3030] transition-colors leading-snug">
              {actor.name}
            </h3>

            <p className="text-xs text-[#B3B3B3] mt-1 line-clamp-2 leading-relaxed">
              {actor.biography[locale] || actor.biography.en}
            </p>

            {topMovie && (
              <div className="mt-3 p-2.5 rounded-xl bg-[#121212] border border-[#303030] text-xs transition-colors group-hover:border-[#E50914]/40">
                <span className="text-[#B3B3B3] block text-[10px] uppercase font-semibold">
                  Notable Film:
                </span>
                <span className="text-white font-medium truncate block">
                  {topMovie.alternateTitles?.[locale] || topMovie.title} ({topMovie.releaseYear})
                </span>
              </div>
            )}
          </div>

          {/* Footer info */}
          <div className="pt-2 border-t border-[#303030] flex items-center justify-between text-xs text-[#B3B3B3]">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Film className="w-3.5 h-3.5 text-[#E50914]" />
              {actor.totalMovies} Credits
            </span>

            <span className="inline-flex items-center gap-1 text-[#E50914] font-semibold group-hover:underline">
              View Profile
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1.5 transition-transform" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

