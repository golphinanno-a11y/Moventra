"use client";

import React, { useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Users, ArrowRight } from "lucide-react";
import { MovieCastMember } from "@/lib/data/movie-repository";

interface MovieCastCarouselProps {
  cast: MovieCastMember[];
}

export function MovieCastCarousel({ cast }: MovieCastCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [showAllModal, setShowAllModal] = useState(false);

  const handleScroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -320 : 320;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (!cast || cast.length === 0) return null;

  return (
    <section aria-labelledby="cast-heading" className="space-y-5">
      {/* Header with Title and Scroll Controls */}
      <div className="flex items-center justify-between border-b border-[#313131] pb-4">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-7 bg-[#E50914] rounded-full inline-block shrink-0 shadow-[0_0_8px_rgba(229,9,20,0.6)]" />
          <div>
            <h2 id="cast-heading" className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-1.5 group cursor-pointer hover:text-[#FF3030] transition-colors">
              <span>Top cast</span>
              <span className="text-white/40 group-hover:text-[#FF3030]">&gt;</span>
            </h2>
            <p className="text-xs text-[#8C8C8C] mt-0.5">Cast and character credits</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {cast.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllModal(true)}
              className="text-xs font-bold text-[#E50914] hover:text-[#FF3030] hover:underline transition-colors mr-2 hidden sm:inline-flex items-center gap-1"
            >
              <span>View All ({cast.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <motion.button
            whileHover={reducedMotion ? {} : { scale: 1.1 }}
            whileTap={reducedMotion ? {} : { scale: 0.92 }}
            type="button"
            onClick={() => handleScroll("left")}
            className="p-2 rounded-xl bg-[#1A1A1A] text-slate-200 border border-[#313131] hover:border-[#E50914] transition-colors"
            aria-label="Scroll cast left"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>

          <motion.button
            whileHover={reducedMotion ? {} : { scale: 1.1 }}
            whileTap={reducedMotion ? {} : { scale: 0.92 }}
            type="button"
            onClick={() => handleScroll("right")}
            className="p-2 rounded-xl bg-[#1A1A1A] text-slate-200 border border-[#313131] hover:border-[#E50914] transition-colors"
            aria-label="Scroll cast right"
          >
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Horizontally Scrolling Cast Cards - Compact & Balanced */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-3.5 overflow-x-auto pb-4 pt-1 snap-x scrollbar-thin scrollbar-thumb-[#303030] scrollbar-track-[#080808] scroll-smooth"
      >
        {cast.map((person, idx) => (
          <motion.div
            key={person.id}
            initial={reducedMotion ? false : { opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.45,
              delay: reducedMotion ? 0 : Math.min(idx * 0.05, 0.3),
              ease: "easeOut",
            }}
            whileHover={
              reducedMotion
                ? {}
                : {
                    y: -5,
                    scale: 1.03,
                    transition: { duration: 0.25 },
                  }
            }
            className="w-32 sm:w-36 flex-shrink-0 snap-start group"
          >
            <Link
              href={`/actors/${person.id}`}
              className="flex flex-col h-full rounded-2xl bg-[#1A1A1A] border border-[#303030] hover:border-[#E50914] hover:shadow-[0_0_20px_rgba(229,9,20,0.45)] overflow-hidden transition-all duration-300"
            >
              {/* Photo with zoom */}
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#080808]">
                {person.profilePath ? (
                  <img
                    src={person.profilePath}
                    alt={person.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#121212] text-slate-500">
                    <Users className="w-8 h-8" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent opacity-80" />
              </div>

              {/* Names */}
              <div className="p-2.5 space-y-0.5">
                <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                  {person.name}
                </h4>
                <p className="text-[10px] sm:text-[11px] text-[#B3B3B3] truncate">
                  {person.character || "Cast Member"}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* View All Cast Modal */}
      {showAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-2xl max-h-[85vh] rounded-3xl bg-[#121212] border border-[#303030] p-6 shadow-2xl flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-[#303030] pb-3">
              <h3 className="text-xl font-bold text-white">Full Cast &amp; Crew</h3>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="px-3 py-1.5 rounded-xl bg-[#1A1A1A] border border-[#303030] text-white hover:bg-[#303030] hover:text-[#FF3030] text-xs font-bold transition-colors"
              >
                Close ✕
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-[#303030]">
              {cast.map((person) => (
                <Link
                  key={person.id}
                  href={`/actors/${person.id}`}
                  onClick={() => setShowAllModal(false)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#242424] border border-[#303030] transition-colors group"
                >
                  {person.profilePath ? (
                    <img
                      src={person.profilePath}
                      alt={person.name}
                      className="w-10 h-10 rounded-full object-cover border border-[#303030]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#121212] flex items-center justify-center text-xs text-slate-400">
                      ★
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-[#FF3030] truncate">
                      {person.name}
                    </p>
                    <p className="text-xs text-[#B3B3B3] truncate">
                      {person.character}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
