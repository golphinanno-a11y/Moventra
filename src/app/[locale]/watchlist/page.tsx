import React from "react";
import { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { WatchlistHub } from "@/components/watchlist/WatchlistHub";

export const metadata: Metadata = {
  title: "Watchlist & Saved Favorites | Moventra",
  description:
    "Your personalized collection of curated movie legends and cinematic masterpieces, saved for offline and instant access.",
};

interface WatchlistPageProps {
  params: {
    locale: string;
  };
}

export default function WatchlistPage({ params }: WatchlistPageProps) {
  setRequestLocale(params.locale);

  return (
    <div className="min-h-screen py-4 sm:py-8">
      <WatchlistHub />
    </div>
  );
}
