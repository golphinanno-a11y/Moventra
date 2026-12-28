import { NextRequest, NextResponse } from "next/server";
import {
  resolveExactTrailerKey,
} from "@/lib/video/trailer-resolver";

const runtimeTrailerCache = new Map<string, string | null>();

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "in",
  "on",
  "to",
  "for",
  "with",
  "part",
]);

const BANNED_WORDS = [
  "review",
  "reaction",
  "explained",
  "breakdown",
  "roast",
  "spoof",
  "parody",
  "full movie",
  "audio launch",
  "jukebox",
  "interview",
  "making",
  "deleted scene",
  "bgm",
  "status",
];

function normTokens(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP_WORDS.has(w));
}

function scoreCandidate(
  videoTitle: string,
  movieTitle: string,
  movieYear: string,
  movieLang: string
): number {
  const vtLower = videoTitle.toLowerCase();
  if (BANNED_WORDS.some((b) => vtLower.includes(b))) return -1;

  const isTrailer =
    vtLower.includes("trailer") ||
    vtLower.includes("teaser") ||
    vtLower.includes("sneak peek");
  if (!isTrailer) return -1;

  const cleanMovieTitle = movieTitle.replace(/\s*\(\d{4}\)\s*$/, "").trim();
  const movieTokens = normTokens(cleanMovieTitle);
  const videoNorm = vtLower.replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ");

  if (movieTokens.length === 0) {
    const exactTitle = cleanMovieTitle.toLowerCase();
    if (!videoNorm.split(/\s+/).includes(exactTitle)) return -1;
  } else {
    const matched = movieTokens.filter((tok) => videoNorm.includes(tok));
    if (matched.length < Math.max(1, Math.ceil(movieTokens.length * 0.75))) {
      return -1;
    }
  }

  let score = 50;
  if (vtLower.includes("official trailer")) score += 35;
  else if (vtLower.includes("trailer")) score += 20;
  else if (vtLower.includes("teaser")) score += 10;

  if (movieYear && vtLower.includes(movieYear)) score += 20;
  if (movieLang.toLowerCase() === "tamil" && vtLower.includes("tamil")) {
    score += 15;
  }
  if (
    movieLang.toLowerCase() === "tamil" &&
    (vtLower.includes("hindi dubbed") || vtLower.includes("telugu"))
  ) {
    score -= 25;
  }

  return score;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const slug = (sp.get("slug") || "").trim();
  const title = (sp.get("title") || "").trim().slice(0, 120);
  const year = (sp.get("year") || "").trim().slice(0, 8);
  const lang = (sp.get("lang") || "").trim().slice(0, 24);

  const searchQuery = [title, year, lang === "Tamil" ? "Tamil" : "", "official trailer"]
    .filter(Boolean)
    .join(" ");
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    searchQuery || "movie trailer"
  )}`;

  const exactStatic = resolveExactTrailerKey(slug || title);
  if (exactStatic) {
    return NextResponse.json({ trailerKey: exactStatic, searchUrl });
  }

  const cacheKey = `${slug}|${title}|${year}|${lang}`.toLowerCase();
  if (runtimeTrailerCache.has(cacheKey)) {
    return NextResponse.json({
      trailerKey: runtimeTrailerCache.get(cacheKey) ?? null,
      searchUrl,
    });
  }

  if (!title) {
    return NextResponse.json({ trailerKey: null, searchUrl });
  }

  try {
    const res = await fetch(searchUrl, {
      signal: AbortSignal.timeout(6500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) {
      return NextResponse.json({ trailerKey: null, searchUrl });
    }
    const html = await res.text();
    const re =
      /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"((?:\\.|[^"\\])+)"/g;
    let m: RegExpExecArray | null;
    let bestId: string | null = null;
    let bestScore = -1;
    let checked = 0;

    while ((m = re.exec(html)) && checked < 10) {
      checked += 1;
      const id = m[1];
      const videoTitle = m[2].replace(/\\u0026/g, "&").replace(/\\"/g, '"');
      const score = scoreCandidate(videoTitle, title, year, lang);
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    const resolved = bestScore >= 60 ? bestId : null;
    runtimeTrailerCache.set(cacheKey, resolved);
    return NextResponse.json(
      { trailerKey: resolved, searchUrl },
      {
        headers: {
          "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ trailerKey: null, searchUrl });
  }
}
