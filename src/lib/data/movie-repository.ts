import { MOCK_ACTORS } from "@/lib/data/mock-actors";
import { toMovieSlug } from "@/lib/data/movie-slug";
import { MovieCredit } from "@/types/actor";
import { resolveExactTrailerKey, resolveYouTubeTrailerKey } from "@/lib/video/trailer-resolver";
import {
  getOfficialMoviePoster,
  getOfficialMovieBackdrop,
  hasOfficialMovieAsset,
  OFFICIAL_MOVIE_ASSETS,
} from "@/lib/data/official-movie-assets";
import { TAMIL_MOVIES_CATALOG } from "@/lib/data/tamil-movies-catalog";
import { ENGLISH_MOVIES_CATALOG } from "@/lib/data/english-movies-catalog";
import { CatalogMovieEntry } from "@/lib/data/catalog-types";
import { recordTelemetryEvent } from "@/lib/telemetry/trace-store";

export interface MovieCastMember {
  id: string;
  name: string;
  character: string;
  profilePath: string | null;
}

export interface MovieReview {
  id: string;
  author: string;
  rating: number | null;
  content: string;
}

export interface MovieDetails {
  id: string;
  slug: string;
  title: string;
  releaseYear: number;
  genres: string[];
  overview: string;
  poster: string;
  backdrop: string;
  rating: number;
  director: string;
  runtime: number | null;
  language: string;
  cast: MovieCastMember[];
  reviews: MovieReview[];
  trailerKey: string | null;
  source: "catalog" | "tmdb" | "omdb";
  alternateTitles?: Record<string, string | undefined>;
  localizedOverviews?: Record<string, string | undefined>;
}

interface TmdbMovie {
  id: number;
  title: string;
  release_date?: string;
  genres?: Array<{ name: string }>;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  runtime?: number | null;
  original_language?: string;
  videos?: { results?: Array<{ key: string; site: string; type: string }> };
}

interface TmdbCredits {
  cast?: Array<{
    id: number;
    name: string;
    character: string;
    profile_path?: string | null;
  }>;
  crew?: Array<{ job: string; name: string }>;
}

interface TmdbReviews {
  results?: Array<{
    id: string;
    author: string;
    author_details?: { rating?: number | null };
    content: string;
  }>;
}

interface TmdbSearchPage {
  results?: TmdbMovie[];
  page?: number;
  total_pages?: number;
}

interface OmdbMovie {
  Response?: "True" | "False";
  Error?: string;
  imdbID?: string;
  Title?: string;
  Year?: string;
  Genre?: string;
  Plot?: string;
  Poster?: string;
  imdbRating?: string;
  Director?: string;
  Runtime?: string;
  Language?: string;
  Search?: Array<{
    imdbID: string;
    Title: string;
    Year: string;
    Poster: string;
  }>;
  totalResults?: string;
}

export interface MovieSearchPage {
  movies: MovieDetails[];
  nextCursor: string | null;
  total: number;
  counts?: {
    all: number;
    tamil: number;
    english: number;
  };
}

export interface MoviePageOptions {
  language?: string;
  genre?: string;
  sort?: "rating" | "year" | "title" | "default";
}

export interface MovieProvider {
  readonly name: "tmdb" | "omdb";
  search(query: string, page: number): Promise<MovieSearchPage | null>;
  getDetails(slug: string): Promise<MovieDetails | null>;
}

interface CacheEntry {
  value: unknown;
  etag?: string;
  expiresAt: number;
}

interface BreakerState {
  failures: number;
  openUntil: number;
  backoff: number;
}

const responseCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();
const breakers = new Map<string, BreakerState>();
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_BACKOFF_MS = 60 * 1000;
const providerBuckets = new Map<string, { tokens: number; updatedAt: number }>();

export function clearMovieProviderCache(): void {
  responseCache.clear();
  breakers.clear();
  providerBuckets.clear();
}

function actorCatalogMovies(): Array<{ credit: MovieCredit; actorName: string; actorImage: string }> {
  const movies = new Map<
    string,
    { credit: MovieCredit; actorName: string; actorImage: string }
  >();

  for (const actor of MOCK_ACTORS) {
    for (const credit of actor.credits) {
      const key = toMovieSlug(credit.title);
      if (!movies.has(key)) {
        movies.set(key, { credit, actorName: actor.name, actorImage: actor.profileImage });
      }
    }
  }

  return Array.from(movies.values());
}

function buildPosterUrl(
  title: string,
  releaseYear: number,
  language: string,
  genres: string[],
  director: string,
  rating: number,
  variant: "poster" | "backdrop" = "poster"
): string {
  const params = new URLSearchParams({
    title,
    year: String(releaseYear || ""),
    lang: language || "Cinema",
    genre: genres[0] || "Feature Film",
    director: director || "",
    rating: rating ? rating.toFixed(1) : "",
  });
  if (variant === "backdrop") {
    params.set("variant", "backdrop");
  }
  return `/api/poster?${params.toString()}`;
}

function catalogEntryToDetails(entry: CatalogMovieEntry): MovieDetails {
  const slug = entry.slug ? toMovieSlug(entry.slug) : toMovieSlug(entry.title);
  const hasOfficial = hasOfficialMovieAsset(slug);
  const poster = hasOfficial
    ? getOfficialMoviePoster(slug)
    : buildPosterUrl(
        entry.title,
        entry.releaseYear,
        entry.language,
        entry.genres,
        entry.director,
        entry.rating,
        "poster"
      );
  const backdrop = hasOfficial
    ? getOfficialMovieBackdrop(slug)
    : buildPosterUrl(
        entry.title,
        entry.releaseYear,
        entry.language,
        entry.genres,
        entry.director,
        entry.rating,
        "backdrop"
      );

  return {
    id: `cat-${slug}`,
    slug,
    title: entry.title,
    releaseYear: entry.releaseYear,
    genres: entry.genres,
    overview: entry.overview,
    poster,
    backdrop,
    rating: entry.rating,
    director: entry.director,
    runtime: entry.runtime,
    language: entry.language,
    cast: getCatalogCast(entry.title),
    reviews: [],
    trailerKey: resolveExactTrailerKey(slug),
    source: "catalog",
  };
}

let cachedAllCatalogMovies: MovieDetails[] | null = null;
let cachedCatalogMap: Map<string, MovieDetails> | null = null;

function ensureCatalogBuilt(): { list: MovieDetails[]; bySlug: Map<string, MovieDetails> } {
  if (cachedAllCatalogMovies && cachedCatalogMap) {
    return { list: cachedAllCatalogMovies, bySlug: cachedCatalogMap };
  }

  const bySlug = new Map<string, MovieDetails>();

  for (const { credit, actorName, actorImage } of actorCatalogMovies()) {
    const details = localMovieDetails(credit, actorName, actorImage);
    if (!bySlug.has(details.slug)) {
      bySlug.set(details.slug, details);
    }
  }

  for (const entry of [...TAMIL_MOVIES_CATALOG, ...ENGLISH_MOVIES_CATALOG]) {
    const details = catalogEntryToDetails(entry);
    if (!bySlug.has(details.slug)) {
      bySlug.set(details.slug, details);
    }
  }

  cachedAllCatalogMovies = Array.from(bySlug.values());
  cachedCatalogMap = bySlug;
  return { list: cachedAllCatalogMovies, bySlug: cachedCatalogMap };
}

function getCatalogMovieDetailsBySlug(slug: string): MovieDetails | null {
  return ensureCatalogBuilt().bySlug.get(slug) ?? null;
}

function getCatalogCast(title: string): MovieCastMember[] {
  return MOCK_ACTORS.flatMap((actor) =>
    actor.credits
      .filter((credit) => toMovieSlug(credit.title) === toMovieSlug(title))
      .map((credit) => ({
        id: actor.slug,
        name: actor.name,
        character: credit.actorRole,
        profilePath: actor.profileImage,
      }))
  );
}

const KNOWN_TRAILER_KEYS: Record<string, string> = {
  oppenheimer: "uYPbbksJxIg",
  inception: "YoHD9XEInc0",
  dunkirk: "F-eMt3SrfFU",
  "the-dark-knight": "EXeTwQWrcwY",
  vikram: "OKBMCL-frPU",
  nayakan: "72uBfC81u-Y",
  "indian-2": "Z1zK4Fv-vss",
  "hey-ram": "K9l3Qc70p9k",
  jawan: "COv52Qyctws",
  pathaan: "vqu4zBiB4WQ",
  "dilwale-dulhania-le-jayenge": "c25Gxsff4GU",
  "baahubali-the-beginning": "sOEg_YZQsTI",
  "baahubali-2-the-conclusion": "qD-6d8Wo3do",
  "salaar-part-1-ceasefire": "4GPvYMKtrtI",
  "kalki-2898-ad": "kQDd1AhGIHk",
  aavesham: "L0yEMl8PXnw",
  "kumbalangi-nights": "D_Q67d02l8Y",
  trance: "_X3uWJ3sLQE",
  "dune-part-two": "Way9Dexny3w",
  euphoria: "zF7hZrhT_4I",
  challengers: "VobTTbg-te0",
  "the-wolf-of-wall-street": "iszwuX1AK6A",
  titanic: "2e-eXJ6HgkQ",
  "the-revenant": "QRfj1VCg16E",
  padmaavat: "X_5_BLtPA6o",
  "chennai-express": "hXzcyx9V0xw",
  piku: "oe70UhJC_F4",
  mirchi: "2-Vd7z0aO6w",
  "moondram-pirai": "U6cZ3rO_E1Y",
  "thondimuthalum-driksakshiyum": "_g-m1Y6vY6Y",
  "goliyon-ki-raasleela-ram-leela": "e3Nl_TCQXuw",
};

export function extractTmdbTrailerKey(
  videos?: { results?: Array<{ key: string; site: string; type: string; official?: boolean }> },
  fallbackTitleOrSlug?: string
): string {
  if (videos?.results && Array.isArray(videos.results)) {
    const ytVideos = videos.results.filter(
      (v) => v && v.key && (!v.site || v.site.toLowerCase() === "youtube")
    );
    // Prefer Official Trailer
    const official = ytVideos.find((v) => v.type === "Trailer" && v.official === true);
    if (official?.key) return official.key;

    // Next any trailer
    const trailer = ytVideos.find((v) => v.type === "Trailer");
    if (trailer?.key) return trailer.key;

    // Next teaser
    const teaser = ytVideos.find((v) => v.type === "Teaser");
    if (teaser?.key) return teaser.key;

    // Next any video
    if (ytVideos[0]?.key) return ytVideos[0].key;
  }

  return resolveYouTubeTrailerKey(fallbackTitleOrSlug ? toMovieSlug(fallbackTitleOrSlug) : undefined);
}

function localMovieDetails(
  credit: MovieCredit,
  actorName: string,
  actorImage: string
): MovieDetails {
  const slug = toMovieSlug(credit.title);
  const cast = getCatalogCast(credit.title);
  if (!cast.length) {
    cast.push({
      id: credit.id,
      name: actorName,
      character: credit.actorRole,
      profilePath: actorImage,
    });
  }
  return {
    id: credit.id,
    slug,
    title: credit.title,
    releaseYear: credit.releaseYear,
    genres: credit.genre,
    overview: credit.description.en,
    poster: getOfficialMoviePoster(slug),
    backdrop: getOfficialMovieBackdrop(slug),
    rating: credit.rating,
    director: credit.director ?? "Not listed",
    runtime: 145,
    language: credit.language,
    cast,
    reviews: [],
    trailerKey: resolveYouTubeTrailerKey(slug),
    source: "catalog",
    alternateTitles: credit.alternateTitles,
    localizedOverviews: credit.description,
  };
}

function tmdbImage(path: string | null | undefined, width: string): string {
  return path
    ? `https://image.tmdb.org/t/p/${width}${path}`
    : OFFICIAL_MOVIE_ASSETS.oppenheimer.backdrop;
}

function providerHeaders(url: string, etag?: string): HeadersInit {
  const headers: Record<string, string> = {
    accept: "application/json",
  };
  if (new URL(url).hostname === "api.themoviedb.org") {
    headers.Authorization = `Bearer ${process.env.TMDB_API_KEY}`;
  }
  if (etag) headers["If-None-Match"] = etag;
  return headers;
}

async function takeProviderToken(host: string): Promise<void> {
  const capacity = host === "www.omdbapi.com" ? 5 : 20;
  const refillPerSecond = host === "www.omdbapi.com" ? 1 : 10;
  const bucket = providerBuckets.get(host) ?? {
    tokens: capacity,
    updatedAt: Date.now(),
  };
  const now = Date.now();
  bucket.tokens = Math.min(
    capacity,
    bucket.tokens + ((now - bucket.updatedAt) / 1000) * refillPerSecond
  );
  bucket.updatedAt = now;
  if (bucket.tokens < 1) {
    await new Promise((resolve) =>
      setTimeout(resolve, ((1 - bucket.tokens) / refillPerSecond) * 1000)
    );
    bucket.tokens = 0;
  } else {
    bucket.tokens -= 1;
  }
  providerBuckets.set(host, bucket);
}

async function coalescedTmdbRequest<T>(url: string): Promise<T | null> {
  const key = url;
  const running = inFlight.get(key);
  if (running) return running as Promise<T | null>;

  const request = (async (): Promise<T | null> => {
    const now = Date.now();
    const serviceKey = new URL(url).hostname;
    const breaker = breakers.get(serviceKey) ?? {
      failures: 0,
      openUntil: 0,
      backoff: 1000,
    };
    breakers.set(serviceKey, breaker);
    const cached = responseCache.get(key);
    if (breaker.openUntil > now) {
      recordTelemetryEvent({
        kind: "request-trace",
        endpoint: url,
        method: "GET",
        status: 503,
        durationMs: 0,
        attempt: 1,
        circuitState: "open",
        cacheHit: Boolean(cached),
        provider: serviceKey,
      });
      return (cached?.value as T | undefined) ?? null;
    }
    if (cached && cached.expiresAt > now) {
      recordTelemetryEvent({
        kind: "request-trace",
        endpoint: url,
        method: "GET",
        status: 200,
        durationMs: 0,
        attempt: 1,
        circuitState: "closed",
        cacheHit: true,
        provider: serviceKey,
      });
      return cached.value as T;
    }

    try {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        await takeProviderToken(serviceKey);
        const startedAt = Date.now();
        const response = await fetch(url, {
          headers: providerHeaders(url, cached?.etag),
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        });
        const durationMs = Date.now() - startedAt;

        recordTelemetryEvent({
          kind: "request-trace",
          endpoint: url,
          method: "GET",
          status: response.status,
          durationMs,
          attempt: attempt + 1,
          circuitState: "closed",
          cacheHit: response.status === 304,
          provider: serviceKey,
        });

        if (response.status === 304 && cached) {
          cached.expiresAt = Date.now() + CACHE_TTL_MS;
          breaker.failures = 0;
          breaker.backoff = 1000;
          return cached.value as T;
        }
        if (!response.ok) {
          if (attempt < 2 && (response.status === 429 || response.status >= 500)) {
            const retryHeader = response.headers.get("retry-after");
            const retryAfter = retryHeader !== null ? Number(retryHeader) : Number.NaN;
            const backoff =
              Number.isFinite(retryAfter) && retryAfter >= 0
                ? Math.min(MAX_BACKOFF_MS, retryAfter * 1000)
                : Math.min(MAX_BACKOFF_MS, 250 * 2 ** attempt);
            await new Promise((resolve) =>
              setTimeout(resolve, backoff + Math.floor(Math.random() * 250))
            );
            continue;
          }
          throw new Error(`${serviceKey} request failed (${response.status})`);
        }

        const value = (await response.json()) as T;
        responseCache.set(key, {
          value,
          etag: response.headers.get("etag") ?? undefined,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        breaker.failures = 0;
        breaker.backoff = 1000;
        return value;
      }
      throw new Error(`${serviceKey} exhausted retry attempts`);
    } catch (error) {
      breaker.failures += 1;
      const jitter = Math.floor(Math.random() * Math.max(1, breaker.backoff * 0.25));
      breaker.openUntil = Date.now() + breaker.backoff + jitter;
      breaker.backoff = Math.min(MAX_BACKOFF_MS, breaker.backoff * 2);
      if (breaker.failures >= 3) {
        breaker.openUntil = Date.now() + breaker.backoff + jitter;
      }
      recordTelemetryEvent({
        kind: "error-trace",
        source: serviceKey,
        endpoint: url,
        message: error instanceof Error ? error.message : "Provider error",
      });
      console.warn("Movie data provider unavailable; using catalog fallback.", error);
      return (cached?.value as T | undefined) ?? null;
    }
  })();

  inFlight.set(key, request);
  try {
    return await request;
  } finally {
    inFlight.delete(key);
  }
}

async function searchTmdbMovie(slug: string): Promise<TmdbMovie | null> {
  if (!process.env.TMDB_API_KEY) return null;
  const query = slug.replace(/-/g, " ");
  const result = await coalescedTmdbRequest<{ results?: TmdbMovie[] }>(
    `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&include_adult=false`
  );
  return result?.results?.[0] ?? null;
}

function tmdbMovieCard(movie: TmdbMovie): MovieDetails {
  return {
    id: String(movie.id),
    slug: toMovieSlug(movie.title),
    title: movie.title,
    releaseYear: Number(movie.release_date?.slice(0, 4)) || 0,
    genres: movie.genres?.map((genre) => genre.name) ?? [],
    overview: movie.overview ?? "",
    poster: tmdbImage(movie.poster_path, "w500"),
    backdrop: tmdbImage(movie.backdrop_path, "w1280"),
    rating: movie.vote_average ?? 0,
    director: "Not listed",
    runtime: movie.runtime ?? null,
    language: (movie.original_language ?? "en").toUpperCase(),
    cast: [],
    reviews: [],
    trailerKey: extractTmdbTrailerKey(movie.videos, movie.title),
    source: "tmdb",
  };
}

function omdbMovieCard(movie: OmdbMovie): MovieDetails {
  const year = Number(movie.Year?.match(/\d{4}/)?.[0]) || 0;
  const rating = Number.parseFloat(movie.imdbRating ?? "");
  const poster =
    movie.Poster && movie.Poster !== "N/A"
      ? movie.Poster
      : getOfficialMoviePoster(movie.Title);
  return {
    id: movie.imdbID ?? toMovieSlug(movie.Title ?? "movie"),
    slug: toMovieSlug(movie.Title ?? "movie"),
    title: movie.Title ?? "Untitled film",
    releaseYear: year,
    genres: movie.Genre?.split(", ").filter(Boolean) ?? [],
    overview: movie.Plot && movie.Plot !== "N/A" ? movie.Plot : "",
    poster,
    backdrop: poster,
    rating: Number.isFinite(rating) ? rating : 0,
    director: movie.Director && movie.Director !== "N/A" ? movie.Director : "Not listed",
    runtime: Number.parseInt(movie.Runtime ?? "", 10) || null,
    language: movie.Language?.split(",")[0] ?? "English",
    cast: [],
    reviews: [],
    trailerKey: resolveYouTubeTrailerKey(toMovieSlug(movie.Title ?? "movie")),
    source: "omdb",
  };
}

function decodeProviderPage(cursor: string | null | undefined, provider: "tmdb" | "omdb") {
  if (!cursor) return 1;
  const match = new RegExp(`^${provider}:(\\d{1,5})$`).exec(cursor);
  return match ? Math.max(1, Number(match[1])) : 1;
}

const tmdbProvider: MovieProvider = {
  name: "tmdb",
  async search(query, page) {
    if (!process.env.TMDB_API_KEY) return null;
    const url = query.trim()
      ? `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query.trim())}&include_adult=false&page=${page}`
      : `https://api.themoviedb.org/3/discover/movie?sort_by=popularity.desc&page=${page}`;
    const result = await coalescedTmdbRequest<TmdbSearchPage>(url);
    if (!result) return null;
    return {
      movies: (result.results ?? []).map(tmdbMovieCard),
      nextCursor:
        page < (result.total_pages ?? page) ? `tmdb:${page + 1}` : null,
      total: (result.total_pages ?? 1) * (result.results?.length || 20),
    };
  },
  async getDetails(slug) {
    const found = await searchTmdbMovie(slug);
    if (!found) return null;
    return tmdbMovieDetails(found);
  },
};

const omdbProvider: MovieProvider = {
  name: "omdb",
  async search(query, page) {
    if (!process.env.OMDB_API_KEY || !query.trim()) return null;
    const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(
      process.env.OMDB_API_KEY
    )}&s=${encodeURIComponent(query.trim())}&type=movie&page=${page}`;
    const result = await coalescedTmdbRequest<OmdbMovie>(url);
    if (!result || result.Response !== "True") return null;
    const total = Number(result.totalResults) || 0;
    return {
      movies: (result.Search ?? []).map(omdbMovieCard),
      nextCursor: page * 10 < total ? `omdb:${page + 1}` : null,
      total,
    };
  },
  async getDetails(slug) {
    if (!process.env.OMDB_API_KEY) return null;
    const title = slug.replace(/-/g, " ");
    const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(
      process.env.OMDB_API_KEY
    )}&t=${encodeURIComponent(title)}&plot=full`;
    const result = await coalescedTmdbRequest<OmdbMovie>(url);
    return result?.Response === "True" ? omdbMovieCard(result) : null;
  },
};

async function tmdbMovieDetails(movie: TmdbMovie): Promise<MovieDetails | null> {
  const base = `https://api.themoviedb.org/3/movie/${movie.id}`;
  const core = await coalescedTmdbRequest<TmdbMovie>(`${base}?append_to_response=videos`);
  if (!core) return null;

  return {
    id: String(core.id),
    slug: toMovieSlug(core.title),
    title: core.title,
    releaseYear: Number(core.release_date?.slice(0, 4) || movie.release_date?.slice(0, 4) || 0),
    genres: core.genres?.map((genre) => genre.name) ?? [],
    overview: core.overview ?? "",
    poster: tmdbImage(core.poster_path, "w780"),
    backdrop: tmdbImage(core.backdrop_path, "w1280"),
    rating: core.vote_average ?? 0,
    director: "Not listed",
    runtime: core.runtime ?? null,
    language: (core.original_language ?? "en").toUpperCase(),
    cast: [],
    reviews: [],
    trailerKey: extractTmdbTrailerKey(core.videos, core.title),
    source: "tmdb",
  };
}

export async function getMovieCore(slug: string): Promise<MovieDetails | null> {
  const catalogMovie = getCatalogMovieDetailsBySlug(slug);
  for (const provider of [tmdbProvider, omdbProvider]) {
    const details = await provider.getDetails(slug);
    if (details) return details;
  }

  return catalogMovie;
}

export function getCatalogLanguageCounts(): { all: number; tamil: number; english: number } {
  const all = ensureCatalogBuilt().list;
  let tamil = 0;
  let english = 0;
  for (const m of all) {
    const lang = m.language.toLowerCase();
    if (lang === "tamil") tamil += 1;
    else if (lang === "english") english += 1;
  }
  return { all: all.length, tamil, english };
}

export async function getMoviePage(
  query: string,
  cursor: string | null,
  limit = 20,
  options: MoviePageOptions = {}
): Promise<MovieSearchPage> {
  const safeLimit = Math.max(1, Math.min(limit, 40));
  const hasLocalFilters =
    (options.language && options.language !== "All") ||
    (options.genre && options.genre !== "All") ||
    (options.sort && options.sort !== "default");

  if (process.env.TMDB_API_KEY && !hasLocalFilters) {
    const page = await tmdbProvider.search(query, decodeProviderPage(cursor, "tmdb"));
    if (page) {
      return {
        ...page,
        movies: page.movies.slice(0, safeLimit),
        counts: getCatalogLanguageCounts(),
      };
    }
  }
  if (process.env.OMDB_API_KEY && query.trim() && !hasLocalFilters) {
    const page = await omdbProvider.search(query, decodeProviderPage(cursor, "omdb"));
    if (page) {
      return {
        ...page,
        movies: page.movies.slice(0, safeLimit),
        counts: getCatalogLanguageCounts(),
      };
    }
  }

  const trimmedQuery = query.trim().toLowerCase();
  const langFilter = options.language && options.language !== "All"
    ? options.language.toLowerCase()
    : null;
  const genreFilter = options.genre && options.genre !== "All"
    ? options.genre.toLowerCase()
    : null;

  let filtered = ensureCatalogBuilt().list.filter((movie) => {
    if (langFilter && movie.language.toLowerCase() !== langFilter) return false;
    if (
      genreFilter &&
      !movie.genres.some((g) => g.toLowerCase() === genreFilter)
    ) {
      return false;
    }
    if (trimmedQuery) {
      const matchTitle = movie.title.toLowerCase().includes(trimmedQuery);
      const matchDirector = movie.director.toLowerCase().includes(trimmedQuery);
      if (!matchTitle && !matchDirector) return false;
    }
    return true;
  });

  if (options.sort === "rating") {
    filtered = [...filtered].sort((a, b) => b.rating - a.rating);
  } else if (options.sort === "year") {
    filtered = [...filtered].sort((a, b) => b.releaseYear - a.releaseYear);
  } else if (options.sort === "title") {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  }

  const offset = cursor && /^local:\d+$/.test(cursor)
    ? Number(cursor.slice("local:".length))
    : 0;
  const movies = filtered.slice(offset, offset + safeLimit);
  return {
    movies,
    total: filtered.length,
    nextCursor:
      offset + safeLimit < filtered.length ? `local:${offset + safeLimit}` : null,
    counts: getCatalogLanguageCounts(),
  };
}

export async function getMovieCredits(slug: string): Promise<MovieCastMember[]> {
  const catalogMovie = getCatalogMovieDetailsBySlug(slug);
  const remoteMovie = await searchTmdbMovie(slug);
  if (remoteMovie && process.env.TMDB_API_KEY) {
    const credits = await coalescedTmdbRequest<TmdbCredits>(
      `https://api.themoviedb.org/3/movie/${remoteMovie.id}/credits`
    );
    if (credits) {
      return credits.cast?.slice(0, 12).map((person) => {
        const matchedActor = MOCK_ACTORS.find(
          (a) =>
            a.name.toLowerCase() === person.name.toLowerCase() ||
            a.slug === toMovieSlug(person.name)
        );
        return {
          id: matchedActor ? matchedActor.slug : String(person.id),
          name: person.name,
          character: person.character,
          profilePath: matchedActor
            ? matchedActor.profileImage
            : person.profile_path
              ? tmdbImage(person.profile_path, "w185")
              : null,
        };
      }) ?? [];
    }
  }
  return catalogMovie ? getCatalogCast(catalogMovie.title) : [];
}

export async function getMovieReviews(slug: string): Promise<MovieReview[]> {
  const remoteMovie = await searchTmdbMovie(slug);
  if (!remoteMovie || !process.env.TMDB_API_KEY) return [];
  const reviews = await coalescedTmdbRequest<TmdbReviews>(
    `https://api.themoviedb.org/3/movie/${remoteMovie.id}/reviews`
  );
  return reviews?.results?.slice(0, 5).map((review) => ({
    id: review.id,
    author: review.author,
    rating: review.author_details?.rating ?? null,
    content: review.content,
  })) ?? [];
}

export function getAdjacentMovies(slug: string, count = 4): MovieDetails[] {
  const movies = ensureCatalogBuilt().list;
  const index = movies.findIndex((m) => m.slug === slug);
  if (index < 0 || movies.length < 2) return [];

  return Array.from({ length: Math.min(count, movies.length - 1) }, (_, offset) => {
    return movies[(index + offset + 1) % movies.length];
  });
}

export function getAllCatalogMovies(): MovieDetails[] {
  return ensureCatalogBuilt().list;
}

export function getCatalogMoviesByLanguage(
  language: "Tamil" | "English",
  limit = 10
): MovieDetails[] {
  const target = language.toLowerCase();
  return ensureCatalogBuilt()
    .list.filter((m) => m.language.toLowerCase() === target)
    .sort((a, b) => {
      const aOfficial = hasOfficialMovieAsset(a.slug) ? 1 : 0;
      const bOfficial = hasOfficialMovieAsset(b.slug) ? 1 : 0;
      if (aOfficial !== bOfficial) return bOfficial - aOfficial;
      return b.rating - a.rating;
    })
    .slice(0, limit);
}

function getOfficialBackdropSpotlightMovies(): MovieDetails[] {
  return actorCatalogMovies().map((m) =>
    localMovieDetails(m.credit, m.actorName, m.actorImage)
  );
}

export function getTrendingCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return [...all].sort((a, b) => b.releaseYear - a.releaseYear).slice(0, 8);
}

export function getTopRatedCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return [...all].sort((a, b) => b.rating - a.rating).slice(0, 8);
}

export function getUpcomingCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return all
    .filter((m) => m.releaseYear >= 2024)
    .concat(all.slice(0, 4))
    .slice(0, 8);
}

export function getRecentlyReleasedCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return [...all].sort((a, b) => b.releaseYear - a.releaseYear).slice(0, 8);
}

export function getEditorsPicksCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return [...all]
    .filter((m) => m.rating >= 8.5)
    .slice(0, 8);
}

export function getTopCollectionsCatalogMovies(): MovieDetails[] {
  const all = getOfficialBackdropSpotlightMovies();
  return [...all]
    .filter((m) => m.genres.includes("Sci-Fi") || m.genres.includes("Drama") || m.genres.includes("Action"))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 8);
}

export function getSimilarCatalogMovies(slug: string, count = 4): MovieDetails[] {
  const all = getAllCatalogMovies();
  const current = all.find((m) => m.slug === slug);
  if (!current) return all.slice(0, count);

  const currentGenres = new Set(current.genres);
  const sameLanguageFirst = all.filter((m) => m.slug !== slug);

  return sameLanguageFirst
    .map((m) => {
      const common = m.genres.filter((g) => currentGenres.has(g)).length;
      const langBonus = m.language === current.language ? 1.5 : 0;
      return { movie: m, score: common + langBonus };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((item) => item.movie);
}
