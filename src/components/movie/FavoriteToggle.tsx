"use client";

import React, { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { triggerToast } from "@/components/common/ToastProvider";

interface FavoriteItem {
  id: string;
  slug: string;
  title: string;
  poster: string;
}

interface FavoriteToggleProps {
  movie: FavoriteItem;
  compact?: boolean;
}

const STORAGE_KEY = "cineverse_favorites";

export function FavoriteToggle({ movie, compact = false }: FavoriteToggleProps) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const checkFavorite = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const list: FavoriteItem[] = JSON.parse(stored);
          setIsFavorited(list.some((item) => item.slug === movie.slug));
        } else {
          setIsFavorited(false);
        }
      } catch {
        // Ignore
      }
    };

    checkFavorite();

    const handleSync = () => checkFavorite();
    window.addEventListener("cineverse_favorites_updated", handleSync);
    return () => window.removeEventListener("cineverse_favorites_updated", handleSync);
  }, [movie.slug]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      let list: FavoriteItem[] = stored ? JSON.parse(stored) : [];

      if (isFavorited) {
        list = list.filter((item) => item.slug !== movie.slug);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        setIsFavorited(false);
        triggerToast("Removed from favourites.", "info");
      } else {
        list = [movie, ...list.filter((item) => item.slug !== movie.slug)];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        setIsFavorited(true);
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 800);
        triggerToast("Movie added to favourites!", "success");
      }

      window.dispatchEvent(new Event("cineverse_favorites_updated"));
    } catch {
      triggerToast("Could not update favourites.", "error");
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleToggle}
      whileHover={reducedMotion ? {} : { scale: 1.15 }}
      whileTap={reducedMotion ? {} : { scale: 0.88 }}
      animate={
        isAnimating && !reducedMotion
          ? {
              scale: [1, 1.4, 0.9, 1.25, 1],
              transition: { duration: 0.6, ease: "easeInOut" },
            }
          : {}
      }
      aria-label={isFavorited ? `Remove ${movie.title} from favourites` : `Add ${movie.title} to favourites`}
      aria-pressed={isFavorited}
      title={isFavorited ? "In Favourites" : "Add to Favourites"}
      className={`group relative rounded-full transition-all flex items-center justify-center ${
        compact
          ? "p-2 bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15"
          : "px-4 py-2.5 rounded-full border border-white/20 bg-cine-900/80 hover:bg-cine-800 text-xs font-bold gap-2 backdrop-blur-md"
      } ${
        isFavorited
          ? "border-rose-500/50 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.45)]"
          : "text-slate-300 hover:text-white"
      }`}
    >
      <Heart
        className={`transition-all duration-300 ${
          compact ? "w-4 h-4" : "w-4 h-4"
        } ${
          isFavorited
            ? "fill-rose-500 text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]"
            : "text-slate-300 group-hover:text-rose-400"
        }`}
      />
      {!compact && (
        <span className="font-bold">
          {isFavorited ? "In Favourites" : "Favourite"}
        </span>
      )}
    </motion.button>
  );
}
