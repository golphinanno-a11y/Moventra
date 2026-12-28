"use client";

import React, { useState, useMemo } from "react";
import { Actor, MovieIndustry } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Clapperboard, Film, ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";
import { SectionHeadingReveal } from "@/components/motion/MotionScroll";

interface MovieIndustrySelectorProps {
  actors: Actor[];
}

export function MovieIndustrySelector({ actors }: MovieIndustrySelectorProps) {
  const [selectedIndustry, setSelectedIndustry] = useState<
    MovieIndustry | "All"
  >("All");
  const locale = useLocale();
  const reducedMotion = useReducedMotion();

  const industries: {
    id: MovieIndustry | "All";
    label: string;
    sublabel: string;
    color: string;
  }[] = [
    { id: "All", label: "All Industries", sublabel: "Global Cinema", color: "from-[#E50914] to-[#B20710] text-white" },
    { id: "Hollywood", label: "Hollywood", sublabel: "Global Hits & Academy Icons", color: "from-blue-600 to-indigo-600" },
    { id: "Tamil", label: "Tamil", sublabel: "Kollywood Pioneers", color: "from-amber-600 to-orange-600" },
    { id: "Hindi", label: "Hindi", sublabel: "Bollywood Classics & Action", color: "from-[#E50914] to-rose-700" },
    { id: "Telugu", label: "Telugu", sublabel: "Tollywood Pan-India Spectacles", color: "from-emerald-600 to-teal-600" },
    { id: "Malayalam", label: "Malayalam", sublabel: "Mollywood Masterclasses", color: "from-cyan-600 to-blue-600" },
  ];

  const filteredActors = useMemo(() => {
    if (selectedIndustry === "All") return actors;
    return actors.filter((a) => a.industry === selectedIndustry);
  }, [actors, selectedIndustry]);

  return (
    <section className="space-y-6">
      {/* Animated Section Header */}
      <SectionHeadingReveal
        icon={
          <div className="p-2.5 rounded-xl bg-cine-accent-purple/20 text-cine-accent-purple border border-cine-accent-purple/30">
            <Clapperboard className="w-5 h-5" />
          </div>
        }
        title="Movie Industry Hub"
        subtitle="Browse icons across Tamil, Telugu, Malayalam, Hindi, and Hollywood"
        actions={
          <span className="text-xs text-slate-400 bg-cine-850 px-3.5 py-1.5 rounded-full border border-cine-border shadow-sm flex items-center gap-1.5">
            Showing <strong className="text-white font-bold">{filteredActors.length}</strong> Legends
          </span>
        }
      />

      {/* Industry Tabs with Micro-interactions */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {industries.map((ind) => {
          const isSelected = selectedIndustry === ind.id;
          const count =
            ind.id === "All"
              ? actors.length
              : actors.filter((a) => a.industry === ind.id).length;

          return (
            <motion.button
              key={ind.id}
              type="button"
              whileHover={reducedMotion ? {} : { scale: 1.04 }}
              whileTap={reducedMotion ? {} : { scale: 0.96 }}
              onClick={() => setSelectedIndustry(ind.id)}
              className={`flex-shrink-0 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border ${
                isSelected
                  ? "bg-gradient-to-r text-white shadow-glow-purple border-transparent " +
                    ind.color
                  : "bg-cine-850 hover:bg-cine-800 text-slate-300 border-cine-border hover:border-slate-500"
              }`}
            >
              <span>{ind.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  isSelected ? "bg-black/30 text-white font-black" : "bg-cine-800 text-slate-400"
                }`}
              >
                {count}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Filtered Grid with Layout Animation */}
      <motion.div
        layout
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        <AnimatePresence mode="popLayout">
          {filteredActors.map((actor, idx) => {
            const nativeName =
              actor.alternateNames[locale] ||
              actor.alternateNames.native ||
              actor.alternateNames.original;
            const topMovie = actor.credits[0];

            return (
              <motion.div
                layout
                key={actor.id}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
                transition={{
                  duration: 0.4,
                  delay: reducedMotion ? 0 : Math.min(idx * 0.05, 0.3),
                  ease: [0.22, 1, 0.36, 1],
                }}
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
                  className="group h-full bg-[#1A1A1A] border border-[#303030] hover:border-[#E50914] rounded-2xl overflow-hidden shadow-lg transition-colors duration-300 hover:shadow-[0_0_24px_rgba(229,9,20,0.45)] flex flex-col justify-between"
                >
                  <div>
                    {/* Poster */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#080808]">
                      <img
                        src={actor.profileImage}
                        alt={actor.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-80" />

                      {/* Industry Badge */}
                      <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#080808]/85 border border-[#303030] text-[10px] font-bold text-[#FF3030] backdrop-blur-md">
                        {actor.industry}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-4 space-y-2 transition-transform duration-300 group-hover:-translate-y-0.5">
                      {nativeName && nativeName !== actor.name && (
                        <p className="text-[11px] font-medium text-[#FF3030] truncate">
                          {nativeName}
                        </p>
                      )}
                      <h3 className="text-base font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                        {actor.name}
                      </h3>

                      <p className="text-xs text-[#B3B3B3] line-clamp-2 leading-relaxed">
                        {actor.biography[locale] || actor.biography.en}
                      </p>

                      {topMovie && (
                        <div className="pt-1 text-[11px] text-[#B3B3B3] truncate">
                          Key Title: <span className="text-white font-medium">{topMovie.title}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 pt-2 border-t border-[#303030] flex items-center justify-between text-xs text-[#B3B3B3]">
                    <span className="flex items-center gap-1.5 text-[11px] text-slate-300 font-medium">
                      <Film className="w-3.5 h-3.5 text-[#E50914]" />
                      {actor.totalMovies} Credits
                    </span>

                    <span className="inline-flex items-center gap-1 text-[#E50914] font-semibold group-hover:underline text-xs">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

