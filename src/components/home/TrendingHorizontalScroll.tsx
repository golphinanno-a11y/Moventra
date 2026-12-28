"use client";

import React, { useRef } from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, TrendingUp, Film, Star, ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";
import { SectionHeadingReveal } from "@/components/motion/MotionScroll";

interface TrendingHorizontalScrollProps {
  actors: Actor[];
}

export function TrendingHorizontalScroll({ actors }: TrendingHorizontalScrollProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const reducedMotion = useReducedMotion();

  const handleScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const offset = direction === "left" ? -340 : 340;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  return (
    <section className="space-y-5">
      {/* Animated Section Header */}
      <SectionHeadingReveal
        icon={
          <div className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] shadow-sm border border-[#E50914]/30">
            <TrendingUp className="w-4 h-4" />
          </div>
        }
        title="Trending Celebrities"
        subtitle="Celebrities making the biggest cinematic waves this week"
        actions={
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={reducedMotion ? {} : { scale: 1.1, backgroundColor: "#252525" }}
              whileTap={reducedMotion ? {} : { scale: 0.92 }}
              type="button"
              onClick={() => handleScroll("left")}
              className="p-2 rounded-xl bg-[#1A1A1A] text-slate-200 border border-[#313131] hover:border-[#E50914] transition-colors"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileHover={reducedMotion ? {} : { scale: 1.1, backgroundColor: "#252525" }}
              whileTap={reducedMotion ? {} : { scale: 0.92 }}
              type="button"
              onClick={() => handleScroll("right")}
              className="p-2 rounded-xl bg-[#1A1A1A] text-slate-200 border border-[#313131] hover:border-[#E50914] transition-colors"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        }
      />

      {/* Horizontal Scrollable Container */}
      <div
        ref={scrollContainerRef}
        className="flex items-stretch gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-[#303030] scrollbar-track-[#080808] scroll-smooth"
      >
        {actors.map((actor, idx) => {
          const nativeName =
            actor.alternateNames[locale] ||
            actor.alternateNames.native ||
            actor.alternateNames.original;
          const topMovie = actor.credits[0];

          return (
            <motion.div
              key={actor.id}
              initial={reducedMotion ? false : { opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.5,
                delay: reducedMotion ? 0 : idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={
                reducedMotion
                  ? {}
                  : {
                      y: -6,
                      scale: 1.03,
                      transition: { type: "spring", stiffness: 350, damping: 22 },
                    }
              }
              className="w-44 sm:w-52 flex-shrink-0 snap-start group bg-[#1A1A1A] border border-[#313131] hover:border-[#E50914] rounded-2xl overflow-hidden shadow-lg transition-colors duration-300 hover:shadow-[0_0_24px_rgba(229,9,20,0.35)] flex flex-col justify-between"
            >
              {/* Poster with Rank Indicator */}
              <div data-cinema-surface="dark" className="relative aspect-[4/5] w-full overflow-hidden bg-[#080808]">
                <img
                  src={actor.profileImage}
                  alt={actor.name}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-85" />

                {/* Trending Rank Badge */}
                <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-[#080808]/90 border border-[#E50914]/60 text-[#E50914] text-xs font-black shadow-lg backdrop-blur-md flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-[#E50914]" />
                  <span>#{idx + 1}</span>
                </div>

                {/* Industry Tag */}
                <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#080808]/80 border border-[#313131] text-[10px] font-semibold text-[#B3B3B3] backdrop-blur-md">
                  {actor.industry}
                </div>

                {/* Bottom Overlay Title on Image */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 transition-transform duration-300 group-hover:-translate-y-0.5">
                  {nativeName && nativeName !== actor.name && (
                    <p className="text-[10px] font-medium text-[#FF3030] truncate">
                      {nativeName}
                    </p>
                  )}
                  <h3 className="text-sm font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                    {actor.name}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] text-[#B3B3B3] line-clamp-2 leading-relaxed">
                    {actor.biography[locale] || actor.biography.en}
                  </p>

                  {topMovie && (
                    <div className="mt-2 p-1.5 rounded-lg bg-[#121212] border border-[#313131] text-[10px] transition-colors group-hover:border-[#E50914]/40">
                      <span className="text-[#B3B3B3] block text-[8px] uppercase font-bold tracking-wider">
                        Hit Film:
                      </span>
                      <span className="text-white font-medium truncate block">
                        {topMovie.title} ({topMovie.releaseYear})
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-1.5 border-t border-[#313131] flex items-center justify-between text-xs">
                  <span className="text-[#B3B3B3] flex items-center gap-1 text-[10px]">
                    <Film className="w-3.5 h-3.5 text-[#E50914]" />
                    {actor.totalMovies} Films
                  </span>

                  <Link
                    href={`/actors/${actor.slug}`}
                    className="inline-flex items-center gap-0.5 text-[#5799EF] font-bold hover:underline text-[11px]"
                  >
                    <span>Profile</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

