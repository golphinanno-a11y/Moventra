/**
 * Dynamic Color Atmosphere Engine for the Cinematic Hero.
 * Derives dominant & complementary atmospheric colors from a movie's poster/backdrop
 * via curated palettes + runtime offscreen canvas color extraction, while enforcing
 * safe saturation/luminance bounds so white overlay typography always stays high-contrast.
 */

export interface HeroColorTheme {
  /** Primary RGB triplet string, e.g. "249, 115, 22" */
  primaryRgb: string;
  /** Secondary complementary RGB triplet string */
  secondaryRgb: string;
  /** Deep ambient tint RGB triplet for subtle background wash */
  ambientRgb: string;
  /** Accessible hex accent for small UI highlights */
  accentHex: string;
}

const CURATED_MOVIE_PALETTES: Record<string, HeroColorTheme> = {
  oppenheimer: {
    primaryRgb: "249, 115, 22",
    secondaryRgb: "229, 9, 20",
    ambientRgb: "124, 45, 18",
    accentHex: "#fb923c",
  },
  "dune-part-two": {
    primaryRgb: "217, 159, 68",
    secondaryRgb: "194, 89, 43",
    ambientRgb: "110, 68, 22",
    accentHex: "#f59e0b",
  },
  "dune-part-one": {
    primaryRgb: "205, 150, 82",
    secondaryRgb: "120, 113, 108",
    ambientRgb: "87, 62, 34",
    accentHex: "#eab308",
  },
  interstellar: {
    primaryRgb: "99, 102, 241",
    secondaryRgb: "56, 189, 248",
    ambientRgb: "30, 41, 92",
    accentHex: "#818cf8",
  },
  "the-dark-knight": {
    primaryRgb: "56, 189, 248",
    secondaryRgb: "229, 9, 20",
    ambientRgb: "15, 38, 66",
    accentHex: "#38bdf8",
  },
  inception: {
    primaryRgb: "14, 165, 233",
    secondaryRgb: "245, 158, 11",
    ambientRgb: "17, 48, 72",
    accentHex: "#38bdf8",
  },
  dunkirk: {
    primaryRgb: "100, 149, 194",
    secondaryRgb: "180, 142, 104",
    ambientRgb: "28, 45, 68",
    accentHex: "#7dd3fc",
  },
  challengers: {
    primaryRgb: "74, 222, 128",
    secondaryRgb: "234, 179, 8",
    ambientRgb: "20, 74, 44",
    accentHex: "#4ade80",
  },
  vikram: {
    primaryRgb: "229, 9, 20",
    secondaryRgb: "245, 158, 11",
    ambientRgb: "98, 14, 20",
    accentHex: "#f87171",
  },
  "kalki-2898-ad": {
    primaryRgb: "245, 158, 11",
    secondaryRgb: "6, 182, 212",
    ambientRgb: "94, 58, 16",
    accentHex: "#fbbf24",
  },
  aavesham: {
    primaryRgb: "236, 72, 153",
    secondaryRgb: "245, 158, 11",
    ambientRgb: "96, 22, 64",
    accentHex: "#f472b6",
  },
  jawan: {
    primaryRgb: "239, 68, 68",
    secondaryRgb: "251, 146, 60",
    ambientRgb: "105, 18, 22",
    accentHex: "#f87171",
  },
  "salaar-part-1-ceasefire": {
    primaryRgb: "220, 38, 38",
    secondaryRgb: "161, 98, 7",
    ambientRgb: "82, 20, 20",
    accentHex: "#ef4444",
  },
  "baahubali-2-the-conclusion": {
    primaryRgb: "234, 179, 8",
    secondaryRgb: "229, 9, 20",
    ambientRgb: "92, 58, 14",
    accentHex: "#facc15",
  },
  "the-wolf-of-wall-street": {
    primaryRgb: "234, 179, 8",
    secondaryRgb: "16, 185, 129",
    ambientRgb: "84, 62, 16",
    accentHex: "#facc15",
  },
  titanic: {
    primaryRgb: "56, 189, 248",
    secondaryRgb: "251, 191, 36",
    ambientRgb: "16, 56, 86",
    accentHex: "#38bdf8",
  },
  "the-revenant": {
    primaryRgb: "148, 163, 184",
    secondaryRgb: "217, 119, 6",
    ambientRgb: "38, 52, 68",
    accentHex: "#94a3b8",
  },
  padmaavat: {
    primaryRgb: "245, 158, 11",
    secondaryRgb: "190, 18, 60",
    ambientRgb: "96, 46, 18",
    accentHex: "#fbbf24",
  },
};

const GENRE_PALETTES: Record<string, HeroColorTheme> = {
  "Sci-Fi": {
    primaryRgb: "56, 189, 248",
    secondaryRgb: "129, 140, 248",
    ambientRgb: "20, 44, 88",
    accentHex: "#38bdf8",
  },
  Action: {
    primaryRgb: "229, 9, 20",
    secondaryRgb: "249, 115, 22",
    ambientRgb: "96, 16, 22",
    accentHex: "#f87171",
  },
  Thriller: {
    primaryRgb: "239, 68, 68",
    secondaryRgb: "14, 165, 233",
    ambientRgb: "64, 22, 34",
    accentHex: "#fb7185",
  },
  Drama: {
    primaryRgb: "245, 158, 11",
    secondaryRgb: "225, 29, 72",
    ambientRgb: "82, 42, 22",
    accentHex: "#fbbf24",
  },
  Romance: {
    primaryRgb: "244, 63, 94",
    secondaryRgb: "251, 146, 60",
    ambientRgb: "88, 22, 46",
    accentHex: "#fb7185",
  },
  Comedy: {
    primaryRgb: "236, 72, 153",
    secondaryRgb: "250, 204, 21",
    ambientRgb: "86, 26, 68",
    accentHex: "#f472b6",
  },
};

const DEFAULT_HERO_THEME: HeroColorTheme = {
  primaryRgb: "229, 9, 20",
  secondaryRgb: "245, 158, 11",
  ambientRgb: "86, 18, 24",
  accentHex: "#f87171",
};

const extractedThemeCache = new Map<string, HeroColorTheme>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const val = Math.round(l * 255);
    return [val, val, val];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Synchronously resolves an immediate, guaranteed-contrast hero theme for a movie.
 */
export function getInitialHeroTheme(slug: string, genres: string[] = []): HeroColorTheme {
  if (extractedThemeCache.has(slug)) {
    return extractedThemeCache.get(slug)!;
  }
  if (CURATED_MOVIE_PALETTES[slug]) {
    return CURATED_MOVIE_PALETTES[slug];
  }
  for (const genre of genres) {
    if (GENRE_PALETTES[genre]) {
      return GENRE_PALETTES[genre];
    }
  }
  return DEFAULT_HERO_THEME;
}

/**
 * Extracts dominant vibrant colors from a movie's poster/backdrop on the client
 * using a same-origin Next.js image proxy URL to avoid tainted canvas errors.
 */
export async function extractMovieHeroTheme(
  slug: string,
  imageUrl: string | undefined,
  genres: string[] = []
): Promise<HeroColorTheme> {
  const fallback = getInitialHeroTheme(slug, genres);

  if (typeof window === "undefined" || !imageUrl) {
    return fallback;
  }

  if (extractedThemeCache.has(slug)) {
    return extractedThemeCache.get(slug)!;
  }

  // Prefer curated high-art palette if explicitly calibrated, while still allowing
  // unknown movies to dynamically derive colors from their poster/backdrop pixels.
  if (CURATED_MOVIE_PALETTES[slug]) {
    extractedThemeCache.set(slug, CURATED_MOVIE_PALETTES[slug]);
    return CURATED_MOVIE_PALETTES[slug];
  }

  const probeUrl = imageUrl.startsWith("/")
    ? imageUrl
    : `/_next/image?url=${encodeURIComponent(imageUrl)}&w=64&q=60`;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Image load failed"));
      image.src = probeUrl;
    });

    const canvas = document.createElement("canvas");
    const size = 16;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return fallback;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    // Quantize vibrant pixels into 12 hue buckets
    const buckets = Array.from({ length: 12 }, () => ({
      weight: 0,
      r: 0,
      g: 0,
      b: 0,
    }));

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);

      // Skip near-black, near-white, or desaturated pixels
      if (l < 0.14 || l > 0.88 || s < 0.18) continue;

      const bucketIdx = Math.min(11, Math.floor(h * 12));
      const weight = s * (1 - Math.abs(l - 0.5) * 1.4);
      buckets[bucketIdx].weight += weight;
      buckets[bucketIdx].r += r * weight;
      buckets[bucketIdx].g += g * weight;
      buckets[bucketIdx].b += b * weight;
    }

    const sorted = buckets
      .filter((b) => b.weight > 0)
      .sort((a, b) => b.weight - a.weight);

    if (sorted.length === 0) {
      extractedThemeCache.set(slug, fallback);
      return fallback;
    }

    const top = sorted[0];
    const topR = top.r / top.weight;
    const topG = top.g / top.weight;
    const topB = top.b / top.weight;
    const [h1, s1, l1] = rgbToHsl(topR, topG, topB);

    const [pr, pg, pb] = hslToRgb(
      h1,
      Math.min(0.88, Math.max(0.58, s1)),
      Math.min(0.62, Math.max(0.46, l1))
    );
    const [ar, ag, ab] = hslToRgb(h1, Math.min(0.75, Math.max(0.45, s1)), 0.22);

    let sr = pr;
    let sg = pg;
    let sb = pb;
    if (sorted.length > 1) {
      const second = sorted[1];
      const [h2, s2, l2] = rgbToHsl(
        second.r / second.weight,
        second.g / second.weight,
        second.b / second.weight
      );
      [sr, sg, sb] = hslToRgb(
        h2,
        Math.min(0.85, Math.max(0.55, s2)),
        Math.min(0.64, Math.max(0.48, l2))
      );
    } else {
      [sr, sg, sb] = hslToRgb((h1 + 0.08) % 1, 0.78, 0.56);
    }

    const derived: HeroColorTheme = {
      primaryRgb: `${pr}, ${pg}, ${pb}`,
      secondaryRgb: `${sr}, ${sg}, ${sb}`,
      ambientRgb: `${ar}, ${ag}, ${ab}`,
      accentHex: rgbToHex(
        Math.min(255, pr + 30),
        Math.min(255, pg + 30),
        Math.min(255, pb + 30)
      ),
    };

    extractedThemeCache.set(slug, derived);
    return derived;
  } catch {
    extractedThemeCache.set(slug, fallback);
    return fallback;
  }
}
