"use client";

import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { Flame, Eye, ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";
import { SectionHeadingReveal, StaggerContainer, StaggerItem } from "@/components/motion/MotionScroll";

interface PopularThisWeekProps {
  popularActors: Actor[];
}

export function PopularThisWeek({ popularActors }: PopularThisWeekProps) {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();

  // Pick top 4 actors by views
  const topActors = popularActors.slice(0, 4);
  const maxViews = topActors[0]?.viewsThisWeek || 300000;

  return (
    <section className="space-y-6">
      {/* Animated Section Header */}
      <SectionHeadingReveal
        icon={
          <div className="p-2.5 rounded-xl bg-[#E50914]/20 text-[#E50914] border border-[#E50914]/30">
            <Flame className="w-5 h-5 fill-[#E50914]" />
          </div>
        }
        title="Popular This Week"
        subtitle="Celebrity profiles with the highest audience engagement and page views"
        actions={
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cine-850 border border-cine-border text-xs text-[#FF3030] font-semibold shadow-sm">
            <Eye className="w-3.5 h-3.5" />
            Live View Metrics
          </span>
        }
      />

      {/* Staggered Grid of Popular Cards */}
      <StaggerContainer
        staggerChildren={0.1}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {topActors.map((actor, idx) => {
          const views = actor.viewsThisWeek || 150000;
          const formattedViews = (views / 1000).toFixed(1) + "k";
          const percentage = Math.round((views / maxViews) * 100);
          const topMovie = actor.credits[0];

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
                  className="group relative h-full bg-card-gradient border border-cine-border/80 hover:border-[#E50914]/80 rounded-2xl p-4 shadow-card-glass transition-all duration-300 hover:shadow-[0_0_25px_rgba(229,9,20,0.3)] flex flex-col justify-between"
                >
                  <div>
                    {/* Header with Rank & Live View Counter */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cine-850 border border-cine-border text-xs font-black text-[#FF3030]">
                        Rank #{idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-cine-accent-cyan" />
                        {formattedViews} views
                      </span>
                    </div>

                    {/* Actor Profile Avatar & Info */}
                    <div className="flex items-center gap-3.5">
                      <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-cine-border group-hover:border-[#E50914]/80 transition-colors flex-shrink-0 bg-cine-950">
                        <img
                          src={actor.profileImage}
                          alt={actor.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                          {actor.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {actor.industry} • {actor.nationality}
                        </p>
                        <span className="text-[10px] text-cine-accent-cyan font-medium">
                          {actor.totalMovies} Career Titles
                        </span>
                      </div>
                    </div>

                    {/* Animated Popularity Reach Bar */}
                    <div className="mt-4 space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                        <span>Weekly Reach</span>
                        <span className="text-[#FF3030] font-bold">{percentage}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-cine-850 overflow-hidden">
                        <motion.div
                          initial={reducedMotion ? false : { width: 0 }}
                          whileInView={{ width: `${percentage}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full bg-gradient-to-r from-[#B20710] via-[#E50914] to-rose-500 rounded-full"
                        />
                      </div>
                    </div>

                    {topMovie && (
                      <p className="text-[11px] text-slate-400 mt-3 truncate">
                        Trending for: <strong className="text-slate-200">{topMovie.title}</strong>
                      </p>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3 mt-3 border-t border-cine-border/50 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      {actor.yearsActive}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#FF3030] font-semibold group-hover:underline text-xs">
                      <span>View Details</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1.5 transition-transform" />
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

