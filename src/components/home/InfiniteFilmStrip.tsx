"use client";

import React, { useState, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/routing";
import { Play, Star, Film, Volume2, VolumeX, Sparkles, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { TrailerModal } from "@/components/common/TrailerModal";
import { OFFICIAL_MOVIE_ASSETS } from "@/lib/data/official-movie-assets";

interface FilmStripItem {
  id: string;
  title: string;
  slug: string;
  still: string;
  poster: string;
  year: number;
  rating: number;
  genre: string;
  director: string;
  trailerKey: string;
  frameCode: string;
}

const FILM_STRIP_ITEMS: FilmStripItem[] = [
  {
    id: "oppenheimer",
    title: "Oppenheimer",
    slug: "oppenheimer",
    still: OFFICIAL_MOVIE_ASSETS.oppenheimer.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.oppenheimer.poster,
    year: 2023,
    rating: 8.9,
    genre: "Biography • Drama",
    director: "Christopher Nolan",
    trailerKey: "uYPbbksJxIg",
    frameCode: "01A",
  },
  {
    id: "interstellar",
    title: "Interstellar",
    slug: "interstellar",
    still: OFFICIAL_MOVIE_ASSETS.interstellar.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.interstellar.poster,
    year: 2014,
    rating: 8.7,
    genre: "Sci-Fi • Adventure",
    director: "Christopher Nolan",
    trailerKey: "zSWdZVtXT7E",
    frameCode: "02A",
  },
  {
    id: "the-dark-knight",
    title: "The Dark Knight",
    slug: "the-dark-knight",
    still: OFFICIAL_MOVIE_ASSETS["the-dark-knight"].backdrop,
    poster: OFFICIAL_MOVIE_ASSETS["the-dark-knight"].poster,
    year: 2008,
    rating: 9.0,
    genre: "Action • Crime",
    director: "Christopher Nolan",
    trailerKey: "EXeTwQWrcwY",
    frameCode: "03A",
  },
  {
    id: "inception",
    title: "Inception",
    slug: "inception",
    still: OFFICIAL_MOVIE_ASSETS.inception.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.inception.poster,
    year: 2010,
    rating: 8.8,
    genre: "Sci-Fi • Action",
    director: "Christopher Nolan",
    trailerKey: "YoHD9XEInc0",
    frameCode: "04A",
  },
  {
    id: "dune-part-two",
    title: "Dune: Part Two",
    slug: "dune-part-two",
    still: OFFICIAL_MOVIE_ASSETS["dune-part-two"].backdrop,
    poster: OFFICIAL_MOVIE_ASSETS["dune-part-two"].poster,
    year: 2024,
    rating: 8.6,
    genre: "Sci-Fi • Adventure",
    director: "Denis Villeneuve",
    trailerKey: "Way9Dexny3w",
    frameCode: "05A",
  },
  {
    id: "the-wolf-of-wall-street",
    title: "The Wolf of Wall Street",
    slug: "the-wolf-of-wall-street",
    still: OFFICIAL_MOVIE_ASSETS["the-wolf-of-wall-street"].backdrop,
    poster: OFFICIAL_MOVIE_ASSETS["the-wolf-of-wall-street"].poster,
    year: 2013,
    rating: 8.2,
    genre: "Biography • Comedy",
    director: "Martin Scorsese",
    trailerKey: "iszwuX1AK6A",
    frameCode: "06A",
  },
  {
    id: "titanic",
    title: "Titanic",
    slug: "titanic",
    still: OFFICIAL_MOVIE_ASSETS.titanic.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.titanic.poster,
    year: 1997,
    rating: 7.9,
    genre: "Drama • Romance",
    director: "James Cameron",
    trailerKey: "2e-eXJ6HgkQ",
    frameCode: "07A",
  },
  {
    id: "the-revenant",
    title: "The Revenant",
    slug: "the-revenant",
    still: OFFICIAL_MOVIE_ASSETS["the-revenant"].backdrop,
    poster: OFFICIAL_MOVIE_ASSETS["the-revenant"].poster,
    year: 2015,
    rating: 8.0,
    genre: "Adventure • Western",
    director: "Alejandro G. Iñárritu",
    trailerKey: "QRfj1VCg16E",
    frameCode: "08A",
  },
  {
    id: "vikram",
    title: "Vikram",
    slug: "vikram",
    still: OFFICIAL_MOVIE_ASSETS.vikram.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.vikram.poster,
    year: 2022,
    rating: 8.3,
    genre: "Action • Thriller",
    director: "Lokesh Kanagaraj",
    trailerKey: "OKBMCL-frPU",
    frameCode: "09A",
  },
  {
    id: "kalki-2898-ad",
    title: "Kalki 2898 AD",
    slug: "kalki-2898-ad",
    still: OFFICIAL_MOVIE_ASSETS["kalki-2898-ad"].backdrop,
    poster: OFFICIAL_MOVIE_ASSETS["kalki-2898-ad"].poster,
    year: 2024,
    rating: 7.8,
    genre: "Sci-Fi • Epic",
    director: "Nag Ashwin",
    trailerKey: "kQDd1AhGIHk",
    frameCode: "10A",
  },
  {
    id: "challengers",
    title: "Challengers",
    slug: "challengers",
    still: OFFICIAL_MOVIE_ASSETS.challengers.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.challengers.poster,
    year: 2024,
    rating: 7.4,
    genre: "Drama • Sport",
    director: "Luca Guadagnino",
    trailerKey: "VobTTbg-te0",
    frameCode: "11A",
  },
  {
    id: "dunkirk",
    title: "Dunkirk",
    slug: "dunkirk",
    still: OFFICIAL_MOVIE_ASSETS.dunkirk.backdrop,
    poster: OFFICIAL_MOVIE_ASSETS.dunkirk.poster,
    year: 2017,
    rating: 7.9,
    genre: "War • Action",
    director: "Christopher Nolan",
    trailerKey: "F-eMt3SrfFU",
    frameCode: "12A",
  },
];

export function InfiniteFilmStrip() {
  const reducedMotion = useReducedMotion();
  const [selectedMovie, setSelectedMovie] = useState<FilmStripItem | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Play subtle film click via Web Audio API on hover when sound is enabled
  const playHoverSound = () => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  };

  const handleManualScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const amount = direction === "left" ? -460 : 460;
      scrollContainerRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  // Duplicate items for continuous seamless loop
  const displayItems = [...FILM_STRIP_ITEMS, ...FILM_STRIP_ITEMS];

  return (
    <section
      aria-label="Infinite 35mm Film Strip"
      className="relative w-full overflow-hidden select-none m-0 p-0"
    >
      {/* ================================================================ */}
      {/* THE 35MM FILM STRIP CASING & CONTINUOUS SPOOL (ATTACHED TO HERO) */}
      {/* ================================================================ */}
      <div data-cinema-surface="dark" className="relative group w-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#0a0002] via-[#050505] to-[#0a0002] border-y-2 border-[#E50914]/40 shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-2">
        {/* Subtle Floating Audio Toggle in Top Right of Strip */}
        <div className="absolute top-2.5 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all ${
              soundEnabled
                ? "bg-[#E50914]/30 border-[#E50914] text-white shadow-[0_0_10px_rgba(229,9,20,0.5)]"
                : "bg-black/75 border-zinc-800 text-zinc-400 hover:text-white backdrop-blur-sm"
            }`}
            aria-label={soundEnabled ? "Mute film reel sound" : "Enable film reel sound"}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3 h-3 text-[#FF3030]" />
                <span>Audio ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3 h-3" />
                <span>Muted</span>
              </>
            )}
          </button>

          {/* Quick Manual Scroll Buttons */}
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleManualScroll("left")}
              className="p-1 rounded bg-black/70 hover:bg-[#181818] text-zinc-400 hover:text-white border border-zinc-800 hover:border-[#E50914] transition-colors"
              aria-label="Scroll film strip left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleManualScroll("right")}
              className="p-1 rounded bg-black/70 hover:bg-[#181818] text-zinc-400 hover:text-white border border-zinc-800 hover:border-[#E50914] transition-colors"
              aria-label="Scroll film strip right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Film Top Sprocket Bar */}
        <div className="w-full flex items-center justify-between px-3 py-1 border-b border-zinc-900 bg-[#060606] overflow-hidden select-none">
          <div className="flex items-center gap-4 animate-film-sprockets">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={`sprocket-top-${i}`} className="flex items-center gap-3">
                <span className="w-3 h-2 rounded-[2px] bg-[#000000] border border-zinc-800 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] shrink-0" />
                <span className="text-[8px] font-mono font-bold tracking-wider text-zinc-600/70 shrink-0">
                  {i % 4 === 0 ? "EASTMAN 5219" : i % 2 === 0 ? `▲ ${i}A` : "•"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Ambient Side Vignettes for Infinite Depth */}
        <div className="absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#000000] via-[#000000]/80 to-transparent z-20 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#000000] via-[#000000]/80 to-transparent z-20 pointer-events-none" />

        {/* Scrolling Track Container */}
        <div
          ref={scrollContainerRef}
          className={`flex w-full overflow-x-auto no-scrollbar scroll-smooth py-2 ${
            reducedMotion ? "space-x-4" : ""
          }`}
        >
          <div
            className={`flex shrink-0 items-center gap-4 sm:gap-6 px-4 ${
              reducedMotion ? "" : "animate-infinite-film hover:[animation-play-state:paused]"
            }`}
          >
            {displayItems.map((movie, index) => (
              <div
                key={`${movie.id}-${index}`}
                onMouseEnter={playHoverSound}
                className="group/frame relative w-[290px] sm:w-[350px] shrink-0 rounded-xl overflow-hidden bg-[#121212] border-2 border-[#202020] hover:border-[#E50914] shadow-lg hover:shadow-[0_0_30px_rgba(229,9,20,0.6)] transition-all duration-400 transform hover:-translate-y-1 hover:scale-[1.03] cursor-pointer"
              >
                {/* 35mm Frame Header Strip */}
                <div className="flex items-center justify-between px-3 py-1 bg-black/80 border-b border-white/5 text-[9px] font-mono font-bold text-zinc-400">
                  <span className="text-[#FF3030]">FRAME {movie.frameCode}</span>
                  <span className="truncate max-w-[150px]">{movie.director}</span>
                  <span>{movie.year}</span>
                </div>

                {/* Movie Still / Poster Aspect Container (16:9 cinematic) */}
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={movie.still || movie.poster}
                    alt={`${movie.title} 35mm Still`}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.src = OFFICIAL_MOVIE_ASSETS.oppenheimer.backdrop;
                    }}
                    className="w-full h-full object-cover object-center filter brightness-90 contrast-105 transition-transform duration-700 ease-out group-hover/frame:scale-110"
                  />

                  {/* Film Grain & Dark Gradient Vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent pointer-events-none" />

                  {/* Rating Badge Top Right */}
                  <div className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/75 border border-[#E50914]/40 text-[#FF3030] text-[11px] font-black backdrop-blur-md">
                    <Star className="w-3 h-3 fill-[#FF3030] text-[#FF3030]" />
                    <span>★ {movie.rating.toFixed(1)}</span>
                  </div>

                  {/* Bottom Movie Title & Actions Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 z-10 flex flex-col justify-end bg-gradient-to-t from-black via-black/80 to-transparent">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF3030]">
                      {movie.genre}
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white truncate drop-shadow-md">
                      {movie.title}
                    </h3>

                    {/* Quick Interactive Actions Row */}
                    <div className="flex items-center gap-2 mt-2 pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedMovie(movie);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E50914] hover:bg-[#FF3030] text-white text-xs font-black tracking-wide shadow-[0_0_12px_rgba(229,9,20,0.5)] transition-all hover:scale-105 active:scale-95"
                      >
                        <Play className="w-3 h-3 fill-white ml-0.5" />
                        <span>Watch Trailer</span>
                      </button>

                      <Link
                        href={`/movies/${movie.slug}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-700 text-xs font-bold transition-all"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Details</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* 35mm Frame Footer Strip */}
                <div className="flex items-center justify-between px-3 py-0.5 bg-black/90 border-t border-white/5 text-[8px] font-mono text-zinc-500">
                  <span>35MM VISION3</span>
                  <span className="text-zinc-600">SAFE HARBOR 2.39:1</span>
                  <span>CINEVERSE</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Film Bottom Sprocket Bar */}
        <div className="w-full flex items-center justify-between px-3 py-1 border-t border-zinc-900 bg-[#060606] overflow-hidden select-none">
          <div className="flex items-center gap-4 animate-film-sprockets">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={`sprocket-bottom-${i}`} className="flex items-center gap-3">
                <span className="w-3 h-2 rounded-[2px] bg-[#000000] border border-zinc-800 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] shrink-0" />
                <span className="text-[8px] font-mono font-bold tracking-wider text-zinc-600/70 shrink-0">
                  {i % 4 === 0 ? "KODAK SAFETY FILM" : i % 2 === 0 ? `▲ ${i}B` : "•"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* 3. VERIFIED HOLLYWOOD CINEMA CURTAIN REVEAL MODAL               */}
      {/* ================================================================ */}
      {selectedMovie && (
        <TrailerModal
          isOpen={Boolean(selectedMovie)}
          onClose={() => setSelectedMovie(null)}
          trailerKey={selectedMovie.trailerKey || selectedMovie.slug}
          title={selectedMovie.title}
          backdropUrl={selectedMovie.still}
          posterUrl={selectedMovie.poster}
          releaseYear={selectedMovie.year}
        />
      )}
    </section>
  );
}
