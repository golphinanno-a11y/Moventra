"use client";

import React, { useState, useMemo, useRef } from "react";
import { MovieCredit } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { toMovieSlug } from "@/lib/data/movie-slug";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useTranslations, useLocale } from "next-intl";
import {
  Search,
  ArrowUpDown,
  RotateCcw,
  Star,
  Film,
  Calendar,
  LayoutGrid,
  List,
  X,
} from "lucide-react";

interface FilmographyExplorerProps {
  movies: MovieCredit[];
  actorName: string;
}

export function FilmographyExplorer({
  movies,
  actorName,
}: FilmographyExplorerProps) {
  const t = useTranslations("filmography");
  const c = useTranslations("common");
  const locale = useLocale();

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [selectedRoleType, setSelectedRoleType] = useState<string>("all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");
  const [selectedYearDecade, setSelectedYearDecade] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "rating" | "alpha">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "virtual-list">("grid");
  const [showAllGrid, setShowAllGrid] = useState(false);

  // Selected movie for detail modal
  const [selectedMovie, setSelectedMovie] = useState<MovieCredit | null>(null);

  // Extract unique filter options from the dataset
  const genres = useMemo(() => {
    const set = new Set<string>();
    movies.forEach((m) => m.genre.forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [movies]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    movies.forEach((m) => {
      if (m.language) set.add(m.language);
    });
    return Array.from(set).sort();
  }, [movies]);

  const decades = [
    { label: "2020s (2020 - Present)", value: "2020s" },
    { label: "2010s (2010 - 2019)", value: "2010s" },
    { label: "2000s (2000 - 2009)", value: "2000s" },
    { label: "1990s (1990 - 1999)", value: "1990s" },
    { label: "Classic / Before 1990", value: "before1990" },
  ];

  // Filtering & Sorting combined
  const filteredAndSortedMovies = useMemo(() => {
    return movies
      .filter((movie) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = movie.title.toLowerCase().includes(q);
          const matchesAlt = Object.values(movie.alternateTitles || {}).some(
            (val) => val && val.toLowerCase().includes(q)
          );
          const matchesRole = movie.actorRole.toLowerCase().includes(q);
          if (!matchesTitle && !matchesAlt && !matchesRole) return false;
        }

        // Genre filter
        if (selectedGenre !== "all") {
          if (!movie.genre.includes(selectedGenre)) return false;
        }

        // Role Type filter
        if (selectedRoleType !== "all") {
          if (movie.roleType !== selectedRoleType) return false;
        }

        // Language filter
        if (selectedLanguage !== "all") {
          if (movie.language !== selectedLanguage) return false;
        }

        // Year / Decade filter
        if (selectedYearDecade !== "all") {
          const y = movie.releaseYear;
          if (selectedYearDecade === "2020s" && y < 2020) return false;
          if (selectedYearDecade === "2010s" && (y < 2010 || y > 2019)) return false;
          if (selectedYearDecade === "2000s" && (y < 2000 || y > 2009)) return false;
          if (selectedYearDecade === "1990s" && (y < 1990 || y > 1999)) return false;
          if (selectedYearDecade === "before1990" && y >= 1990) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") return b.releaseYear - a.releaseYear;
        if (sortBy === "oldest") return a.releaseYear - b.releaseYear;
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "alpha") return a.title.localeCompare(b.title);
        return 0;
      });
  }, [
    movies,
    searchQuery,
    selectedGenre,
    selectedRoleType,
    selectedLanguage,
    selectedYearDecade,
    sortBy,
  ]);

  // Check if any filters are active
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedGenre !== "all" ||
    selectedRoleType !== "all" ||
    selectedLanguage !== "all" ||
    selectedYearDecade !== "all";

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedGenre("all");
    setSelectedRoleType("all");
    setSelectedLanguage("all");
    setSelectedYearDecade("all");
    setSortBy("newest");
  };

  // TanStack Virtual setup for Virtual List View
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: filteredAndSortedMovies.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 140, // Height per row
    overscan: 5,
  });

  return (
    <section id="filmography-explorer" className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cine-border/70 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-cine-accent-purple/20 text-cine-accent-purple">
              <Film className="w-5 h-5" />
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {t("title")}
            </h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            {c("showingResults", {
              count: filteredAndSortedMovies.length,
              total: movies.length,
            })}
          </p>
        </div>

        {/* View mode toggle & Clear Filters */}
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t("resetFilters")}
            </button>
          )}

          <div className="flex items-center bg-cine-850 border border-cine-border rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === "grid"
                  ? "bg-cine-accent-purple text-white shadow-glow-purple"
                  : "text-slate-400 hover:text-white"
              }`}
              title={t("gridView")}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("virtual-list")}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === "virtual-list"
                  ? "bg-cine-accent-purple text-white shadow-glow-purple"
                  : "text-slate-400 hover:text-white"
              }`}
              title={t("listView")}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Control & Filter Controls Bar */}
      <div className="bg-cine-900/90 border border-cine-border/80 rounded-2xl p-4 sm:p-5 backdrop-blur-xl shadow-xl space-y-4">
        {/* Row 1: Search & Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search box */}
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchFilms")}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-cine-850/90 border border-cine-border text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cine-accent-purple focus:ring-1 focus:ring-cine-accent-purple/50 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort By */}
          <div className="relative">
            <ArrowUpDown className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cine-850/90 border border-cine-border text-sm text-slate-200 focus:outline-none focus:border-cine-accent-purple cursor-pointer appearance-none"
            >
              <option value="newest" className="bg-cine-900">
                {t("newestFirst")}
              </option>
              <option value="oldest" className="bg-cine-900">
                {t("oldestFirst")}
              </option>
              <option value="rating" className="bg-cine-900">
                {t("highestRated")}
              </option>
              <option value="alpha" className="bg-cine-900">
                {t("alphabetical")}
              </option>
            </select>
          </div>
        </div>

        {/* Row 2: Faceted Selectors (Genre, Role Type, Language, Decade) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {/* Genre */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              {t("genreLabel")}
            </label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-cine-850/80 border border-cine-border text-xs text-slate-200 focus:outline-none focus:border-cine-accent-purple cursor-pointer"
            >
              <option value="all" className="bg-cine-900">
                {t("allGenres")}
              </option>
              {genres.map((g) => (
                <option key={g} value={g} className="bg-cine-900">
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Role Type */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              {t("roleLabel")}
            </label>
            <select
              value={selectedRoleType}
              onChange={(e) => setSelectedRoleType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-cine-850/80 border border-cine-border text-xs text-slate-200 focus:outline-none focus:border-cine-accent-purple cursor-pointer"
            >
              <option value="all" className="bg-cine-900">
                {t("allRoles")}
              </option>
              <option value="Lead" className="bg-cine-900">
                {t("lead")}
              </option>
              <option value="Supporting" className="bg-cine-900">
                {t("supporting")}
              </option>
              <option value="Cameo" className="bg-cine-900">
                {t("cameo")}
              </option>
            </select>
          </div>

          {/* Language */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              {t("languageLabel")}
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-cine-850/80 border border-cine-border text-xs text-slate-200 focus:outline-none focus:border-cine-accent-purple cursor-pointer"
            >
              <option value="all" className="bg-cine-900">
                {t("allLanguages")}
              </option>
              {languages.map((l) => (
                <option key={l} value={l} className="bg-cine-900">
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Decade */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              {t("yearLabel")}
            </label>
            <select
              value={selectedYearDecade}
              onChange={(e) => setSelectedYearDecade(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-cine-850/80 border border-cine-border text-xs text-slate-200 focus:outline-none focus:border-cine-accent-purple cursor-pointer"
            >
              <option value="all" className="bg-cine-900">
                {t("allYears")}
              </option>
              {decades.map((d) => (
                <option key={d.value} value={d.value} className="bg-cine-900">
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredAndSortedMovies.length === 0 && (
        <div className="rounded-2xl border border-cine-border/80 bg-cine-900/60 p-12 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-cine-800 flex items-center justify-center text-slate-400">
            <Film className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-white">
            {c("noResults")}
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {t("emptyState")}
          </p>
          <button
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cine-accent-purple text-white text-xs font-semibold shadow-glow-purple hover:bg-cine-accent-purple/90 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            {t("resetFilters")}
          </button>
        </div>
      )}

      {/* Render View: Grid View */}
      {viewMode === "grid" && filteredAndSortedMovies.length > 0 && (
        <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {(hasActiveFilters || showAllGrid
            ? filteredAndSortedMovies
            : filteredAndSortedMovies.slice(0, 6)
          ).map((movie) => {
            const localizedTitle =
              movie.alternateTitles?.[locale] || movie.title;
            const localizedDesc =
              movie.description[locale] || movie.description.en;

            return (
              <div
                key={movie.id}
                onClick={() => setSelectedMovie(movie)}
                className="group relative bg-card-gradient border border-cine-border/80 hover:border-cine-accent-purple/80 rounded-2xl overflow-hidden shadow-card-glass transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(168,85,247,0.35)] cursor-pointer flex flex-col justify-between"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-cine-950">
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-transparent to-transparent opacity-80" />

                  <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-cine-950/90 border border-cine-accent-gold/40 text-cine-accent-gold text-xs font-bold shadow-md backdrop-blur-md">
                    <Star className="w-3.5 h-3.5 fill-cine-accent-gold" />
                    <span>{movie.rating.toFixed(1)}</span>
                  </div>

                  <div className="absolute bottom-3 left-3">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                        movie.roleType === "Lead"
                          ? "bg-purple-600/90 text-white"
                          : movie.roleType === "Supporting"
                          ? "bg-blue-600/90 text-white"
                          : "bg-emerald-600/90 text-white"
                      }`}
                    >
                      {movie.roleType}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3 transition-transform duration-300 group-hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                      <span className="flex items-center gap-1 font-medium text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-cine-accent-cyan" />
                        {movie.releaseYear}
                      </span>
                      <span className="text-[11px] bg-cine-800 px-2 py-0.5 rounded text-slate-300">
                        {movie.language}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-cine-accent-cyan transition-colors leading-snug">
                      {localizedTitle}
                    </h3>
                    {movie.alternateTitles?.[locale] && movie.title !== localizedTitle && (
                      <p className="text-xs text-slate-400 italic">
                        {movie.title}
                      </p>
                    )}

                    <p className="text-xs font-medium text-cine-accent-purple mt-1">
                      as <span className="text-slate-200">{movie.actorRole}</span>
                    </p>

                    <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                      {localizedDesc}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cine-border/50">
                    {movie.genre.map((g) => (
                      <span
                        key={g}
                        className="text-[10px] px-2 py-0.5 rounded bg-cine-850 text-slate-300 border border-cine-border/60"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {!hasActiveFilters && !showAllGrid && filteredAndSortedMovies.length > 6 && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setShowAllGrid(true)}
              className="px-5 py-2.5 rounded-xl bg-cine-850 hover:bg-cine-800 border border-cine-border text-xs font-semibold text-white transition-colors"
            >
              Show all {filteredAndSortedMovies.length} films
            </button>
          </div>
        )}
        </div>
      )}

      {/* Render View: TanStack Virtual List View */}
      {viewMode === "virtual-list" && filteredAndSortedMovies.length > 0 && (
        <div
          ref={parentRef}
          className="relative rounded-2xl border border-cine-border/80 bg-cine-900/80 overflow-y-auto max-h-[700px] shadow-2xl backdrop-blur-md"
        >
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const movie = filteredAndSortedMovies[virtualRow.index];
              const localizedTitle =
                movie.alternateTitles?.[locale] || movie.title;
              const localizedDesc =
                movie.description[locale] || movie.description.en;

              return (
                <div
                  key={movie.id}
                  onClick={() => setSelectedMovie(movie)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="px-4 py-2"
                >
                  <div className="h-full bg-cine-850/70 border border-cine-border/70 hover:border-cine-accent-purple/70 rounded-xl p-3 flex items-center gap-4 transition-all hover:bg-cine-800/80 cursor-pointer group">
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      className="w-16 h-24 rounded-lg object-cover flex-shrink-0 border border-cine-border"
                      loading="lazy"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cine-800 text-cine-accent-cyan">
                          {movie.releaseYear}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            movie.roleType === "Lead"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                          }`}
                        >
                          {movie.roleType}
                        </span>
                        <span className="text-xs text-slate-400">
                          {movie.language}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white group-hover:text-cine-accent-cyan truncate">
                        {localizedTitle}
                      </h4>

                      <p className="text-xs text-slate-300 truncate">
                        Role: <span className="text-cine-accent-purple font-medium">{movie.actorRole}</span>
                      </p>

                      <p className="text-xs text-slate-400 truncate mt-1">
                        {localizedDesc}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <div className="flex items-center gap-1 text-xs font-bold text-cine-accent-gold">
                        <Star className="w-3.5 h-3.5 fill-cine-accent-gold" />
                        <span>{movie.rating.toFixed(1)}</span>
                      </div>
                      <span className="text-[11px] text-cine-accent-cyan group-hover:underline">
                        {c("quickLook")} →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Movie Detail Modal Dialog */}
      {selectedMovie && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setSelectedMovie(null)}
        >
          <div
            className="relative w-full max-w-2xl bg-cine-900 border border-cine-border rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
              {/* Modal header image */}
              <div className="relative aspect-[21/9] w-full overflow-hidden bg-cine-950">
                <img
                  src={selectedMovie.poster}
                  alt={selectedMovie.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/60 to-transparent" />
                <button
                  onClick={() => setSelectedMovie(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition-all border border-white/20"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal content */}
              <div className="p-6 space-y-4 -mt-10 relative">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight">
                      {selectedMovie.alternateTitles?.[locale] || selectedMovie.title}
                    </h3>
                    {selectedMovie.alternateTitles?.[locale] &&
                      selectedMovie.title !== selectedMovie.alternateTitles?.[locale] && (
                        <p className="text-sm text-slate-400 italic">
                          Original Title: {selectedMovie.title}
                        </p>
                      )}
                  </div>

                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cine-800 border border-cine-accent-gold/40 text-cine-accent-gold text-sm font-bold flex-shrink-0">
                    <Star className="w-4 h-4 fill-cine-accent-gold" />
                    <span>{selectedMovie.rating.toFixed(1)} / 10</span>
                  </div>
                </div>

                {/* Meta tags */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-md bg-cine-800 text-slate-200 font-semibold">
                    {selectedMovie.releaseYear}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-cine-accent-purple/20 text-cine-accent-purple border border-cine-accent-purple/30 font-semibold">
                    Role: {selectedMovie.actorRole} ({selectedMovie.roleType})
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-cine-800 text-slate-300">
                    {selectedMovie.language}
                  </span>
                  {selectedMovie.boxOffice && (
                    <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                      Box Office: {selectedMovie.boxOffice}
                    </span>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                    Synopsis
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedMovie.description[locale] ||
                      selectedMovie.description.en}
                  </p>
                </div>

                {selectedMovie.director && (
                  <div className="text-xs text-slate-400 pt-1">
                    Director: <span className="text-white font-medium">{selectedMovie.director}</span>
                  </div>
                )}

                {/* Genres */}
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedMovie.genre.map((g) => (
                    <span
                      key={g}
                      className="text-xs px-3 py-1 rounded-full bg-cine-800 text-slate-200 border border-cine-border"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-cine-border/60 flex items-center justify-between">
                  <Link
                    href={`/movies/${toMovieSlug(selectedMovie.title)}`}
                    onClick={() => setSelectedMovie(null)}
                    className="px-5 py-2 rounded-xl bg-cine-accent-purple hover:bg-cine-accent-purple/90 text-white text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
                  >
                    View full movie page
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedMovie(null)}
                    className="px-5 py-2 rounded-xl bg-cine-800 hover:bg-cine-700 text-white text-xs font-semibold transition-all"
                  >
                    {c("close")}
                  </button>
                </div>
              </div>
          </div>
        </div>
      )}
    </section>
  );
}
