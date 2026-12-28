"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/routing";
import { MovieDetails } from "@/lib/data/movie-repository";
import {
  ChevronRight,
  Clock,
  Play,
  Share2,
  Star,
} from "lucide-react";
import { WatchlistToggle } from "@/components/watchlist/WatchlistToggle";
import { FavoriteToggle } from "@/components/movie/FavoriteToggle";
import { TrailerModal } from "@/components/common/TrailerModal";
import { MovieTitleLetterReveal } from "@/components/motion/MovieTitleLetterReveal";
import { triggerToast } from "@/components/common/ToastProvider";
import { CinematicVideoPlayer } from "@/components/video/CinematicVideoPlayer";
import { resolveExactTrailerKey } from "@/lib/video/trailer-resolver";

interface MovieDetailsHeroProps {
  movie: MovieDetails;
}

export function MovieDetailsHero({ movie }: MovieDetailsHeroProps) {
  const reducedMotion = useReducedMotion();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const staticTrailer =
    resolveExactTrailerKey(movie.trailerKey) ?? resolveExactTrailerKey(movie.slug);
  const [resolvedTrailer, setResolvedTrailer] = useState<string | null>(staticTrailer);

  useEffect(() => {
    if (staticTrailer) {
      setResolvedTrailer(staticTrailer);
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams({
      slug: movie.slug,
      title: movie.title,
      year: String(movie.releaseYear || ""),
      lang: movie.language || "",
    });
    fetch(`/api/trailer?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { trailerKey?: string | null } | null) => {
        if (!cancelled && data?.trailerKey) {
          setResolvedTrailer(data.trailerKey);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [staticTrailer, movie.slug, movie.title, movie.releaseYear, movie.language]);

  const handleShare = async () => {
    try {
      if (typeof window !== "undefined") {
        await navigator.clipboard.writeText(window.location.href);
        triggerToast("Movie link copied to clipboard!", "success");
      }
    } catch {
      triggerToast("Failed to copy link.", "error");
    }
  };

  const movieWatchlistEntry = {
    id: `movie:${movie.slug}`,
    slug: movie.slug,
    name: movie.title,
    profileImage: movie.poster,
  };

  const movieFavoriteEntry = {
    id: movie.id || movie.slug,
    slug: movie.slug,
    title: movie.title,
    poster: movie.poster,
  };

  return (
    <>
      <section
        aria-label={`${movie.title} movie details`}
        className="relative left-1/2 h-[78svh] min-h-[560px] max-h-[880px] w-screen -translate-x-1/2 overflow-hidden bg-black text-white"
      >
        {resolvedTrailer ? (
          <CinematicVideoPlayer
            source={resolvedTrailer}
            title={`${movie.title} trailer`}
            backdropUrl={movie.backdrop}
            posterUrl={movie.poster}
            autoplay
            muted
            aspectRatio="full"
            showCustomControls
            cinematicOverlay
            className="absolute inset-0 z-0"
          />
        ) : (
          <img
            src={movie.backdrop || movie.poster}
            alt={`${movie.title} backdrop`}
            className="absolute inset-0 z-0 h-full w-full object-cover object-center brightness-50"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[82%] bg-gradient-to-t from-black/90 via-black/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-gradient-to-r from-black/20 via-transparent to-transparent"
        />

        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between px-5 pb-24 pt-6 sm:px-10 sm:pb-10 sm:pt-8 lg:px-[max(5rem,calc((100vw-80rem)/2+2rem))]">
          <nav
            aria-label="Breadcrumb"
            className="pointer-events-auto flex items-center gap-2 text-xs font-medium text-white/75 drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)]"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-white/50" />
            <Link href="/movies" className="transition-colors hover:text-white">
              Movies
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-white/50" />
            <span className="max-w-[35vw] truncate text-white">
              {movie.title}
            </span>
          </nav>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto max-w-4xl"
          >
            <div className="movie-details-meta mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold sm:gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-white shadow-lg shadow-black/30 backdrop-blur-md">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                {movie.rating.toFixed(1)} / 10
              </span>
              <span className="rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-white shadow-lg shadow-black/30 backdrop-blur-md">
                {movie.releaseYear || "N/A"}
              </span>
              {movie.runtime && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-white shadow-lg shadow-black/30 backdrop-blur-md">
                  <Clock className="h-3.5 w-3.5 text-white/75" />
                  {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                </span>
              )}
              {movie.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-white shadow-lg shadow-black/30 backdrop-blur-md"
                >
                  {genre}
                </span>
              ))}
            </div>

            <h1 className="mb-2 text-4xl font-black leading-[1.05] tracking-tight text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.8)] sm:text-6xl lg:text-7xl">
              <MovieTitleLetterReveal
                text={movie.title}
                delay={0.25}
                highlightGlow={false}
              />
            </h1>
            <p className="mb-3 text-sm font-medium text-white/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base">
              Directed by{" "}
              <span className="font-bold text-white">{movie.director}</span>
            </p>
            <p
              className={`max-w-2xl text-sm leading-relaxed text-white/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base ${
                isOverviewExpanded ? "" : "line-clamp-3"
              }`}
            >
              {movie.overview ||
                "An exceptional cinematic spectacle waiting to be experienced."}
            </p>
            {movie.overview && movie.overview.length > 180 && (
              <button
                type="button"
                onClick={() => setIsOverviewExpanded((expanded) => !expanded)}
                className="mt-1 text-xs font-bold text-white/80 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white"
              >
                {isOverviewExpanded ? "Show Less" : "Read More"}
              </button>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <motion.button
                whileHover={reducedMotion ? {} : { scale: 1.04, y: -2 }}
                whileTap={reducedMotion ? {} : { scale: 0.96 }}
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-black shadow-lg shadow-black/25 transition-colors hover:bg-white/85"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Watch Trailer</span>
              </motion.button>
              <WatchlistToggle actor={movieWatchlistEntry} />
              <FavoriteToggle movie={movieFavoriteEntry} />
              <motion.button
                whileHover={reducedMotion ? {} : { scale: 1.05 }}
                whileTap={reducedMotion ? {} : { scale: 0.95 }}
                type="button"
                onClick={handleShare}
                className="rounded-full border border-white/25 bg-white/10 p-2.5 text-white shadow-lg shadow-black/10 backdrop-blur-md transition-colors hover:bg-white/20"
                title="Share Movie"
                aria-label="Share movie link"
              >
                <Share2 className="h-4 w-4" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      <TrailerModal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        trailerKey={movie.trailerKey || movie.slug}
        title={movie.title}
        slug={movie.slug}
        language={movie.language}
        releaseYear={movie.releaseYear}
        genres={movie.genres}
        backdropUrl={movie.backdrop}
        posterUrl={movie.poster}
      />
    </>
  );
}
