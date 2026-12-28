import { NextRequest, NextResponse } from "next/server";
import {
  isAllowedImageUrl,
  verifySignedImageUrl,
} from "@/lib/images/signed-url";

export const runtime = "edge";

interface CachedImageEntry {
  body: ArrayBuffer;
  contentType: string;
  cachedAt: number;
}

const IMAGE_CACHE_TTL_MS = 3600 * 1000;
const MAX_CACHE_ENTRIES = 48;
const edgeImageCache = new Map<string, CachedImageEntry>();

function optimizeUpstreamUrl(
  rawUrl: string,
  widthParam: string | null,
  qualityParam: string | null
): string {
  try {
    const parsed = new URL(rawUrl);
    const width = widthParam
      ? Math.min(Math.max(Number(widthParam) || 800, 64), 1920)
      : null;
    const quality = qualityParam
      ? Math.min(Math.max(Number(qualityParam) || 75, 40), 90)
      : null;

    if (parsed.hostname === "images.unsplash.com") {
      if (width) parsed.searchParams.set("w", String(width));
      if (quality) parsed.searchParams.set("q", String(quality));
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", parsed.searchParams.get("fit") || "crop");
      return parsed.toString();
    }

    if (parsed.hostname === "image.tmdb.org" && width) {
      const tmdbSize =
        width <= 300
          ? "w300"
          : width <= 500
            ? "w500"
            : width <= 780
              ? "w780"
              : "w1280";
      parsed.pathname = parsed.pathname.replace(
        /\/t\/p\/(w\d+|original)\//,
        `/t/p/${tmdbSize}/`
      );
      return parsed.toString();
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function createOfflineSvgFallback(width: number, height: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#18122B"/>
      <stop offset="50%" stop-color="#0B0B14"/>
      <stop offset="100%" stop-color="#050508"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="55%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#050508" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <circle cx="${Math.round(width / 2)}" cy="${Math.round(height * 0.36)}" r="${Math.round(Math.min(width, height) * 0.14)}" fill="rgba(255,255,255,0.12)"/>
  <path d="M ${Math.round(width * 0.25)} ${Math.round(height * 0.82)} C ${Math.round(width * 0.25)} ${Math.round(height * 0.6)} ${Math.round(width * 0.75)} ${Math.round(height * 0.6)} ${Math.round(width * 0.75)} ${Math.round(height * 0.82)} Z" fill="rgba(255,255,255,0.1)"/>
</svg>`;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawUrl = sp.get("url") || "";
  const sig = sp.get("cv_sig") || "";
  const expStr = sp.get("cv_exp") || "";
  const exp = Number(expStr);

  if (!rawUrl || !sig || !expStr || !Number.isFinite(exp)) {
    return NextResponse.json(
      { error: "Forbidden", message: "Missing signed image parameters" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const valid = await verifySignedImageUrl(rawUrl, sig, exp);
  if (!valid) {
    return NextResponse.json(
      { error: "Forbidden", message: "Invalid or expired image signature" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!isAllowedImageUrl(rawUrl) || rawUrl.startsWith("/")) {
    return NextResponse.json(
      { error: "Forbidden", message: "Image host is not allowlisted" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const optimizedUrl = optimizeUpstreamUrl(rawUrl, sp.get("w"), sp.get("q"));
  const acceptHeader =
    request.headers.get("accept") || "image/avif,image/webp,image/*,*/*;q=0.8";
  const formatKey = acceptHeader.includes("image/avif")
    ? "avif"
    : acceptHeader.includes("image/webp")
      ? "webp"
      : "orig";
  const cacheKey = `${optimizedUrl}::${formatKey}`;
  const cached = edgeImageCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < IMAGE_CACHE_TTL_MS) {
    return new NextResponse(cached.body, {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        Vary: "Accept",
        "X-Image-Signature-Verified": "true",
        "X-Image-Cache": "HIT",
      },
    });
  }

  const width = Math.min(Math.max(Number(sp.get("w")) || 800, 64), 1920);
  const height = Math.round(width * 1.25);

  try {
    const upstream = await fetch(optimizedUrl, {
      headers: {
        Accept: acceptHeader,
        "User-Agent": "MoventraActorPlatform/1.0 (https://cineverse.app)",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok || !upstream.body) {
      return new NextResponse(createOfflineSvgFallback(width, height), {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
          "X-Image-Signature-Verified": "true",
          "X-Image-Fallback": "upstream-unavailable",
        },
      });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > 0 && buffer.byteLength <= 2_500_000) {
      if (edgeImageCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = edgeImageCache.keys().next().value;
        if (oldestKey) edgeImageCache.delete(oldestKey);
      }
      edgeImageCache.set(cacheKey, {
        body: buffer,
        contentType,
        cachedAt: Date.now(),
      });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        Vary: "Accept",
        "X-Image-Signature-Verified": "true",
        "X-Image-Cache": "MISS",
      },
    });
  } catch {
    return new NextResponse(createOfflineSvgFallback(width, height), {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "X-Image-Signature-Verified": "true",
        "X-Image-Fallback": "network-offline",
      },
    });
  }
}
