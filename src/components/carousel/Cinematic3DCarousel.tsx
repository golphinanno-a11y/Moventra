"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Play,
  Star,
  ChevronLeft,
  ChevronRight,
  Pause,
  Maximize2,
  Minimize2,
  Info,
  Flame,
} from "lucide-react";
import { TrailerModal } from "@/components/common/TrailerModal";

export type StreamingPlatform =
  | "netflix"
  | "max"
  | "prime"
  | "appletv"
  | "paramount"
  | "disney";

export interface Cinematic3DItem {
  id: string;
  slug: string;
  title: string;
  type: "movie" | "show";
  poster: string;
  backdrop?: string;
  rating: number;
  releaseYear: number | string;
  durationOrSeasons: string;
  genres: string[];
  platform: StreamingPlatform;
  platformName: string;
  tagline?: string;
  synopsis: string;
  trailerKey: string;
}

export const DEFAULT_CINEMATIC_ITEMS: Cinematic3DItem[] = [
  {
    id: "cin-01",
    slug: "oppenheimer",
    title: "Oppenheimer",
    type: "movie",
    poster: "https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
    rating: 8.9,
    releaseYear: 2023,
    durationOrSeasons: "3h 0min",
    genres: ["Biography", "Drama", "History"],
    platform: "prime",
    platformName: "Prime Video",
    tagline: "The World Forever Changes",
    synopsis:
      "The pulse-pounding story of J. Robert Oppenheimer and the Manhattan Project that ushered humanity into the atomic age.",
    trailerKey: "uYPbbksJxIg",
  },
  {
    id: "cin-02",
    slug: "peaky-blinders",
    title: "Peaky Blinders",
    type: "show",
    poster: "https://image.tmdb.org/t/p/w780/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/w7F6lCgY5Z8fI80V5MhO3r6vUjV.jpg",
    rating: 8.8,
    releaseYear: "2013–2022",
    durationOrSeasons: "6 Seasons",
    genres: ["Crime", "Drama", "History"],
    platform: "netflix",
    platformName: "Netflix",
    tagline: "By Order of the Peaky Blinders",
    synopsis:
      "In 1919 England, ruthless gang leader Thomas Shelby leads the Peaky Blinders through bloody power struggles, politics, and empires.",
    trailerKey: "oVzVdvGIC70",
  },
  {
    id: "cin-03",
    slug: "stranger-things",
    title: "Stranger Things",
    type: "show",
    poster: "https://image.tmdb.org/t/p/w780/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/56v2KjBlU4XaOv9rVYEQypROD7P.jpg",
    rating: 8.7,
    releaseYear: "2016–2025",
    durationOrSeasons: "4 Seasons",
    genres: ["Sci-Fi", "Horror", "Drama"],
    platform: "netflix",
    platformName: "Netflix",
    tagline: "Every Ending Has A Beginning",
    synopsis:
      "When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.",
    trailerKey: "b9EkMc79ZSU",
  },
  {
    id: "cin-04",
    slug: "dune-part-two",
    title: "Dune: Part Two",
    type: "movie",
    poster: "https://image.tmdb.org/t/p/w780/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s520b22.jpg",
    rating: 8.6,
    releaseYear: 2024,
    durationOrSeasons: "2h 46min",
    genres: ["Sci-Fi", "Adventure", "Action"],
    platform: "max",
    platformName: "Max",
    tagline: "Long Live the Fighters",
    synopsis:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.",
    trailerKey: "Way9Dexny3w",
  },
  {
    id: "cin-05",
    slug: "the-dark-knight",
    title: "The Dark Knight",
    type: "movie",
    poster: "https://image.tmdb.org/t/p/w780/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg",
    rating: 9.0,
    releaseYear: 2008,
    durationOrSeasons: "2h 32min",
    genres: ["Action", "Crime", "Drama"],
    platform: "max",
    platformName: "Max",
    tagline: "Why So Serious?",
    synopsis:
      "When the menace known as the Joker wreaks havoc and chaos on Gotham City, Batman must accept one of the greatest psychological and physical tests.",
    trailerKey: "EXeTwQWrcwY",
  },
  {
    id: "cin-06",
    slug: "interstellar",
    title: "Interstellar",
    type: "movie",
    poster: "https://image.tmdb.org/t/p/w780/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    rating: 8.7,
    releaseYear: 2014,
    durationOrSeasons: "2h 49min",
    genres: ["Sci-Fi", "Adventure", "Drama"],
    platform: "paramount",
    platformName: "Paramount+",
    tagline: "Mankind Was Born on Earth. It Was Never Meant to Die Here.",
    synopsis:
      "A team of explorers travels through a wormhole in space in an attempt to ensure humanity's survival beyond a dying Earth.",
    trailerKey: "zSWdZVtXT7E",
  },
  {
    id: "cin-07",
    slug: "inception",
    title: "Inception",
    type: "movie",
    poster: "https://image.tmdb.org/t/p/w780/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
    rating: 8.8,
    releaseYear: 2010,
    durationOrSeasons: "2h 28min",
    genres: ["Sci-Fi", "Action", "Thriller"],
    platform: "appletv",
    platformName: "Apple TV+",
    tagline: "Your Mind Is the Scene of the Crime",
    synopsis:
      "A thief who steals corporate secrets through dream-sharing technology is offered the impossible task of planting an idea into a CEO's subconscious mind.",
    trailerKey: "YoHD9XEInc0",
  },
];

function StreamingPlatformBadge({ platform }: { platform: StreamingPlatform }) {
  switch (platform) {
    case "netflix":
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-red-600/50 shadow-[0_0_12px_rgba(229,9,20,0.5)]">
          <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none">
            <path d="M5 2h3.5v20H5V2zm10.5 0H19v20h-3.5V2z" fill="#E50914" />
            <path d="M5 2l10.5 20H19L8.5 2H5z" fill="#B81D24" />
          </svg>
          <span className="text-[10px] font-black tracking-wider uppercase text-red-500">
            NETFLIX
          </span>
        </div>
      );
    case "max":
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-blue-500/50 shadow-[0_0_12px_rgba(59,130,246,0.4)]">
          <span className="text-[11px] font-black tracking-tight text-blue-400 lowercase italic">
            max
          </span>
        </div>
      );
    case "prime":
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-sky-400/50 shadow-[0_0_12px_rgba(14,165,233,0.4)]">
          <span className="text-[10px] font-black tracking-wider text-sky-400 uppercase">
            PRIME
          </span>
        </div>
      );
    case "appletv":
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-white/40 shadow-[0_0_12px_rgba(255,255,255,0.25)]">
          <svg className="w-3 h-3 text-white fill-current flex-shrink-0" viewBox="0 0 170 170">
            <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.66-7.85-11.89-14.44-5.91-9.24-10.45-19.86-13.62-31.85-3.18-11.99-4.77-23.51-4.77-34.56 0-14.28 3.54-26.04 10.63-35.29 7.08-9.24 16.03-13.97 26.85-14.19 5.01 0 10.46 1.34 16.36 4.02 5.9 2.68 9.77 4.09 11.6 4.22 1.48-.13 5.37-1.54 11.68-4.22 6.31-2.68 11.75-3.9 16.31-3.67 12.35.78 22.15 5.16 29.41 13.14-10.74 6.54-16 15.42-15.79 26.65.22 8.78 3.57 16.08 10.05 21.91 6.48 5.83 14.14 9.17 22.98 10.02-2.18 6.54-4.8 13.12-7.85 19.74zM119.22 33.12c0-7.39 2.64-14.29 7.92-20.7 5.28-6.41 11.94-10.71 19.98-12.92.22 1.13.33 2.18.33 3.17 0 7.39-2.73 14.39-8.19 21.01-5.46 6.62-12.06 10.78-19.8 12.48-.11-1.02-.24-2.03-.24-3.04z" />
          </svg>
          <span className="text-[10px] font-bold tracking-tight text-white">tv+</span>
        </div>
      );
    case "paramount":
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-blue-400/50 shadow-[0_0_12px_rgba(96,165,250,0.4)]">
          <span className="text-[10px] font-black tracking-wide text-blue-300 uppercase">
            PARAMOUNT+
          </span>
        </div>
      );
    case "disney":
      return (
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-blue-500/50 shadow-[0_0_12px_rgba(59,130,246,0.4)]">
          <span className="text-[10px] font-black tracking-wide text-cyan-300">
            Disney+
          </span>
        </div>
      );
    default:
      return null;
  }
}

interface Cinematic3DCarouselProps {
  items?: Cinematic3DItem[];
  title?: string;
  subtitle?: string;
  badge?: string;
  autoPlayIntervalMs?: number;
  fullScreen?: boolean;
}

export function Cinematic3DCarousel({
  items = DEFAULT_CINEMATIC_ITEMS,
  title = "3D Cinema Experience",
  subtitle = "Swipe, explore, and immerse yourself in award-winning cinema and blockbuster shows",
  badge = "Cinematic 3D Showcase",
  autoPlayIntervalMs = 3500,
  fullScreen = false,
}: Cinematic3DCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isAutoPlayPaused, setIsAutoPlayPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedTrailerItem, setSelectedTrailerItem] = useState<Cinematic3DItem | null>(null);
  const [progress, setProgress] = useState(0);

  // Gesture handling state
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [dragCurrentX, setDragCurrentX] = useState<number | null>(null);
  const isDragging = dragStartX !== null;

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const didDragRef = useRef(false);
  const [stageWidth, setStageWidth] = useState(1024);
  const reducedMotion = useReducedMotion();
  const N = items.length;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(([entry]) => {
      setStageWidth(entry.contentRect.width);
    });
    observer.observe(stage);
    setStageWidth(stage.clientWidth);
    return () => observer.disconnect();
  }, []);

  const goToNext = useCallback(() => {
    if (N < 2) return;
    setActiveIndex((prev) => (prev + 1) % N);
    setProgress(0);
  }, [N]);

  const goToPrev = useCallback(() => {
    if (N < 2) return;
    setActiveIndex((prev) => (prev - 1 + N) % N);
    setProgress(0);
  }, [N]);

  // Auto sliding interval & progress loop
  useEffect(() => {
    if (N < 2 || reducedMotion || isHovered || isAutoPlayPaused || !!selectedTrailerItem || isDragging) {
      return;
    }

    const tickMs = 50;
    const increment = (tickMs / autoPlayIntervalMs) * 100;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          goToNext();
          return 0;
        }
        return prev + increment;
      });
    }, tickMs);

    return () => clearInterval(interval);
  }, [
    reducedMotion,
    N,
    isHovered,
    isAutoPlayPaused,
    selectedTrailerItem,
    isDragging,
    autoPlayIntervalMs,
    goToNext,
  ]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedTrailerItem) return;
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (N < 2) return;

      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select, button, a, [role='button']"))
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToNext();
      } else if (e.key === " " && !e.repeat) {
        // Toggle play/pause with spacebar if hovering container
        if (isHovered) {
          e.preventDefault();
          setIsAutoPlayPaused((prev) => !prev);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNext, goToPrev, isHovered, isFullscreen, selectedTrailerItem, N]);

  // Pointer drag/swipe events
  const handlePointerDown = (e: React.PointerEvent) => {
    if (
      selectedTrailerItem ||
      (e.target instanceof Element && e.target.closest("button, a"))
    ) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    didDragRef.current = false;
    setDragStartX(e.clientX);
    setDragCurrentX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartX === null) return;
    setDragCurrentX(e.clientX);
  };

  const handlePointerUpOrCancel = (e?: React.PointerEvent) => {
    if (dragStartX !== null && dragCurrentX !== null) {
      const deltaX = dragCurrentX - dragStartX;
      const SWIPE_THRESHOLD = 45;
      didDragRef.current = Math.abs(deltaX) > SWIPE_THRESHOLD;
      if (e?.type !== "pointercancel" && deltaX < -SWIPE_THRESHOLD) {
        goToNext();
      } else if (e?.type !== "pointercancel" && deltaX > SWIPE_THRESHOLD) {
        goToPrev();
      }
    }
    setDragStartX(null);
    setDragCurrentX(null);
  };

  if (N === 0) return null;

  const activeItem = items[activeIndex];

  // Calculate 3D geometry transform for each card
  const getCardTransform = (index: number) => {
    let delta = index - activeIndex;
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;

    const absDelta = Math.abs(delta);

    const step = Math.min(220, Math.max(135, stageWidth * 0.22));
    const xOffsets = [0, step, step * 1.82, step * 2.48];
    const xOffset =
      absDelta <= 3
        ? Math.sign(delta) * xOffsets[absDelta]
        : Math.sign(delta) * step * 2.8;

    const scales = [1.15, 0.88, 0.72, 0.58];
    const scale = absDelta <= 3 ? scales[absDelta] : 0.45;

    const rotations = [0, 28, 42, 52];
    const rotateY =
      absDelta <= 3 ? -Math.sign(delta) * rotations[absDelta] : -Math.sign(delta) * 58;

    const zIndices = [30, 20, 10, 5];
    const zIndex = absDelta <= 3 ? zIndices[absDelta] : 1;

    const opacities = [1, 0.95, 0.75, 0.45];
    const opacity = absDelta <= 3 ? opacities[absDelta] : 0;

    const brightnesses = [1.0, 0.68, 0.42, 0.22];
    const brightness = absDelta <= 3 ? brightnesses[absDelta] : 0.15;

    const blurs = [0, 1, 2.5, 4.5];
    const blur = absDelta <= 3 ? blurs[absDelta] : 6;

    const translateZs = [120, 0, -110, -220];
    const z = absDelta <= 3 ? translateZs[absDelta] : -300;

    return {
      delta,
      absDelta,
      x: xOffset,
      z,
      scale,
      rotateY,
      zIndex,
      opacity,
      brightness,
      blur: `${blur}px`,
      isCenter: delta === 0,
    };
  };

  return (
    <>
      <section
        ref={containerRef}
        aria-label="3D Movie Carousel"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        className={`relative w-full overflow-hidden select-none touch-pan-y transition-all duration-500 bg-[#050505] text-white flex flex-col justify-center ${
          isFullscreen
            ? "fixed inset-0 z-[90] h-screen p-4 sm:p-8"
            : fullScreen
              ? "left-1/2 -translate-x-1/2 w-screen min-h-[calc(100svh-4rem)] py-6 sm:py-8 -my-8 sm:-my-10"
              : "min-h-[640px] sm:min-h-[740px] lg:min-h-[780px] py-10 sm:py-14 rounded-3xl border border-white/5 my-8 shadow-2xl"
        }`}
      >
        {/* Dynamic Cinema Red Ambient Backlight Glow */}
        <motion.div
          key={activeItem?.id ?? "empty"}
          initial={reducedMotion ? false : { opacity: 0.25, scale: 0.86 }}
          animate={{
            opacity: activeItem ? 0.76 : 0.25,
            scale: activeItem ? 1 : 0.86,
          }}
          transition={{ duration: reducedMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[650px] lg:w-[800px] h-[360px] sm:h-[650px] lg:h-[800px] pointer-events-none rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(229, 9, 20, 0.45) 0%, rgba(229, 9, 20, 0.14) 42%, rgba(5, 5, 5, 0) 70%)",
            filter: "blur(60px)",
          }}
          aria-hidden="true"
        />

        {/* Floor stage spotlight reflection */}
        <div
          className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[340px] sm:w-[580px] h-14 pointer-events-none rounded-[100%]"
          style={{
            background:
              "radial-gradient(ellipse, rgba(229, 9, 20, 0.55) 0%, rgba(229, 9, 20, 0.1) 55%, transparent 80%)",
            filter: "blur(24px)",
          }}
          aria-hidden="true"
        />

        {/* Subtle grid and vignette accents */}
        <div
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.03)_0%,_transparent_70%)]"
          aria-hidden="true"
        />

        {/* Header Toolbar */}
        <div className="relative z-40 max-w-7xl mx-auto w-full px-4 sm:px-8 mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/40 border border-red-600/30 text-red-500 text-xs font-black uppercase tracking-wider mb-2.5 shadow-[0_0_15px_rgba(229,9,20,0.2)]">
              <Flame className="w-3.5 h-3.5 text-red-500 fill-red-500" />
              <span>{badge}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 mt-1 max-w-xl line-clamp-1">
              {subtitle}
            </p>
          </div>

          {/* Interactive Controls */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Auto-play toggle */}
            <button
              onClick={() => setIsAutoPlayPaused((prev) => !prev)}
              aria-label={isAutoPlayPaused ? "Resume auto play" : "Pause auto play"}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white transition-all text-xs font-semibold backdrop-blur-md"
            >
              {isAutoPlayPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-red-500 fill-red-500" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Pause</span>
                </>
              )}
            </button>

            {/* Fullscreen Mode Toggle */}
            <button
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? "Exit Theatre Mode" : "Enter Theatre Mode"}
              className="p-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white transition-all backdrop-blur-md"
              title={isFullscreen ? "Exit Theatre Mode (Esc)" : "Full-screen Theatre Mode"}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-red-500" />
              ) : (
                <Maximize2 className="w-4 h-4 text-zinc-300" />
              )}
            </button>

            {/* Quick Chevrons */}
            <div className="flex items-center gap-1 ml-1">
              <button
                onClick={goToPrev}
                aria-label="Previous movie"
                className="p-2 rounded-xl bg-zinc-900/80 hover:bg-red-950/60 border border-zinc-800 hover:border-red-600/50 text-zinc-300 hover:text-red-400 transition-all active:scale-95 backdrop-blur-md"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={goToNext}
                aria-label="Next movie"
                className="p-2 rounded-xl bg-zinc-900/80 hover:bg-red-950/60 border border-zinc-800 hover:border-red-600/50 text-zinc-300 hover:text-red-400 transition-all active:scale-95 backdrop-blur-md"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3D CoverFlow Stage */}
        <div
          ref={stageRef}
          className="relative w-full h-[min(400px,56svh)] sm:h-[490px] lg:h-[530px] flex items-center justify-center overflow-visible"
          style={{
            perspective: 1200,
            transformStyle: "preserve-3d",
          }}
        >
          {items.map((item, idx) => {
            const transform = getCardTransform(idx);
            const isCenter = transform.isCenter;

            return (
              <motion.div
                key={item.id}
                role="group"
                aria-label={`${item.title} (${item.releaseYear})`}
                aria-current={isCenter ? "true" : undefined}
                animate={{
                  x: transform.x,
                  z: transform.z,
                  scale: isCenter && isHovered ? transform.scale * 1.03 : transform.scale,
                  rotateY: transform.rotateY,
                  zIndex: transform.zIndex,
                  opacity: transform.opacity,
                  filter: `brightness(${transform.brightness}) blur(${transform.blur})`,
                }}
                whileHover={{
                  scale: transform.scale * (isCenter ? 1.04 : 1.08),
                  zIndex: 50,
                  filter: `brightness(${isCenter ? 1 : 0.9}) blur(0px)`,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : {
                        type: "spring",
                        stiffness: 260,
                        damping: 28,
                        mass: 0.8,
                      }
                }
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  if (!isCenter) {
                    setActiveIndex(idx);
                    setProgress(0);
                  }
                }}
                className={`absolute w-[min(55vw,230px)] sm:w-[270px] lg:w-[290px] aspect-[2/3] rounded-3xl cursor-pointer group flex flex-col justify-between overflow-hidden transition-shadow duration-500 ${
                  isCenter
                    ? "border-2 border-red-600 shadow-[0_0_40px_rgba(229,9,20,0.6)] ring-1 ring-red-500/40"
                    : "border border-zinc-800/80 shadow-[0_15px_30px_rgba(0,0,0,0.8)] hover:border-zinc-700"
                }`}
                style={{
                  transformStyle: "preserve-3d",
                  transformOrigin: "center center",
                }}
              >
                {/* Poster Image */}
                <div className="absolute inset-0 z-0">
                  <Image
                    src={item.poster}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 240px, (max-width: 1024px) 270px, 290px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    priority={isCenter}
                  />
                  {/* Cinematic Dark Gradient Overlays */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent opacity-90" />

                  {/* Red corner accent line for center card */}
                  {isCenter && (
                    <div className="absolute inset-0 border border-red-500/30 rounded-3xl pointer-events-none" />
                  )}
                </div>

                {/* Top Bar: Streaming Icon (left) + Rating (right) */}
                <div className="relative z-10 p-3 sm:p-4 flex items-center justify-between gap-2">
                  <StreamingPlatformBadge platform={item.platform} />

                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/85 backdrop-blur-md border border-[#E50914]/40 shadow-[0_0_12px_rgba(229,9,20,0.35)]">
                    <Star className="w-3.5 h-3.5 text-[#FF3030] fill-[#FF3030] flex-shrink-0" />
                    <span className="text-xs font-black text-[#FF3030] tracking-tight">
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Bottom Details Section */}
                <div className="relative z-10 p-4 sm:p-5 flex flex-col justify-end">
                  {/* Type and Duration Pill */}
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[10px] font-black tracking-widest uppercase px-2 py-0.5 rounded-md bg-zinc-900/90 text-zinc-300 border border-zinc-700/60">
                      {item.type === "movie" ? "MOVIE" : "SERIES"}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300">
                      {item.releaseYear}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-xs font-medium text-zinc-400">
                      {item.durationOrSeasons}
                    </span>
                  </div>

                  {/* Title (Bold, modern, clean white typography) */}
                  <h3 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug drop-shadow-md line-clamp-1 group-hover:text-red-400 transition-colors">
                    {item.title}
                  </h3>

                  {/* Genres */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {item.genres.slice(0, 2).map((genre) => (
                      <span
                        key={genre}
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-md text-zinc-200 border border-white/10"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>

                  <p className="mt-0 max-h-0 overflow-hidden text-[10px] leading-4 text-zinc-300 opacity-0 transition-all duration-300 group-hover:mt-2 group-hover:max-h-12 group-hover:opacity-100 line-clamp-3">
                    {item.synopsis}
                  </p>

                  {/* Center Card Interactive Action Buttons */}
                  {isCenter && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-3.5 pt-3 border-t border-white/10 flex items-center gap-2"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTrailerItem(item);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#E50914] hover:bg-[#B81D24] text-white text-xs font-black tracking-wide shadow-[0_0_20px_rgba(229,9,20,0.5)] transition-all transform active:scale-95"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Watch Trailer</span>
                      </button>

                      <Link
                        href={`/movies/${item.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-xl bg-black/60 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center justify-center"
                        title="View Full Details"
                      >
                        <Info className="w-4 h-4" />
                      </Link>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Ambient Floating Center Details Card Preview */}
        {activeItem && (
          <div className="relative z-30 max-w-2xl mx-auto text-center px-4 mt-6">
            <p className="text-sm sm:text-base text-zinc-300 font-medium italic line-clamp-2 drop-shadow">
              "{activeItem.synopsis}"
            </p>
          </div>
        )}

        {/* Bottom Pagination & Progress Bar */}
        <div className="relative z-40 max-w-md mx-auto w-full px-6 mt-6 flex flex-col items-center gap-3">
          {/* Circular / Line Dots */}
          <div className="flex items-center gap-2">
            {items.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveIndex(idx);
                    setProgress(0);
                  }}
                  aria-label={`Jump to ${item.title}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? "w-8 bg-red-600 shadow-[0_0_12px_rgba(229,9,20,0.8)]"
                      : "w-2 bg-zinc-800 hover:bg-zinc-600"
                  }`}
                />
              );
            })}
          </div>

          {/* Smooth Auto-slide Progress Bar */}
          {!isAutoPlayPaused && !reducedMotion && (
            <div className="w-40 sm:w-56 h-1 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-[width] duration-75 ease-linear shadow-[0_0_8px_rgba(229,9,20,0.6)]"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
            {activeIndex + 1} OF {N} • USE ARROWS OR SWIPE
          </span>
        </div>
      </section>

      {/* Trailer Modal */}
      <TrailerModal
        isOpen={!!selectedTrailerItem}
        onClose={() => setSelectedTrailerItem(null)}
        trailerKey={selectedTrailerItem?.trailerKey ?? null}
        title={selectedTrailerItem?.title ?? "Movie"}
        backdropUrl={selectedTrailerItem?.backdrop}
        posterUrl={selectedTrailerItem?.poster}
      />
    </>
  );
}
