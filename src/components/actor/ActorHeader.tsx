import React from "react";
import { Actor } from "@/types/actor";
import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { toMovieSlug } from "@/lib/data/movie-slug";
import { SignedImage } from "@/components/common/SignedImage";
import {
  ActorHeaderTopActions,
  ActorHeaderInteractiveRow,
} from "@/components/actor/ActorHeaderActions";
import { Award, Sparkles, Film, Star, ArrowUpRight } from "lucide-react";

interface ActorHeaderProps {
  actor: Actor;
  canonicalProfileImage?: string;
}

export async function ActorHeader({
  actor,
  canonicalProfileImage,
}: ActorHeaderProps) {
  const [c, locale] = await Promise.all([
    getTranslations("common"),
    getLocale(),
  ]);

  const nativeName =
    actor.alternateNames[locale] ||
    actor.alternateNames.native ||
    actor.alternateNames.original;

  const wonAwardsCount = actor.awards.filter((a) => a.status === "Won").length;
  const latestRelease =
    [...(actor.credits || [])].sort((a, b) => b.releaseYear - a.releaseYear)[0] ??
    null;
  const latestTitle = latestRelease
    ? latestRelease.alternateTitles?.[locale] || latestRelease.title
    : null;
  const backdropSrc = actor.coverImage || latestRelease?.poster;

  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-cine-900 border border-cine-border/80 shadow-2xl">
      {/* Cover Backdrop from the actor's most recently released movie */}
      <div data-cinema-surface="dark" className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden">
        {backdropSrc && (
          <div className="absolute inset-0">
            <SignedImage
              src={backdropSrc}
              alt={
                latestTitle
                  ? `${latestTitle} movie backdrop`
                  : `${actor.name} cover`
              }
              fill
              priority
              fetchPriority="high"
              quality={70}
              sizes="(max-width: 768px) 384px, 1200px"
              className="object-cover object-center opacity-70"
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-cine-900 via-cine-900/45 to-cine-900/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-cine-900/80 via-cine-900/25 to-transparent" />
        <div className="absolute inset-0 bg-cinema-glow opacity-55" />

        {/* Recently Released Movie Thumbnail Showcase in empty upper-left backdrop area */}
        {latestRelease && latestTitle && (
          <Link
            href={`/movies/${toMovieSlug(latestRelease.title)}`}
            aria-label={`${c("latestRelease")}: ${latestTitle} (${latestRelease.releaseYear})`}
            className="group absolute bottom-28 left-6 right-6 sm:bottom-36 sm:left-8 sm:right-auto z-10 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-cine-950/75 p-2 sm:p-2.5 pr-4 backdrop-blur-md shadow-2xl transition-all hover:border-cine-accent-cyan/60 hover:bg-cine-950/90 max-w-sm"
          >
            <div className="relative w-11 h-16 sm:w-14 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-white/15 bg-cine-900 shadow-lg">
              <SignedImage
                src={latestRelease.poster}
                alt={`${latestTitle} thumbnail`}
                width={56}
                height={80}
                quality={70}
                sizes="80px"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cine-accent-cyan">
                <Film className="w-3 h-3 shrink-0" />
                <span>
                  {c("latestRelease")} · {latestRelease.releaseYear}
                </span>
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-white truncate">
                  {latestTitle}
                </p>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cine-accent-cyan shrink-0 transition-colors" />
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-300 truncate">
                <span className="inline-flex items-center gap-1 font-bold text-amber-300 shrink-0">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  {latestRelease.rating.toFixed(1)}
                </span>
                <span className="text-slate-500">•</span>
                <span className="truncate">{latestRelease.actorRole}</span>
              </div>
            </div>
          </Link>
        )}

        {/* Client Island: Share & On-Demand Revalidate */}
        <ActorHeaderTopActions slug={actor.slug} />
      </div>

      {/* Profile Details Container */}
      <div className="relative px-6 sm:px-8 pb-8 pt-0 -mt-24 sm:-mt-32 z-10">
        <div className="flex flex-col sm:flex-row items-start gap-6 sm:gap-8">
          {/* Primary LCP Profile Image with immediate server paint (no opacity-0 delay) */}
          <div className="relative w-36 h-48 sm:w-44 sm:h-60 rounded-2xl overflow-hidden border-2 border-cine-accent-purple/60 shadow-glow-purple flex-shrink-0 bg-cine-950 group">
            <SignedImage
              src={actor.profileImage}
              alt={actor.name}
              width={176}
              height={240}
              priority
              fetchPriority="high"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Actor Core Metadata (Server Rendered) */}
          <div className="flex-1 min-w-0 space-y-3">
            <div>
              {nativeName && nativeName !== actor.name && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cine-800/90 border border-cine-border text-xs text-cine-accent-cyan font-medium mb-1.5">
                  <Sparkles className="w-3 h-3 text-cine-accent-cyan" />
                  <span>{nativeName}</span>
                </div>
              )}

              <h1 className="actor-profile-name text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                {actor.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                {actor.occupation.map((occ) => (
                  <span
                    key={occ}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cine-800 text-slate-300 border border-cine-border/70"
                  >
                    {occ}
                  </span>
                ))}
                <span className="text-xs px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/30 font-semibold">
                  {actor.yearsActive}
                </span>
              </div>

              {/* Client Island: Watchlist Toggle & Compare CTA */}
              <ActorHeaderInteractiveRow
                actor={{
                  id: actor.id,
                  slug: actor.slug,
                  name: actor.name,
                  profileImage: canonicalProfileImage || actor.profileImage,
                  nationality: actor.nationality,
                }}
              />
            </div>

            {/* Quick Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-cine-850/70 border border-cine-border/70 rounded-xl p-2.5 transition-colors hover:border-cine-accent-cyan/40">
                <span className="text-[11px] text-slate-400 block font-medium">
                  {c("nationality")}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white truncate block">
                  {actor.nationality}
                </span>
              </div>

              <div className="bg-cine-850/70 border border-cine-border/70 rounded-xl p-2.5 transition-colors hover:border-cine-accent-cyan/40">
                <span className="text-[11px] text-slate-400 block font-medium">
                  {c("dob")}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white truncate block">
                  {actor.dateOfBirth}
                </span>
              </div>

              <div className="bg-cine-850/70 border border-cine-border/70 rounded-xl p-2.5 transition-colors hover:border-cine-accent-cyan/40">
                <span className="text-[11px] text-slate-400 block font-medium">
                  {c("totalMovies")}
                </span>
                <span className="text-xs sm:text-sm font-bold text-cine-accent-cyan truncate block">
                  {actor.totalMovies} Films
                </span>
              </div>

              <div className="bg-cine-850/70 border border-cine-border/70 rounded-xl p-2.5 transition-colors hover:border-cine-accent-gold/40">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Accolades
                </span>
                <span className="text-xs sm:text-sm font-bold text-cine-accent-gold truncate block flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 fill-cine-accent-gold" />
                  {wonAwardsCount} Wins
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
