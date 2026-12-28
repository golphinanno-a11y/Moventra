"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X, Play, Film, Sparkles, Volume2, VolumeX, ExternalLink } from "lucide-react";
import { CinematicVideoPlayer, VideoPlaybackState } from "@/components/video/CinematicVideoPlayer";
import { getOfficialMoviePoster, getOfficialMovieBackdrop } from "@/lib/data/official-movie-assets";
import { playCinemaChimeBell, playCurtainMovementWhoosh } from "@/lib/audio/cinema-audio";
import {
  resolveExactTrailerKey,
  getYouTubeWatchUrl,
} from "@/lib/video/trailer-resolver";

interface CinemaCurtainRevealProps {
  isOpen: boolean;
  onClose: () => void;
  trailerKey: string | null;
  title: string;
  slug?: string;
  language?: string;
  backdropUrl?: string;
  posterUrl?: string;
  releaseYear?: number | string;
  genres?: string[];
}

export function CinemaCurtainReveal({
  isOpen,
  onClose,
  trailerKey,
  title,
  slug,
  language,
  backdropUrl,
  posterUrl,
  releaseYear,
  genres = [],
}: CinemaCurtainRevealProps) {
  // Animation Sequence Phases:
  // "closed" -> "entering" -> "paused" (500ms dramatic pause) -> "revealed" -> "closing"
  const [phase, setPhase] = useState<"idle" | "entering" | "paused" | "revealed" | "closing">("idle");
  const [playbackState, setPlaybackState] = useState<VideoPlaybackState>("idle");
  const [isMounted, setIsMounted] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const reducedMotion = useReducedMotion();
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Exact official HD poster and backdrop
  const officialPoster = posterUrl || getOfficialMoviePoster(slug || title);
  const officialBackdrop = backdropUrl || getOfficialMovieBackdrop(slug || title);
  const staticTrailerKey =
    resolveExactTrailerKey(trailerKey) ??
    resolveExactTrailerKey(slug) ??
    resolveExactTrailerKey(title);
  const [resolvedTrailerKey, setResolvedTrailerKey] = useState<string | null>(staticTrailerKey);
  const [resolvingTrailer, setResolvingTrailer] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (staticTrailerKey) {
      setResolvedTrailerKey(staticTrailerKey);
      setResolvingTrailer(false);
      return;
    }

    let cancelled = false;
    setResolvedTrailerKey(null);
    setResolvingTrailer(true);

    const params = new URLSearchParams({
      slug: slug || "",
      title,
      year: releaseYear ? String(releaseYear) : "",
      lang: language || "",
    });

    fetch(`/api/trailer?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { trailerKey?: string | null } | null) => {
        if (!cancelled) {
          setResolvedTrailerKey(data?.trailerKey ?? null);
          setResolvingTrailer(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedTrailerKey(null);
          setResolvingTrailer(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, staticTrailerKey, slug, title, releaseYear, language]);

  const watchUrl = getYouTubeWatchUrl(
    resolvedTrailerKey,
    [title, releaseYear].filter(Boolean).join(" ")
  );

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Keyboard Escape Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && phase !== "closing") {
        handleInitiateClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, phase]);

  // Curtain Opening Sequence with 500ms dramatic pause
  useEffect(() => {
    if (isOpen) {
      setPhase("entering");
      if (!soundMuted) {
        playCinemaChimeBell();
        playCurtainMovementWhoosh(false);
      }

      // Phase 1 -> Phase 2: Curtains meet in the center of the 16:9 player (750ms)
      const enterTimer = setTimeout(() => {
        setPhase("paused");

        // Phase 2: Dramatic 500ms pause with closed curtains over 16:9 player
        pauseTimerRef.current = setTimeout(() => {
          setPhase("revealed");
          if (!soundMuted) {
            playCurtainMovementWhoosh(true);
          }
        }, 500);
      }, 700);

      return () => {
        clearTimeout(enterTimer);
        if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      };
    } else {
      setPhase("idle");
    }
  }, [isOpen, soundMuted]);

  // Graceful Close Sequence
  const handleInitiateClose = () => {
    if (phase === "closing") return;
    setPhase("closing");
    if (!soundMuted) {
      playCurtainMovementWhoosh(false);
    }

    // Let curtains close over the 16:9 player before fully unmounting modal
    setTimeout(() => {
      onClose();
      setPhase("idle");
    }, 750);
  };

  if (!isMounted) return null;

  const isCurtainsClosed = phase === "entering" || phase === "paused" || phase === "closing";
  const isCurtainsParted = phase === "revealed";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cinema-auditorium"
          data-cinema-surface="dark"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#040203] overflow-hidden select-none"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} — Hollywood Cinema Premiere`}
        >
          {/* ============================================================ */}
          {/* 1. CINEMATIC AMBIENCE: SPOTLIGHTS, FOOTLIGHTS & FILM GRAIN   */}
          {/* ============================================================ */}
          
          {/* Ambient Moving Stage Spotlights */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-45">
            <motion.div
              animate={{
                x: ["-20%", "20%", "-20%"],
                y: ["-8%", "12%", "-8%"],
                opacity: [0.25, 0.4, 0.25],
              }}
              transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-1/4 -left-1/4 w-[110vw] h-[110vh] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,0.2)_0%,rgba(255,160,0,0.06)_40%,transparent_70%)] blur-3xl"
            />
            <motion.div
              animate={{
                x: ["18%", "-18%", "18%"],
                y: ["8%", "-8%", "8%"],
                opacity: [0.2, 0.35, 0.2],
              }}
              transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 2 }}
              className="absolute -top-1/4 -right-1/4 w-[110vw] h-[110vh] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(160,4,14,0.22)_0%,rgba(255,40,40,0.05)_40%,transparent_70%)] blur-3xl"
            />
          </div>

          {/* Golden Stage Footlights Glow at Bottom */}
          <div className="absolute bottom-0 inset-x-0 h-44 pointer-events-none z-10 bg-gradient-to-t from-[#B20710]/25 via-[#E50914]/8 to-transparent" />

          {/* Film Grain Texture Overlay */}
          <div
            className="absolute inset-0 pointer-events-none z-10 opacity-[0.035] mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* ============================================================ */}
          {/* 2. THEATRE HEADER: HOLLYWOOD TYPOGRAPHY & LUXURY CONTROLS    */}
          {/* ============================================================ */}
          <header className="relative z-40 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between shrink-0">
            {/* Left: Cinema Hallmark & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFD700] via-[#E50914] to-[#7A0006] p-0.5 shadow-[0_0_20px_rgba(229,9,20,0.6)] shrink-0">
                <div className="w-full h-full bg-[#0a0002] rounded-[10px] flex items-center justify-center">
                  <Film className="w-4 h-4 text-[#FFD700]" />
                </div>
              </div>

              <div className="min-w-0">
                <h2 className="text-base sm:text-xl md:text-2xl font-black text-white tracking-wide font-serif truncate drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                  {title}
                </h2>
              </div>
            </div>

            {/* Right: Sound Toggle + Open on YouTube + Luxury Close Button */}
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSoundMuted((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  soundMuted
                    ? "bg-black/60 border-zinc-700 text-zinc-400 hover:text-white"
                    : "bg-[#E50914]/20 border-[#E50914] text-white shadow-[0_0_12px_rgba(229,9,20,0.4)]"
                }`}
                title={soundMuted ? "Enable cinema chime and curtain sounds" : "Mute cinema sound effects"}
                aria-label={soundMuted ? "Enable sound effects" : "Mute sound effects"}
              >
                {soundMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#FFD700]" />
                    <span className="hidden sm:inline">Cinema Audio</span>
                  </>
                )}
              </button>

              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-[#E50914] text-xs font-semibold text-zinc-300 hover:text-white border border-[#FFD700]/30 transition-all"
                title="Open directly on YouTube"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FFD700]" />
              </a>

              <button
                type="button"
                onClick={handleInitiateClose}
                aria-label="Close trailer"
                className="group flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/70 hover:bg-[#E50914] text-white border border-[#FFD700]/40 hover:border-[#E50914] shadow-[0_0_20px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span className="text-xs font-bold tracking-wider uppercase text-zinc-300 group-hover:text-white">
                  Close
                </span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-zinc-300 border border-white/15">
                  ESC
                </kbd>
                <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-[#E50914] transition-colors">
                  <X className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              </button>
            </div>
          </header>

          {/* ============================================================ */}
          {/* 3. CINEMA STAGE & 16:9 PROSCENIUM FRAME WITH FITTED CURTAINS */}
          {/* ============================================================ */}
          <main className="relative z-20 w-full max-w-5xl mx-auto px-3 sm:px-6 flex-1 flex flex-col items-center justify-center min-h-0">
            {/* The Stage Screen Proscenium Bezel (16:9 Aspect Ratio) */}
            <motion.div
              initial={reducedMotion ? false : { scale: 0.94, opacity: 0 }}
              animate={
                isCurtainsParted
                  ? { scale: 1, opacity: 1, transition: { duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] } }
                  : { scale: 0.96, opacity: 1 }
              }
              className="relative w-full aspect-video rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_0_90px_rgba(180,5,15,0.35),0_30px_70px_rgba(0,0,0,0.98)] border-2 sm:border-[3px] border-[#7d0410]/80 bg-[#040001] flex items-center justify-center"
            >
              {/* Ornate Gold Fillet Proscenium Bezel Inlay */}
              <div className="absolute inset-0 rounded-2xl sm:rounded-3xl border border-[#FFD700]/30 pointer-events-none z-30 shadow-[inset_0_0_24px_rgba(0,0,0,0.8)]" />

              {/* Exact Official Movie Poster & Backdrop underneath as pre-video canvas */}
              <div className="absolute inset-0 z-0">
                <img
                  src={officialBackdrop || officialPoster}
                  alt={`${title} Official Artwork`}
                  className="w-full h-full object-cover filter brightness-50"
                  loading="eager"
                  onError={(e) => {
                    if (e.currentTarget.dataset.fallbackApplied) return;
                    e.currentTarget.dataset.fallbackApplied = "1";
                    e.currentTarget.src = officialPoster;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              </div>

              {/* The Cinematic Video Player with Authentic Trailer - revealed only after curtains part */}
              {isCurtainsParted && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full h-full z-10"
                >
                  {resolvingTrailer ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-black/60 text-white backdrop-blur-sm">
                      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E50914] border-t-transparent" />
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
                        Loading official trailer for {title}...
                      </span>
                    </div>
                  ) : (
                    <CinematicVideoPlayer
                      key={resolvedTrailerKey || `${slug || title}-unavailable`}
                      source={resolvedTrailerKey ?? "unavailable"}
                      title={title}
                      backdropUrl={officialBackdrop}
                      posterUrl={officialPoster}
                      autoplay={true}
                      muted={false}
                      aspectRatio="full"
                      onStateChange={setPlaybackState}
                      onClose={handleInitiateClose}
                      showCustomControls={true}
                    />
                  )}
                </motion.div>
              )}

              {/* ============================================================ */}
              {/* 4. RICH CRIMSON RED VELVET CURTAINS FITTED OVER 16:9 PLAYER  */}
              {/* ============================================================ */}

              {/* Left Crimson Velvet Curtain Panel */}
              <motion.div
                initial={{ x: "-100%" }}
                animate={
                  isCurtainsClosed
                    ? { x: "0%", transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] } }
                    : { x: "-100%", transition: { duration: 1.35, ease: [0.25, 1, 0.5, 1] } }
                }
                className="absolute inset-y-0 left-0 w-1/2 z-20 pointer-events-none shadow-[16px_0_35px_rgba(0,0,0,0.95)]"
                style={{
                  background: `
                    repeating-linear-gradient(
                      90deg,
                      #0d0002 0px,
                      #1a0104 6px,
                      #380107 14px,
                      #65020d 22px,
                      #990414 30px,
                      #c9071c 38px,
                      #eb0c24 45px,
                      #ff2b42 49px,
                      #ff5e72 51px,
                      #ff2b42 53px,
                      #eb0c24 56px,
                      #c9071c 63px,
                      #990414 71px,
                      #65020d 79px,
                      #380107 87px,
                      #1a0104 95px,
                      #0d0002 102px
                    )
                  `,
                }}
              >
                {/* Velvet Micro-Ribbing Pile Texture & Spotlight Draping */}
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `
                      repeating-linear-gradient(
                        90deg,
                        transparent 0px,
                        transparent 2px,
                        rgba(255, 255, 255, 0.03) 2px,
                        rgba(255, 255, 255, 0.03) 4px
                      ),
                      linear-gradient(
                        180deg,
                        rgba(255, 210, 210, 0.22) 0%,
                        rgba(255, 130, 145, 0.08) 25%,
                        transparent 50%,
                        rgba(12, 0, 3, 0.45) 80%,
                        rgba(5, 0, 1, 0.85) 100%
                      )
                    `,
                  }}
                />

                {/* Left Panel Inner Crease Cast Shadows */}
                <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-black/85 via-black/40 to-transparent" />

                {/* Ornate Gold Bullion Cord along parting center edge */}
                <div className="absolute inset-y-0 right-0 w-1.5 sm:w-2 bg-gradient-to-b from-[#FFF099] via-[#FFD700] to-[#996515] shadow-[0_0_12px_rgba(255,215,0,0.7)]" />
              </motion.div>

              {/* Right Crimson Velvet Curtain Panel */}
              <motion.div
                initial={{ x: "100%" }}
                animate={
                  isCurtainsClosed
                    ? { x: "0%", transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] } }
                    : { x: "100%", transition: { duration: 1.35, ease: [0.25, 1, 0.5, 1] } }
                }
                className="absolute inset-y-0 right-0 w-1/2 z-20 pointer-events-none shadow-[-16px_0_35px_rgba(0,0,0,0.95)]"
                style={{
                  background: `
                    repeating-linear-gradient(
                      90deg,
                      #0d0002 0px,
                      #1a0104 6px,
                      #380107 14px,
                      #65020d 22px,
                      #990414 30px,
                      #c9071c 38px,
                      #eb0c24 45px,
                      #ff2b42 49px,
                      #ff5e72 51px,
                      #ff2b42 53px,
                      #eb0c24 56px,
                      #c9071c 63px,
                      #990414 71px,
                      #65020d 79px,
                      #380107 87px,
                      #1a0104 95px,
                      #0d0002 102px
                    )
                  `,
                }}
              >
                {/* Velvet Micro-Ribbing Pile Texture & Spotlight Draping */}
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `
                      repeating-linear-gradient(
                        90deg,
                        transparent 0px,
                        transparent 2px,
                        rgba(255, 255, 255, 0.03) 2px,
                        rgba(255, 255, 255, 0.03) 4px
                      ),
                      linear-gradient(
                        180deg,
                        rgba(255, 210, 210, 0.22) 0%,
                        rgba(255, 130, 145, 0.08) 25%,
                        transparent 50%,
                        rgba(12, 0, 3, 0.45) 80%,
                        rgba(5, 0, 1, 0.85) 100%
                      )
                    `,
                  }}
                />

                {/* Right Panel Inner Crease Cast Shadows */}
                <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />

                {/* Ornate Gold Bullion Cord along parting center edge */}
                <div className="absolute inset-y-0 left-0 w-1.5 sm:w-2 bg-gradient-to-b from-[#FFF099] via-[#FFD700] to-[#996515] shadow-[0_0_12px_rgba(255,215,0,0.7)]" />
              </motion.div>

              {/* Ornate Crimson Velvet Pelmet / Valance Swag with Gold Fringe Fitted on 16:9 Frame */}
              <div className="absolute top-0 inset-x-0 h-10 sm:h-14 z-25 pointer-events-none overflow-hidden shadow-[0_10px_25px_rgba(0,0,0,0.9)]">
                <div
                  className="w-full h-full relative"
                  style={{
                    background: `linear-gradient(180deg, #180003 0%, #61020c 35%, #9e0517 70%, #d10820 90%, #57010a 100%)`,
                    boxShadow: "inset 0 -6px 14px rgba(0,0,0,0.7)",
                  }}
                >
                  {/* Scalloped Swag Drapery Shadows */}
                  <div
                    className="w-full h-full opacity-65"
                    style={{
                      backgroundImage: `
                        radial-gradient(ellipse 26% 90% at 12.5% 0%, transparent 55%, rgba(10,0,2,0.7) 100%),
                        radial-gradient(ellipse 26% 90% at 37.5% 0%, transparent 55%, rgba(10,0,2,0.7) 100%),
                        radial-gradient(ellipse 26% 90% at 62.5% 0%, transparent 55%, rgba(10,0,2,0.7) 100%),
                        radial-gradient(ellipse 26% 90% at 87.5% 0%, transparent 55%, rgba(10,0,2,0.7) 100%)
                      `,
                    }}
                  />
                </div>

                {/* Golden Bullion Fringe Tassels Along Pelmet Bottom */}
                <div className="absolute bottom-0 inset-x-0 h-2 sm:h-2.5 bg-[repeating-linear-gradient(90deg,#FFD700_0px,#FFD700_3px,#8A5A00_3px,#8A5A00_5px)] shadow-[0_3px_10px_rgba(255,215,0,0.75)]" />
              </div>

              {/* Dramatic Center Pause Pulse Glow Over 16:9 Player */}
              {phase === "paused" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute z-35 pointer-events-none flex flex-col items-center justify-center gap-2.5 text-center px-4"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#E50914]/30 border-2 border-[#FFD700] flex items-center justify-center text-[#FFD700] shadow-[0_0_40px_rgba(255,215,0,0.75)] animate-pulse">
                    <Sparkles className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.3em] text-[#FFD700] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] font-serif">
                    Premiere Beginning...
                  </span>
                </motion.div>
              )}
            </motion.div>
          </main>

          {/* Stage Footlight Rim Lighting Accent Under 16:9 Screen */}
          <div className="relative z-30 w-full max-w-4xl mx-auto h-1 rounded-full bg-gradient-to-r from-transparent via-[#FFD700]/80 to-transparent shadow-[0_0_24px_#FFD700] my-2" />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
