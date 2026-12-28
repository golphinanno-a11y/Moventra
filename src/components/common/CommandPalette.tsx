"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "@/i18n/routing";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Search,
  Film,
  User,
  Sparkles,
  ArrowRight,
  Compass,
  Bookmark,
  ArrowLeftRight,
  Home,
  Star,
  X,
  Command,
} from "lucide-react";

interface SearchResultItem {
  id: string;
  type: "movie" | "actor" | "page";
  title: string;
  subtitle?: string;
  url: string;
  image?: string;
  badge?: string;
  rating?: number;
}

const STATIC_PAGES: SearchResultItem[] = [
  { id: "p-home", type: "page", title: "Home", subtitle: "Spotlight, blockbusters, and trending icons", url: "/" },
  { id: "p-experience", type: "page", title: "3D Cinema Stage", subtitle: "Interactive 3D CoverFlow cinema showcase", url: "/experience" },
  { id: "p-movies", type: "page", title: "Movies Directory", subtitle: "Explore high-rated and upcoming films", url: "/movies" },
  { id: "p-actors", type: "page", title: "Actors & Talent", subtitle: "Browse cinema legends and complete filmographies", url: "/actors" },
  { id: "p-compare", type: "page", title: "Compare Movies", subtitle: "Side-by-side cinema metric analysis", url: "/compare" },
  { id: "p-watchlist", type: "page", title: "My Watchlist", subtitle: "Saved films and actors for offline sync", url: "/watchlist" },
];

export function CommandPalette() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "movie" | "actor" | "page">("all");
  const [results, setResults] = useState<SearchResultItem[]>(STATIC_PAGES);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Keyboard shortcut: Ctrl + K / Cmd + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery("");
      setResults(STATIC_PAGES);
      setFilterType("all");
    }
  }, [isOpen]);

  // Query search endpoint
  useEffect(() => {
    if (!query.trim()) {
      setResults(STATIC_PAGES);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          const movieItems: SearchResultItem[] = (data.movies || []).map((m: any) => ({
            id: `m-${m.slug}`,
            type: "movie",
            title: m.title,
            subtitle: `${m.releaseYear} • ${m.genres?.join(", ") || m.director}`,
            url: `/movies/${m.slug}`,
            image: m.poster,
            rating: m.rating,
          }));

          const actorItems: SearchResultItem[] = (data.actors || []).map((a: any) => ({
            id: `a-${a.slug}`,
            type: "actor",
            title: a.name,
            subtitle: `${a.nationality} • ${a.topCredit || "Actor"}`,
            url: `/actors/${a.slug}`,
            image: a.profileImage,
          }));

          const matchingPages = STATIC_PAGES.filter(
            (p) =>
              p.title.toLowerCase().includes(query.toLowerCase()) ||
              p.subtitle?.toLowerCase().includes(query.toLowerCase())
          );

          setResults([...matchingPages, ...movieItems, ...actorItems]);
        }
      } catch {
        // Keep fallback
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  // Filtered list based on selected tab
  const filteredResults = results.filter((item) => {
    if (filterType === "all") return true;
    return item.type === filterType;
  });

  // Navigate on arrow keys
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (filteredResults.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredResults.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = filteredResults[selectedIndex];
        if (selected) {
          setIsOpen(false);
          router.push(selected.url);
        }
      }
    },
    [filteredResults, selectedIndex, router]
  );

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Moventra Command Palette"
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/85 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.95, y: -16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.95, y: -16 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#303030] bg-[#121212] shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_40px_rgba(229,9,20,0.25)] flex flex-col"
            >
              {/* Top Search Input Bar */}
              <div className="relative flex items-center border-b border-[#303030] px-4 py-3.5 bg-[#080808]">
                <Search className="w-5 h-5 text-[#E50914] mr-3 flex-shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a movie title, actor, or jump to page..."
                  className="w-full bg-transparent text-sm sm:text-base text-white placeholder-[#B3B3B3] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    className="p-1 text-[#B3B3B3] hover:text-white rounded-lg hover:bg-[#1A1A1A]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <div className="ml-2 hidden sm:flex items-center gap-1 text-[11px] font-mono text-[#B3B3B3] px-2 py-0.5 rounded bg-[#1A1A1A] border border-[#303030]">
                  <span>ESC</span>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[#303030]/60 bg-[#161616] overflow-x-auto text-xs">
                {(["all", "movie", "actor", "page"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setFilterType(tab);
                      setSelectedIndex(0);
                    }}
                    className={`px-3 py-1 rounded-full font-bold capitalize transition-colors ${
                      filterType === tab
                        ? "bg-[#E50914] text-white shadow-[0_0_12px_rgba(229,9,20,0.5)]"
                        : "text-[#B3B3B3] hover:text-white hover:bg-[#1A1A1A]"
                    }`}
                  >
                    {tab === "all" ? "All Results" : tab === "movie" ? "Movies" : tab === "actor" ? "Actors" : "Pages"}
                  </button>
                ))}
                {loading && (
                  <span className="ml-auto text-[11px] font-semibold text-[#FF3030] animate-pulse">
                    Searching...
                  </span>
                )}
              </div>

              {/* Results List */}
              <div className="max-h-[360px] overflow-y-auto p-2 space-y-1 divide-y divide-[#303030]/30 scrollbar-thin scrollbar-thumb-[#303030]">
                {filteredResults.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#B3B3B3]">
                    No matches found for &quot;{query}&quot;. Try searching for &quot;Oppenheimer&quot;, &quot;Cillian Murphy&quot;, or &quot;Movies&quot;.
                  </div>
                ) : (
                  filteredResults.map((item, idx) => {
                    const isSelected = idx === selectedIndex;

                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => {
                          setIsOpen(false);
                          router.push(item.url);
                        }}
                        className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? "bg-[#1A1A1A] border border-[#E50914]/60 shadow-[0_0_15px_rgba(229,9,20,0.25)]"
                            : "hover:bg-[#161616] border border-transparent"
                        }`}
                      >
                        {/* Thumbnail or Icon */}
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className={`w-9 h-11 object-cover ${
                              item.type === "actor" ? "rounded-full aspect-square" : "rounded-md"
                            } border border-[#303030]`}
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-[#080808] border border-[#303030] flex items-center justify-center text-[#E50914] flex-shrink-0">
                            {item.type === "movie" && <Film className="w-4 h-4" />}
                            {item.type === "actor" && <User className="w-4 h-4" />}
                            {item.type === "page" && <Compass className="w-4 h-4" />}
                          </div>
                        )}

                        {/* Title & Subtitle */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold truncate ${isSelected ? "text-[#FF3030]" : "text-white"}`}>
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-[11px] text-[#B3B3B3] truncate">
                              {item.subtitle}
                            </p>
                          )}
                        </div>

                        {/* Rating or Jump Arrow */}
                        {typeof item.rating === "number" && (
                          <span className="flex items-center gap-1 text-xs font-bold text-[#FF3030] bg-[#E50914]/10 px-2 py-0.5 rounded-md border border-[#E50914]/25">
                            <Star className="w-3 h-3 fill-[#FF3030] text-[#FF3030]" />
                            {item.rating.toFixed(1)}
                          </span>
                        )}

                        <ArrowRight
                          className={`w-4 h-4 transition-transform ${
                            isSelected ? "text-[#E50914] translate-x-1" : "text-[#303030]"
                          }`}
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Quick Help Bar */}
              <div className="flex items-center justify-between px-4 py-2 bg-[#080808] border-t border-[#303030] text-[11px] text-[#B3B3B3]">
                <div className="flex items-center gap-3">
                  <span><kbd className="font-mono bg-[#1A1A1A] px-1.5 py-0.5 rounded border border-[#303030]">↑</kbd> <kbd className="font-mono bg-[#1A1A1A] px-1.5 py-0.5 rounded border border-[#303030]">↓</kbd> Navigate</span>
                  <span><kbd className="font-mono bg-[#1A1A1A] px-1.5 py-0.5 rounded border border-[#303030]">↵</kbd> Select</span>
                  <span><kbd className="font-mono bg-[#1A1A1A] px-1.5 py-0.5 rounded border border-[#303030]">ESC</kbd> Close</span>
                </div>
                <span className="font-bold text-[#E50914] flex items-center gap-1">
                  <Command className="w-3 h-3" /> Moventra
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
