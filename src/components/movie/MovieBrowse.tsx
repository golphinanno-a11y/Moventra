"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { MovieDetails, MovieSearchPage } from "@/lib/data/movie-repository";
import { MovieGrid } from "@/components/movie/MovieGrid";
import { MovieSectionErrorBoundary } from "@/components/movie/MovieSectionErrorBoundary";
import {
  resetClientCircuit,
  resilientFetchJson,
} from "@/lib/data/client-resilience";
import { Globe2, SlidersHorizontal, WifiOff } from "lucide-react";

async function fetchMoviePage(
  query: string,
  cursor: string | null,
  language: string,
  genre: string,
  sort: "rating" | "year" | "title"
): Promise<MovieSearchPage> {
  const parameters = new URLSearchParams({
    query,
    limit: "24",
    language,
    genre,
    sort,
  });
  if (cursor) parameters.set("cursor", cursor);
  return resilientFetchJson<MovieSearchPage>(
    `/api/movies?${parameters.toString()}`,
    { serviceKey: "movies-api", priority: "normal" }
  );
}

const GENRES = [
  "All",
  "Action",
  "Sci-Fi",
  "Drama",
  "Thriller",
  "Crime",
  "Comedy",
  "Romance",
  "Biography",
  "Adventure",
  "Horror",
  "Mystery",
  "Animation",
];

interface MovieBrowseProps {
  initialPage: MovieSearchPage;
  initialLanguage?: string;
  initialGenre?: string;
  initialQuery?: string;
}

export function MovieBrowse({
  initialPage,
  initialLanguage = "All",
  initialGenre = "All",
  initialQuery = "",
}: MovieBrowseProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [sortBy, setSortBy] = useState<"rating" | "year" | "title">("rating");
  const [isOnline, setIsOnline] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => {
      setIsOnline(true);
      resetClientCircuit("movies-api");
      void queryClient.invalidateQueries({ queryKey: ["movies"] });
    };
    const onOffline = () => setIsOnline(false);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void queryClient.invalidateQueries({ queryKey: ["movies"] });
      }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [queryClient]);

  const isInitialDefault =
    query === initialQuery &&
    selectedLanguage === initialLanguage &&
    selectedGenre === initialGenre &&
    sortBy === "rating";

  const movies = useInfiniteQuery({
    queryKey: ["movies", query, selectedLanguage, selectedGenre, sortBy],
    queryFn: ({ pageParam }) =>
      fetchMoviePage(query, pageParam, selectedLanguage, selectedGenre, sortBy),
    initialPageParam: null as string | null,
    initialData: isInitialDefault
      ? { pages: [initialPage], pageParams: [null] }
      : undefined,
    placeholderData: (previousPage) => previousPage,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  const displayedMovies = useMemo(() => {
    return movies.data?.pages.flatMap((page) => page.movies) ?? [];
  }, [movies.data]);

  const firstPage = movies.data?.pages[0] ?? initialPage;
  const counts = firstPage.counts ?? initialPage.counts;
  const totalMatching = firstPage.total ?? displayedMovies.length;

  const languageTabs = [
    { id: "All", label: "All Languages", count: counts?.all },
    { id: "Tamil", label: "Tamil Cinema", count: counts?.tamil },
    { id: "English", label: "English Cinema", count: counts?.english },
  ];

  const prefetch = (movie: MovieDetails) => {
    void queryClient.prefetchQuery({
      queryKey: ["movie", movie.slug],
      queryFn: () =>
        resilientFetchJson<MovieDetails>(
          `/api/movies/${encodeURIComponent(movie.slug)}`,
          { serviceKey: "movies-api", priority: "low", maxAttempts: 1 }
        ),
    });
    router.prefetch(`/${locale}/movies/${movie.slug}`);
  };

  return (
    <section aria-label="Movie catalog" className="space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-6 bg-[#E50914] rounded-full inline-block shadow-[0_0_8px_rgba(229,9,20,0.6)]" />
            <p className="text-[11px] font-bold uppercase tracking-[.28em] text-[#E50914]">
              Cinema Charts &amp; Catalog
            </p>
          </div>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Explore Top Movies &amp; Shows
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#8C8C8C]">
            Browse {counts ? `${counts.tamil}+ Tamil and ${counts.english}+ English` : "hundreds of"} films with ratings, reviews, and trailers.
          </p>
        </div>
        <label className="w-full sm:max-w-sm">
          <span className="sr-only">Search movies</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search films or directors…"
            className="w-full rounded-xl border border-[#313131] bg-[#1A1A1A] px-4 py-3 text-sm text-white outline-none placeholder:text-[#8C8C8C] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]"
          />
        </label>
      </div>

      {/* Language Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Filter by language">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8C8C8C] mr-1">
          <Globe2 className="w-4 h-4 text-[#E50914]" />
          Language:
        </span>
        {languageTabs.map((tab) => {
          const active = selectedLanguage.toLowerCase() === tab.id.toLowerCase();
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedLanguage(tab.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.55)]"
                  : "bg-[#1A1A1A] text-[#B3B3B3] hover:text-white border border-[#313131] hover:border-[#E50914]/50"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                    active ? "bg-black/30 text-white" : "bg-white/10 text-white/80"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Discovery Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-y border-[#313131] py-4">
        {/* Genre Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {GENRES.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#E50914] text-white shadow-[0_0_12px_rgba(229,9,20,0.5)]"
                    : "bg-[#1A1A1A] text-[#8C8C8C] hover:text-white border border-[#313131]"
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <SlidersHorizontal className="w-4 h-4 text-slate-400" />
          <span className="text-xs text-[#8C8C8C] font-medium">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "rating" | "year" | "title")}
            className="bg-[#1A1A1A] border border-[#313131] rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#E50914]"
          >
            <option value="rating">Highest Rated</option>
            <option value="year">Newest Release</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      </div>

      {!isOnline && (
        <div role="status" className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          Offline mode — showing cached films until network reconnects.
        </div>
      )}

      {movies.isError && (
        <div role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-5 text-sm text-rose-100">
          The movie list couldn’t be refreshed. Your last loaded films are still available.
          <button
            type="button"
            onClick={() => {
              resetClientCircuit("movies-api");
              void movies.refetch();
            }}
            className="ml-3 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <span className="w-1.5 h-5 bg-[#E50914] rounded-full inline-block shadow-[0_0_8px_rgba(229,9,20,0.6)]" />
          Films for tonight
        </h2>
        <span className="text-xs text-[#8C8C8C] font-semibold tabular-nums">
          Showing {displayedMovies.length} of {totalMatching}
        </span>
      </div>

      {movies.isFetching && displayedMovies.length === 0 ? (
        <div
          aria-label="Loading movie results"
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 animate-pulse"
        >
          {Array.from({ length: 12 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[2/3] rounded-xl border border-white/5 bg-white/[0.04]"
            />
          ))}
        </div>
      ) : displayedMovies.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-cine-900/40 border border-cine-border/60">
          <p className="text-sm font-semibold text-white">No films match your selected filters</p>
          <button
            type="button"
            onClick={() => {
              setSelectedLanguage("All");
              setSelectedGenre("All");
              setQuery("");
            }}
            className="mt-3 text-xs text-cine-accent-cyan font-bold underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <MovieSectionErrorBoundary sectionName="movie grid">
          <MovieGrid movies={displayedMovies} onPrefetch={prefetch} />
        </MovieSectionErrorBoundary>
      )}

      {movies.hasNextPage && (
        <div className="text-center">
          <button
            type="button"
            disabled={movies.isFetchingNextPage}
            onClick={() => void movies.fetchNextPage()}
            className="rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50"
          >
            {movies.isFetchingNextPage ? "Loading films…" : `Load more (${totalMatching - displayedMovies.length} remaining)`}
          </button>
        </div>
      )}
    </section>
  );
}
