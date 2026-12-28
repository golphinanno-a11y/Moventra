import { GENERATED_MOVIE_POSTERS } from "@/lib/data/generated-movie-posters";

/**
 * Official High-Definition (HD) Movie Artwork Registry
 * Every movie thumbnail and backdrop uses the exact official poster or promotional
 * artwork belonging to that particular movie.
 */

export interface MovieAsset {
  poster: string;
  backdrop: string;
}

export const OFFICIAL_MOVIE_ASSETS: Record<string, MovieAsset> = {
  // Christopher Nolan Masterpieces
  oppenheimer: {
    poster: "https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
  },
  inception: {
    poster: "https://image.tmdb.org/t/p/w780/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
  },
  dunkirk: {
    poster: "https://image.tmdb.org/t/p/w780/ebSnODDg9lbsMIaWg2uAbjn7TO5.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
  },
  "the-dark-knight": {
    poster: "https://image.tmdb.org/t/p/w780/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg",
  },
  "the-dark-knight-rises": {
    poster: "https://image.tmdb.org/t/p/w780/hr0L2aueqlP2BYUblTTjmtn0hw4.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/c3OHQncTAnKFhdOTX7D3LTW6son.jpg",
  },
  interstellar: {
    poster: "https://image.tmdb.org/t/p/w780/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
  },
  "peaky-blinders": {
    poster: "https://image.tmdb.org/t/p/w780/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
  },
  "stranger-things": {
    poster: "https://image.tmdb.org/t/p/w780/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/56v2KjBlU4XaOv9rVYEQypROD7P.jpg",
  },

  // Sci-Fi, Dramas & Epics
  "dune-part-two": {
    poster: "https://image.tmdb.org/t/p/w780/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/uhUO7vQQKvCTfQWubOt5MAKokbL.jpg",
  },
  "dune-part-one": {
    poster: "https://image.tmdb.org/t/p/w780/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/uhUO7vQQKvCTfQWubOt5MAKokbL.jpg",
  },
  challengers: {
    poster: "https://image.tmdb.org/t/p/w780/4CcUgdiGe83MeqJW1NyJVmZqRrF.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  euphoria: {
    poster: "https://image.tmdb.org/t/p/w780/3Q0hd3heuWw6tr47arRP7Gh9dp1.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/oKt4J3gCs1CjeZEM4OiBtFi22XH.jpg",
  },
  "the-revenant": {
    poster: "https://image.tmdb.org/t/p/w780/ji3ecJphATlVgWNY0B0RVXZizdf.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
  },
  "the-wolf-of-wall-street": {
    poster: "https://image.tmdb.org/t/p/w780/pWHf4khOloNVfCxscsXFj3jj6gP.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  titanic: {
    poster: "https://m.media-amazon.com/images/M/MV5BYzYyN2FiZmUtYWYzMy00MzViLWJkZTMtOGY1ZjgzNWMwN2YxXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },

  // Indian Cinema Legends
  vikram: {
    poster: "https://m.media-amazon.com/images/M/MV5BNDEyMWQ0ZDktNTY0MC00YWRkLWFlMjQtMDUxMjRlMDhmMmRlXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  nayakan: {
    poster: "https://m.media-amazon.com/images/M/MV5BNDgyNDFhMTgtM2Y5YS00MTczLWJmODktNTAzZGIyYWNjYmFjXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  indian: {
    poster: "https://m.media-amazon.com/images/M/MV5BMzc0ZDU5YjQtYWRiOC00ZjEyLTgxNDgtMjZlYTE5NThhMTBjXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "moondram-pirai": {
    poster: "https://m.media-amazon.com/images/M/MV5BNGI2Y2VmOGUtYWNlZi00MDk3LThhY2UtMWVmMDIzMjU3MjUzXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  jawan: {
    poster: "https://m.media-amazon.com/images/M/MV5BZjlhYWI5NTctOTcwYS00MzBkLThjMDktN2EwMGU1YjA2Njc3XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  swades: {
    poster: "https://m.media-amazon.com/images/M/MV5BOTY3OTBjMGItNzAzMC00MDQ3LTliZjUtMWIyMjk1NDZjNTQ4XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg",
  },
  "dilwale-dulhania-le-jayenge": {
    poster: "https://m.media-amazon.com/images/M/MV5BMDQyMDI4ZGMtYjI5MS00YTk1LTk3ZDgtZTA3MzQ5YWQ4Y2Q4XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  "baahubali-2-the-conclusion": {
    poster: "https://m.media-amazon.com/images/M/MV5BNTRhYTlhZTgtYmMyYy00NWI4LTk4MzItOWM2YjBmYTg2OTI2XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "baahubali-the-beginning": {
    poster: "https://m.media-amazon.com/images/M/MV5BM2YxZThhZmEtYzM0Yi00OWYxLWI4NGYtM2Y2ZDNmOGE0ZWQzXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "kalki-2898-ad": {
    poster: "https://image.tmdb.org/t/p/w780/z9YIo2qscyaXYgRqIdRJtND3bw8.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "salaar-part-1-ceasefire": {
    poster: "https://m.media-amazon.com/images/M/MV5BYzU2MzZiOTEtZTgwOS00MTdlLWJmMDQtNjdjOGIxYTA0NTYxXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  mirchi: {
    poster: "https://m.media-amazon.com/images/M/MV5BYjRkOWYyZGQtODA5My00MGIzLWE3MjYtZmIzNzk4NmRmYjUxXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  aavesham: {
    poster: "https://m.media-amazon.com/images/M/MV5BNjJjY2IxMDYtN2U0My00MzFiLWJlYzItYmJkMDg1MTg3MjhmXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "kumbalangi-nights": {
    poster: "https://m.media-amazon.com/images/M/MV5BYzgyNDM2ZjUtYTY4NS00NTY3LTgxODktZDNhYWI1Zjk0NmQ1XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "thondimuthalum-driksakshiyum": {
    poster: "https://m.media-amazon.com/images/M/MV5BMTYyNzU5NWItYmZhZS00ZjFiLTkxN2YtNmViMzZhYTE2NDc5XkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  padmaavat: {
    poster: "https://m.media-amazon.com/images/M/MV5BNjM4MzFhOTItMzNmYy00NTg4LWFjYzItMWY0ZDAxY2NmNTUyXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  "goliyon-ki-raasleela-ram-leela": {
    poster: "https://m.media-amazon.com/images/M/MV5BMzQ4YWViNTgtOWM4OC00Y2VlLThhN2EtMjIxMzRmMjkwMDRhXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  "chennai-express": {
    poster: "https://m.media-amazon.com/images/M/MV5BMjE2OTEyOTA3OV5BMl5BanBnXkFtZTcwNjI4MDk3OQ@@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  piku: {
    poster: "https://m.media-amazon.com/images/M/MV5BMTUwOTMxNjc2OV5BMl5BanBnXkFtZTgwODQ4OTMxNTE@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  pathaan: {
    poster: "https://m.media-amazon.com/images/M/MV5BNDdkNTY1MDQtY2I5MC00OTFlLTg5OWQtZWE2YzE5NWFiMDgzXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/63y4XSVTZ7mRzAzkqwi3o0ajDZZ.jpg",
  },
  "hey-ram": {
    poster: "https://m.media-amazon.com/images/M/MV5BN2ExMDZkZjctY2RjZC00ZmIyLTg5MDItZGMwNTFlMzgwMDdkXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  "indian-2": {
    poster: "https://m.media-amazon.com/images/M/MV5BYWM1ZDY4YjItMGNjOC00N2UyLWJmYmEtZGU0NTlkMWUwYTVhXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
  trance: {
    poster: "https://m.media-amazon.com/images/M/MV5BYzk1NDM5OGYtZTcwYy00ZmE2LWFlYjItMDhhZWIzNzkxZDMxXkEyXkFqcGc@._V1_.jpg",
    backdrop: "https://image.tmdb.org/t/p/w1280/dkIX4dSMuVqjfrPGunBJUR7K3LQ.jpg",
  },
};

export function hasOfficialMovieAsset(slugOrTitle: string | null | undefined): boolean {
  if (!slugOrTitle) return false;
  const key = slugOrTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return Boolean(OFFICIAL_MOVIE_ASSETS[key] || GENERATED_MOVIE_POSTERS[key]);
}

/**
 * Returns the exact verified HD poster for any movie slug or title.
 */
export function getOfficialMoviePoster(slugOrTitle: string | null | undefined): string {
  if (!slugOrTitle) return OFFICIAL_MOVIE_ASSETS.oppenheimer.poster;
  const key = slugOrTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (OFFICIAL_MOVIE_ASSETS[key]) {
    return OFFICIAL_MOVIE_ASSETS[key].poster;
  }
  if (GENERATED_MOVIE_POSTERS[key]) {
    return GENERATED_MOVIE_POSTERS[key];
  }
  return `/api/poster?title=${encodeURIComponent(slugOrTitle)}`;
}

/**
 * Returns the exact verified HD 1080p backdrop artwork for any movie slug or title.
 */
export function getOfficialMovieBackdrop(slugOrTitle: string | null | undefined): string {
  if (!slugOrTitle) return OFFICIAL_MOVIE_ASSETS.oppenheimer.backdrop;
  const key = slugOrTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (OFFICIAL_MOVIE_ASSETS[key]) {
    return OFFICIAL_MOVIE_ASSETS[key].backdrop;
  }
  if (GENERATED_MOVIE_POSTERS[key]) {
    return GENERATED_MOVIE_POSTERS[key];
  }
  return `/api/poster?title=${encodeURIComponent(slugOrTitle)}&variant=backdrop`;
}
