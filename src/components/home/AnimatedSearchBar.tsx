"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, Link } from "@/i18n/routing";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Search, Sparkles, X, User, ArrowRight, Flame } from "lucide-react";
import { useLocale } from "next-intl";

interface SearchSuggestion {
  id: string;
  name: string;
  slug: string;
  profileImage: string;
  nationality: string;
  topCredit?: string;
  industry?: string;
}

export function AnimatedSearchBar() {
  const router = useRouter();
  const locale = useLocale();
  const reducedMotion = useReducedMotion();

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Animated placeholder text rotation
  const placeholders = [
    "Search 'Cillian Murphy'...",
    "Search 'கமல்ஹாசன்' (Kamal Haasan)...",
    "Search 'शाहरुख़ ख़ान' (Shah Rukh Khan)...",
    "Search 'Prabhas' (Baahubali)...",
    "Search 'Fahadh Faasil' (Aavesham)...",
    "Search 'Zendaya' (Dune)...",
  ];
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [placeholders.length]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live autocomplete query
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const delay = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.actors || []);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(delay);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsOpen(false);
      router.push(`/actors?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const trendingTags = [
    { label: "Oppenheimer", query: "Cillian" },
    { label: "Vikram", query: "Kamal" },
    { label: "Jawan", query: "Shah Rukh" },
    { label: "Baahubali", query: "Prabhas" },
    { label: "Aavesham", query: "Fahadh" },
  ];

  return (
    <div className="relative w-full max-w-3xl mx-auto" ref={containerRef}>
      {/* Search Input Box with Animated Glow */}
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-center rounded-2xl transition-all duration-300 ${
          isFocused
            ? "bg-[#1A1A1A] border-2 border-[#E50914] shadow-[0_0_24px_rgba(229,9,20,0.5)] ring-4 ring-[#E50914]/20"
            : "bg-[#1A1A1A]/90 border border-[#313131] hover:border-[#E50914]/60 shadow-xl"
        }`}
      >
        <div className="pl-4 sm:pl-5 flex items-center pointer-events-none text-slate-400">
          <Search
            className={`w-5 h-5 transition-colors ${
              isFocused ? "text-[#E50914]" : "text-slate-400"
            }`}
          />
        </div>

        <input
          type="text"
          value={query}
          onFocus={() => {
            setIsFocused(true);
            setIsOpen(true);
          }}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholders[placeholderIndex]}
          className="w-full py-4 pl-3.5 pr-24 bg-transparent text-white placeholder-[#8C8C8C] text-sm sm:text-base focus:outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
            }}
            className="p-1.5 mr-2 text-slate-400 hover:text-white rounded-full hover:bg-[#252525] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          className="mr-2 sm:mr-3 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#B20710] to-[#E50914] hover:from-[#E50914] hover:to-[#FF3030] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-[0_0_18px_rgba(229,9,20,0.6)] transition-all flex items-center gap-1.5 flex-shrink-0"
        >
          <span>Search</span>
          <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
        </button>
      </form>

      {/* Popular Trending Tags below Search Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs text-[#B3B3B3]">
        <span className="flex items-center gap-1 font-semibold text-slate-300">
          <Flame className="w-3.5 h-3.5 text-[#E50914] fill-[#E50914]" />
          Popular:
        </span>
        {trendingTags.map((tag) => (
          <button
            key={tag.label}
            type="button"
            onClick={() => {
              setQuery(tag.query);
              setIsOpen(true);
            }}
            className="px-2.5 py-1 rounded-full bg-[#161616] hover:bg-[#222222] border border-[#303030] text-[#B3B3B3] hover:text-[#FF3030] hover:border-[#E50914]/50 transition-colors"
          >
            {tag.label}
          </button>
        ))}
      </div>

      {/* Autocomplete Dropdown with Profile Images */}
      <AnimatePresence>
        {isOpen && query.trim().length > 0 && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 right-0 mt-3 bg-cine-900 border border-cine-border rounded-2xl shadow-2xl overflow-hidden z-50 backdrop-blur-2xl divide-y divide-cine-border/40"
          >
            <div className="p-3 bg-cine-950/60 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 font-semibold text-cine-accent-cyan">
                <Sparkles className="w-3.5 h-3.5" />
                Matching Celebrities & Movies
              </span>
              {loading && <span className="animate-pulse text-cine-accent-purple">Searching...</span>}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-cine-border/30">
              {suggestions.length > 0 ? (
                suggestions.map((actor) => (
                  <Link
                    key={actor.id}
                    href={`/actors/${actor.slug}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3.5 p-3.5 hover:bg-cine-850 transition-colors group"
                  >
                    <img
                      src={actor.profileImage}
                      alt={actor.name}
                      className="w-12 h-12 rounded-xl object-cover border border-cine-border/80 group-hover:border-cine-accent-purple transition-colors flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white group-hover:text-cine-accent-purple transition-colors truncate">
                          {actor.name}
                        </p>
                        {actor.nationality && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cine-800 text-slate-300">
                            {actor.nationality}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        Notable Credit: <strong className="text-slate-200">{actor.topCredit || "Lead Filmography"}</strong>
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cine-accent-cyan group-hover:translate-x-1 transition-all" />
                  </Link>
                ))
              ) : (
                !loading && (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                    <p>No direct matches for &quot;{query}&quot;.</p>
                    <p className="text-slate-500">Press enter to search the full Moventra archive.</p>
                  </div>
                )
              )}
            </div>

            <div className="p-3 bg-cine-950/70 text-center">
              <button
                type="button"
                onClick={handleSubmit}
                className="text-xs font-semibold text-cine-accent-cyan hover:underline inline-flex items-center gap-1"
              >
                <span>View full directory results for &quot;{query}&quot;</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

