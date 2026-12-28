import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MovieDetailsHero } from "@/components/movie/MovieDetailsHero";
import { MovieGallery } from "@/components/movie/MovieGallery";
import {
  CreditsFallback,
  MovieCreditsSection,
  MovieReviewsSection,
  MovieUserReviewsSection,
  ReviewsFallback,
} from "@/components/movie/MovieDetailSections";
import { MovieSectionErrorBoundary } from "@/components/movie/MovieSectionErrorBoundary";
import {
  getAdjacentMovies,
  getSimilarCatalogMovies,
} from "@/lib/data/movie-repository";
import { MovieCarousel } from "@/components/movie/MovieCarousel";
import { PersonalRatingWidget } from "@/components/movie/PersonalRatingWidget";
import { Sparkles, Film, ArrowLeftRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCachedMovieCore } from "@/lib/data/movie-cache";
import { setRequestLocale } from "next-intl/server";

export const revalidate = 300;

interface MoviePageProps {
  params: {
    locale: string;
    slug: string;
  };
}

export async function generateMetadata({
  params,
}: MoviePageProps): Promise<Metadata> {
  const movie = await getCachedMovieCore(params.slug);
  if (!movie) return { title: "Movie not found | Moventra" };

  return {
    title: `${movie.title} (${movie.releaseYear}) | Moventra`,
    description: movie.overview.slice(0, 160),
    alternates: {
      canonical: `https://cineverse.app/${params.locale}/movies/${movie.slug}`,
    },
    openGraph: {
      title: `${movie.title} | Moventra`,
      description: movie.overview.slice(0, 160),
      images: [{ url: movie.backdrop, alt: `${movie.title} backdrop` }],
      type: "video.movie",
    },
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  setRequestLocale(params.locale);
  const movie = await getCachedMovieCore(params.slug);
  if (!movie) notFound();

  const adjacentMovies = getAdjacentMovies(movie.slug);
  const similarMovies = getSimilarCatalogMovies(movie.slug, 6);

  return (
    <article
      data-theme-override="dark"
      className="movie-page-theme space-y-12 rounded-3xl pb-12"
    >
      {/* Full-width Cinematic Movie Details Hero */}
      <MovieDetailsHero movie={movie} />

      {/* Interactive Framer Motion Image/Trailer Gallery & Keyed Adjacent Preloader */}
      <MovieSectionErrorBoundary sectionName="gallery">
        <Suspense fallback={<div className="h-[510px] rounded-[2rem] bg-white/[0.03] animate-pulse" />}>
          <MovieGallery movie={movie} adjacentMovies={adjacentMovies} />
        </Suspense>
      </MovieSectionErrorBoundary>

      {/* Compare & Deep-Dive Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#121212] border border-[#303030]">
        <div className="flex items-center gap-2 text-xs text-[#B3B3B3]">
          <Film className="w-4 h-4 text-[#E50914]" />
          <span>Curated in <strong className="text-white">{movie.genres.join(", ")}</strong></span>
        </div>
        <Link
          href={`/compare?movie1=${movie.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A1A1A] hover:bg-[#252525] border border-[#303030] hover:border-[#E50914] text-xs font-semibold text-slate-200 hover:text-white transition-all shadow-sm"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#FF3030]" />
          <span>Compare this Movie</span>
        </Link>
      </div>

      {/* Interactive 5-Star Ratings & Score Breakdown */}
      <PersonalRatingWidget
        movieSlug={movie.slug}
        movieTitle={movie.title}
        imdbRating={movie.rating}
      />

      {/* Progressive RSC Cast & Crew Ensemble */}
      <MovieSectionErrorBoundary sectionName="cast and crew">
        <Suspense fallback={<CreditsFallback />}>
          <MovieCreditsSection slug={params.slug} />
        </Suspense>
      </MovieSectionErrorBoundary>

      {/* Progressive RSC Critic / Provider Reviews */}
      <MovieSectionErrorBoundary sectionName="critic reviews">
        <Suspense fallback={<ReviewsFallback />}>
          <MovieReviewsSection slug={params.slug} />
        </Suspense>
      </MovieSectionErrorBoundary>

      {/* Similar Movie Recommendations */}
      {similarMovies.length > 0 && (
        <MovieCarousel
          title="Similar Movie Recommendations"
          subtitle="Films sharing thematic depth, genre hallmarks, and cinematic style"
          icon={
            <div className="p-2.5 rounded-xl bg-cine-accent-purple/20 text-cine-accent-purple border border-cine-accent-purple/30">
              <Sparkles className="w-5 h-5" />
            </div>
          }
          badge="Curated Picks"
          movies={similarMovies}
          exploreLink="/movies"
        />
      )}

      {/* Progressive RSC + Client Audience Reviews */}
      <MovieSectionErrorBoundary sectionName="audience reviews">
        <Suspense fallback={<ReviewsFallback />}>
          <MovieUserReviewsSection slug={params.slug} />
        </Suspense>
      </MovieSectionErrorBoundary>
    </article>
  );
}
