"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Link } from "@/i18n/routing";
import { MovieDetails } from "@/lib/data/movie-repository";
import { useLocale, useTranslations } from "next-intl";
import {
  extractMovieHeroTheme,
  getInitialHeroTheme,
  HeroColorTheme,
} from "@/lib/video/hero-color-theme";
import { HeroAtmosphere } from "@/components/home/hero/HeroAtmosphere";
import { HeroLivingTitle } from "@/components/home/hero/HeroLivingTitle";
import {
  getHeroTrailerExternalUrl,
  HeroTrailerHandle,
  HeroTrailerStage,
  HeroTrailerStatus,
} from "@/components/home/hero/HeroTrailerStage";
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Film,
  Pause,
  Play,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

interface CinematicHeroProps {
  featuredMovies: MovieDetails[];
}

const AUTO_ROTATE_MS = 8500;
const FALLBACK_BACKDROP =
  "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg";
const FALLBACK_POSTER =
  "https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg";

const SUPPORTED_GENRE_KEYS = new Set([
  "Biography",
  "Drama",
  "History",
  "Sci-Fi",
  "Action",
  "Adventure",
  "Fantasy",
  "Comedy",
  "Crime",
  "Thriller",
  "Romance",
  "Sport",
  "Music",
  "Mystery",
  "Horror",
  "Animation",
]);

export function CinematicHero({ featuredMovies }: CinematicHeroProps) {
  const locale = useLocale();
  const tHero = useTranslations("hero");
  const tGenres = useTranslations("genres");
  const movies = featuredMovies.slice(0, 6);
  const reducedMotion = useReducedMotion();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isTrailerActive, setIsTrailerActive] = useState(false);
  const [trailerReady, setTrailerReady] = useState(false);
  const [trailerStatus, setTrailerStatus] = useState<HeroTrailerStatus>("loading");
  const [isMuted, setIsMuted] = useState(true);
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const safeIndex = movies.length > 0 ? currentIndex % movies.length : 0;
  const currentMovie = movies[safeIndex];

  const [theme, setTheme] = useState<HeroColorTheme>(() =>
    currentMovie
      ? getInitialHeroTheme(currentMovie.slug, currentMovie.genres)
      : getInitialHeroTheme("oppenheimer", ["Drama"])
  );

  const containerRef = useRef<HTMLElement>(null);
  const trailerRef = useRef<HeroTrailerHandle>(null);

  // Subtle vertical parallax on backdrop image
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const backdropParallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    reducedMotion ? ["0%", "0%"] : ["0%", "14%"]
  );

  // Dynamically extract or derive dominant color atmosphere when featured movie changes
  useEffect(() => {
    if (!currentMovie) return;
    let cancelled = false;

    setTheme(getInitialHeroTheme(currentMovie.slug, currentMovie.genres));

    extractMovieHeroTheme(
      currentMovie.slug,
      currentMovie.poster || currentMovie.backdrop,
      currentMovie.genres
    ).then((resolvedTheme) => {
      if (!cancelled) {
        setTheme(resolvedTheme);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentMovie]);

  // Auto-advance featured movies when idle and not hovered
  useEffect(() => {
    if (movies.length <= 1 || isTrailerActive || isHovering || reducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [movies.length, isTrailerActive, isHovering, reducedMotion]);

  const handleCloseTrailer = useCallback(() => {
    setIsTrailerActive(false);
    setTrailerReady(false);
    setTrailerStatus("loading");
  }, []);

  const handleStartTrailer = useCallback(() => {
    setTrailerReady(false);
    setTrailerStatus("loading");
    setIsTrailerActive(true);
  }, []);

  const handleSelectMovie = useCallback(
    (index: number, autoStartTrailer = false) => {
      if (index === safeIndex && !autoStartTrailer) return;
      setCurrentIndex(index);
      if (autoStartTrailer) {
        setTrailerReady(false);
        setTrailerStatus("loading");
        setIsTrailerActive(true);
      } else if (isTrailerActive) {
        setTrailerReady(false);
        setTrailerStatus("loading");
      }
    },
    [safeIndex, isTrailerActive]
  );

  const handlePrev = useCallback(() => {
    if (movies.length <= 1) return;
    const nextIdx = safeIndex === 0 ? movies.length - 1 : safeIndex - 1;
    handleSelectMovie(nextIdx);
  }, [movies.length, safeIndex, handleSelectMovie]);

  const handleNext = useCallback(() => {
    if (movies.length <= 1) return;
    const nextIdx = (safeIndex + 1) % movies.length;
    handleSelectMovie(nextIdx);
  }, [movies.length, safeIndex, handleSelectMovie]);

  const handleTogglePlayPause = useCallback(() => {
    if (!trailerRef.current) return;
    if (trailerStatus === "paused") {
      trailerRef.current.play();
    } else {
      trailerRef.current.pause();
    }
  }, [trailerStatus]);

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    trailerRef.current?.setMuted(next);
  }, [isMuted]);

  const handleVideoReady = useCallback(() => {
    setTrailerReady(true);
  }, []);

  if (!currentMovie) {
    return null;
  }

  const trailerSource = currentMovie.trailerKey ?? null;
  const externalYouTubeUrl = getHeroTrailerExternalUrl(trailerSource);
  const showingLiveVideo =
    isTrailerActive && trailerReady && trailerStatus !== "error";

  const localizedTitle =
    currentMovie.alternateTitles?.[locale] || currentMovie.title;
  const localizedOverview =
    currentMovie.localizedOverviews?.[locale] ||
    currentMovie.overview ||
    tHero("fallbackOverview");

  const runtimeLabel = currentMovie.runtime
    ? tHero("runtime", {
        hours: Math.floor(currentMovie.runtime / 60),
        minutes: currentMovie.runtime % 60,
      })
    : null;

  return (
    <motion.section
      ref={containerRef}
      aria-label="Featured Cinema Hero"
      data-hydrated={isHydrated ? "true" : "false"}
      initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reducedMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
      tabIndex={0}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onFocusCapture={() => setIsHovering(true)}
      onBlurCapture={() => setIsHovering(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && isTrailerActive) {
          e.preventDefault();
          handleCloseTrailer();
          return;
        }
        if (e.target !== e.currentTarget) return;
        if (e.key === "ArrowLeft") handlePrev();
        if (e.key === "ArrowRight") handleNext();
      }}
      style={
        {
          "--hero-rgb": theme.primaryRgb,
          "--hero-rgb-2": theme.secondaryRgb,
          borderColor: `rgba(${theme.primaryRgb}, 0.28)`,
          boxShadow: `0 25px 70px -18px rgba(0, 0, 0, 0.85), 0 0 45px -12px rgba(${theme.primaryRgb}, 0.25)`,
        } as React.CSSProperties
      }
      className="cinematic-hero-stage relative isolate flex min-h-[560px] w-full flex-col justify-between overflow-hidden rounded-3xl border bg-[#06060a] text-white outline-none transition-[border-color,box-shadow] duration-1000 focus-visible:ring-2 focus-visible:ring-white/80 sm:min-h-[630px] lg:min-h-[690px]"
    >
      {/* ================================================================ */}
      {/* 1. BACKGROUND LAYER: MOVIE BACKDROP (Smooth fade on trailer play) */}
      {/* ================================================================ */}
      <motion.div
        style={{ y: backdropParallaxY }}
        className={`pointer-events-none absolute inset-0 z-[1] overflow-hidden will-change-transform transition-opacity duration-1000 ease-out ${
          showingLiveVideo ? "opacity-0" : "opacity-100"
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`backdrop-${currentMovie.slug}`}
            initial={reducedMotion ? false : { opacity: 0, scale: 1.09 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    scale: [1.09, 1.01],
                    transition: {
                      opacity: { duration: 0.75, ease: "easeOut" },
                      scale: { duration: 10, ease: "easeOut" },
                    },
                  }
            }
            exit={reducedMotion ? undefined : { opacity: 0, transition: { duration: 0.5 } }}
            className="absolute inset-0"
          >
            <img
              src={currentMovie.backdrop || currentMovie.poster}
              alt={`${localizedTitle} cinematic backdrop`}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_BACKDROP;
              }}
              className="h-full w-full object-cover object-center brightness-[0.58] contrast-[1.06]"
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* ================================================================ */}
      {/* 2. INLINE HERO TRAILER STAGE (Strictly within hero boundaries)   */}
      {/* ================================================================ */}
      <AnimatePresence>
        {isTrailerActive && (
          <motion.div
            key={`trailer-stage-${currentMovie.slug}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.75, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
          >
            <HeroTrailerStage
              ref={trailerRef}
              source={trailerSource}
              title={localizedTitle}
              initialMuted={isMuted}
              onStatusChange={setTrailerStatus}
              onVideoReady={handleVideoReady}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================ */}
      {/* 3. ATMOSPHERIC EFFECTS & DYNAMIC COLOR LIGHTING                  */}
      {/* ================================================================ */}
      <HeroAtmosphere theme={theme} isTrailerActive={showingLiveVideo} />

      {/* ================================================================ */}
      {/* 4. TOP TRANSPARENT BAR: MOVIE NAVIGATION                         */}
      {/* ================================================================ */}
      <div className="relative z-20 flex items-center justify-end gap-3 px-5 pt-5 sm:px-8 sm:pt-7 lg:px-12">
        {/* Prev / Next Feature Arrows */}
        {movies.length > 1 && (
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={reducedMotion ? undefined : { scale: 1.08 }}
              whileTap={reducedMotion ? undefined : { scale: 0.92 }}
              type="button"
              onClick={handlePrev}
              aria-label="Previous Featured Movie"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-white/50 hover:bg-black/70 sm:h-10 sm:w-10"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileHover={reducedMotion ? undefined : { scale: 1.08 }}
              whileTap={reducedMotion ? undefined : { scale: 0.92 }}
              type="button"
              onClick={handleNext}
              aria-label="Next Featured Movie"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-white/50 hover:bg-black/70 sm:h-10 sm:w-10"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* 5. MAIN TRANSPARENT OVERLAY CONTENT + INTEGRATED MOVIE DOCK      */}
      {/* ================================================================ */}
      <div className="relative z-20 mt-auto flex flex-col gap-6 px-5 pb-6 pt-12 sm:px-8 sm:pb-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-12 lg:pb-10">
        {/* Left: Living Title, Metadata, Synopsis & Controls */}
        <div className="min-w-0 flex-1 max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentMovie.slug}-${locale}`}
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              className="space-y-3.5 sm:space-y-4"
            >
              {/* Staggered Metadata Pills (Rating, Year, Runtime, Genres) */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.45, delay: 0.06 }}
                className="flex flex-wrap items-center gap-2"
              >
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold text-white backdrop-blur-md"
                  style={{
                    backgroundColor: `rgba(${theme.primaryRgb}, 0.22)`,
                    borderColor: `rgba(${theme.primaryRgb}, 0.55)`,
                    boxShadow: `0 0 18px -4px rgba(${theme.primaryRgb}, 0.5)`,
                  }}
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>★ {currentMovie.rating.toFixed(1)}</span>
                </span>

                <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-semibold text-white/95 backdrop-blur-md">
                  {currentMovie.releaseYear}
                </span>

                {runtimeLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur-md">
                    <Clock className="h-3 w-3 text-white/70" />
                    <span>{runtimeLabel}</span>
                  </span>
                )}

                {currentMovie.genres?.slice(0, 3).map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur-md"
                  >
                    {SUPPORTED_GENRE_KEYS.has(genre) ? tGenres(genre) : genre}
                  </span>
                ))}
              </motion.div>

              {/* Living Movie Title with Letter-by-Letter Reveal */}
              <div>
                <h1
                  className={`font-black tracking-tight text-white transition-all duration-500 ${
                    showingLiveVideo
                      ? "text-2xl leading-[1.08] sm:text-4xl lg:text-5xl"
                      : "text-3xl leading-[1.04] sm:text-5xl lg:text-6xl"
                  }`}
                >
                  <HeroLivingTitle
                    text={localizedTitle}
                    theme={theme}
                    delay={0.12}
                    compact={showingLiveVideo}
                  />
                </h1>

                {currentMovie.director && !showingLiveVideo && (
                  <motion.p
                    initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.45, delay: 0.28 }}
                    className="mt-1.5 text-xs font-semibold tracking-wide text-white/80 sm:text-sm"
                  >
                    {tHero("directedBy")}{" "}
                    <span
                      className="font-bold"
                      style={{ color: theme.accentHex }}
                    >
                      {currentMovie.director}
                    </span>
                  </motion.p>
                )}
              </div>

              {/* Movie Overview (Smoothly fades away while video plays so trailer takes center stage) */}
              <AnimatePresence initial={false}>
                {!showingLiveVideo && (
                  <motion.p
                    key="hero-overview"
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -8, height: 0, marginTop: 0 }
                    }
                    transition={{
                      duration: reducedMotion ? 0 : 0.5,
                      delay: 0.34,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="line-clamp-3 max-w-xl text-sm leading-relaxed text-white/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-base"
                  >
                    {localizedOverview}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Unavailable Trailer Notice (Displayed gracefully over backdrop if stream fails) */}
              {isTrailerActive && trailerStatus === "error" && (
                <motion.div
                  role="status"
                  aria-live="polite"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex max-w-lg flex-wrap items-center gap-3 rounded-2xl border border-red-400/35 bg-black/65 px-4 py-2.5 text-xs text-white/90 backdrop-blur-md"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{tHero("trailerUnavailable")}</span>
                  {externalYouTubeUrl && (
                    <a
                      href={externalYouTubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-white underline decoration-white/40 underline-offset-4 hover:text-amber-300"
                    >
                      <span>{tHero("openYouTube")}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </motion.div>
              )}

              {/* Staggered Action & Trailer Playback Controls */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.45,
                  delay: 0.44,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3"
              >
                {!isTrailerActive ? (
                  <>
                    <motion.button
                      whileHover={reducedMotion ? undefined : { scale: 1.04, y: -1 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                      type="button"
                      onClick={handleStartTrailer}
                      style={{
                        background: `linear-gradient(135deg, rgb(${theme.primaryRgb}) 0%, rgb(${theme.secondaryRgb}) 100%)`,
                        boxShadow: `0 10px 30px -6px rgba(${theme.primaryRgb}, 0.65)`,
                      }}
                      className="inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-extrabold text-white transition-[box-shadow,filter] duration-300 hover:brightness-110 sm:text-base"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/25">
                        <Play className="ml-0.5 h-3 w-3 fill-white text-white" />
                      </span>
                      <span>{tHero("watchTrailer")}</span>
                    </motion.button>

                    <motion.div
                      whileHover={reducedMotion ? undefined : { scale: 1.03, y: -1 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    >
                      <Link
                        href={`/movies/${currentMovie.slug}`}
                        className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-5 py-3 text-sm font-bold text-white backdrop-blur-md transition-colors hover:border-white/55 hover:bg-black/65 sm:text-base"
                      >
                        <span>{tHero("viewDetails")}</span>
                        <ArrowRight
                          className="h-4 w-4"
                          style={{ color: theme.accentHex }}
                        />
                      </Link>
                    </motion.div>
                  </>
                ) : (
                  <>
                    {trailerStatus !== "error" && (
                      <>
                        {/* Play / Pause Control */}
                        <motion.button
                          whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                          type="button"
                          onClick={handleTogglePlayPause}
                          aria-label={
                            trailerStatus === "paused"
                              ? tHero("playTrailer")
                              : tHero("pauseTrailer")
                          }
                          style={{
                            backgroundColor: `rgba(${theme.primaryRgb}, 0.88)`,
                            boxShadow: `0 6px 22px -4px rgba(${theme.primaryRgb}, 0.55)`,
                          }}
                          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-md transition hover:brightness-110 sm:text-sm"
                        >
                          {trailerStatus === "paused" ? (
                            <>
                              <Play className="ml-0.5 h-4 w-4 fill-current" />
                              <span>{tHero("play")}</span>
                            </>
                          ) : (
                            <>
                              <Pause className="h-4 w-4 fill-current" />
                              <span>{tHero("pause")}</span>
                            </>
                          )}
                        </motion.button>

                        {/* Mute / Unmute Control */}
                        <motion.button
                          whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                          type="button"
                          onClick={handleToggleMute}
                          aria-label={
                            isMuted ? tHero("unmuteTrailer") : tHero("muteTrailer")
                          }
                          className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/50 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-white/55 hover:bg-black/70 sm:text-sm"
                        >
                          {isMuted ? (
                            <>
                              <VolumeX className="h-4 w-4 text-amber-300" />
                              <span>{tHero("unmute")}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-4 w-4 text-emerald-300" />
                              <span>{tHero("mute")}</span>
                            </>
                          )}
                        </motion.button>
                      </>
                    )}

                    {/* Close Trailer Control (Restores original backdrop & hero content) */}
                    <motion.button
                      whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={handleCloseTrailer}
                      aria-label={tHero("closeTrailer")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-white/60 hover:bg-black/80 sm:text-sm"
                    >
                      <X className="h-4 w-4" />
                      <span>{tHero("closeTrailer")}</span>
                    </motion.button>

                    <Link
                      href={`/movies/${currentMovie.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white/90 backdrop-blur-md transition hover:bg-white/20 sm:text-sm"
                    >
                      <span>{tHero("details")}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                )}
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right / Bottom: Sleek Integrated Featured Movie Selector Dock */}
        {movies.length > 1 && (
          <div
            aria-label="Featured movies switcher"
            className="w-full shrink-0 lg:w-auto lg:max-w-[360px]"
          >
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <Film className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
                {tHero("featuredReel")}
              </span>
              <Link
                href="/movies"
                className="text-[11px] font-semibold normal-case tracking-normal text-white/75 transition hover:text-white"
              >
                {tHero("allMovies")} →
              </Link>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:overflow-visible">
              {movies.map((movie, idx) => {
                const isSelected = idx === safeIndex;
                const itemTitle = movie.alternateTitles?.[locale] || movie.title;
                return (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => handleSelectMovie(idx, false)}
                    aria-current={isSelected ? "true" : undefined}
                    aria-label={`Select ${itemTitle}`}
                    style={
                      isSelected
                        ? {
                            borderColor: `rgba(${theme.primaryRgb}, 0.75)`,
                            backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`,
                            boxShadow: `0 0 22px -6px rgba(${theme.primaryRgb}, 0.55)`,
                          }
                        : undefined
                    }
                    className={`group relative flex min-w-[164px] shrink-0 items-center gap-2.5 overflow-hidden rounded-xl border p-2 text-left backdrop-blur-md transition-all duration-300 lg:min-w-0 ${
                      isSelected
                        ? "text-white"
                        : "border-white/15 bg-black/45 text-white/80 hover:border-white/35 hover:bg-black/65 hover:text-white"
                    }`}
                  >
                    <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-black/60">
                      <img
                        src={movie.poster}
                        alt={`${itemTitle} poster`}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_POSTER;
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold leading-tight text-white">
                        {itemTitle}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-[10px] text-white/65">
                        <span>{movie.releaseYear}</span>
                        <span>•</span>
                        <span className="font-bold text-amber-300">
                          ★ {movie.rating.toFixed(1)}
                        </span>
                      </span>
                    </span>

                    {/* Auto-advance progress bar for active item */}
                    {isSelected && !isTrailerActive && !isHovering && !reducedMotion && (
                      <span
                        key={`progress-${movie.slug}-${safeIndex}`}
                        aria-hidden="true"
                        className="hero-progress-fill absolute inset-x-0 bottom-0 h-[2px] origin-left"
                        style={{
                          background: `linear-gradient(90deg, rgb(${theme.primaryRgb}), rgb(${theme.secondaryRgb}))`,
                          animationDuration: `${AUTO_ROTATE_MS}ms`,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
