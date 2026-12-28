import { Actor } from "@/types/actor";

/**
 * Edge-compatible HMAC token signer and verifier using standard Web Crypto API.
 * Ensures zero external native dependency and works seamlessly in Node, Edge, and browser.
 */

const SECRET_KEY =
  process.env.IMAGE_SIGNING_SECRET || "cineverse_edge_secure_hmac_secret_2026";

export const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "m.media-amazon.com",
  "image.tmdb.org",
  "upload.wikimedia.org",
  "cdn.jsdelivr.net",
]);

export function isAllowedImageUrl(rawUrl: string): boolean {
  if (rawUrl.startsWith("/api/poster")) return true;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function createSignature(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await getCryptoKey(SECRET_KEY);
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(payload)
  );
  return bufferToHex(signatureBuffer).slice(0, 32);
}

/**
 * Generates an anti-tamper signed URL with expiry timestamp
 */
export async function signImageUrl(
  originalUrl: string,
  ttlSeconds: number = 86400
): Promise<string> {
  try {
    const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = `${originalUrl}::${expires}`;
    const signature = await createSignature(payload);

    const separator = originalUrl.includes("?") ? "&" : "?";
    return `${originalUrl}${separator}cv_sig=${signature}&cv_exp=${expires}`;
  } catch {
    return originalUrl;
  }
}

/**
 * Generates a signed Edge image proxy URL (`/api/images/signed?...`)
 * for external allowlisted hosts, or signs relative `/api/poster` URLs directly.
 */
export async function buildSignedImageProxyUrl(
  originalUrl: string,
  ttlSeconds: number = 86400
): Promise<string> {
  if (!originalUrl) return originalUrl;
  if (originalUrl.startsWith("/api/images/signed")) return originalUrl;
  if (originalUrl.startsWith("/api/poster")) {
    return signImageUrl(originalUrl, ttlSeconds);
  }
  if (!isAllowedImageUrl(originalUrl)) {
    return originalUrl;
  }
  try {
    const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = `${originalUrl}::${expires}`;
    const signature = await createSignature(payload);
    return `/api/images/signed?url=${encodeURIComponent(originalUrl)}&cv_sig=${signature}&cv_exp=${expires}`;
  } catch {
    return originalUrl;
  }
}

/**
 * Validates whether an incoming image request has not been tampered with
 */
export async function verifySignedImageUrl(
  urlWithoutSig: string,
  signature: string,
  expires: number
): Promise<boolean> {
  try {
    if (!Number.isFinite(expires) || !signature) return false;
    const now = Math.floor(Date.now() / 1000);
    if (now > expires) return false;

    const payload = `${urlWithoutSig}::${expires}`;
    const expected = await createSignature(payload);
    if (expected.length !== signature.length) return false;

    let mismatch = 0;
    for (let i = 0; i < expected.length; i += 1) {
      mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    return mismatch === 0;
  } catch {
    return false;
  }
}

/**
 * Signs an actor's profile image, cover image, and filmography posters on the server
 */
export async function signActorMedia(actor: Actor): Promise<Actor> {
  const [profileImage, coverImage, credits] = await Promise.all([
    buildSignedImageProxyUrl(actor.profileImage),
    actor.coverImage
      ? buildSignedImageProxyUrl(actor.coverImage)
      : Promise.resolve(undefined),
    Promise.all(
      actor.credits.map(async (credit) => ({
        ...credit,
        poster: await buildSignedImageProxyUrl(credit.poster),
      }))
    ),
  ]);

  return {
    ...actor,
    profileImage,
    coverImage,
    credits,
  };
}
