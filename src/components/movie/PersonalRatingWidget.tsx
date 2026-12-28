"use client";

import React, { useState, useEffect } from "react";
import { Star, Sparkles, X, Check, Award, ThumbsUp } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { triggerToast } from "@/components/common/ToastProvider";

interface PersonalRatingWidgetProps {
  movieSlug: string;
  movieTitle: string;
  imdbRating?: number;
}

const FIVE_STAR_LABELS: Record<number, string> = {
  1: "Poor (2/10)",
  2: "Fair (4/10)",
  3: "Good (6/10)",
  4: "Very Good (8/10)",
  5: "Masterpiece (10/10)",
};

export function PersonalRatingWidget({
  movieSlug,
  movieTitle,
  imdbRating = 8.5,
}: PersonalRatingWidgetProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [lastRatedStar, setLastRatedStar] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    try {
      const stored = localStorage.getItem("cineverse_movie_ratings");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed[movieSlug] === "number") {
          // Normalize to 1-5 scale
          const raw = parsed[movieSlug];
          setRating(raw > 5 ? Math.round(raw / 2) : raw);
        }
      }
    } catch {
      // Ignore
    }
  }, [movieSlug]);

  const handleRate = (value: number) => {
    try {
      const stored = localStorage.getItem("cineverse_movie_ratings");
      const ratings = stored ? JSON.parse(stored) : {};
      ratings[movieSlug] = value * 2; // Store as 10-point scale for compatibility
      localStorage.setItem("cineverse_movie_ratings", JSON.stringify(ratings));

      setRating(value);
      setLastRatedStar(value);
      setTimeout(() => setLastRatedStar(null), 600);

      triggerToast(`Rating submitted! You rated ${movieTitle} ${value}/5 stars.`, "success");
    } catch {
      triggerToast("Failed to save rating.", "error");
    }
  };

  const handleClear = () => {
    try {
      const stored = localStorage.getItem("cineverse_movie_ratings");
      if (stored) {
        const ratings = JSON.parse(stored);
        delete ratings[movieSlug];
        localStorage.setItem("cineverse_movie_ratings", JSON.stringify(ratings));
      }
      setRating(null);
      triggerToast("Rating removed.", "info");
    } catch {
      // Ignore
    }
  };

  const activeValue = hoverRating ?? rating ?? 0;

  return (
    <div className="rounded-3xl border border-cine-border/80 bg-gradient-to-br from-cine-900/90 via-[#0d101d]/90 to-cine-900/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl space-y-6">
      {/* Header comparison: Global Score vs User Personal Rating */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E50914]/15 border border-[#E50914]/30 text-[#FF3030] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#E50914]" />
            <span>Audience &amp; Critic Score</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Ratings &amp; Personal Score
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Compare the global audience score with your personal rating verdict.
          </p>
        </div>

        {/* Dual Scores Badge Box */}
        <div className="flex items-center gap-3">
          {/* Official Score */}
          <div className="px-4 py-2.5 rounded-2xl bg-black/60 border border-[#E50914]/40 text-center flex flex-col items-center shadow-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FF3030]">
              Global Rating
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              <Star className="w-4 h-4 fill-[#FF3030] text-[#FF3030]" />
              <span className="text-base sm:text-lg font-black text-white tabular-nums">
                {imdbRating.toFixed(1)}
              </span>
              <span className="text-xs text-slate-400 font-medium">/ 10</span>
            </div>
          </div>

          {/* User Personal Verdict */}
          <div className="px-4 py-2.5 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 text-center flex flex-col items-center shadow-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FF3030]">
              Your Score
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              <Star
                className={`w-4 h-4 ${
                  rating ? "fill-[#E50914] text-[#E50914]" : "text-slate-600"
                }`}
              />
              <span className="text-base sm:text-lg font-black text-white tabular-nums">
                {rating ? `${rating} ★` : "—"}
              </span>
              <span className="text-xs text-[#B3B3B3] font-medium">
                {rating ? "/ 5" : "Not rated"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Star Interactive Rating Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-extrabold text-white">
            {rating ? "Your Verdict Saved" : "Tap a star to rate this title"}
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {activeValue > 0
              ? FIVE_STAR_LABELS[activeValue]
              : "Rate from 1 (Poor) to 5 (Masterpiece)"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Stars */}
          <div className="flex items-center gap-1 bg-black/40 px-3 py-2 rounded-2xl border border-white/10">
            {[1, 2, 3, 4, 5].map((starValue) => {
              const isFilled = activeValue >= starValue;
              const isBouncing = lastRatedStar === starValue;

              return (
                <motion.button
                  key={starValue}
                  type="button"
                  onMouseEnter={() => setHoverRating(starValue)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => handleRate(starValue)}
                  whileHover={reducedMotion ? {} : { scale: 1.25, y: -2 }}
                  whileTap={reducedMotion ? {} : { scale: 0.9 }}
                  animate={
                    isBouncing && !reducedMotion
                      ? {
                          scale: [1, 1.45, 1],
                          transition: { duration: 0.4 },
                        }
                      : {}
                  }
                  className="p-1 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914]"
                  aria-label={`Rate ${starValue} of 5 stars: ${FIVE_STAR_LABELS[starValue]}`}
                >
                  <Star
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors duration-150 ${
                      isFilled
                        ? "fill-[#E50914] text-[#E50914] drop-shadow-[0_0_10px_rgba(229,9,20,0.6)]"
                        : "text-slate-600 hover:text-slate-400"
                    }`}
                  />
                </motion.button>
              );
            })}
          </div>

          {rating && (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all flex items-center gap-1"
              title="Clear rating"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
