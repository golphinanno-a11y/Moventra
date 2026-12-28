"use client";

import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, Film, ArrowRight, UserPlus } from "lucide-react";
import { useLocale } from "next-intl";
import { SectionHeadingReveal, StaggerContainer, StaggerItem } from "@/components/motion/MotionScroll";

interface RecentlyAddedSectionProps {
  recentActors: Actor[];
}

export function RecentlyAddedSection({ recentActors }: RecentlyAddedSectionProps) {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();

  return (
    <section className="space-y-6">
      {/* Animated Section Header */}
      <SectionHeadingReveal
        icon={
          <div className="p-2.5 rounded-xl bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
            <UserPlus className="w-5 h-5" />
          </div>
        }
        title="Recently Added Profiles"
        subtitle="New actor entries and comprehensive filmographies newly archived in Moventra"
        actions={
          <Link
            href="/actors"
            className="text-xs font-semibold text-[#E50914] hover:text-[#FF3030] hover:underline flex items-center gap-1 group"
          >
            <span>View Archive</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        }
      />

      {/* Staggered Grid of Newly Added Actors */}
      <StaggerContainer
        staggerChildren={0.12}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {recentActors.slice(0, 3).map((actor) => {
          const nativeName =
            actor.alternateNames[locale] ||
            actor.alternateNames.native ||
            actor.alternateNames.original;

          return (
            <StaggerItem key={actor.id} className="h-full">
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
                className="h-full"
              >
                <Link
                  href={`/actors/${actor.slug}`}
                  className="group relative h-full bg-[#1A1A1A] border border-[#303030] hover:border-[#E50914] rounded-2xl p-5 shadow-lg transition-all duration-300 hover:shadow-[0_0_24px_rgba(229,9,20,0.45)] flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header with NEW pill and Industry */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-black uppercase tracking-wider text-emerald-300 shadow-sm animate-pulse-slow">
                        <Sparkles className="w-3 h-3 text-emerald-300" />
                        New Profile
                      </span>

                      <span className="px-2.5 py-0.5 rounded-full bg-[#121212] border border-[#303030] text-[11px] font-semibold text-[#B3B3B3]">
                        {actor.industry}
                      </span>
                    </div>

                    {/* Profile Avatar and Info */}
                    <div className="flex items-center gap-4">
                      <div className="relative w-16 h-20 rounded-xl overflow-hidden border border-[#303030] group-hover:border-[#E50914] transition-colors flex-shrink-0 bg-[#080808]">
                        <img
                          src={actor.profileImage}
                          alt={actor.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        {nativeName && nativeName !== actor.name && (
                          <p className="text-[11px] text-[#FF3030] font-medium truncate">
                            {nativeName}
                          </p>
                        )}
                        <h3 className="text-base font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                          {actor.name}
                        </h3>
                        <p className="text-xs text-[#B3B3B3] truncate">
                          {actor.occupation.join(", ")}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {actor.nationality} • {actor.yearsActive}
                        </p>
                      </div>
                    </div>

                    {/* Bio Excerpt */}
                    <p className="text-xs text-[#B3B3B3] line-clamp-2 leading-relaxed">
                      {actor.biography[locale] || actor.biography.en}
                    </p>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 mt-4 border-t border-[#303030] flex items-center justify-between text-xs text-[#B3B3B3]">
                    <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                      <Film className="w-3.5 h-3.5 text-[#E50914]" />
                      {actor.totalMovies} Movies
                    </span>

                    <span className="inline-flex items-center gap-1 text-[#E50914] font-semibold group-hover:underline">
                      <span>Explore Profile</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </section>
  );
}

