"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Search, User, X, Sparkles, Star, ArrowRight, ChevronDown } from "lucide-react";

interface SearchActor {
  id: string;
  name: string;
  slug: string;
  profileImage: string;
  nationality: string;
  topCredit?: string;
}

interface SearchMovie {
  id: string;
  slug: string;
  title: string;
  poster: string;
  rating: number;
  releaseYear: number;
  director: string;
  genres: string[];
}

export function GlobalSearch() {
  const t = useTranslations("common");
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [actors, setActors] = useState<SearchActor[]>([]);
  const [movies, setMovies] = useState<SearchMovie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (!query.trim()) {
          setIsExpanded(false);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [query]);

  // Handle ESC key to close
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        setIsExpanded(false);
        inputRef.current?.blur();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setActors([]);
      setMovies([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setActors(data.actors || []);
          setMovies(data.movies || []);
        }
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsOpen(false);
      router.push(`/movies?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleClear = () => {
    setQuery("");
    setActors([]);
    setMovies([]);
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <div className="relative flex items-center w-full rounded-md bg-white text-black shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-[#E50914]">
          {/* Category dropdown pill */}
          <button
            type="button"
            className="hidden sm:flex items-center gap-1 px-3 py-2 bg-transparent text-black font-bold text-xs border-r border-slate-300 hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Search filter category"
          >
            <span>All</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-600" />
          </button>

          <input
            ref={inputRef}
            type="search"
            aria-label="Global search"
            value={query}
            onFocus={() => {
              setIsExpanded(true);
              setIsOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Search movies, trailers, and celebs..."
            className="w-full px-3 py-1.5 sm:py-2 text-xs sm:text-sm text-black placeholder-slate-500 bg-transparent focus:outline-none"
          />

          {/* Clear or Search button */}
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 sm:p-2 text-slate-500 hover:text-black transition-colors"
              aria-label="Clear search input"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              className="p-1.5 sm:p-2 text-slate-500 hover:text-black transition-colors"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown with Categorized Results */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 bg-[#1A1A1A] border border-[#313131] rounded-xl shadow-2xl overflow-hidden z-50 backdrop-blur-2xl divide-y divide-[#2B2B2B]">
            {/* Header bar */}
            <div className="p-2.5 bg-[#121212] flex items-center justify-between text-xs text-[#B3B3B3] px-3.5">
              <span className="flex items-center gap-1.5 font-bold text-[#E50914]">
                <Sparkles className="w-3.5 h-3.5 text-[#E50914]" />
                Live Search Results
              </span>
              {isLoading && (
                <span className="animate-pulse text-[#E50914] font-semibold text-[11px]">
                  Searching...
                </span>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#2B2B2B] scrollbar-thin scrollbar-thumb-[#313131]">
              {/* Matching Movies */}
              {movies.length > 0 && (
                <div className="p-2 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8C8C] px-2 block">
                    Titles
                  </span>
                  {movies.map((m) => (
                    <Link
                      key={m.id || m.slug}
                      href={`/movies/${m.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#252525] transition-colors group"
                    >
                      <img
                        src={m.poster}
                        alt={m.title}
                        className="w-9 h-12 rounded object-cover border border-[#313131] group-hover:border-[#E50914] transition-colors"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                          {m.title}
                        </p>
                        <p className="text-[11px] text-[#8C8C8C] truncate">
                          {m.releaseYear} • {m.genres.join(", ") || m.director}
                        </p>
                      </div>
                      <span className="flex items-center gap-1 text-[11px] font-bold text-white bg-[#252525] px-2 py-0.5 rounded border border-[#313131]">
                        <Star className="w-3 h-3 fill-[#FF3030] text-[#FF3030]" />
                        {m.rating.toFixed(1)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {/* Matching Actors */}
              {actors.length > 0 && (
                <div className="p-2 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8C8C] px-2 block">
                    Celebs
                  </span>
                  {actors.map((actor) => (
                    <Link
                      key={actor.id}
                      href={`/actors/${actor.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#252525] transition-colors group"
                    >
                      <img
                        src={actor.profileImage}
                        alt={actor.name}
                        className="w-10 h-10 rounded-full object-cover border border-[#313131] group-hover:border-[#E50914] transition-colors"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-[#FF3030] transition-colors truncate">
                          {actor.name}
                        </p>
                        <p className="text-[11px] text-[#8C8C8C] truncate">
                          {actor.nationality} • {actor.topCredit || "Actor"}
                        </p>
                      </div>
                      <User className="w-4 h-4 text-slate-500 group-hover:text-[#E50914]" />
                    </Link>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {movies.length === 0 && actors.length === 0 && !isLoading && (
                <div className="p-5 text-center text-xs text-[#8C8C8C]">
                  No matching titles or celebs found for &quot;{query}&quot;. Press enter to explore.
                </div>
              )}
            </div>

            {/* View all footer */}
            <div className="p-2.5 bg-[#121212] text-center">
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1 text-xs text-[#E50914] hover:text-[#FF3030] hover:underline font-bold"
              >
                <span>See all results for &quot;{query}&quot;</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
        </div>
      )}
    </div>
  );
}
