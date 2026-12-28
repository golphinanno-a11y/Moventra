import { GENERATED_TRAILER_KEYS } from "@/lib/data/generated-movie-trailers";

/**
 * Verified YouTube Trailer Key Resolver
 * Maps movie slugs, titles, and raw URLs to exact 11-character YouTube video IDs.
 * Never falls back to an unrelated movie's trailer.
 */

export const VERIFIED_TRAILER_KEYS: Record<string, string> = {
  // Christopher Nolan & Modern Epics
  oppenheimer: "uYPbbksJxIg",
  inception: "YoHD9XEInc0",
  interstellar: "zSWdZVtXT7E",
  "the-dark-knight": "EXeTwQWrcwY",
  "the-dark-knight-rises": "g8evyE9TuYg",
  dunkirk: "F-eMt3SrfFU",
  tenet: "L3pk_TBkihU",
  "shutter-island": "5iaYLCiq5RM",
  "the-wolf-of-wall-street": "iszwuX1AK6A",
  titanic: "2e-eXJ6HgkQ",
  "the-revenant": "QRfj1VCg16E",
  "django-unchained": "0fUCuvNlOCg",
  "killers-of-the-flower-moon": "EP34Yoxs3FQ",
  "dune-part-two": "Way9Dexny3w",
  "dune-part-one": "8g18jFHCLXk",
  euphoria: "zF7hZrhT_4I",
  challengers: "VobTTbg-te0",
  avatar: "5PSNL1qE6VY",
  gladiator: "P5ieIbInFpg",
  "the-godfather": "UaVTIH8mujA",
  "pulp-fiction": "s7EdQ4FqbhY",
  "fight-club": "O1nDozs-96U",
  "forrest-gump": "bLvqoHBptjg",
  "the-matrix": "vKQi3bBA1y8",
  "spider-man-across-the-spider-verse": "cqGjhVJWtEg",
  "avengers-endgame": "TcMBFSGVi1c",
  "iron-man": "8ugaeA-nMTc",
  barbie: "pBk4NYhWNMM",
  "past-lives": "kA244xewjcI",
  "anatomy-of-a-fall": "fTrsp5BMloA",
  "poor-things": "RlbR5N6veqw",
  "the-zone-of-interest": "r-vfg3KkV54",
  "godzilla-minus-one": "VvSrHIX5a-0",

  // Indian Cinema Legends - Tamil, Telugu, Malayalam, Hindi
  vikram: "OKBMCL-frPU",
  leo: "Po3jStA673E",
  jailer: "Y5BeWdODPqo",
  nayakan: "72uBfC81u-Y",
  indian: "xT7P6jK7KjE",
  "indian-2": "Z1zK4Fv-vss",
  "hey-ram": "K9l3Qc70p9k",
  jawan: "COv52Qyctws",
  swades: "b428dZ_gG2I",
  pathaan: "vqu4zBiB4WQ",
  dunki: "tOM-nWPcR4U",
  "dilwale-dulhania-le-jayenge": "c25Gxsff4GU",
  "baahubali-the-beginning": "sOEg_YZQsTI",
  "baahubali-2-the-conclusion": "qD-6d8Wo3do",
  "salaar-part-1-ceasefire": "4GPvYMKtrtI",
  "kalki-2898-ad": "kQDd1AhGIHk",
  rrr: "NgBoAMike38",
  "kgf-chapter-2": "JKa05nyUmuQ",
  kantara: "6oefb5yve90",
  aavesham: "L0yEMl8PXnw",
  "kumbalangi-nights": "D_Q67d02l8Y",
  trance: "_X3uWJ3sLQE",
  "manjummel-boys": "g_q4eA748Zc",
  bramayugam: "G6G3bQZl5nU",
  premalu: "3l9t-Yw2k88",
  padmaavat: "X_5_BLtPA6o",
  "chennai-express": "hXzcyx9V0xw",
  piku: "oe70UhJC_F4",
  mirchi: "2-Vd7z0aO6w",
  "moondram-pirai": "U6cZ3rO_E1Y",
  "thondimuthalum-driksakshiyum": "_g-m1Y6vY6Y",
  "goliyon-ki-raasleela-ram-leela": "e3Nl_TCQXuw",
};

export type VideoSourceKind = "youtube" | "html5-mp4" | "unsupported";

export function isDirectVideoUrl(src: string | null | undefined): boolean {
  if (!src) return false;
  const cleaned = src.trim().toLowerCase();
  return (
    cleaned.endsWith(".mp4") ||
    cleaned.endsWith(".webm") ||
    cleaned.includes(".mp4?") ||
    cleaned.startsWith("/videos/") ||
    cleaned.startsWith("/media/") ||
    cleaned.startsWith("blob:") ||
    cleaned.startsWith("data:video/")
  );
}

export function getVideoSourceKind(src: string | null | undefined): VideoSourceKind {
  if (!src) return "unsupported";
  if (isDirectVideoUrl(src)) return "html5-mp4";
  const lower = src.trim().toLowerCase();
  if (
    lower === "unsupported" ||
    lower === "invalid" ||
    lower === "unavailable" ||
    lower === "error" ||
    lower === "invalid_id_test"
  ) {
    return "unsupported";
  }
  return "youtube";
}

/**
 * Resolves an exact YouTube 11-char ID ONLY if the input matches a verified movie slug,
 * an 11-character YouTube video ID, or a valid YouTube URL. Returns null if unmapped
 * so an unrelated movie's trailer is never played by mistake.
 */
export function resolveExactTrailerKey(input: string | null | undefined): string | null {
  if (!input) return null;
  const cleaned = input.trim();
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  if (
    lower === "unavailable" ||
    lower === "error" ||
    lower === "unsupported" ||
    lower === "invalid" ||
    lower === "invalid_id_test"
  ) {
    return null;
  }

  // 1. Direct exact slug match in curated or generated verified maps
  const slugKey = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (VERIFIED_TRAILER_KEYS[slugKey]) {
    return VERIFIED_TRAILER_KEYS[slugKey];
  }
  if (GENERATED_TRAILER_KEYS[slugKey]) {
    return GENERATED_TRAILER_KEYS[slugKey];
  }

  // 2. Already an 11-character YouTube video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(cleaned)) {
    return cleaned;
  }

  // 3. Extract from YouTube URLs
  const urlPattern =
    /(?:v=|\/embed\/|\/watch\?v=|\/v\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/;
  const match = cleaned.match(urlPattern);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

/**
 * Resolves a given trailer key, URL, or movie slug into a valid YouTube 11-char ID.
 * Returns "INVALID_ID_TEST" if no exact verified trailer exists.
 */
export function resolveYouTubeTrailerKey(input: string | null | undefined): string {
  return resolveExactTrailerKey(input) ?? "INVALID_ID_TEST";
}

export interface YouTubeEmbedOptions {
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
}

export function getYouTubeEmbedUrl(
  trailerKey: string | null | undefined,
  options?: YouTubeEmbedOptions
): string {
  const key = resolveExactTrailerKey(trailerKey);
  if (!key) return "";
  const autoplay = options?.autoplay !== false ? 1 : 0;
  const mute = options?.muted === true ? 1 : 0;
  const controls = options?.controls !== false ? 1 : 0;

  return `https://www.youtube.com/embed/${encodeURIComponent(
    key
  )}?autoplay=${autoplay}&mute=${mute}&controls=${controls}&rel=0&modestbranding=1&enablejsapi=1&playsinline=1`;
}

export function getYouTubeWatchUrl(
  trailerKey: string | null | undefined,
  fallbackTitle?: string
): string {
  const key = resolveExactTrailerKey(trailerKey);
  if (key) {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(key)}`;
  }
  if (fallbackTitle) {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${fallbackTitle} official trailer`
    )}`;
  }
  return "#";
}
