import { unstable_cache } from "next/cache";
import {
  getMovieCore,
  getMovieCredits,
  getMoviePage,
  getMovieReviews,
  MovieCastMember,
  MoviePageOptions,
  MovieReview,
  MovieSearchPage,
} from "@/lib/data/movie-repository";

export const getCachedMovieCore = unstable_cache(
  (slug: string) => getMovieCore(slug),
  ["movie-core-v2"],
  { revalidate: 300, tags: ["movie-details"] }
);

export const getCachedMovieCredits = unstable_cache(
  (slug: string): Promise<MovieCastMember[]> => getMovieCredits(slug),
  ["movie-credits-v1"],
  { revalidate: 300, tags: ["movie-details"] }
);

export const getCachedMovieReviews = unstable_cache(
  (slug: string): Promise<MovieReview[]> => getMovieReviews(slug),
  ["movie-reviews-v1"],
  { revalidate: 300, tags: ["movie-details"] }
);

export const getCachedMoviePage = unstable_cache(
  (
    query: string,
    cursor: string | null,
    limit: number,
    language = "All",
    genre = "All",
    sort: MoviePageOptions["sort"] = "default"
  ): Promise<MovieSearchPage> =>
    getMoviePage(query, cursor, limit, { language, genre, sort }),
  ["movie-page-v2"],
  { revalidate: 300, tags: ["movies"] }
);
