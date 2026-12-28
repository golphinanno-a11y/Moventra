"use client";

import React, { useState, useMemo } from "react";
import { Link } from "@/i18n/routing";
import { Actor } from "@/types/actor";
import { MovieDetails } from "@/lib/data/movie-repository";
import { getOfficialMoviePoster } from "@/lib/data/official-movie-assets";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  Award,
  Film,
  Star,
  Users,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  Trophy,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { WatchlistToggle } from "@/components/watchlist/WatchlistToggle";

interface ComparisonViewProps {
  allActors: Actor[];
  allMovies: MovieDetails[];
  initialActor1?: string;
  initialActor2?: string;
  initialMovie1?: string;
  initialMovie2?: string;
}

export function ComparisonView({
  allActors,
  allMovies,
  initialActor1,
  initialActor2,
  initialMovie1,
  initialMovie2,
}: ComparisonViewProps) {
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<"actors" | "movies">(
    initialMovie1 || initialMovie2 ? "movies" : "actors"
  );

  // Actor selection state
  const [selectedActor1Slug, setSelectedActor1Slug] = useState<string>(
    initialActor1 || allActors[0]?.slug || ""
  );
  const [selectedActor2Slug, setSelectedActor2Slug] = useState<string>(
    initialActor2 || allActors[1]?.slug || allActors[0]?.slug || ""
  );

  // Movie selection state
  const [selectedMovie1Slug, setSelectedMovie1Slug] = useState<string>(
    initialMovie1 || allMovies[0]?.slug || ""
  );
  const [selectedMovie2Slug, setSelectedMovie2Slug] = useState<string>(
    initialMovie2 || allMovies[1]?.slug || allMovies[0]?.slug || ""
  );

  const actor1 = useMemo(
    () => allActors.find((a) => a.slug === selectedActor1Slug) || allActors[0],
    [allActors, selectedActor1Slug]
  );
  const actor2 = useMemo(
    () => allActors.find((a) => a.slug === selectedActor2Slug) || allActors[1] || allActors[0],
    [allActors, selectedActor2Slug]
  );

  const movie1 = useMemo(
    () => allMovies.find((m) => m.slug === selectedMovie1Slug) || allMovies[0],
    [allMovies, selectedMovie1Slug]
  );
  const movie2 = useMemo(
    () => allMovies.find((m) => m.slug === selectedMovie2Slug) || allMovies[1] || allMovies[0],
    [allMovies, selectedMovie2Slug]
  );

  const swapActors = () => {
    const temp = selectedActor1Slug;
    setSelectedActor1Slug(selectedActor2Slug);
    setSelectedActor2Slug(temp);
  };

  const swapMovies = () => {
    const temp = selectedMovie1Slug;
    setSelectedMovie1Slug(selectedMovie2Slug);
    setSelectedMovie2Slug(temp);
  };

  // Helper stats for actors
  const getActorStats = (actor: Actor) => {
    const totalCredits = actor.credits?.length || actor.totalMovies || 0;
    const avgRating =
      actor.credits && actor.credits.length > 0
        ? actor.credits.reduce((acc, m) => acc + m.rating, 0) / actor.credits.length
        : 8.5;
    const wins = actor.awards.filter((a) => a.status === "Won").length;
    const nominations = actor.awards.filter((a) => a.status === "Nominated").length;
    const highestRated = actor.credits?.length
      ? [...actor.credits].sort((a, b) => b.rating - a.rating)[0]
      : null;
    const genres = Array.from(new Set(actor.credits?.flatMap((m) => m.genre) || [])).slice(0, 4);

    return { totalCredits, avgRating, wins, nominations, highestRated, genres };
  };

  const actor1Stats = useMemo(() => (actor1 ? getActorStats(actor1) : null), [actor1]);
  const actor2Stats = useMemo(() => (actor2 ? getActorStats(actor2) : null), [actor2]);

  return (
    <div className="space-y-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cine-900 via-cine-950 to-cine-900 border border-cine-border/80 p-8 sm:p-12 shadow-2xl text-center">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-cine-accent-purple/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-cine-accent-cyan/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cine-accent-purple/15 border border-cine-accent-purple/30 text-cine-accent-purple text-xs font-semibold">
            <ArrowLeftRight className="w-4 h-4" />
            <span>Head-to-Head Comparison</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Moventra Compare
          </h1>

          <p className="text-sm sm:text-base text-slate-300">
            Compare career benchmarks, box-office ratings, accolades, and filmographic depth side by side.
          </p>

          {/* Mode Switcher */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex p-1.5 rounded-2xl bg-cine-900/90 border border-cine-border/80">
              <button
                type="button"
                onClick={() => setMode("actors")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  mode === "actors"
                    ? "bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan text-white shadow-glow-purple"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Compare Actors</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("movies")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  mode === "movies"
                    ? "bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan text-white shadow-glow-purple"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Film className="w-4 h-4" />
                <span>Compare Movies</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* ACTOR COMPARISON MODE */}
      {/* ============================================================== */}
      {mode === "actors" && actor1 && actor2 && actor1Stats && actor2Stats && (
        <div className="space-y-8">
          {/* Dual Pickers */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Actor 1 Selector */}
            <div className="bg-cine-900 border border-cine-border/80 rounded-2xl p-4 space-y-2">
              <label htmlFor="actor1-select" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Talent 1
              </label>
              <select
                id="actor1-select"
                value={selectedActor1Slug}
                onChange={(e) => setSelectedActor1Slug(e.target.value)}
                className="w-full bg-cine-950 border border-cine-border rounded-xl px-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-cine-accent-purple"
              >
                {allActors.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} ({a.nationality})
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center">
              <motion.button
                whileHover={reducedMotion ? undefined : { scale: 1.1, rotate: 180 }}
                whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                type="button"
                onClick={swapActors}
                className="p-3.5 rounded-2xl bg-cine-800 hover:bg-cine-700 border border-cine-border/90 text-cine-accent-cyan shadow-lg transition-colors"
                title="Swap Actors"
                aria-label="Swap Actors"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Actor 2 Selector */}
            <div className="bg-cine-900 border border-cine-border/80 rounded-2xl p-4 space-y-2">
              <label htmlFor="actor2-select" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Talent 2
              </label>
              <select
                id="actor2-select"
                value={selectedActor2Slug}
                onChange={(e) => setSelectedActor2Slug(e.target.value)}
                className="w-full bg-cine-950 border border-cine-border rounded-xl px-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-cine-accent-cyan"
              >
                {allActors.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} ({a.nationality})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Actor Profile Cards Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Actor 1 Card */}
            <div className="rounded-3xl bg-cine-900 border border-cine-border/90 overflow-hidden shadow-2xl flex flex-col justify-between">
              <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-cine-950">
                <img
                  src={actor1.coverImage || actor1.profileImage}
                  alt={actor1.name}
                  className="w-full h-full object-cover object-top filter brightness-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/40 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 flex items-end gap-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-cine-accent-purple shadow-glow-purple flex-shrink-0 bg-cine-950">
                    <img
                      src={actor1.profileImage}
                      alt={actor1.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl font-black text-white truncate">
                      {actor1.name}
                    </h3>
                    <p className="text-xs text-cine-accent-purple font-semibold mt-0.5">
                      {actor1.nationality} · {actor1.yearsActive}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {actor1.biography.en}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/actors/${actor1.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cine-accent-purple text-white text-xs font-bold hover:brightness-110 transition-all shadow-glow-purple"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <WatchlistToggle
                    actor={{
                      id: actor1.id,
                      slug: actor1.slug,
                      name: actor1.name,
                      profileImage: actor1.profileImage,
                    }}
                    compact
                  />
                </div>
              </div>
            </div>

            {/* Actor 2 Card */}
            <div className="rounded-3xl bg-cine-900 border border-cine-border/90 overflow-hidden shadow-2xl flex flex-col justify-between">
              <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-cine-950">
                <img
                  src={actor2.coverImage || actor2.profileImage}
                  alt={actor2.name}
                  className="w-full h-full object-cover object-top filter brightness-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/40 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 flex items-end gap-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-cine-accent-cyan shadow-glow-cyan flex-shrink-0 bg-cine-950">
                    <img
                      src={actor2.profileImage}
                      alt={actor2.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl font-black text-white truncate">
                      {actor2.name}
                    </h3>
                    <p className="text-xs text-cine-accent-cyan font-semibold mt-0.5">
                      {actor2.nationality} · {actor2.yearsActive}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {actor2.biography.en}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/actors/${actor2.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cine-accent-cyan text-cine-950 text-xs font-bold hover:brightness-110 transition-all shadow-glow-cyan"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <WatchlistToggle
                    actor={{
                      id: actor2.id,
                      slug: actor2.slug,
                      name: actor2.name,
                      profileImage: actor2.profileImage,
                    }}
                    compact
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Metric Comparison Table & Bars */}
          <div className="rounded-3xl bg-cine-900 border border-cine-border/80 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="border-b border-cine-border/60 pb-4">
              <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <Trophy className="w-5 h-5 text-cine-accent-gold" />
                <span>Head-to-Head Metrics</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Direct quantitative comparison across major career indicators
              </p>
            </div>

            {/* Metric 1: Average Rating */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm font-bold">
                <span className={actor1Stats.avgRating >= actor2Stats.avgRating ? "text-cine-accent-purple flex items-center gap-1" : "text-slate-400"}>
                  {actor1Stats.avgRating >= actor2Stats.avgRating && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-purple" />}
                  {actor1.name}: {actor1Stats.avgRating.toFixed(2)} ★
                </span>
                <span className="text-slate-300 uppercase tracking-wider text-[11px]">Average Title Rating</span>
                <span className={actor2Stats.avgRating >= actor1Stats.avgRating ? "text-cine-accent-cyan flex items-center gap-1" : "text-slate-400"}>
                  {actor2.name}: {actor2Stats.avgRating.toFixed(2)} ★
                  {actor2Stats.avgRating >= actor1Stats.avgRating && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-cyan" />}
                </span>
              </div>
              <div className="h-3 rounded-full bg-cine-950 overflow-hidden flex">
                <div
                  className="bg-cine-accent-purple transition-all duration-500"
                  style={{
                    width: `${(actor1Stats.avgRating / (actor1Stats.avgRating + actor2Stats.avgRating)) * 100}%`,
                  }}
                />
                <div
                  className="bg-cine-accent-cyan transition-all duration-500"
                  style={{
                    width: `${(actor2Stats.avgRating / (actor1Stats.avgRating + actor2Stats.avgRating)) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Metric 2: Total Credits */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm font-bold">
                <span className={actor1Stats.totalCredits >= actor2Stats.totalCredits ? "text-cine-accent-purple flex items-center gap-1" : "text-slate-400"}>
                  {actor1Stats.totalCredits >= actor2Stats.totalCredits && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-purple" />}
                  {actor1Stats.totalCredits} Movies
                </span>
                <span className="text-slate-300 uppercase tracking-wider text-[11px]">Total Credits</span>
                <span className={actor2Stats.totalCredits >= actor1Stats.totalCredits ? "text-cine-accent-cyan flex items-center gap-1" : "text-slate-400"}>
                  {actor2Stats.totalCredits} Movies
                  {actor2Stats.totalCredits >= actor1Stats.totalCredits && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-cyan" />}
                </span>
              </div>
              <div className="h-3 rounded-full bg-cine-950 overflow-hidden flex">
                <div
                  className="bg-cine-accent-purple transition-all duration-500"
                  style={{
                    width: `${(actor1Stats.totalCredits / (actor1Stats.totalCredits + actor2Stats.totalCredits)) * 100}%`,
                  }}
                />
                <div
                  className="bg-cine-accent-cyan transition-all duration-500"
                  style={{
                    width: `${(actor2Stats.totalCredits / (actor1Stats.totalCredits + actor2Stats.totalCredits)) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Metric 3: Awards Won */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm font-bold">
                <span className={actor1Stats.wins >= actor2Stats.wins ? "text-cine-accent-gold flex items-center gap-1" : "text-slate-400"}>
                  {actor1Stats.wins >= actor2Stats.wins && <Trophy className="w-3.5 h-3.5 text-cine-accent-gold" />}
                  {actor1Stats.wins} Wins ({actor1Stats.nominations} Noms)
                </span>
                <span className="text-slate-300 uppercase tracking-wider text-[11px]">Awards &amp; Accolades</span>
                <span className={actor2Stats.wins >= actor1Stats.wins ? "text-cine-accent-gold flex items-center gap-1" : "text-slate-400"}>
                  {actor2Stats.wins} Wins ({actor2Stats.nominations} Noms)
                  {actor2Stats.wins >= actor1Stats.wins && <Trophy className="w-3.5 h-3.5 text-cine-accent-gold" />}
                </span>
              </div>
              <div className="h-3 rounded-full bg-cine-950 overflow-hidden flex">
                <div
                  className="bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                  style={{
                    width: `${
                      actor1Stats.wins + actor2Stats.wins === 0
                        ? 50
                        : (actor1Stats.wins / (actor1Stats.wins + actor2Stats.wins)) * 100
                    }%`,
                  }}
                />
                <div
                  className="bg-cine-accent-cyan transition-all duration-500"
                  style={{
                    width: `${
                      actor1Stats.wins + actor2Stats.wins === 0
                        ? 50
                        : (actor2Stats.wins / (actor1Stats.wins + actor2Stats.wins)) * 100
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Highlight Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-cine-border/60">
              <div className="bg-cine-950/60 p-4 rounded-2xl border border-cine-border/60 space-y-2">
                <span className="text-xs font-bold text-cine-accent-purple uppercase tracking-wider block">
                  {actor1.name} - Highest Rated Title
                </span>
                {actor1Stats.highestRated ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-white">{actor1Stats.highestRated.title}</p>
                      <p className="text-xs text-slate-400">
                        {actor1Stats.highestRated.releaseYear} · Role: {actor1Stats.highestRated.actorRole}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-lg border border-amber-400/20">
                      ★ {actor1Stats.highestRated.rating}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Information available on full profile</p>
                )}
              </div>

              <div className="bg-cine-950/60 p-4 rounded-2xl border border-cine-border/60 space-y-2">
                <span className="text-xs font-bold text-cine-accent-cyan uppercase tracking-wider block">
                  {actor2.name} - Highest Rated Title
                </span>
                {actor2Stats.highestRated ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-white">{actor2Stats.highestRated.title}</p>
                      <p className="text-xs text-slate-400">
                        {actor2Stats.highestRated.releaseYear} · Role: {actor2Stats.highestRated.actorRole}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-lg border border-amber-400/20">
                      ★ {actor2Stats.highestRated.rating}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Information available on full profile</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MOVIE COMPARISON MODE */}
      {/* ============================================================== */}
      {mode === "movies" && movie1 && movie2 && (
        <div className="space-y-8">
          {/* Dual Pickers */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Movie 1 Selector */}
            <div className="bg-cine-900 border border-cine-border/80 rounded-2xl p-4 space-y-2">
              <label htmlFor="movie1-select" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Film 1
              </label>
              <select
                id="movie1-select"
                value={selectedMovie1Slug}
                onChange={(e) => setSelectedMovie1Slug(e.target.value)}
                className="w-full bg-cine-950 border border-cine-border rounded-xl px-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-cine-accent-purple"
              >
                {allMovies.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.title} ({m.releaseYear}) · ★ {m.rating}
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center">
              <motion.button
                whileHover={reducedMotion ? undefined : { scale: 1.1, rotate: 180 }}
                whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                type="button"
                onClick={swapMovies}
                className="p-3.5 rounded-2xl bg-cine-800 hover:bg-cine-700 border border-cine-border/90 text-cine-accent-cyan shadow-lg transition-colors"
                title="Swap Movies"
                aria-label="Swap Movies"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Movie 2 Selector */}
            <div className="bg-cine-900 border border-cine-border/80 rounded-2xl p-4 space-y-2">
              <label htmlFor="movie2-select" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Film 2
              </label>
              <select
                id="movie2-select"
                value={selectedMovie2Slug}
                onChange={(e) => setSelectedMovie2Slug(e.target.value)}
                className="w-full bg-cine-950 border border-cine-border rounded-xl px-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-cine-accent-cyan"
              >
                {allMovies.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.title} ({m.releaseYear}) · ★ {m.rating}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Movie Cards Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Movie 1 Card */}
            <div className="rounded-3xl bg-cine-900 border border-cine-border/90 overflow-hidden shadow-2xl flex flex-col justify-between">
              <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-cine-950">
                <img
                  src={movie1.backdrop || movie1.poster}
                  alt={movie1.title}
                  onError={(e) => {
                    e.currentTarget.src = getOfficialMoviePoster("oppenheimer");
                  }}
                  className="w-full h-full object-cover object-center filter brightness-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/50 to-transparent" />

                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full bg-cine-950/80 backdrop-blur-md border border-white/20 text-xs font-extrabold text-amber-300 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {movie1.rating.toFixed(1)} / 10
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5 flex items-end gap-4">
                  <div className="w-20 h-28 sm:w-24 sm:h-36 rounded-2xl overflow-hidden border-2 border-cine-accent-purple shadow-glow-purple flex-shrink-0 bg-cine-950">
                    <img
                      src={movie1.poster}
                      alt={movie1.title}
                      onError={(e) => {
                        e.currentTarget.src = getOfficialMoviePoster(movie1.slug || movie1.title);
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl font-black text-white truncate">
                      {movie1.title}
                    </h3>
                    <p className="text-xs text-cine-accent-purple font-semibold mt-0.5">
                      {movie1.releaseYear} · {movie1.genres.slice(0, 2).join(", ")}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Directed by {movie1.director}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {movie1.overview}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/movies/${movie1.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cine-accent-purple text-white text-xs font-bold hover:brightness-110 transition-all shadow-glow-purple"
                  >
                    <span>View Movie</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <WatchlistToggle
                    actor={{
                      id: `movie:${movie1.slug}`,
                      slug: movie1.slug,
                      name: movie1.title,
                      profileImage: movie1.poster,
                    }}
                    compact
                  />
                </div>
              </div>
            </div>

            {/* Movie 2 Card */}
            <div className="rounded-3xl bg-cine-900 border border-cine-border/90 overflow-hidden shadow-2xl flex flex-col justify-between">
              <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-cine-950">
                <img
                  src={movie2.backdrop || movie2.poster}
                  alt={movie2.title}
                  onError={(e) => {
                    e.currentTarget.src = getOfficialMoviePoster("oppenheimer");
                  }}
                  className="w-full h-full object-cover object-center filter brightness-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/50 to-transparent" />

                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full bg-cine-950/80 backdrop-blur-md border border-white/20 text-xs font-extrabold text-amber-300 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {movie2.rating.toFixed(1)} / 10
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5 flex items-end gap-4">
                  <div className="w-20 h-28 sm:w-24 sm:h-36 rounded-2xl overflow-hidden border-2 border-cine-accent-cyan shadow-glow-cyan flex-shrink-0 bg-cine-950">
                    <img
                      src={movie2.poster}
                      alt={movie2.title}
                      onError={(e) => {
                        e.currentTarget.src = getOfficialMoviePoster(movie2.slug || movie2.title);
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl sm:text-2xl font-black text-white truncate">
                      {movie2.title}
                    </h3>
                    <p className="text-xs text-cine-accent-cyan font-semibold mt-0.5">
                      {movie2.releaseYear} · {movie2.genres.slice(0, 2).join(", ")}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Directed by {movie2.director}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {movie2.overview}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/movies/${movie2.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cine-accent-cyan text-cine-950 text-xs font-bold hover:brightness-110 transition-all shadow-glow-cyan"
                  >
                    <span>View Movie</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <WatchlistToggle
                    actor={{
                      id: `movie:${movie2.slug}`,
                      slug: movie2.slug,
                      name: movie2.title,
                      profileImage: movie2.poster,
                    }}
                    compact
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Metric Comparison Table & Bars */}
          <div className="rounded-3xl bg-cine-900 border border-cine-border/80 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="border-b border-cine-border/60 pb-4">
              <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <Trophy className="w-5 h-5 text-cine-accent-gold" />
                <span>Feature Metrics</span>
              </h3>
            </div>

            {/* Rating Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm font-bold">
                <span className={movie1.rating >= movie2.rating ? "text-cine-accent-purple flex items-center gap-1" : "text-slate-400"}>
                  {movie1.rating >= movie2.rating && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-purple" />}
                  {movie1.title}: ★ {movie1.rating.toFixed(1)}
                </span>
                <span className="text-slate-300 uppercase tracking-wider text-[11px]">Rating</span>
                <span className={movie2.rating >= movie1.rating ? "text-cine-accent-cyan flex items-center gap-1" : "text-slate-400"}>
                  ★ {movie2.rating.toFixed(1)} :{movie2.title}
                  {movie2.rating >= movie1.rating && <CheckCircle2 className="w-3.5 h-3.5 text-cine-accent-cyan" />}
                </span>
              </div>
              <div className="h-3 rounded-full bg-cine-950 overflow-hidden flex">
                <div
                  className="bg-cine-accent-purple transition-all duration-500"
                  style={{
                    width: `${(movie1.rating / (movie1.rating + movie2.rating)) * 100}%`,
                  }}
                />
                <div
                  className="bg-cine-accent-cyan transition-all duration-500"
                  style={{
                    width: `${(movie2.rating / (movie1.rating + movie2.rating)) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Spec breakdown */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-cine-border/60">
              <div className="space-y-3 bg-cine-950/60 p-4 rounded-2xl border border-cine-border/60">
                <span className="text-xs font-bold text-cine-accent-purple block uppercase">
                  {movie1.title} Details
                </span>
                <div className="text-xs space-y-1.5 text-slate-300">
                  <p><strong className="text-white">Director:</strong> {movie1.director}</p>
                  <p><strong className="text-white">Year:</strong> {movie1.releaseYear}</p>
                  <p><strong className="text-white">Genres:</strong> {movie1.genres.join(", ")}</p>
                  <p><strong className="text-white">Language:</strong> {movie1.language}</p>
                </div>
              </div>

              <div className="space-y-3 bg-cine-950/60 p-4 rounded-2xl border border-cine-border/60">
                <span className="text-xs font-bold text-cine-accent-cyan block uppercase">
                  {movie2.title} Details
                </span>
                <div className="text-xs space-y-1.5 text-slate-300">
                  <p><strong className="text-white">Director:</strong> {movie2.director}</p>
                  <p><strong className="text-white">Year:</strong> {movie2.releaseYear}</p>
                  <p><strong className="text-white">Genres:</strong> {movie2.genres.join(", ")}</p>
                  <p><strong className="text-white">Language:</strong> {movie2.language}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
