import { NextRequest, NextResponse } from "next/server";
import { verifySignedImageUrl } from "@/lib/images/signed-url";

export const runtime = "edge";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const POSTER_PALETTES = [
  ["#e50914", "#f97316", "#16070a"],
  ["#0ea5e9", "#6366f1", "#07101f"],
  ["#f59e0b", "#b91c1c", "#180d07"],
  ["#10b981", "#0284c7", "#061714"],
  ["#ec4899", "#8b5cf6", "#17071a"],
  ["#eab308", "#dc2626", "#171106"],
  ["#38bdf8", "#ec4899", "#0c0f1d"],
  ["#fb7185", "#f59e0b", "#1a090d"],
] as const;

function wrapTitleLines(title: string, maxChars: number, maxLines: number): string[] {
  const words = title.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  }
  return lines;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const sig = sp.get("cv_sig");
  const expStr = sp.get("cv_exp");
  if (sig || expStr) {
    const unsignedParams = new URLSearchParams(sp.toString());
    unsignedParams.delete("cv_sig");
    unsignedParams.delete("cv_exp");
    const unsignedPath = `/api/poster${unsignedParams.toString() ? `?${unsignedParams.toString()}` : ""}`;
    const valid = await verifySignedImageUrl(unsignedPath, sig || "", Number(expStr));
    if (!valid) {
      return NextResponse.json(
        { error: "Forbidden", message: "Invalid or expired poster signature" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const title = (sp.get("title") || "Moventra").slice(0, 80);
  const year = (sp.get("year") || "").slice(0, 8);
  const lang = (sp.get("lang") || "Cinema").slice(0, 20);
  const genre = (sp.get("genre") || "Feature Film").slice(0, 32);
  const director = (sp.get("director") || "").slice(0, 40);
  const rating = (sp.get("rating") || "").slice(0, 6);
  const variant = sp.get("variant") === "backdrop" ? "backdrop" : "poster";

  const seed = hashSeed(`${title}-${year}-${lang}`);
  const [c1, c2, bg] = POSTER_PALETTES[seed % POSTER_PALETTES.length];
  const isBackdrop = variant === "backdrop";
  const width = isBackdrop ? 1280 : 500;
  const height = isBackdrop ? 720 : 750;

  const lines = wrapTitleLines(title, isBackdrop ? 28 : 16, isBackdrop ? 2 : 4);
  const titleYStart = isBackdrop ? 360 : 390 - (lines.length - 1) * 26;
  const fontSize = isBackdrop
    ? title.length > 26
      ? 48
      : 62
    : title.length > 22
      ? 36
      : 44;

  const orbX = 20 + (seed % 60);
  const orbY = 18 + ((seed >> 4) % 45);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="55%" stop-color="#09090d"/>
      <stop offset="100%" stop-color="#050508"/>
    </linearGradient>
    <radialGradient id="glow1" cx="${orbX}%" cy="${orbY}%" r="65%">
      <stop offset="0%" stop-color="${c1}" stop-opacity="0.48"/>
      <stop offset="55%" stop-color="${c2}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#050508" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="${100 - orbX}%" cy="84%" r="58%">
      <stop offset="0%" stop-color="${c2}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#050508" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${c1}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${c1}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
  <rect width="${width}" height="${height}" fill="url(#glow1)"/>
  <rect width="${width}" height="${height}" fill="url(#glow2)"/>
  <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.36)}" r="${isBackdrop ? 260 : 185}" fill="none" stroke="${c1}" stroke-opacity="0.18" stroke-width="1.5"/>
  <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.36)}" r="${isBackdrop ? 340 : 240}" fill="none" stroke="${c2}" stroke-opacity="0.12" stroke-width="1"/>
  <rect x="0" y="0" width="${width}" height="3" fill="url(#rim)"/>
  <g font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
    <rect x="${isBackdrop ? 64 : 34}" y="${isBackdrop ? 52 : 34}" width="${isBackdrop ? 132 : 112}" height="30" rx="15" fill="rgba(255,255,255,0.08)" stroke="${c1}" stroke-opacity="0.5"/>
    <text x="${isBackdrop ? 130 : 90}" y="${isBackdrop ? 72 : 54}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="800" letter-spacing="2">${escapeXml(lang.toUpperCase())}</text>
    ${
      rating
        ? `<rect x="${width - (isBackdrop ? 148 : 116)}" y="${isBackdrop ? 52 : 34}" width="${isBackdrop ? 84 : 82}" height="30" rx="15" fill="rgba(0,0,0,0.55)" stroke="rgba(250,204,21,0.45)"/>
    <text x="${width - (isBackdrop ? 106 : 75)}" y="${isBackdrop ? 72 : 54}" text-anchor="middle" fill="#facc15" font-size="13" font-weight="800">&#9733; ${escapeXml(rating)}</text>`
        : ""
    }
    <text x="${isBackdrop ? 64 : 34}" y="${titleYStart - (isBackdrop ? 46 : 42)}" fill="${c1}" font-size="${isBackdrop ? 14 : 12}" font-weight="700" letter-spacing="3">${escapeXml(genre.toUpperCase())}</text>
    ${lines
      .map(
        (line, idx) =>
          `<text x="${isBackdrop ? 64 : 34}" y="${titleYStart + idx * (fontSize + 8)}" fill="#ffffff" font-size="${fontSize}" font-weight="900" letter-spacing="-0.5">${escapeXml(line)}</text>`
      )
      .join("")}
    <line x1="${isBackdrop ? 64 : 34}" y1="${height - (isBackdrop ? 102 : 96)}" x2="${width - (isBackdrop ? 64 : 34)}" y2="${height - (isBackdrop ? 102 : 96)}" stroke="rgba(255,255,255,0.14)"/>
    <text x="${isBackdrop ? 64 : 34}" y="${height - (isBackdrop ? 66 : 62)}" fill="rgba(255,255,255,0.75)" font-size="${isBackdrop ? 18 : 14}" font-weight="600">${escapeXml(director ? `Dir. ${director}` : "Moventra Archive")}</text>
    <text x="${width - (isBackdrop ? 64 : 34)}" y="${height - (isBackdrop ? 66 : 62)}" text-anchor="end" fill="rgba(255,255,255,0.9)" font-size="${isBackdrop ? 20 : 16}" font-weight="800">${escapeXml(year)}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
