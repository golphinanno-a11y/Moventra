"use client";

import React, { useState } from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { RecentlyViewedTracker } from "@/components/home/RecentlyViewedActors";
import { WatchlistToggle } from "@/components/watchlist/WatchlistToggle";
import { revalidateActorProfile } from "@/app/actions/revalidate-actor";
import {
  Share2,
  RefreshCw,
  Check,
  ShieldCheck,
  ArrowLeftRight,
} from "lucide-react";

interface ActorHeaderActionsProps {
  actor: {
    id: string;
    slug: string;
    name: string;
    profileImage: string;
    nationality: string;
  };
}

export function ActorHeaderTopActions({
  slug,
}: {
  slug: string;
}) {
  const c = useTranslations("common");
  const [copied, setCopied] = useState(false);
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [revalidateStatus, setRevalidateStatus] = useState<string | null>(null);

  const handleShare = async () => {
    try {
      if (typeof window !== "undefined") {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleRevalidate = async () => {
    setIsRevalidating(true);
    setRevalidateStatus(null);
    try {
      const result = await revalidateActorProfile(slug);
      if (result.revalidated) {
        setRevalidateStatus(c("revalidatedSuccess"));
      } else {
        setRevalidateStatus("Revalidation failed.");
      }
    } catch {
      setRevalidateStatus("Revalidation request failed. Check server logs.");
    } finally {
      setIsRevalidating(false);
      setTimeout(() => setRevalidateStatus(null), 5000);
    }
  };

  return (
    <>
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 z-10">
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cine-950/80 border border-cine-border/80 text-xs font-semibold text-slate-200 hover:text-white hover:border-cine-accent-cyan backdrop-blur-md transition-transform hover:scale-105 active:scale-95 shadow-md"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">{c("linkCopied")}</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-cine-accent-cyan" />
              <span>{c("share")}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleRevalidate}
          disabled={isRevalidating}
          title="Trigger On-Demand ISR Cache Revalidation"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cine-950/80 border border-cine-accent-purple/50 text-xs font-semibold text-slate-200 hover:text-white hover:border-cine-accent-purple backdrop-blur-md transition-transform hover:scale-105 active:scale-95 shadow-md disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-cine-accent-purple ${
              isRevalidating ? "animate-spin" : ""
            }`}
          />
          <span className="hidden sm:inline">
            {isRevalidating ? c("revalidating") : c("revalidate")}
          </span>
        </button>
      </div>

      {revalidateStatus && (
        <div className="absolute top-16 right-4 sm:right-6 z-20 px-3.5 py-2 rounded-xl bg-cine-950/95 border border-emerald-500/50 text-emerald-300 text-xs font-semibold shadow-glow-cyan backdrop-blur-md flex items-center gap-2 animate-fade-in">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{revalidateStatus}</span>
        </div>
      )}
    </>
  );
}

export function ActorHeaderInteractiveRow({ actor }: ActorHeaderActionsProps) {
  return (
    <>
      <RecentlyViewedTracker
        slug={actor.slug}
        name={actor.name}
        profileImage={actor.profileImage}
        nationality={actor.nationality}
      />
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <WatchlistToggle
          actor={{
            id: actor.id,
            slug: actor.slug,
            name: actor.name,
            profileImage: actor.profileImage,
          }}
        />
        <Link
          href={`/compare?actor1=${actor.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cine-800 hover:bg-cine-700 border border-cine-border/80 text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-sm"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-cine-accent-purple" />
          <span>Compare Actor</span>
        </Link>
      </div>
    </>
  );
}
