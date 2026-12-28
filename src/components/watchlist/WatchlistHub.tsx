"use client";

import React, { useState, useEffect } from "react";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Bookmark,
  Film,
  Users,
  Trash2,
  Search,
  Sparkles,
  ExternalLink,
  ArrowRight,
  Filter,
} from "lucide-react";
import {
  getWatchlistSnapshot,
  initializeWatchlist,
  subscribeToWatchlist,
  toggleWatchlist,
} from "@/lib/watchlist/repository";
import { WatchlistRecord } from "@/lib/watchlist/schema";

export function WatchlistHub() {
  const reducedMotion = useReducedMotion();
  const [records, setRecords] = useState<WatchlistRecord[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "movies" | "actors">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    const update = (updatedList?: WatchlistRecord[]) => {
      const active = (updatedList ?? getWatchlistSnapshot()).filter(
        (r) => r.present
      );
      setRecords(active);
    };

    const unsubscribe = subscribeToWatchlist((list) => update(list));
    void initializeWatchlist()
      .then(() => {
        update();
        setIsReady(true);
      })
      .catch(() => {
        setIsReady(true);
      });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleRemove = async (record: WatchlistRecord) => {
    setRemovingId(record.actorId);
    try {
      await toggleWatchlist({
        id: record.actorId,
        slug: record.slug,
        name: record.name,
        profileImage: record.profileImage,
      });
    } catch (err) {
      console.error("Failed to remove item", err);
    } finally {
      setRemovingId(null);
    }
  };

  const movies = records.filter((r) => r.actorId.startsWith("movie:"));
  const actors = records.filter((r) => !r.actorId.startsWith("movie:"));

  const filteredRecords = records.filter((r) => {
    if (activeTab === "movies" && !r.actorId.startsWith("movie:")) return false;
    if (activeTab === "actors" && r.actorId.startsWith("movie:")) return false;
    if (
      searchQuery.trim() &&
      !r.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cine-900 via-cine-950 to-cine-900 border border-cine-border/80 p-8 sm:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cine-accent-purple/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-cine-accent-cyan/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cine-accent-purple/15 border border-cine-accent-purple/30 text-cine-accent-purple text-xs font-semibold">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Personal Collection</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Watchlist &amp; Favorites
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Manage your curated repository of legendary actors and must-watch
            cinematic masterpieces. Synced offline and available across your devices.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-1.5">
              <Film className="w-4 h-4 text-cine-accent-cyan" />
              <strong className="text-white">{movies.length}</strong> Saved Movies
            </span>
            <span className="text-slate-600">•</span>
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-cine-accent-purple" />
              <strong className="text-white">{actors.length}</strong> Saved Actors
            </span>
          </div>
        </div>
      </div>

      {/* Controls Bar: Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-cine-border/70 pb-5">
        {/* Tabs */}
        <div className="flex items-center gap-2 bg-cine-900/80 p-1.5 rounded-2xl border border-cine-border/80 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "all"
                ? "bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan text-white shadow-glow-purple"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All ({records.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("movies")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "movies"
                ? "bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan text-white shadow-glow-purple"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            Movies ({movies.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("actors")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "actors"
                ? "bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan text-white shadow-glow-purple"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Actors ({actors.length})
          </button>
        </div>

        {/* Filter Search */}
        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved items..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cine-900 border border-cine-border text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cine-accent-cyan"
          />
        </div>
      </div>

      {/* Grid or Empty State */}
      {!isReady ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-2xl bg-cine-900/60 border border-cine-border/50 skeleton-shimmer"
            />
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-3xl bg-cine-900/40 border border-cine-border/60 space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-cine-800 flex items-center justify-center text-slate-500">
            <Bookmark className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-xl font-bold text-white">No items found</h3>
            <p className="text-xs text-slate-400">
              {searchQuery
                ? "No saved titles or actors match your search filter."
                : activeTab === "movies"
                ? "You haven't saved any movies to your watchlist yet."
                : activeTab === "actors"
                ? "You haven't saved any actors to your favorites yet."
                : "Your collection is currently empty. Explore Moventra and tap the bookmark button to build your personal library."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/movies"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cine-accent-cyan text-cine-950 text-xs font-bold hover:brightness-110 transition-all shadow-glow-cyan"
            >
              <Film className="w-4 h-4" />
              <span>Explore Movies</span>
            </Link>
            <Link
              href="/actors"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cine-accent-purple text-white text-xs font-bold hover:brightness-110 transition-all shadow-glow-purple"
            >
              <Users className="w-4 h-4" />
              <span>Explore Actors</span>
            </Link>
          </div>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredRecords.map((item) => {
              const isMovie = item.actorId.startsWith("movie:");
              const href = isMovie ? `/movies/${item.slug}` : `/actors/${item.slug}`;

              return (
                <motion.div
                  key={item.actorId}
                  layout
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.25 }}
                  className="group relative rounded-2xl bg-cine-900 border border-cine-border hover:border-cine-accent-purple/60 overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl flex flex-col"
                >
                  {/* Poster / Portrait */}
                  <Link href={href} className="relative aspect-[2/3] w-full overflow-hidden block bg-cine-950">
                    <img
                      src={item.profileImage}
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-cine-950 via-cine-950/20 to-transparent" />

                    {/* Tag badge */}
                    <div className="absolute top-2.5 left-2.5">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md backdrop-blur-md border ${
                          isMovie
                            ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-200"
                            : "bg-purple-500/20 border-purple-500/40 text-purple-200"
                        }`}
                      >
                        {isMovie ? "Movie" : "Actor"}
                      </span>
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      disabled={removingId === item.actorId}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        void handleRemove(item);
                      }}
                      className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-cine-950/80 border border-white/20 text-slate-400 hover:text-rose-400 hover:border-rose-500/50 hover:bg-rose-500/10 transition-all backdrop-blur-md opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                      title="Remove from collection"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </Link>

                  {/* Details */}
                  <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <Link href={href} className="block group-hover:text-cine-accent-cyan transition-colors">
                        <h4 className="text-sm font-bold text-white truncate">
                          {item.name}
                        </h4>
                      </Link>
                      <p className="text-[11px] text-slate-400 capitalize mt-0.5">
                        {isMovie ? "Cinema Feature" : "Featured Talent"}
                      </p>
                    </div>

                    <Link
                      href={href}
                      className="inline-flex items-center justify-between w-full px-3 py-1.5 rounded-xl bg-cine-850 hover:bg-cine-800 text-[11px] font-semibold text-slate-300 hover:text-white border border-cine-border/70 transition-colors"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3 h-3 text-cine-accent-cyan group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
