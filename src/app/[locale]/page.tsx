import React from "react";
import { getActorRepository } from "@/lib/data/actor-repository";
import {
  getTopRatedCatalogMovies,
  getTrendingCatalogMovies,
  getAllCatalogMovies,
  getUpcomingCatalogMovies,
  getEditorsPicksCatalogMovies,
  getTopCollectionsCatalogMovies,
  getCatalogMoviesByLanguage,
  getCatalogLanguageCounts,
} from "@/lib/data/movie-repository";
import { CinematicHero } from "@/components/home/CinematicHero";
import { InfiniteFilmStrip } from "@/components/home/InfiniteFilmStrip";
import { TrendingHorizontalScroll } from "@/components/home/TrendingHorizontalScroll";
import { PopularThisWeek } from "@/components/home/PopularThisWeek";
import { MovieIndustrySelector } from "@/components/home/MovieIndustrySelector";
import { RecentlyAddedSection } from "@/components/home/RecentlyAddedSection";
import { ActorOfTheDay } from "@/components/home/ActorOfTheDay";
import { RecentlyViewedList } from "@/components/home/RecentlyViewedActors";
import { HomeSectionReveal } from "@/components/home/HomeSectionReveal";
import { MovieCarousel } from "@/components/movie/MovieCarousel";
import { Flame, Trophy, Sparkles, Calendar, Layers } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { signActorMedia } from "@/lib/images/signed-url";

export const revalidate = 3600;

interface HomePageProps {
  params: {
    locale: string;
  };
}

export default async function HomePage({ params }: HomePageProps) {
  setRequestLocale(params.locale);
  const repository = getActorRepository();

  const [
    rawAllActors,
    rawTrending,
    rawPopularThisWeek,
    rawRecentlyAdded,
    rawActorOfTheDay,
  ] = await Promise.all([
    repository.getAllActors(),
    repository.getTrendingActors(),
    repository.getPopularThisWeek(),
    repository.getRecentlyAdded(),
    repository.getActorOfTheDay(),
  ]);

  const [
    allActors,
    trending,
    popularThisWeek,
    recentlyAdded,
    actorOfTheDay,
  ] = await Promise.all([
    Promise.all(rawAllActors.map(signActorMedia)),
    Promise.all(rawTrending.map(signActorMedia)),
    Promise.all(rawPopularThisWeek.map(signActorMedia)),
    Promise.all(rawRecentlyAdded.map(signActorMedia)),
    signActorMedia(rawActorOfTheDay),
  ]);

  const topRatedMovies = getTopRatedCatalogMovies();
  const trendingMovies = getTrendingCatalogMovies();
  const upcomingMovies = getUpcomingCatalogMovies();
  const editorsPicks = getEditorsPicksCatalogMovies();
  const topCollections = getTopCollectionsCatalogMovies();
  const tamilSpotlightMovies = getCatalogMoviesByLanguage("Tamil", 10);
  const englishSpotlightMovies = getCatalogMoviesByLanguage("English", 10);
  const languageCounts = getCatalogLanguageCounts();
  const trailerMovies = Array.from(
    new Map(
      [...trendingMovies, ...getAllCatalogMovies()]
        .filter(
          (movie) =>
            movie.trailerKey &&
            (movie.trailerKey !== "uYPbbksJxIg" || movie.slug === "oppenheimer")
        )
        .map((movie) => [movie.id, movie])
    ).values()
  ).slice(0, 6);

  return (
    <div className="relative isolate space-y-16 pb-12 sm:space-y-20">
      {/* Unified Cinematic Hero & Directly Attached 35mm Infinite Film Strip */}
      <div className="space-y-0">
        <HomeSectionReveal direction="scale">
          <CinematicHero
            featuredMovies={trailerMovies.length > 0 ? trailerMovies : trendingMovies}
          />
        </HomeSectionReveal>
        <div className="-mt-3 sm:-mt-4 relative z-10">
          <InfiniteFilmStrip />
        </div>
      </div>

      <HomeSectionReveal delay={0.05} direction="scale">
        <ActorOfTheDay actor={actorOfTheDay} />
      </HomeSectionReveal>

      <HomeSectionReveal delay={0.05} direction="left">
        <TrendingHorizontalScroll actors={trending} />
      </HomeSectionReveal>

      {/* Top 10 Blockbusters This Week */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="Top 10 Blockbusters This Week"
          subtitle="This week's top trending movies and trailers worldwide"
          icon={
            <div className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
              <Flame className="w-4 h-4 text-[#E50914]" />
            </div>
          }
          badge="Top 10"
          movies={trendingMovies}
          exploreLink="/movies"
        />
      </HomeSectionReveal>

      <HomeSectionReveal delay={0.05} direction="right">
        <MovieIndustrySelector actors={allActors} />
      </HomeSectionReveal>

      <HomeSectionReveal delay={0.05} direction="up">
        <PopularThisWeek popularActors={popularThisWeek} />
      </HomeSectionReveal>

      {/* Top Rated Cinema Legends Carousel */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="Top 250 Cinema Legends"
          subtitle="Universally acclaimed films celebrating brilliant storytelling and craft"
          icon={
            <div className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
              <Trophy className="w-4 h-4 text-[#E50914]" />
            </div>
          }
          badge="Top 250"
          movies={topRatedMovies}
          exploreLink="/movies"
        />
      </HomeSectionReveal>

      {/* Tamil Cinema Vault Carousel */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="Tamil Cinema Vault"
          subtitle={`Explore ${languageCounts.tamil}+ acclaimed Tamil classics, thrillers, and blockbusters`}
          icon={
            <div className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
              <Sparkles className="w-4 h-4 text-[#E50914]" />
            </div>
          }
          badge={`${languageCounts.tamil}+ Films`}
          movies={tamilSpotlightMovies}
          exploreLink="/movies?language=Tamil"
        />
      </HomeSectionReveal>

      {/* English Cinema Vault Carousel */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="English Cinema Essentials"
          subtitle={`Discover ${languageCounts.english}+ iconic Hollywood classics and modern masterpieces`}
          icon={
            <div className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
              <Trophy className="w-4 h-4 text-[#E50914]" />
            </div>
          }
          badge={`${languageCounts.english}+ Films`}
          movies={englishSpotlightMovies}
          exploreLink="/movies?language=English"
        />
      </HomeSectionReveal>

      <HomeSectionReveal delay={0.05} direction="up">
        <RecentlyAddedSection recentActors={recentlyAdded} />
      </HomeSectionReveal>

      {/* Upcoming & Anticipated Movies Carousel */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="Upcoming & Anticipated"
          subtitle="Films on the horizon set to redefine modern spectacle and storytelling"
          icon={
            <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cine-accent-cyan border border-cyan-500/30">
              <Calendar className="w-5 h-5 text-cine-accent-cyan" />
            </div>
          }
          badge="Coming Soon"
          movies={upcomingMovies}
          exploreLink="/movies"
        />
      </HomeSectionReveal>

      {/* Editor's Masterpiece Picks */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="Editor's Masterpiece Picks"
          subtitle="Hand-picked cinema treasures renowned for exceptional direction and craft"
          icon={
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
              <Sparkles className="w-5 h-5 text-purple-300" />
            </div>
          }
          badge="Curated Picks"
          movies={editorsPicks}
          exploreLink="/movies"
        />
      </HomeSectionReveal>

      {/* All-Time Cinema Collections */}
      <HomeSectionReveal delay={0.05} direction="up">
        <MovieCarousel
          title="All-Time Cinema Collections"
          subtitle="Genre-defining cinematic milestones that shaped generations"
          icon={
            <div className="p-2.5 rounded-xl bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
              <Layers className="w-5 h-5 text-[#E50914]" />
            </div>
          }
          badge="Hall of Fame"
          movies={topCollections}
          exploreLink="/movies"
        />
      </HomeSectionReveal>

      <HomeSectionReveal delay={0.05} direction="fade">
        <RecentlyViewedList />
      </HomeSectionReveal>
    </div>
  );
}
