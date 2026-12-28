"use client";

import React, { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/routing";
import { Star, Play, Bookmark, Check, Plus, Film, Info, X } from "lucide-react";
import { MovieDetails } from "@/lib/data/movie-repository";
import { TrailerModal } from "@/components/common/TrailerModal";
import {
  getWatchlistSnapshot,
  subscribeToWatchlist,
  toggleWatchlist,
  initializeWatchlist,
} from "@/lib/watchlist/repository";
import { triggerToast } from "@/components/common/ToastProvider";
import { getOfficialMoviePoster } from "@/lib/data/official-movie-assets";

interface MovieCardProps {
  movie: MovieDetails;
  onPrefetch?: (movie: MovieDetails) => void;
  index?: number;
}

export function MovieCard({ movie, onPrefetch, index = 0 }: MovieCardProps) {
  const reducedMotion = useReducedMotion();
  const [isHydrated, setIsHydrated] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const actorId = `movie:${movie.slug}`;

  useEffect(() => {
    const syncRating = () => {
      try {
        const stored = localStorage.getItem("cineverse_movie_ratings");
        if (!stored) {
          setUserRating(null);
          return;
        }
        const parsed = JSON.parse(stored) as Record<string, unknown>;
        const raw = parsed[movie.slug];
        if (typeof raw === "number") {
          setUserRating(raw > 5 ? Math.round(raw / 2) : raw);
        } else {
          setUserRating(null);
        }
      } catch {
        // Ignore storage errors
      }
    };
    syncRating();
    const handleUpdate = () => syncRating();
    window.addEventListener("cineverse:ratings-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("cineverse:ratings-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [movie.slug]);

  const handleSelectStarRating = (starValue: number) => {
    try {
      const stored = localStorage.getItem("cineverse_movie_ratings");
      const ratings = stored ? (JSON.parse(stored) as Record<string, number>) : {};
      ratings[movie.slug] = starValue * 2;
      localStorage.setItem("cineverse_movie_ratings", JSON.stringify(ratings));
      window.dispatchEvent(new Event("cineverse:ratings-updated"));
    } catch {
      // Ignore storage errors
    }
    setUserRating(starValue);
    setHoverRating(null);
    setIsRatingOpen(false);
    triggerToast(`You rated "${movie.title}" ${starValue}/5 stars.`, "success");
  };

  const handleClearStarRating = () => {
    try {
      const stored = localStorage.getItem("cineverse_movie_ratings");
      if (stored) {
        const ratings = JSON.parse(stored) as Record<string, number>;
        delete ratings[movie.slug];
        localStorage.setItem("cineverse_movie_ratings", JSON.stringify(ratings));
        window.dispatchEvent(new Event("cineverse:ratings-updated"));
      }
    } catch {
      // Ignore storage errors
    }
    setUserRating(null);
    setHoverRating(null);
    setIsRatingOpen(false);
    triggerToast(`Rating cleared for "${movie.title}".`, "info");
  };

  useEffect(() => {
    setIsHydrated(true);
    const checkStatus = () => {
      const saved = getWatchlistSnapshot().some((item) => item.actorId === actorId);
      setInWatchlist(saved);
    };
    const unsubscribe = subscribeToWatchlist(checkStatus);
    void initializeWatchlist().then(checkStatus).catch(() => {});
    return () => {
      unsubscribe();
    };
  }, [actorId]);

  const handleToggleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const nextState = await toggleWatchlist({
        id: actorId,
        slug: movie.slug,
        name: movie.title,
        profileImage: movie.poster,
      });
      setInWatchlist(nextState);
      triggerToast(
        nextState
          ? `"${movie.title}" added to your Watchlist.`
          : `"${movie.title}" removed from your Watchlist.`,
        nextState ? "success" : "info"
      );
    } catch {
      triggerToast("Unable to update watchlist.", "error");
    }
  };

  const handlePrefetch = () => {
    if (onPrefetch) {
      onPrefetch(movie);
    }
  };

  return (
    <>
      <motion.article
        data-hydrated={isHydrated ? "true" : "false"}
        layout
        variants={{
          hidden: { opacity: 0, y: 20, scale: 0.97 },
          visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              duration: 0.4,
              delay: reducedMotion ? 0 : Math.min(index * 0.05, 0.25),
              ease: [0.22, 1, 0.36, 1],
            },
          },
        }}
        whileHover={
          reducedMotion
            ? undefined
            : {
                scale: 1.04,
                y: -5,
                transition: { type: "spring", stiffness: 350, damping: 25 },
              }
        }
        className="group relative isolate z-0 hover:z-20 rounded-xl transition-shadow duration-300 flex flex-col h-full"
      >
        <div
          onMouseEnter={handlePrefetch}
          className="relative flex flex-col h-full overflow-hidden rounded-xl border border-[#2B2B2B] bg-[#1A1A1A] transition-all duration-300 group-hover:border-[#E50914]/70 group-hover:shadow-[0_0_20px_rgba(229,9,20,0.4)] shadow-lg"
        >
          {/* Movie Poster Container - 2:3 Aspect Ratio */}
          <div data-cinema-surface="dark" className="relative aspect-[2/3] w-full overflow-hidden bg-[#0d0d0d]">
            <Link
              href={`/movies/${movie.slug}`}
              onMouseEnter={handlePrefetch}
              onFocus={handlePrefetch}
              aria-label={`View details for ${movie.title}`}
              className="absolute inset-0 z-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914]"
            >
              <img
                src={movie.poster}
                alt={`${movie.title} poster`}
                loading="lazy"
                onError={(e) => {
                  if (e.currentTarget.dataset.fallbackApplied) return;
                  e.currentTarget.dataset.fallbackApplied = "1";
                  const params = new URLSearchParams({
                    title: movie.title,
                    year: String(movie.releaseYear || ""),
                    lang: movie.language || "Cinema",
                    genre: movie.genres[0] || "Feature Film",
                    director: movie.director || "",
                    rating: movie.rating ? movie.rating.toFixed(1) : "",
                  });
                  e.currentTarget.src = `/api/poster?${params.toString()}`;
                }}
                className="h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-108 group-hover:brightness-105"
              />
            </Link>

            {/* Folded Top-Left Bookmark Ribbon */}
            <button
              type="button"
              onClick={handleToggleWatchlist}
              className={`absolute top-0 left-0 z-20 w-8 h-10 flex flex-col items-center justify-start pt-1 transition-all duration-200 cursor-pointer shadow-md ${
                inWatchlist
                  ? "bg-[#E50914] text-white hover:bg-[#FF3030]"
                  : "bg-black/65 text-white/90 hover:bg-black/85 hover:text-[#E50914] backdrop-blur-[2px]"
              }`}
              style={{
                clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
              }}
              title={inWatchlist ? "In Watchlist" : "Add to Watchlist"}
              aria-label={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
            >
              {inWatchlist ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : (
                <Plus className="w-4 h-4 stroke-[2.5]" />
              )}
            </button>

            {/* Center Quick Play Trailer Icon on Hover */}
            <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-black/40 backdrop-blur-[1px]">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTrailerOpen(true);
                }}
                className="pointer-events-auto p-3.5 rounded-full bg-[#E50914] text-white shadow-[0_0_20px_rgba(229,9,20,0.7)] hover:scale-115 hover:bg-[#FF3030] transition-all duration-200 flex items-center justify-center"
                aria-label={`Play YouTube trailer for ${movie.title}`}
                title="Play Trailer"
              >
                <Play className="w-5 h-5 fill-white ml-0.5" />
              </button>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-3 flex-1 flex flex-col justify-between gap-2 bg-[#1A1A1A]">
            <div className="space-y-1.5">
              {/* Rating & Rate Star Row */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-bold text-white">
                  <Star className="w-4 h-4 fill-[#FF3030] text-[#FF3030]" />
                  <span className="tabular-nums text-sm">{movie.rating.toFixed(1)}</span>
                  <span className="text-[11px] text-[#8C8C8C] font-normal">/ 10</span>
                </div>

                {/* Rate Button - opens manual star picker without auto-rating */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsRatingOpen((prev) => !prev);
                    setHoverRating(null);
                  }}
                  aria-expanded={isRatingOpen}
                  aria-label={
                    userRating
                      ? `Rate ${movie.title} (currently ${userRating} of 5 stars)`
                      : `Rate ${movie.title}`
                  }
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    userRating
                      ? "text-[#FF3030] bg-[#E50914]/15"
                      : "text-slate-300 hover:text-[#FF3030] hover:bg-[#E50914]/10"
                  }`}
                  title="Rate this movie by clicking stars"
                >
                  <Star className={`w-3.5 h-3.5 ${userRating ? "fill-[#FF3030] text-[#FF3030]" : ""}`} />
                  <span>{userRating ? `${userRating}/5` : "Rate"}</span>
                </button>
              </div>

              {/* Manual Star Rating Picker */}
              {isRatingOpen && (
                <div
                  role="group"
                  aria-label={`Choose star rating for ${movie.title}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      setIsRatingOpen(false);
                      setHoverRating(null);
                    }
                  }}
                  className="flex items-center justify-between gap-1 rounded-lg border border-[#E50914]/35 bg-[#121212] px-2 py-1.5"
                >
                  <div
                    className="flex items-center gap-0.5"
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const activeStars = hoverRating ?? userRating ?? 0;
                      const isFilled = starValue <= activeStars;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onMouseEnter={() => setHoverRating(starValue)}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSelectStarRating(starValue);
                          }}
                          aria-label={`Select ${starValue} of 5 stars`}
                          className="p-0.5 rounded transition-transform hover:scale-115 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914] cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 transition-colors ${
                              isFilled
                                ? "fill-[#FF3030] text-[#FF3030]"
                                : "text-slate-500 hover:text-[#FF3030]"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  {userRating !== null ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleClearStarRating();
                      }}
                      aria-label={`Clear rating for ${movie.title}`}
                      className="text-[10px] font-semibold text-slate-400 hover:text-white px-1 py-0.5 rounded cursor-pointer"
                    >
                      Clear
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsRatingOpen(false);
                        setHoverRating(null);
                      }}
                      aria-label="Close rating stars"
                      className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Movie Title */}
              <h3 className="font-semibold text-sm text-white group-hover:text-white transition-colors line-clamp-1 leading-snug">
                <Link
                  href={`/movies/${movie.slug}`}
                  onMouseEnter={handlePrefetch}
                  onFocus={handlePrefetch}
                  className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E50914]"
                >
                  {movie.title}
                </Link>
              </h3>

              {/* Release Year & Genres */}
              <p className="text-[11px] text-[#8C8C8C] truncate">
                {movie.releaseYear} • {movie.genres.slice(0, 2).join(", ") || movie.director}
              </p>
            </div>

            {/* Action Buttons: Watchlist Button & Watch Trailer Button */}
            <div className="space-y-1.5 pt-2 border-t border-[#2B2B2B]">
              <button
                type="button"
                onClick={handleToggleWatchlist}
                className={`w-full py-1.5 px-3 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  inWatchlist
                    ? "bg-[#E50914]/20 text-[#FF3030] border border-[#E50914]/40 hover:bg-[#E50914]/30"
                    : "bg-[#252525] text-white hover:bg-[#2F2F2F] hover:text-[#FF3030]"
                }`}
              >
                {inWatchlist ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>In Watchlist</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Watchlist</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTrailerOpen(true);
                }}
                className="w-full py-1.5 px-3 rounded text-xs font-semibold text-white/90 hover:text-white hover:bg-[#E50914]/20 border border-white/10 hover:border-[#E50914]/50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current text-[#E50914]" />
                <span>Trailer</span>
              </button>
            </div>
          </div>
        </div>
      </motion.article>

      {/* Verified YouTube Trailer Modal */}
      <TrailerModal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        trailerKey={movie.trailerKey || movie.slug}
        title={movie.title}
        slug={movie.slug}
        language={movie.language}
        backdropUrl={movie.backdrop}
        posterUrl={movie.poster}
        releaseYear={movie.releaseYear}
        genres={movie.genres}
      />
    </>
  );
}
