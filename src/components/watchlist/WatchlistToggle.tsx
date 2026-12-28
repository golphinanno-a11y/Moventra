"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
} from "framer-motion";
import { Bookmark, Check, LoaderCircle, RotateCcw } from "lucide-react";
import { triggerToast } from "@/components/common/ToastProvider";
import {
  getWatchlistSnapshot,
  initializeWatchlist,
  subscribeToWatchlist,
  toggleWatchlist,
} from "@/lib/watchlist/repository";

interface WatchlistToggleProps {
  compact?: boolean;
  actor: {
    id: string;
    slug: string;
    name: string;
    profileImage: string;
  };
}

export function WatchlistToggle({ actor, compact = false }: WatchlistToggleProps) {
  const reducedMotion = useReducedMotion();
  const [isSaved, setIsSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [undoAvailable, setUndoAvailable] = useState(false);

  useEffect(() => {
    const update = () => {
      setIsSaved(
        getWatchlistSnapshot().some((record) => record.actorId === actor.id)
      );
    };
    const unsubscribe = subscribeToWatchlist(update);
    const handleSyncError = (event: Event) => {
      const { message } = (event as CustomEvent<{ message: string }>).detail;
      setStatus(`Watchlist sync failed: ${message}`);
    };
    window.addEventListener("watchlist-sync-error", handleSyncError);
    void initializeWatchlist()
      .then(() => {
        update();
        setReady(true);
      })
      .catch((error: unknown) => {
        setStatus(
          error instanceof Error ? error.message : "Watchlist is unavailable."
        );
        setReady(true);
      });
    return () => {
      unsubscribe();
      window.removeEventListener("watchlist-sync-error", handleSyncError);
    };
  }, [actor.id]);

  const handleToggle = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const saved = await toggleWatchlist(actor);
      setIsSaved(saved);
      setUndoAvailable(!saved);
      triggerToast(
        saved
          ? `Added to your watchlist!`
          : `Removed from your watchlist.`,
        saved ? "success" : "info"
      );
      setStatus(
        saved
          ? `${actor.name} added to your watchlist.`
          : `${actor.name} removed from your watchlist. Undo is available by adding again.`
      );
    } catch (error) {
      setUndoAvailable(false);
      setStatus(
        error instanceof Error
          ? `Update failed and was rolled back: ${error.message}`
          : "Update failed and was rolled back."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <LazyMotion features={domAnimation}>
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "mt-0" : "mt-4"}`}>
        <m.button
          type="button"
          aria-pressed={isSaved}
          aria-label={
            isSaved ? `Remove ${actor.name} from watchlist` : `Add ${actor.name} to watchlist`
          }
          disabled={!ready || busy}
          onClick={handleToggle}
          whileHover={reducedMotion ? undefined : { scale: 1.02 }}
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          animate={reducedMotion ? undefined : { scale: isSaved ? [1, 1.06, 1] : 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-colors disabled:cursor-wait disabled:opacity-70 ${
            isSaved
              ? `border-emerald-400/50 bg-emerald-500/15 text-emerald-200 ${compact ? "px-3 py-2 text-[11px]" : ""}`
              : `border-cine-accent-purple/60 bg-cine-950/80 text-white hover:bg-cine-accent-purple/20 ${compact ? "px-3 py-2 text-[11px]" : ""}`
          }`}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : isSaved ? (
            <m.span
              key="saved-icon"
              initial={reducedMotion ? false : { scale: 0.5, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 20 }}
              className="inline-flex"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
            </m.span>
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
          {isSaved ? "Added to Watchlist" : "Add to Watchlist"}
        </m.button>
        <div className="flex items-center gap-2">
          <p className={`${compact ? "text-[10px]" : "text-xs"} text-slate-400`} aria-live="polite" role="status">
            {status || (!ready ? "Loading watchlist…" : "")}
          </p>
          <AnimatePresence>
            {undoAvailable && (
              <m.button
                type="button"
                disabled={busy}
                onClick={handleToggle}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.85, x: -6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                transition={{ type: "spring", stiffness: 450, damping: 22 }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cine-accent-cyan underline underline-offset-2 disabled:opacity-60"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Undo
              </m.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LazyMotion>
  );
}
